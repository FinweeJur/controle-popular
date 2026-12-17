"""Vigia do site real — sonda o domínio que o cidadão usa, não só o Worker.

POR QUE EXISTE: em 15/12/2026 o `web-img-b1fb5b` no Guara saiu de serviço
(`stopped`, `evicted_storage`) e o `www.controlepopular.com.br` respondeu 503
por ~26 h sem nenhum alerta. O `canario-limites.yml` olha cotas do Cloudflare
e o Worker `workers.dev`; o `canario-cp-web.yml` olhava uma revisão do Azure
que foi desligada em 01/12/2026. Nenhum dos dois olha o domínio principal.

O QUE ELE MEDE (a cada 15 min, cron do `.github/workflows/vigia-site.yml`):
  - https://www.controlepopular.com.br/        (crítico: HTTP 200 e HTML real)
  - https://www.controlepopular.com.br/api/saude (crítico: HTTP 200 e ok=true)
  - serviço `web-img-b1fb5b` no Guara via CLI  (crítico: status running)
  - apex .com.br -> 301/308 para o www         (aviso)
  - Worker workers.dev/betim                   (aviso)
  - https://www.controlepopular.tech/          (aviso; home-pc pode estar off)

ALERTA: Telegram na TRANSIÇÃO (caiu / voltou) e de hora em hora enquanto
continuar crítico. Avisos não paginam: o home-pc está desligado de propósito
por enquanto e uma mensagem a cada 15 min ensinaria a ignorar o bot.

Estado entre execuções vive no cache do Actions (`.vigia-site-state.json`).
Sem cache (primeira execução) e tudo ok: não manda nada. Com `--resumo` manda
o estado atual mesmo verde (útil no workflow_dispatch manual).

Se o Telegram falhar/estiver ausente, o job sai 1 para o e-mail de falha do
GitHub ser o último recurso (mesma política do canario_limites.py).
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

UA = "finweejur/github artur colito"
TIMEOUT = 30
ALERTA_REPETIR_MIN = 60
ESTADO = Path(".vigia-site-state.json")


@dataclass(frozen=True)
class Sonda:
    nome: str
    url: str
    criticidade: str = "aviso"
    esperados: tuple[int, ...] = (200,)
    minimo: int = 0
    seguir_redirect: bool = True


PROBES = [
    Sonda("www", "https://www.controlepopular.com.br/", "critico", (200,), 5000),
    Sonda("saude", "https://www.controlepopular.com.br/api/saude", "critico", (200,), 1),
    Sonda("apex", "https://controlepopular.com.br/", "aviso", (301, 308, 302, 307), 0, False),
    Sonda("worker", "https://controlepopular.finweejur.workers.dev/betim", "aviso", (200,), 500),
    Sonda("tech", "https://www.controlepopular.tech/", "aviso", (200,), 500),
]


def agora() -> datetime:
    return datetime.now(timezone.utc)


GUARA = Sonda("guara", "web-img-b1fb5b", "critico")


def _resultado(p: Sonda, ok: bool, detalhe: str) -> dict[str, Any]:
    return {"nome": p.nome, "url": p.url, "criticidade": p.criticidade, "ok": ok, "detalhe": detalhe}


def _corpo_ok(p: Sonda, r: requests.Response) -> tuple[bool, str]:
    if r.status_code not in p.esperados or len(r.content) < p.minimo:
        return False, ""
    if p.nome == "apex":
        return _apex_ok(r)
    if p.nome == "saude":
        return _saude_ok(r)
    return True, ""


def _apex_ok(r: requests.Response) -> tuple[bool, str]:
    loc = r.headers.get("Location", "")
    if "www.controlepopular.com.br" in loc:
        return True, ""
    return False, f"Location inesperado: {loc[:80]}"


def _saude_ok(r: requests.Response) -> tuple[bool, str]:
    try:
        corpo = r.json()
    except ValueError:
        return False, "resposta nao e JSON"
    if corpo.get("ok") is not True:
        return False, f"ok={corpo.get('ok')!r}"
    return True, ""


def sonda(p: Sonda) -> dict[str, Any]:
    try:
        r = requests.get(
            p.url,
            headers={"User-Agent": UA},
            timeout=TIMEOUT,
            allow_redirects=p.seguir_redirect,
        )
    except Exception as e:  # rede, DNS, timeout
        return _resultado(p, False, f"{type(e).__name__}: {e}")
    ok, extra = _corpo_ok(p, r)
    detalhe = f"HTTP {r.status_code} · {len(r.content)} bytes"
    if extra:
        detalhe += f" · {extra}"
    return _resultado(p, ok, detalhe)


def _cli_guara() -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [
            "npx", "--yes", "@guaracloud/cli@0.3.9",
            "services", "info",
            "-p", "meu-projeto-f177",
            "-s", "web-img-b1fb5b",
            "--json",
        ],
        capture_output=True,
        text=True,
        timeout=120,
        env={**os.environ, "NO_COLOR": "1"},
    )


def _guara_indisponivel(detalhe: str) -> dict[str, Any]:
    return _resultado(GUARA, False, detalhe)


def checar_guara() -> dict[str, Any]:
    """Estado do serviço no Guara. Sem chave, marca 'indisponivel' (não finge ok)."""
    if not os.environ.get("GUARA_API_KEY"):
        return _guara_indisponivel("GUARA_API_KEY ausente")
    try:
        r = _cli_guara()
    except Exception as e:
        return _guara_indisponivel(f"{type(e).__name__}: {e}")
    if r.returncode != 0:
        erro = (r.stderr or r.stdout or "").strip()[:140]
        return _guara_indisponivel(f"cli saiu {r.returncode}: {erro}")
    data = json.loads(r.stdout).get("data", {})
    status = data.get("status")
    detalhe = f"status={status} · health={data.get('health_status')}"
    return _resultado(GUARA, status == "running", detalhe)


def enviar_telegram(texto: str) -> bool:
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat = os.environ.get("TELEGRAM_CHAT_ID")
    if not token or not chat:
        print("[vigia-site] Telegram ausente (token/chat)", file=sys.stderr)
        return False
    try:
        r = requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat, "text": texto, "disable_web_page_preview": True},
            timeout=TIMEOUT,
        )
    except Exception as e:
        print(f"[vigia-site] falha ao enviar Telegram: {type(e).__name__}: {e}", file=sys.stderr)
        return False
    if r.status_code != 200:
        print(f"[vigia-site] Telegram HTTP {r.status_code}: {r.text[:200]}", file=sys.stderr)
        return False
    return True


def ler_estado() -> dict[str, Any]:
    if not ESTADO.exists():
        return {}
    try:
        return json.loads(ESTADO.read_text(encoding="utf-8"))
    except Exception:
        return {}


def salvar_estado(estado: dict[str, Any]) -> None:
    ESTADO.write_text(json.dumps(estado, ensure_ascii=False, indent=2), encoding="utf-8")


def formatar_linhas(resultados: list[dict[str, Any]]) -> str:
    linhas = []
    for r in resultados:
        marca = "✅" if r["ok"] else ("🔴" if r["criticidade"] == "critico" else "⚠️")
        linhas.append(f"{marca} {r['nome']}: {r['detalhe']}")
    return "\n".join(linhas)


def _mensagem_queda(down_novo: bool, ultimo_aviso: str | None) -> str | None:
    if down_novo:
        return "🚨 Controle Popular fora do ar (crítico):\n"
    if not ultimo_aviso:
        return "🚨 Controle Popular continua com falha crítica:\n"
    try:
        desde = datetime.fromisoformat(ultimo_aviso)
    except ValueError:
        return "🚨 Controle Popular continua com falha crítica:\n"
    passou = (agora() - desde).total_seconds() >= ALERTA_REPETIR_MIN * 60
    return "🚨 Controle Popular continua com falha crítica:\n" if passou else None


def decidir_mensagem(
    resultados: list[dict[str, Any]],
    anterior: dict[str, Any],
    resumo: bool,
) -> str | None:
    linhas = formatar_linhas(resultados)
    down = any(r["criticidade"] == "critico" and not r["ok"] for r in resultados)
    estava_down = bool(anterior.get("down"))
    if down:
        titulo = _mensagem_queda(not estava_down, anterior.get("ultimo_aviso"))
        return None if titulo is None else titulo + linhas
    if estava_down:
        return "✅ Controle Popular voltou:\n" + linhas
    if resumo:
        return "🟢 Vigia do site — tudo certo:\n" + linhas
    return None


def _novo_estado(resultados: list[dict[str, Any]], ultimo_aviso: str | None) -> dict[str, Any]:
    return {
        "down": any(r["criticidade"] == "critico" and not r["ok"] for r in resultados),
        "criticos": [r["nome"] for r in resultados if r["criticidade"] == "critico" and not r["ok"]],
        "avisos": [r["nome"] for r in resultados if r["criticidade"] != "critico" and not r["ok"]],
        "ultimo_aviso": ultimo_aviso,
        "ultima_medicao": agora().isoformat(),
        "detalhes": {r["nome"]: r["detalhe"] for r in resultados},
    }


def _configurar_saida() -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def _executar_alerta(resultados: list[dict[str, Any]], anterior: dict[str, Any], resumo: bool) -> tuple[bool, bool]:
    """Devolve (havia mensagem, Telegram entregou)."""
    mensagem = decidir_mensagem(resultados, anterior, resumo)
    if mensagem is None:
        return False, True
    return True, enviar_telegram(mensagem)


def main() -> int:
    _configurar_saida()
    resumo = "--resumo" in sys.argv[1:]
    resultados = [sonda(p) for p in PROBES]
    resultados.append(checar_guara())
    print(formatar_linhas(resultados))

    anterior = ler_estado()
    tinha_mensagem, entregue = _executar_alerta(resultados, anterior, resumo)
    down = any(r["criticidade"] == "critico" and not r["ok"] for r in resultados)
    ultimo_aviso = anterior.get("ultimo_aviso")
    if tinha_mensagem and entregue:
        ultimo_aviso = agora().isoformat() if down else None

    salvar_estado(_novo_estado(resultados, ultimo_aviso if down else None))
    if tinha_mensagem and not entregue:
        print(
            "\n[vigia-site] alerta NÃO entregue (Telegram ausente ou falhou) — "
            "saindo 1 para o e-mail de falha do GitHub ser o último recurso.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
