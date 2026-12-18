"""Fonte `ufmg_plataforma`: a Plataforma Brumadinho UFMG (`plataforma.projetobrumadinho.ufmg.br`).

═══ POR QUE UMA SEGUNDA FONTE DA UFMG ═══

Medido em 17/12/2026: a UFMG publica os processos de Brumadinho em DOIS
sites, com listas diferentes. O Drupal (`integra-dos-processos`, adaptador
`ufmg_drupal`) tem 47; a Plataforma (`/proceedings`) tem 41. Oito só estão
na Plataforma (Chamadas 06, 12, 16, 20, 23, 43, 54, 55) e os 14 de
cumprimento do acordo só estão no Drupal. União: 55.

═══ O QUE SE LÊ (SÓ METADADO) ═══

  1. `GET /api/docs/process` — JSON com os 41 processos (`id` = número CNJ,
     `name`, `updated_at`, `deleted_at`). É o que a própria tela
     `/proceedings` pede ao abrir.
  2. `GET /solr/platform/select?...facet.field=process_number&rows=0` —
     contagem de documentos indexados por processo. `rows=0`: nenhum
     documento, nenhum resumo, nenhum autor vem na resposta — só números.
     É a mesma consulta (com facetas) que a tela `/search` faz ao abrir.
  3. HEAD de `/api/static/proceedings/full/<cnj>.pdf` (o botão "download"
     da tela) — tamanho e data, só para processos que o Drupal NÃO tem.

Nada de resumo (`summary_pt`), autor (`authors`) ou texto: o §3 de
`docs/historico/fontes/FONTES-BRUMADINHO-UFMG.md` explica o risco de dado
pessoal nos 7 mil documentos, e ele continua valendo.

═══ SUSPENSOS ═══

Os 5 processos principais estão com "exibição suspensa" no Drupal, mas os
documentos deles seguem abertos e buscáveis na Plataforma (~6,3 mil). A
regra do catálogo é nossa e vale mesmo assim: número que QUALQUER fonte
marca como suspenso fica sem arquivo, sem contagem e sem HEAD
(`coletar_processos.mesclar`). Quem chama passa `suspensos` para este
adaptador não tocar nem o PDF deles.

═══ ROBOTS ═══

`/robots.txt` da Plataforma devolve o HTML da SPA (HTTP 200, `text/html`):
não há regra declarada. O `ClienteEducado` lê isso como "sem regras" e
segue com UA honesto e 2 s de pausa — decisão registrada aqui.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cnj  # noqa: E402
from catalogo import Arquivo, Processo  # noqa: E402

BASE_PADRAO = "https://plataforma.projetobrumadinho.ufmg.br"
_PREFIXO = re.compile(r"^\s*Autos do Processo n\.?\s*[ºo°]?\s*[\d.\-]+\s*", re.IGNORECASE)


def _limpar(texto: str) -> str:
    return " ".join(unicodedata.normalize("NFC", texto or "").split())


def rotulo_de(nome: str) -> str:
    """'Autos do Processo n.º 5036446-07.2020.8.13.0024 Chamada 06' → 'Chamada 06'."""
    nome = _limpar(nome)
    return _PREFIXO.sub("", nome).strip() or nome


def grupo_de(rotulo: str) -> str:
    r = rotulo.lower()
    if r.startswith("chamada"):
        return "anexos"
    if r.startswith(("tutela", "ação civil", "acao civil", "anexo de pesquisas")):
        return "principais"
    return "outros"


def ler_processos(dados: list, base: str) -> tuple[list[Processo], list[str]]:
    processos: list[Processo] = []
    avisos: list[str] = []
    for item in dados:
        if not isinstance(item, dict) or item.get("deleted_at"):
            continue
        bruto = str(item.get("id") or "")
        try:
            numero = cnj.formatar(bruto)
        except ValueError:
            avisos.append(f"plataforma: id não é número CNJ: {bruto!r}")
            continue
        if not cnj.valido(numero):
            avisos.append(f"plataforma: dígito verificador inválido: {numero}")
            continue
        rotulo = rotulo_de(str(item.get("name") or ""))
        processos.append(Processo(
            numero=numero,
            rotulo=rotulo,
            grupo=grupo_de(rotulo),
            status="disponivel",
            pagina_url=f"{base}/proceedings",
            tribunal=cnj.tribunal(numero),
            fontes=["ufmg_plataforma"],
        ))
    return processos, avisos


def ler_contagem(solr: dict) -> dict[str, int]:
    """Facet `process_number` do Solr → {numero: documentos}."""
    plano = (solr.get("facet_counts", {}).get("facet_fields", {}).get("process_number")) or []
    contagem: dict[str, int] = {}
    for i in range(0, len(plano) - 1, 2):
        try:
            contagem[cnj.formatar(str(plano[i]))] = int(plano[i + 1])
        except (ValueError, TypeError):
            continue
    return contagem


def url_contagem(base: str) -> str:
    q = urllib.parse.urlencode({
        "q": "*:*", "rows": "0", "wt": "json", "facet": "on",
        "facet.field": "process_number", "facet.limit": "1000", "facet.mincount": "1",
    })
    return f"{base}/solr/platform/select?{q}"


def coletar(
    fonte: dict,
    cliente,
    com_tamanho: bool = True,
    log=print,
    suspensos: set[str] = frozenset(),
    ja_com_arquivos: set[str] = frozenset(),
) -> tuple[list[Processo], list[str]]:
    base = (fonte.get("url") or BASE_PADRAO).rstrip("/").removesuffix("/proceedings")
    resp = cliente.get_html(f"{base}/api/docs/process")
    if resp.status != 200:
        raise RuntimeError(f"lista de processos da Plataforma respondeu HTTP {resp.status}")
    processos, avisos = ler_processos(json.loads(resp.texto), base)

    sol = cliente.get_html(url_contagem(base))
    contagem = ler_contagem(json.loads(sol.texto)) if sol.status == 200 else {}
    if sol.status != 200:
        avisos.append(f"plataforma: contagem do Solr respondeu HTTP {sol.status}")

    for p in processos:
        if p.numero in suspensos:
            continue  # nem contagem, nem PDF, nem HEAD
        p.documentos_plataforma = contagem.get(p.numero, 0)
        if p.numero in ja_com_arquivos:
            continue  # o Drupal já dá os autos fatiados; não duplicar o download
        a = Arquivo(rotulo="Íntegra (Plataforma UFMG)", url=f"{base}/api/static/proceedings/full/{p.numero}.pdf")
        if com_tamanho:
            h = cliente.head(a.url)
            if h.status == 200:
                tam = h.cabecalhos.get("Content-Length") or h.cabecalhos.get("content-length")
                a.bytes = int(tam) if tam and tam.isdigit() else None
                a.modificado_fonte = h.cabecalhos.get("Last-Modified") or h.cabecalhos.get("last-modified")
                a.etag = h.cabecalhos.get("ETag") or h.cabecalhos.get("etag")
            else:
                avisos.append(f"{p.numero}: HEAD {h.status} no PDF da Plataforma")
                continue
        p.arquivos = [a]
    log(f"  plataforma: {len(processos)} processos, {sum(contagem.values())} documentos indexados")
    return processos, avisos
