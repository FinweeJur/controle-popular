"""Receptor da CAPTURA ASSISTIDA: move para o acervo privado os PDFs que uma
pessoa salvou, logada no portal do tribunal, com a extensão "Acervo".

═══ POR QUE NÃO É UM ROBÔ ═══

Área logada de tribunal (PJe, eproc, e-SAJ) é navegada SÓ por humano: a
pessoa entra com a própria credencial, abre o documento e clica em
"Salvar no acervo". Nenhum script percorre a área logada, nenhum agente
clica nela, nada toca em CAPTCHA (COLETA-ETICA.md; AGENTS.md do Vaire).
Este receptor só trabalha com arquivo que já está no disco.

═══ O QUE ELE FAZ ═══

Entrada: `%ACERVO_ENTRADA%` (padrão `~/Downloads/acervo-entrada`), com a
estrutura que a extensão grava: `<caso>/<numero-cnj>/<arquivo>.pdf`.
  · valida o caso (tem de estar em `casos.json`) e o dígito verificador CNJ;
  · confere que é PDF de verdade (cabeçalho `%PDF-`);
  · deduplica por sha256 contra o manifesto do acervo;
  · move para `%ACERVO_DIR%/<caso>/<numero>/capturado/<sha256>.pdf`;
  · registra no manifesto com `origem: captura-assistida`.
O que não passa vai para `_recusados/` com o motivo num `.txt` ao lado —
nunca é apagado em silêncio.

Documento capturado NUNCA entra no catálogo público: ele vem de área
autenticada, e o que o portal publica é só o metadado da fonte aberta.

Uso:
    python scripts/processos/receber_entrada.py [--simular]
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import shutil
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))

import acervo  # noqa: E402
import cnj  # noqa: E402

REGISTRO = AQUI.parents[1] / "apps" / "web" / "data" / "processos" / "casos.json"


def _sha256(caminho: Path) -> str:
    h = hashlib.sha256()
    with caminho.open("rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def _recusar(arquivo: Path, entrada: Path, motivo: str, simular: bool) -> None:
    print(f"  RECUSADO {arquivo.relative_to(entrada)}: {motivo}")
    if simular:
        return
    destino = entrada / "_recusados" / arquivo.relative_to(entrada)
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(arquivo), destino)
    destino.with_suffix(destino.suffix + ".motivo.txt").write_text(motivo + "\n", encoding="utf-8")


def receber(entrada: Path, raiz: Path, casos_validos: set[str], simular: bool = False) -> dict:
    manifesto = acervo.ler_manifesto(raiz) if raiz.exists() else {}
    hashes = {v.get("sha256") for v in manifesto.values()}
    resumo = {"recebidos": 0, "duplicados": 0, "recusados": 0}
    agora = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    for arquivo in sorted(entrada.rglob("*")):
        if not arquivo.is_file() or "_recusados" in arquivo.parts:
            continue
        if arquivo.suffix.lower() in (".crdownload", ".part", ".tmp"):
            continue  # download em andamento
        partes = arquivo.relative_to(entrada).parts
        if len(partes) != 3:
            _recusar(arquivo, entrada, "fora da estrutura <caso>/<numero>/<arquivo>", simular)
            resumo["recusados"] += 1
            continue
        caso, numero_bruto, _ = partes
        if caso not in casos_validos:
            _recusar(arquivo, entrada, f"caso desconhecido: {caso}", simular)
            resumo["recusados"] += 1
            continue
        try:
            numero = cnj.formatar(numero_bruto)
        except ValueError:
            numero = ""
        if not numero or not cnj.valido(numero):
            _recusar(arquivo, entrada, f"número CNJ inválido: {numero_bruto}", simular)
            resumo["recusados"] += 1
            continue
        with arquivo.open("rb") as f:
            eh_pdf = f.read(5) == b"%PDF-"
        if not eh_pdf:  # fora do `with`: no Windows não se move arquivo aberto
            _recusar(arquivo, entrada, "não é PDF (cabeçalho %PDF- ausente)", simular)
            resumo["recusados"] += 1
            continue
        sha = _sha256(arquivo)
        if sha in hashes:
            print(f"  duplicado (já no acervo): {arquivo.name}")
            resumo["duplicados"] += 1
            if not simular:
                arquivo.unlink()
            continue
        destino = raiz / caso / numero / "capturado" / f"{sha}.pdf"
        print(f"  recebido {caso}/{numero}: {arquivo.name} → {destino.name}")
        resumo["recebidos"] += 1
        hashes.add(sha)
        if simular:
            continue
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(arquivo), destino)
        manifesto[f"captura:{sha}"] = {
            "caso": caso,
            "numero": numero,
            "sha256": sha,
            "bytes": destino.stat().st_size,
            "origem": "captura-assistida",
            "nome_original": arquivo.name,
            "recebido_em": agora,
            "caminho": str(destino.relative_to(raiz)),
        }
        acervo.gravar_manifesto(raiz, manifesto)
    return resumo


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--simular", action="store_true")
    args = ap.parse_args(argv)
    raiz = os.environ.get("ACERVO_DIR")
    if not raiz:
        print("Defina ACERVO_DIR (pasta do acervo privado, fora do repo).")
        return 2
    entrada = Path(os.environ.get("ACERVO_ENTRADA") or Path.home() / "Downloads" / "acervo-entrada")
    if not entrada.exists():
        print(f"Nada a receber: {entrada} não existe.")
        return 0
    casos = {c["id"] for c in json.loads(REGISTRO.read_text(encoding="utf-8"))["casos"]}
    resumo = receber(entrada, Path(raiz), casos, simular=args.simular)
    print(f"resumo: {resumo}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
