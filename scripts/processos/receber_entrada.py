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
from dataclasses import dataclass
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


def _ignorar(arquivo: Path) -> bool:
    """Pasta de recusados e download em andamento não são entrada."""
    if not arquivo.is_file() or "_recusados" in arquivo.parts:
        return True
    return arquivo.suffix.lower() in (".crdownload", ".part", ".tmp")


def _numero_cnj(bruto: str) -> str:
    """Número formatado e com DV conferido, ou "" se não for número CNJ."""
    try:
        numero = cnj.formatar(bruto)
    except ValueError:
        return ""
    return numero if cnj.valido(numero) else ""


def _eh_pdf(arquivo: Path) -> bool:
    with arquivo.open("rb") as f:
        return f.read(5) == b"%PDF-"


def _classificar(arquivo: Path, entrada: Path, casos_validos: set[str]) -> tuple[str, str, str]:
    """(motivo de recusa ou "", caso, número). Lê o arquivo só depois de
    validar o caminho, e fecha antes de qualquer move (Windows)."""
    partes = arquivo.relative_to(entrada).parts
    if len(partes) != 3:
        return "fora da estrutura <caso>/<numero>/<arquivo>", "", ""
    caso, numero_bruto, _ = partes
    if caso not in casos_validos:
        return f"caso desconhecido: {caso}", caso, ""
    numero = _numero_cnj(numero_bruto)
    if not numero:
        return f"número CNJ inválido: {numero_bruto}", caso, ""
    if not _eh_pdf(arquivo):
        return "não é PDF (cabeçalho %PDF- ausente)", caso, numero
    return "", caso, numero


def _guardar(arquivo: Path, raiz: Path, manifesto: dict, meta: dict) -> None:
    destino = raiz / meta["caso"] / meta["numero"] / "capturado" / f"{meta['sha256']}.pdf"
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(arquivo), destino)
    manifesto[f"captura:{meta['sha256']}"] = {
        **meta,
        "bytes": destino.stat().st_size,
        "origem": "captura-assistida",
        "nome_original": arquivo.name,
        "caminho": str(destino.relative_to(raiz)),
    }
    acervo.gravar_manifesto(raiz, manifesto)


@dataclass
class _Entrada:
    """Estado de uma rodada do receptor."""

    entrada: Path
    raiz: Path
    casos_validos: set[str]
    simular: bool
    manifesto: dict
    hashes: set
    agora: str


def _tratar(arquivo: Path, ctx: _Entrada) -> str:
    """Recusa, descarta duplicado ou guarda; devolve a chave do resumo."""
    motivo, caso, numero = _classificar(arquivo, ctx.entrada, ctx.casos_validos)
    if motivo:
        _recusar(arquivo, ctx.entrada, motivo, ctx.simular)
        return "recusados"
    sha = _sha256(arquivo)
    if sha in ctx.hashes:
        print(f"  duplicado (já no acervo): {arquivo.name}")
        if not ctx.simular:
            arquivo.unlink()
        return "duplicados"
    print(f"  recebido {caso}/{numero}: {arquivo.name} → {sha}.pdf")
    ctx.hashes.add(sha)
    if not ctx.simular:
        meta = {"caso": caso, "numero": numero, "sha256": sha, "recebido_em": ctx.agora}
        _guardar(arquivo, ctx.raiz, ctx.manifesto, meta)
    return "recebidos"


def receber(entrada: Path, raiz: Path, casos_validos: set[str], simular: bool = False) -> dict:
    manifesto = acervo.ler_manifesto(raiz) if raiz.exists() else {}
    ctx = _Entrada(
        entrada=entrada,
        raiz=raiz,
        casos_validos=casos_validos,
        simular=simular,
        manifesto=manifesto,
        hashes={v.get("sha256") for v in manifesto.values()},
        agora=dt.datetime.now().astimezone().isoformat(timespec="seconds"),
    )
    resumo = {"recebidos": 0, "duplicados": 0, "recusados": 0}
    for arquivo in sorted(entrada.rglob("*")):
        if not _ignorar(arquivo):
            resumo[_tratar(arquivo, ctx)] += 1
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
