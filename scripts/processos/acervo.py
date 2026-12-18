"""Acervo PRIVADO de PDFs (só no disco do home-pc; nunca no repositório, nunca publicado).

Layout em `%ACERVO_DIR%`:
    <caso>/<numero>/<nome-do-arquivo>.pdf      baixado da fonte pública
    <caso>/<numero>/capturado/<sha256>.pdf      captura assistida (receber_entrada.py)
    <caso>/<numero>/texto/<nome>.txt            texto extraído, CPF mascarado
    manifesto.json                              url → sha256, bytes, assinatura, caminho

Regras que este módulo garante (e que os testes travam):
  · processo `suspenso` NUNCA tem arquivo baixado;
  · processo `aguardando_revisao` (reexibido) só baixa depois de liberado
    em `casos.json` → `revisados_reexibidos`;
  · só baixa o que é novo ou mudou (assinatura do HEAD diferente da do
    manifesto), e o hash fica registrado;
  · antes de baixar, confere o espaço livre no disco do acervo E no C: —
    o X: desta casa é um VHD que mora no C:, e C: cheio trunca gravação no X:
    com o X: dizendo que tem espaço.
"""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import urllib.parse
from dataclasses import dataclass
from pathlib import Path

from catalogo import Arquivo, Processo

MIN_LIVRE_GB_PADRAO = 20.0


@dataclass
class Tarefa:
    caso: str
    processo: Processo
    arquivo: Arquivo


def _ja_no_acervo(manifesto: dict, a: Arquivo) -> bool:
    """Mesmo arquivo, mesma assinatura na fonte e hash gravado: não rebaixa."""
    anterior = manifesto.get(a.url) or {}
    return bool(anterior.get("sha256")) and tuple(anterior.get("assinatura", [])) == tuple(a.assinatura())


def planejar(caso: str, processos: list[Processo], manifesto: dict) -> list[Tarefa]:
    # Suspenso e reexibido à espera de revisão humana nunca são baixados.
    baixaveis = [p for p in processos if p.status == "disponivel" and not p.aguardando_revisao]
    return [Tarefa(caso, p, a) for p in baixaveis for a in p.arquivos if not _ja_no_acervo(manifesto, a)]


def ler_manifesto(raiz: Path) -> dict:
    m = raiz / "manifesto.json"
    return json.loads(m.read_text(encoding="utf-8")) if m.exists() else {}


def gravar_manifesto(raiz: Path, manifesto: dict) -> None:
    tmp = raiz / "manifesto.json.tmp"
    tmp.write_text(json.dumps(manifesto, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, raiz / "manifesto.json")


def espaco_suficiente(raiz: Path, bytes_previstos: int, min_livre_gb: float) -> tuple[bool, str]:
    discos = {Path(raiz.anchor)}
    if raiz.anchor.upper().startswith("X:"):
        discos.add(Path("C:\\"))
    for d in discos:
        livre = shutil.disk_usage(d).free
        sobra = livre - bytes_previstos
        if sobra < min_livre_gb * 1024**3:
            return False, (
                f"{d}: livre {livre / 1024**3:.1f} GB, previsto {bytes_previstos / 1024**3:.1f} GB, "
                f"mínimo de folga {min_livre_gb:.0f} GB"
            )
    return True, ""


def _nome_local(url: str) -> str:
    return urllib.parse.unquote(url.rsplit("/", 1)[-1]).replace("/", "_").replace("\\", "_")


def _sha256(caminho: Path) -> str:
    h = hashlib.sha256()
    with caminho.open("rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def _baixar_um(t: Tarefa, raiz: Path, cliente) -> tuple[Path | None, int]:
    """Baixa para `.parcial` e só renomeia com o download inteiro.
    Devolve (destino ou None, status HTTP)."""
    pasta = raiz / t.caso / t.processo.numero
    pasta.mkdir(parents=True, exist_ok=True)
    destino = pasta / _nome_local(t.arquivo.url)
    tmp = destino.with_suffix(destino.suffix + ".parcial")
    resp = cliente.baixar(t.arquivo.url, tmp)
    if resp.status != 200 or not tmp.exists():
        tmp.unlink(missing_ok=True)
        return None, resp.status
    os.replace(tmp, destino)
    return destino, resp.status


def _registrar(manifesto: dict, t: Tarefa, destino: Path, raiz: Path) -> int:
    tamanho = destino.stat().st_size
    manifesto[t.arquivo.url] = {
        "caso": t.caso,
        "numero": t.processo.numero,
        "sha256": _sha256(destino),
        "bytes": tamanho,
        "assinatura": list(t.arquivo.assinatura()),
        "caminho": str(destino.relative_to(raiz)),
    }
    gravar_manifesto(raiz, manifesto)  # a cada arquivo: retomada sem perda
    return tamanho


def baixar(tarefas: list[Tarefa], raiz: Path, cliente, min_livre_gb: float = MIN_LIVRE_GB_PADRAO) -> dict:
    raiz.mkdir(parents=True, exist_ok=True)
    manifesto = ler_manifesto(raiz)
    ok, motivo = espaco_suficiente(raiz, sum(t.arquivo.bytes or 0 for t in tarefas), min_livre_gb)
    if not ok:
        raise RuntimeError(f"espaço insuficiente, nada baixado — {motivo}")
    resumo = {"baixados": 0, "falhas": 0, "bytes": 0}
    for i, t in enumerate(tarefas, 1):
        destino, status = _baixar_um(t, raiz, cliente)
        if destino is None:
            resumo["falhas"] += 1
            print(f"  [{i}/{len(tarefas)}] FALHOU HTTP {status}: {t.arquivo.url}")
            continue
        tamanho = _registrar(manifesto, t, destino, raiz)
        resumo["baixados"] += 1
        resumo["bytes"] += tamanho
        print(f"  [{i}/{len(tarefas)}] {t.processo.numero}: {destino.name} ({tamanho / 1024**2:.1f} MB)")
    return resumo
