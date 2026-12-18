"""Ciclo agendado do catálogo de processos — roda no home-pc (Agendador).

Ordem, e cada passo que falha para o ciclo SEM publicar nada:
  1. `git pull --ff-only` no clone dedicado, branch `dados/processos`;
  2. coletor de todos os casos do registro (com `--baixar` se ACERVO_DIR);
  3. receptor da captura assistida (se ACERVO_DIR);
  4. guarda de CPF (`scripts/checar-dado-pessoal-em-dado.py`) + varredura de
     segredo nos arquivos de dado — achou algo: NÃO commita, NÃO empurra, avisa;
  5. commit com `-F <arquivo>` (nunca `-m`) e push SÓ do branch de dados —
     nunca `main`, nunca deploy. O merge e a publicação são do dono;
  6. aviso no Telegram com o resumo das mudanças (token só em variável de
     ambiente: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID; ausente = só log).

Sem LLM: Python determinístico (decisão do dono, 17/12/2026).

Uso (no clone dedicado, com o Python do sistema ou um venv próprio — nunca o
venv do hermes-agent):
    python -u scripts/processos/rodar_ciclo.py [--sem-push] [--so-receber]
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
DADOS = RAIZ / "apps" / "web" / "data" / "processos"
BRANCH = os.environ.get("PROCESSOS_BRANCH", "dados/processos")
PY = sys.executable

# Segredos que nunca podem aparecer em dado público (padrões de prefixo conhecidos).
RE_SEGREDO = re.compile(
    r"(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{30,}|"
    r"AKIA[0-9A-Z]{16}|xox[bap]-[A-Za-z0-9-]{20,}|\d{8,10}:AA[A-Za-z0-9_-]{30,}|"
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----)"
)


class CicloAbortado(RuntimeError):
    pass


def _rodar(cmd: list[str], log: Path, checar: bool = True) -> int:
    """Saída vai para ARQUIVO, não para pipe: `capture_output` trava no Windows."""
    with log.open("a", encoding="utf-8") as f:
        f.write(f"\n$ {' '.join(cmd)}\n")
        f.flush()
        r = subprocess.run(cmd, cwd=RAIZ, stdout=f, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
    if checar and r.returncode != 0:
        raise CicloAbortado(f"falhou ({r.returncode}): {' '.join(cmd)}")
    return r.returncode


def _git_saida(*args: str) -> str:
    with tempfile.TemporaryFile() as tmp:
        subprocess.run(["git", *args], cwd=RAIZ, stdout=tmp, stderr=subprocess.DEVNULL, check=True)
        tmp.seek(0)
        return tmp.read().decode("utf-8", "replace")


def achar_segredo(arquivos: list[Path]) -> list[str]:
    achados = []
    for a in arquivos:
        if a.is_file() and RE_SEGREDO.search(a.read_text(encoding="utf-8", errors="replace")):
            achados.append(str(a.relative_to(RAIZ)))
    return achados


def resumo_mudancas(desde: str) -> str:
    caminho = DADOS / "mudancas.jsonl"
    if not caminho.exists():
        return "sem mudanças"
    contagem: dict[str, int] = {}
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        try:
            ev = json.loads(linha)
        except json.JSONDecodeError:
            continue
        if str(ev.get("em", "")) >= desde:
            chave = f"{ev.get('caso')}:{ev.get('evento')}"
            contagem[chave] = contagem.get(chave, 0) + 1
    return ", ".join(f"{k}={v}" for k, v in sorted(contagem.items())) or "sem mudanças"


def avisar(texto: str) -> None:
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    print(f"[aviso] {texto}")
    if not (token and chat):
        return
    dados = urllib.parse.urlencode({"chat_id": chat, "text": texto[:3500]}).encode()
    try:
        urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", dados, timeout=20).read()
    except OSError as e:  # aviso não derruba o ciclo
        print(f"[aviso] Telegram falhou: {e}")


def _so_receber(log: Path) -> str:
    if not os.environ.get("ACERVO_DIR"):
        return "ACERVO_DIR ausente: nada a receber"
    _rodar([PY, "-u", str(AQUI / "receber_entrada.py")], log)
    return "receptor rodou"


def _conferir_clone(log: Path) -> None:
    """O clone dedicado tem de estar limpo e no branch de dados."""
    if _git_saida("rev-parse", "--abbrev-ref", "HEAD").strip() != BRANCH:
        raise CicloAbortado(f"o clone não está no branch {BRANCH}")
    if _git_saida("status", "--porcelain").strip():
        raise CicloAbortado("o clone tem mudança local não commitada — conferir à mão")
    _rodar(["git", "pull", "--ff-only"], log)


def _coletar(log: Path) -> None:
    acervo = os.environ.get("ACERVO_DIR")
    _rodar([PY, "-u", str(AQUI / "coletar_processos.py"), "--todos"] + (["--baixar"] if acervo else []), log)
    if acervo:
        _rodar([PY, "-u", str(AQUI / "receber_entrada.py")], log)


def _guardas(log: Path) -> None:
    """CPF e segredo barram o commit — nada sai do clone se algo for achado."""
    if _rodar([PY, "-u", str(RAIZ / "scripts" / "checar-dado-pessoal-em-dado.py")], log, checar=False) != 0:
        raise CicloAbortado("guarda de CPF barrou — nada commitado (ver log)")
    segredos = achar_segredo(sorted(DADOS.glob("*.json*")))
    if segredos:
        raise CicloAbortado(f"padrão de segredo em {segredos} — nada commitado")


def _commitar(inicio: str, sem_push: bool, log: Path) -> str:
    resumo = resumo_mudancas(inicio)
    _rodar(["git", "add", "--", str(DADOS)], log)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as msg:
        msg.write(f"dados(processos): ciclo de {inicio[:10]}\n\n{resumo}\n")
    try:
        _rodar(["git", "commit", "-F", msg.name], log)
    finally:
        os.unlink(msg.name)
    if not sem_push:
        _rodar(["git", "push", "origin", f"HEAD:refs/heads/{BRANCH}"], log)
    return resumo


def ciclo(sem_push: bool, so_receber: bool, log: Path) -> str:
    if so_receber:
        return _so_receber(log)
    _conferir_clone(log)
    inicio = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    _coletar(log)
    _guardas(log)
    if not _git_saida("status", "--porcelain", "--", str(DADOS)).strip():
        return "sem mudanças no catálogo"
    return _commitar(inicio, sem_push, log)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sem-push", action="store_true", help="commita no clone, não empurra")
    ap.add_argument("--so-receber", action="store_true", help="só o receptor (tarefa de hora em hora)")
    args = ap.parse_args(argv)
    if os.environ.get("CI"):
        print("Recusado: coleta não roda na CI (COLETA-ETICA.md).")
        return 2
    pasta_log = Path(os.environ.get("PROCESSOS_LOG_DIR") or RAIZ / ".logs-processos")
    pasta_log.mkdir(parents=True, exist_ok=True)
    log = pasta_log / f"ciclo-{dt.date.today().isoformat()}.log"
    try:
        resumo = ciclo(args.sem_push, args.so_receber, log)
    except CicloAbortado as e:
        avisar(f"Catálogo de processos: ciclo ABORTADO — {e}. Log: {log}")
        return 1
    if not args.so_receber:
        avisar(f"Catálogo de processos: {resumo}" + ("" if args.sem_push else f" (branch {BRANCH} empurrado)"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
