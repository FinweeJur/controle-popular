"""Vigia do site real — sonda o domínio que o cidadão usa, não só o Worker.

POR QUE EXISTE: em 15/12/2026 o `web-img-b1fb5b` no Guara saiu de serviço
(`stopped`, `evicted_storage`) e o `www.controlepopular.com.br` respondeu 503
por ~26 h sem nenhum alerta. O `canario-limites.yml` olha cotas do Cloudflare
e o Worker `workers.dev`; o `canario-cp-web.yml` olhava uma revisão do Azure
que foi desligada em 01/12/2026. Nenhum dos dois olha o domínio principal.

O QUE ELE MEDE (a cada 15 min, cron do `.github/workflows/vigia-site.yml`):
  - https://www.controlepopular.com.br/        (crítico: HTTP 200 e HTML real)
  - https://www.controlepopular.com.br/api/saude (crítico: HTTP 200 e ok=true)
  - serviço `web-img-b1fb5b` no Guara via CLI  (crítico: servindo)
  - apex .com.br -> 301/308 para o www         (aviso)
  - Worker workers.dev/betim                   (aviso)
  - https://www.controlepopular.tech/          (aviso; home-pc pode estar off)

O STATUS DO GUARA MENTE (medido em 18/12/2026): depois de `services start`,
`services info` seguiu devolvendo `status=stopped` com `health=healthy` e o pod
`Running 1/1`. Por isso a sonda confirma pelo `services metrics` (`pods.ready`)
antes de gritar; só é crítico quando não há pod pronto.

AUTO-START: quando www e/ou /api/saude caem E o Guara não tem pod pronto, o
script dispara `services start` (uma tentativa a cada 30 min). É recuperação,
não deploy: não builda imagem nem gasta cota de build. `VIGIA_AUTO_START=0`
desliga.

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
AUTO_START_COOLDOWN_MIN = 30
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


def _cli_guara(argumentos: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["npx", "--yes", "@guaracloud/cli@0.3.9", *argumentos],
        capture_output=True,
        text=True,
        timeout=120,
        env={**os.environ, "NO_COLOR": "1"},
    )


def _pods_guara() -> tuple[int, int] | None:
    """(pods prontos, total) pelo `metrics`; None quando não deu para medir."""
    try:
        r = _cli_guara([
            "services", "metrics",
            "-p", "meu-projeto-f177",
            "-s", "web-img-b1fb5b",
            "--json", "--no-history",
        ])
        if r.returncode != 0:
            return None
        pods = (json.loads(r.stdout).get("current") or {}).get("pods") or {}
        return int(pods.get("ready") or 0), int(pods.get("total") or 0)
    except Exception:
        return None


def _guara_indisponivel(detalhe: str) -> dict[str, Any]:
    return _resultado(GUARA, False, detalhe)


def _info_guara() -> tuple[dict[str, Any] | None, str | None]:
    """Lê `services info`. Devolve (data, erro) — erro curto quando falha."""
    try:
        r = _cli_guara([
            "services", "info",
            "-p", "meu-projeto-f177",
            "-s", "web-img-b1fb5b",
            "--json",
        ])
    except Exception as e:
        return None, f"{type(e).__name__}: {e}"
    if r.returncode != 0:
        erro = (r.stderr or r.stdout or "").strip()[:140]
        return None, f"cli saiu {r.returncode}: {erro}"
    try:
        return json.loads(r.stdout).get("data", {}), None
    except ValueError:
        return None, "resposta do CLI não é JSON"


def _pods_texto(pods: tuple[int, int] | None) -> str:
    return f" · pods {pods[0]}/{pods[1]}" if pods is not None else ""


def checar_guara() -> dict[str, Any]:
    """Estado do serviço no Guara. Sem chave, marca 'indisponivel' (não finge ok)."""
    if not os.environ.get("GUARA_API_KEY"):
        return _guara_indisponivel("GUARA_API_KEY ausente")
    data, erro = _info_guara()
    if data is None:
        return _guara_indisponivel(erro or "services info falhou")
    status = data.get("status")
    health = data.get("health_status")
    if status == "running":
        return _resultado(GUARA, True, f"status=running · health={health}")
    # `status` da API pode ficar defasado em `stopped` mesmo com o pod novo
    # servindo (medido 18/12/2026). Confirma pelo pod real antes de acusar.
    pods = _pods_guara()
    if pods and pods[0] >= 1:
        return _resultado(
            GUARA,
            True,
            f"status={status} (API defasada) · pods {pods[0]}/{pods[1]} prontos · health={health}",
        )
    return _resultado(GUARA, False, f"status={status} · health={health}{_pods_texto(pods)}")


def _tentar_start_guara() -> tuple[bool, str]:
    """Dispara `services start`. Devolve (ok, detalhe curto)."""
    try:
        r = _cli_guara([
            "services", "start",
            "-p", "meu-projeto-f177",
            "-s", "web-img-b1fb5b",
            "-y",
        ])
    except Exception as e:
        return False, f"{type(e).__name__}: {e}"
    if r.returncode != 0:
        erro = (r.stderr or r.stdout or "").strip()[:140]
        return False, erro or f"cli saiu {r.returncode}"
    return True, "start disparado"


def _pode_auto_start(anterior: dict[str, Any]) -> bool:
    if os.environ.get("VIGIA_AUTO_START", "1").lower() in ("0", "false", "nao", "não"):
        return False
    ultima = anterior.get("ultima_tentativa_start")
    if not ultima:
        return True
    try:
        desde = datetime.fromisoformat(ultima)
    except (TypeError, ValueError):
        return True
    return (agora() - desde).total_seconds() >= AUTO_START_COOLDOWN_MIN * 60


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


def _novo_estado(
    resultados: list[dict[str, Any]],
    ultimo_aviso: str | None,
    ultima_tentativa_start: str | None = None,
) -> dict[str, Any]:
    return {
        "down": any(r["criticidade"] == "critico" and not r["ok"] for r in resultados),
        "criticos": [r["nome"] for r in resultados if r["criticidade"] == "critico" and not r["ok"]],
        "avisos": [r["nome"] for r in resultados if r["criticidade"] != "critico" and not r["ok"]],
        "ultimo_aviso": ultimo_aviso,
        "ultima_medicao": agora().isoformat(),
        "ultima_tentativa_start": ultima_tentativa_start,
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


def _site_fora(resultados: list[dict[str, Any]]) -> bool:
    return any(
        r["criticidade"] == "critico" and not r["ok"] and r["nome"] != GUARA.nome
        for r in resultados
    )


def _auto_start_se_preciso(
    resultados: list[dict[str, Any]],
    guara: dict[str, Any],
    anterior: dict[str, Any],
) -> bool:
    """Site fora + sem pod pronto = tenta subir (recuperação, não deploy)."""
    if not _site_fora(resultados):
        return False
    if guara["ok"] or not _pode_auto_start(anterior):
        return False
    _, detalhe = _tentar_start_guara()
    guara["detalhe"] += f" · auto-start: {detalhe}"
    print(f"[vigia-site] auto-start do Guara: {detalhe}", file=sys.stderr)
    return True


def _processar_alerta(
    resultados: list[dict[str, Any]],
    anterior: dict[str, Any],
    resumo: bool,
) -> tuple[bool, str | None]:
    """Envia o alerta. Devolve (entrega falhou, ultimo_aviso para o estado)."""
    tinha_mensagem, entregue = _executar_alerta(resultados, anterior, resumo)
    down = any(r["criticidade"] == "critico" and not r["ok"] for r in resultados)
    ultimo_aviso = anterior.get("ultimo_aviso")
    if tinha_mensagem and entregue:
        ultimo_aviso = agora().isoformat() if down else None
    return tinha_mensagem and not entregue, ultimo_aviso if down else None


def main() -> int:
    _configurar_saida()
    resumo = "--resumo" in sys.argv[1:]
    resultados = [sonda(p) for p in PROBES]
    guara = checar_guara()
    resultados.append(guara)
    anterior = ler_estado()

    tentou_start = _auto_start_se_preciso(resultados, guara, anterior)
    print(formatar_linhas(resultados))

    falhou_entrega, ultimo_aviso = _processar_alerta(resultados, anterior, resumo)
    ultima_tentativa = (
        agora().isoformat() if tentou_start else anterior.get("ultima_tentativa_start")
    )
    salvar_estado(_novo_estado(resultados, ultimo_aviso, ultima_tentativa))
    if falhou_entrega:
        print(
            "\n[vigia-site] alerta NÃO entregue (Telegram ausente ou falhou) — "
            "saindo 1 para o e-mail de falha do GitHub ser o último recurso.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
