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
    Rodada,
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
    atual.fontes += [f for f in novo.fontes if f not in atual.fontes]
    if "suspenso" in (atual.status, novo.status):
        _suspender(atual)
    else:
        _somar_conteudo(atual, novo)


def _suspender(p) -> None:
    p.status = "suspenso"
    p.arquivos = []
    p.documentos_plataforma = None


def _somar_conteudo(atual, novo) -> None:
    urls = {a.url for a in atual.arquivos}
    atual.arquivos += [a for a in novo.arquivos if a.url not in urls]
    if novo.documentos_plataforma is not None:
        atual.documentos_plataforma = novo.documentos_plataforma


def _ja_vistos(processos: dict) -> ufmg_plataforma.JaVistos:
    return ufmg_plataforma.JaVistos(
        suspensos=frozenset(n for n, p in processos.items() if p.status == "suspenso"),
        com_arquivos=frozenset(n for n, p in processos.items() if p.arquivos),
    )


def coletar_caso(caso: dict, cliente, com_tamanho: bool) -> tuple[list, list[str]]:
    processos, avisos = {}, []
    for fonte in caso["fontes"]:
        adaptador = ADAPTADORES.get(fonte["tipo"])
        if adaptador is None:
            avisos.append(f"tipo de fonte sem adaptador: {fonte['tipo']}")
            continue
        extra = {"ja_vistos": _ja_vistos(processos)} if fonte["tipo"] == "ufmg_plataforma" else {}
        lista, av = adaptador.coletar(fonte, cliente, com_tamanho=com_tamanho, **extra)
        avisos += av
        for p in lista:
            mesclar(processos, p, fonte["tipo"])
    omitir = set(caso.get("omitir_nome", []))
    return [aplicar_privacidade(p, omitir) for p in processos.values()], avisos


def _argumentos(argv: list[str] | None) -> argparse.Namespace:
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
    return ap.parse_args(argv)


def _casos_ou_erro(args: argparse.Namespace) -> tuple[list[dict], str | None]:
    """Casos a coletar, ou a mensagem que impede a rodada."""
    if os.environ.get("CI"):
        return [], "Coleta não roda na CI (COLETA-ETICA.md)."
    if args.baixar and not os.environ.get("ACERVO_DIR"):
        return [], "--baixar exige a variável ACERVO_DIR (pasta do acervo privado, fora do repo)."
    registro = json.loads(args.registro.read_text(encoding="utf-8"))
    casos = [c for c in registro["casos"] if args.todos or c["id"] == args.caso]
    return casos, None if casos else f"caso não encontrado no registro: {args.caso}"


def _relatar(cob: dict, avisos: list[str], eventos: list[dict]) -> None:
    for a in avisos:
        print(f"  AVISO: {a}")
    print(f"  cobertura: {json.dumps(cob, ensure_ascii=False)}")
    print(f"  volume: {cob['bytes'] / 1024**3:.2f} GB em {cob['arquivos']} arquivos")
    print(f"  eventos: {len(eventos)}")
    for e in eventos[:60]:
        print(f"    {e['evento']:<10} {e['numero']}  {e['detalhe']}")


def _baixar_acervo(caso: dict, processos: list, cliente, min_livre_gb: float) -> int:
    raiz = Path(os.environ["ACERVO_DIR"])
    tarefas = acervo.planejar(caso["id"], processos, acervo.ler_manifesto(raiz))
    print(f"  acervo: {len(tarefas)} arquivo(s) a baixar")
    try:
        print(f"  acervo: {acervo.baixar(tarefas, raiz, cliente, min_livre_gb)}")
    except (RuntimeError, BloqueadoPelaFonte) as e:
        print(f"  acervo PARADO: {e}")
        return 3
    return 0


def _rodar_caso(caso: dict, cliente, args: argparse.Namespace, agora: str) -> int:
    """Uma rodada de um caso. `BloqueadoPelaFonte` sobe: a coleta inteira para."""
    print(f"== {caso['id']}: {caso['nome']}")
    processos, avisos = coletar_caso(caso, cliente, com_tamanho=not args.sem_tamanho)
    caminho = args.saida / f"{caso['id']}.json"
    rodada = Rodada(agora, caso["id"], frozenset(caso.get("revisados_reexibidos", [])))
    eventos = calcular_mudancas(ler_catalogo(caminho), {p.numero: p for p in processos}, rodada)
    _relatar(cobertura(processos), avisos, eventos)
    if args.simular:
        return 0
    gravar_catalogo(caminho, caso, processos, agora[:10])
    anexar_mudancas(args.saida / "mudancas.jsonl", eventos)
    return _baixar_acervo(caso, processos, cliente, args.min_livre_gb) if args.baixar else 0


def main(argv: list[str] | None = None) -> int:
    args = _argumentos(argv)
    casos, erro = _casos_ou_erro(args)
    if erro:
        print(erro)
        return 2
    agora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-3))).isoformat(timespec="seconds")
    cliente = ClienteEducado()
    codigo = 0
    try:
        for caso in casos:
            codigo = max(codigo, _rodar_caso(caso, cliente, args, agora))
    except BloqueadoPelaFonte as e:
        print(f"PARADO: {e}")
        return 3
    print(f"requisições: {cliente.requisicoes}")
    return codigo


if __name__ == "__main__":
    sys.exit(main())
