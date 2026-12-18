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
from catalogo import Arquivo, Processo, medir_por_head  # noqa: E402

_RE_PAGINAS = re.compile(r"p\.\s*(\d+)\s*-\s*(\d+)", re.I)


def _texto(no) -> str:
    bruto = no.get_text(" ", strip=True) if hasattr(no, "get_text") else str(no)
    return " ".join(unicodedata.normalize("NFC", bruto).replace("\xa0", " ").split())


# Título da seção na página da UFMG → grupo do catálogo (primeiro que casar).
_GRUPOS = (("principa", "principais"), ("anexo", "anexos"), ("cumprimento", "cumprimento"))


def _grupo(titulo: str) -> str:
    t = titulo.lower()
    return next((grupo for trecho, grupo in _GRUPOS if trecho in t), "outros")


def _rotulo(no, texto: str) -> str:
    destaque = [_texto(s) for s in no.find_all(["strong", "b"])]
    return " ".join(t for t in destaque if t).strip() or texto.rsplit(" - ", 1)[-1].strip()


def _processo_do_paragrafo(no, grupo: str, base_url: str) -> Processo | str | None:
    """Processo do parágrafo; texto de aviso se o número não presta; None se
    o parágrafo não é de processo."""
    texto = _texto(no)
    if "autos do processo" not in texto.lower():
        return None
    numeros = cnj.extrair(texto)
    if not numeros:
        return f"parágrafo sem número CNJ: {texto[:80]!r}"
    numero = numeros[0]
    if not cnj.valido(numero):
        return f"número com dígito verificador inválido na fonte: {numero}"
    link = no.find("a", href=True)
    suspenso = "suspensa" in texto.lower() or link is None
    return Processo(
        numero=numero,
        rotulo=_rotulo(no, texto),
        grupo=grupo,
        status="suspenso" if suspenso else "disponivel",
        pagina_url=None if suspenso else urllib.parse.urljoin(base_url, link["href"]),
        tribunal=cnj.tribunal(numero),
    )


def ler_indice(html: str, base_url: str) -> tuple[list[Processo], list[str]]:
    """Processos do índice, na ordem da página, e avisos (número que não fecha o DV)."""
    sopa = BeautifulSoup(html, "html.parser")
    artigo = sopa.find("article") or sopa
    grupo = "outros"
    processos: list[Processo] = []
    avisos: list[str] = []
    for no in artigo.find_all(["h3", "h4", "p"]):
        if no.name != "p":
            grupo = _grupo(_texto(no))
            continue
        achado = _processo_do_paragrafo(no, grupo, base_url)
        if isinstance(achado, Processo):
            processos.append(achado)
        elif achado:
            avisos.append(achado)
    return processos, avisos


def _eh_link_de_pdf(a) -> bool:
    return a["href"].lower().split("?")[0].endswith(".pdf") or a.get("type") == "application/pdf"


def _arquivo(a, url: str) -> Arquivo:
    """Arquivo com o intervalo de páginas lido do rótulo ("p. 1-100")."""
    rotulo = _texto(a) or urllib.parse.unquote(url.rsplit("/", 1)[-1])
    m = _RE_PAGINAS.search(rotulo)
    inicio, fim = (int(m.group(1)), int(m.group(2))) if m else (None, None)
    return Arquivo(rotulo=rotulo, url=url, pagina_inicial=inicio, pagina_final=fim)


def ler_subpagina(html: str, pagina_url: str) -> list[Arquivo]:
    sopa = BeautifulSoup(html, "html.parser")
    artigo = sopa.find("article") or sopa
    links = [a for a in artigo.find_all("a", href=True) if _eh_link_de_pdf(a)]
    por_url = {}
    for a in links:
        por_url.setdefault(urllib.parse.urljoin(pagina_url, a["href"]), a)  # 1ª ocorrência vence
    return [_arquivo(a, url) for url, a in por_url.items()]


def _ler_arquivos(p: Processo, cliente, com_tamanho: bool) -> list[str]:
    """Arquivos da subpágina do processo (e o HEAD de cada um); devolve avisos."""
    sub = cliente.get_html(p.pagina_url)
    if sub.status != 200:
        return [f"{p.numero}: subpágina respondeu HTTP {sub.status}"]
    p.arquivos = ler_subpagina(sub.texto, sub.url_final)
    if not com_tamanho:
        return []
    status = [(a.url, medir_por_head(cliente, a)) for a in p.arquivos]
    return [f"{p.numero}: HEAD {s} em {url}" for url, s in status if s != 200]


def coletar(fonte: dict, cliente, com_tamanho: bool = True, log=print) -> tuple[list[Processo], list[str]]:
    """Lê o índice, cada subpágina disponível e (opcional) o HEAD de cada PDF."""
    resp = cliente.get_html(fonte["url"])
    if resp.status != 200:
        raise RuntimeError(f"índice respondeu HTTP {resp.status}: {fonte['url']}")
    processos, avisos = ler_indice(resp.texto, resp.url_final)
    log(f"  índice: {len(processos)} processos ({sum(p.status == 'suspenso' for p in processos)} suspensos)")
    disponiveis = [p for p in processos if p.status == "disponivel" and p.pagina_url]
    for i, p in enumerate(disponiveis, 1):
        avisos += _ler_arquivos(p, cliente, com_tamanho)
        log(f"  [{i}/{len(disponiveis)}] {p.numero}: {len(p.arquivos)} arquivo(s)")
    return processos, avisos
