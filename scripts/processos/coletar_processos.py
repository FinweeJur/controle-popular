"""Coletor do catálogo público de processos (Brumadinho, Rio Doce e casos futuros).

Uso (da raiz do repo, com o Python do sistema num venv próprio — nunca o
venv do Hermes):

    python scripts/processos/coletar_processos.py --caso brumadinho --simular
    python scripts/processos/coletar_processos.py --todos
    python scripts/processos/coletar_processos.py --todos --baixar   # só no home-pc

  --simular   não grava nada; imprime eventos, cobertura e volume previsto.
  --sem-tamanho  pula o HEAD dos PDFs (rodada rápida de parser).
  --baixar    baixa para %ACERVO_DIR% o que é novo/mudou (nunca suspenso).

Coleta ética (docs/06-fontes/COLETA-ETICA.md): UA `finweejur/github artur
colito`, robots.txt lido, 2 s de pausa por host, para em 403/429/CAPTCHA,
nunca roda na CI, nunca entra em área logada. Saídas públicas em
`apps/web/data/processos/` (cobertas pelo guarda de CPF do repo).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))

import acervo  # noqa: E402
from catalogo import (  # noqa: E402
    anexar_mudancas, aplicar_privacidade, calcular_mudancas, cobertura,
    gravar_catalogo, ler_catalogo,
)
from fontes import lista_curada, ufmg_drupal, ufmg_plataforma  # noqa: E402
from http_educado import BloqueadoPelaFonte, ClienteEducado  # noqa: E402

RAIZ_REPO = AQUI.parents[1]
DADOS = RAIZ_REPO / "apps" / "web" / "data" / "processos"
ADAPTADORES = {"ufmg_drupal": ufmg_drupal, "lista_curada": lista_curada, "ufmg_plataforma": ufmg_plataforma}


def mesclar(processos: dict, novo, tipo: str) -> None:
    """Junta o que duas fontes dizem do mesmo número.

    A primeira fonte do registro manda no rótulo, grupo e página. Arquivos de
    fontes diferentes somam (a URL distingue). SUSPENSO EM QUALQUER FONTE
    VENCE: o processo fica sem arquivo e sem contagem — a Plataforma mostra
    os documentos dos 5 principais que o Drupal suspendeu, e a regra do
    catálogo não abre exceção (PLANO-CATALOGO-PROCESSOS, decisão 2)."""
    if tipo not in novo.fontes:
        novo.fontes.append(tipo)
    atual = processos.get(novo.numero)
    if atual is None:
        processos[novo.numero] = novo
        return
    for f in novo.fontes:
        if f not in atual.fontes:
            atual.fontes.append(f)
    if atual.status == "suspenso" or novo.status == "suspenso":
        atual.status = "suspenso"
        atual.arquivos = []
        atual.documentos_plataforma = None
        return
    urls = {a.url for a in atual.arquivos}
    atual.arquivos += [a for a in novo.arquivos if a.url not in urls]
    if novo.documentos_plataforma is not None:
        atual.documentos_plataforma = novo.documentos_plataforma


def coletar_caso(caso: dict, cliente, com_tamanho: bool) -> tuple[list, list[str]]:
    processos, avisos = {}, []
    for fonte in caso["fontes"]:
        adaptador = ADAPTADORES.get(fonte["tipo"])
        if adaptador is None:
            avisos.append(f"tipo de fonte sem adaptador: {fonte['tipo']}")
            continue
        extra = {}
        if fonte["tipo"] == "ufmg_plataforma":
            extra = {
                "suspensos": {n for n, p in processos.items() if p.status == "suspenso"},
                "ja_com_arquivos": {n for n, p in processos.items() if p.arquivos},
            }
        lista, av = adaptador.coletar(fonte, cliente, com_tamanho=com_tamanho, **extra)
        avisos += av
        for p in lista:
            mesclar(processos, p, fonte["tipo"])
    omitir = set(caso.get("omitir_nome", []))
    return [aplicar_privacidade(p, omitir) for p in processos.values()], avisos


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    alvo = ap.add_mutually_exclusive_group(required=True)
    alvo.add_argument("--caso")
    alvo.add_argument("--todos", action="store_true")
    ap.add_argument("--simular", action="store_true")
    ap.add_argument("--sem-tamanho", action="store_true")
    ap.add_argument("--baixar", action="store_true")
    ap.add_argument("--min-livre-gb", type=float, default=acervo.MIN_LIVRE_GB_PADRAO)
    ap.add_argument("--registro", type=Path, default=DADOS / "casos.json")
    ap.add_argument("--saida", type=Path, default=DADOS)
    args = ap.parse_args(argv)

    if os.environ.get("CI"):
        print("Coleta não roda na CI (COLETA-ETICA.md).")
        return 2
    registro = json.loads(args.registro.read_text(encoding="utf-8"))
    casos = [c for c in registro["casos"] if args.todos or c["id"] == args.caso]
    if not casos:
        print(f"caso não encontrado no registro: {args.caso}")
        return 2
    acervo_dir = os.environ.get("ACERVO_DIR")
    if args.baixar and not acervo_dir:
        print("--baixar exige a variável ACERVO_DIR (pasta do acervo privado, fora do repo).")
        return 2

    agora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).isoformat(timespec="seconds")
    hoje = agora[:10]
    cliente = ClienteEducado()
    codigo = 0
    for caso in casos:
        print(f"== {caso['id']}: {caso['nome']}")
        try:
            processos, avisos = coletar_caso(caso, cliente, com_tamanho=not args.sem_tamanho)
        except BloqueadoPelaFonte as e:
            print(f"PARADO: {e}")
            return 3
        caminho = args.saida / f"{caso['id']}.json"
        anteriores = ler_catalogo(caminho)
        atuais = {p.numero: p for p in processos}
        eventos = calcular_mudancas(anteriores, atuais, agora, caso["id"], set(caso.get("revisados_reexibidos", [])))
        cob = cobertura(processos)
        for a in avisos:
            print(f"  AVISO: {a}")
        print(f"  cobertura: {json.dumps(cob, ensure_ascii=False)}")
        print(f"  volume: {cob['bytes'] / 1024**3:.2f} GB em {cob['arquivos']} arquivos")
        print(f"  eventos: {len(eventos)}")
        for e in eventos[:60]:
            print(f"    {e['evento']:<10} {e['numero']}  {e['detalhe']}")
        if args.simular:
            continue
        gravar_catalogo(caminho, caso, processos, hoje)
        anexar_mudancas(args.saida / "mudancas.jsonl", eventos)
        if args.baixar:
            raiz = Path(acervo_dir)
            tarefas = acervo.planejar(caso["id"], processos, acervo.ler_manifesto(raiz))
            print(f"  acervo: {len(tarefas)} arquivo(s) a baixar")
            try:
                resumo = acervo.baixar(tarefas, raiz, cliente, args.min_livre_gb)
                print(f"  acervo: {resumo}")
            except (RuntimeError, BloqueadoPelaFonte) as e:
                print(f"  acervo PARADO: {e}")
                codigo = 3
    print(f"requisições: {cliente.requisicoes}")
    return codigo


if __name__ == "__main__":
    sys.exit(main())
