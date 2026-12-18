"""Fonte `ufmg_drupal`: a página "Íntegra dos Processos" do Projeto Brumadinho UFMG.

Medido em 17/12/2026 (HTML real salvo como fixture, com o único nome de
pessoa física trocado por um fictício):

  · Índice `/integra-dos-processos`: dentro de `<article>`, um `<h3>` por
    grupo ("Processos principais", "Anexos", "Cumprimento do Acordo") e um
    `<p>` por processo: "Autos do Processo n.º <a href=/processos/slug>NÚMERO</a>
    - <strong>Rótulo</strong>". Processo suspenso não tem `<a>` e traz
    "(Exibição suspensa temporariamente)". 47 processos: 5 + 28 + 14; os 5
    principais suspensos.
  · Subpágina `/processos/<slug>`: um `<a type="application/pdf">` por fatia,
    "NÚMERO - p. 1-100.pdf" (às vezes um PDF sem intervalo), servido de
    `/sites/default/files/AAAA-MM/`.
  · `robots.txt` é o padrão do Drupal 8 e permite `/processos/` e
    `/sites/default/files/`. HTTPS responde (em 13/08/2026 recusava).

Nada aqui abre PDF: tamanho e data vêm do HEAD.
"""
from __future__ import annotations

import re
import sys
import unicodedata
import urllib.parse
from pathlib import Path

from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cnj  # noqa: E402
from catalogo import Arquivo, Processo  # noqa: E402

_RE_PAGINAS = re.compile(r"p\.\s*(\d+)\s*-\s*(\d+)", re.I)


def _texto(no) -> str:
    bruto = no.get_text(" ", strip=True) if hasattr(no, "get_text") else str(no)
    return " ".join(unicodedata.normalize("NFC", bruto).replace("\xa0", " ").split())


def _grupo(titulo: str) -> str:
    t = titulo.lower()
    if "principa" in t:
        return "principais"
    if "anexo" in t:
        return "anexos"
    if "cumprimento" in t:
        return "cumprimento"
    return "outros"


def ler_indice(html: str, base_url: str) -> tuple[list[Processo], list[str]]:
    """Processos do índice, na ordem da página, e avisos (número que não fecha o DV)."""
    sopa = BeautifulSoup(html, "html.parser")
    artigo = sopa.find("article") or sopa
    grupo = "outros"
    processos: list[Processo] = []
    avisos: list[str] = []
    for no in artigo.find_all(["h2", "h3", "h4", "p"]):
        if no.name in ("h3", "h4"):
            grupo = _grupo(_texto(no))
            continue
        if no.name != "p":
            continue
        texto = _texto(no)
        if "autos do processo" not in texto.lower():
            continue
        numeros = cnj.extrair(texto)
        if not numeros:
            avisos.append(f"parágrafo sem número CNJ: {texto[:80]!r}")
            continue
        numero = numeros[0]
        if not cnj.valido(numero):
            avisos.append(f"número com dígito verificador inválido na fonte: {numero}")
            continue
        destaque = [_texto(s) for s in no.find_all(["strong", "b"])]
        rotulo = " ".join(t for t in destaque if t).strip()
        if not rotulo:
            rotulo = texto.rsplit(" - ", 1)[-1].strip()
        link = no.find("a", href=True)
        suspenso = "suspensa" in texto.lower()
        processos.append(Processo(
            numero=numero,
            rotulo=rotulo,
            grupo=grupo,
            status="suspenso" if suspenso or link is None else "disponivel",
            pagina_url=urllib.parse.urljoin(base_url, link["href"]) if link and not suspenso else None,
            tribunal=cnj.tribunal(numero),
        ))
    return processos, avisos


def ler_subpagina(html: str, pagina_url: str) -> list[Arquivo]:
    sopa = BeautifulSoup(html, "html.parser")
    artigo = sopa.find("article") or sopa
    arquivos: list[Arquivo] = []
    vistos: set[str] = set()
    for a in artigo.find_all("a", href=True):
        href = a["href"]
        if not (href.lower().split("?")[0].endswith(".pdf") or a.get("type") == "application/pdf"):
            continue
        url = urllib.parse.urljoin(pagina_url, href)
        if url in vistos:
            continue
        vistos.add(url)
        rotulo = _texto(a) or urllib.parse.unquote(url.rsplit("/", 1)[-1])
        m = _RE_PAGINAS.search(rotulo)
        arquivos.append(Arquivo(
            rotulo=rotulo,
            url=url,
            pagina_inicial=int(m.group(1)) if m else None,
            pagina_final=int(m.group(2)) if m else None,
        ))
    return arquivos


def coletar(fonte: dict, cliente, com_tamanho: bool = True, log=print) -> tuple[list[Processo], list[str]]:
    """Lê o índice, cada subpágina disponível e (opcional) o HEAD de cada PDF."""
    resp = cliente.get_html(fonte["url"])
    if resp.status != 200:
        raise RuntimeError(f"índice respondeu HTTP {resp.status}: {fonte['url']}")
    processos, avisos = ler_indice(resp.texto, resp.url_final)
    log(f"  índice: {len(processos)} processos ({sum(p.status == 'suspenso' for p in processos)} suspensos)")
    for i, p in enumerate(processos, 1):
        if p.status != "disponivel" or not p.pagina_url:
            continue
        sub = cliente.get_html(p.pagina_url)
        if sub.status != 200:
            avisos.append(f"{p.numero}: subpágina respondeu HTTP {sub.status}")
            continue
        p.arquivos = ler_subpagina(sub.texto, sub.url_final)
        if com_tamanho:
            for a in p.arquivos:
                h = cliente.head(a.url)
                if h.status == 200:
                    tam = h.cabecalhos.get("Content-Length") or h.cabecalhos.get("content-length")
                    a.bytes = int(tam) if tam and tam.isdigit() else None
                    a.modificado_fonte = h.cabecalhos.get("Last-Modified") or h.cabecalhos.get("last-modified")
                    a.etag = h.cabecalhos.get("ETag") or h.cabecalhos.get("etag")
                else:
                    avisos.append(f"{p.numero}: HEAD {h.status} em {a.url}")
        log(f"  [{i}/{len(processos)}] {p.numero}: {len(p.arquivos)} arquivo(s)")
    return processos, avisos
