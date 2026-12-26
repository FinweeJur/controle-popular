"""coletar-sisre-reunioes.py — reuniões públicas dos conselhos do SISEMA (Portal Ecosistemas).

Fonte: Portal Ecosistemas -> Transparência -> Sistema de Reuniões (SISRE):
  página: https://ecosistemas.meioambiente.mg.gov.br/sisre-ui/conselhos-transparencia?conselho=<slug>
  API:    https://ecosistemas.meioambiente.mg.gov.br/sisre-api/api/publico/conselho/<id>/reunioes
  anexo:  https://ecosistemas.meioambiente.mg.gov.br/sisre-api/api/publico/arquivo/<id_arquivo_reuniao>/download

Cobre os cinco conselhos que a página publica: CBHs (1), UCs (2), CA/IEF (3),
CERH (4) e COPAM (5). A listagem aceita `per_page=9999` (é o que a própria UI
usa); o detalhe de cada reunião é a única forma pública de obter os anexos.

## Coleta ética (consultado em 25/12/2026)

- User-Agent honesto: `finweejur/github artur colito`.
- `robots.txt` do host responde 404 (sem Disallow); a consulta é pública, sem
  login, CAPTCHA ou área autenticada. A página não tem termos de uso adicionais.
- Pausa de 2 s entre requisições ao mesmo host, com retomada por cache local
  (`scripts/.cache/sisre-reunioes/`, ignorado pelo git). O servidor limita a
  30 req/min (`X-RateLimit-*`); `Retry-After` e o reset são respeitados. 503 ou
  429 persistente param a coleta.
- PRIVACIDADE: a API pública de listagem devolve `cpf` e `usuario` do servidor
  que cadastrou a reunião. Este coletor NUNCA grava esses campos: projeta a
  resposta por lista branca antes de guardar no cache ou na saída.
- A saída é um catálogo de referência (metadados + links diretos para a página,
  a API e cada anexo); os arquivos não são baixados nem copiados.

Saída: `apps/web/data/ambiental/sisre-reunioes.json`.

Rodar:
  python scripts/coletar-sisre-reunioes.py
  python scripts/coletar-sisre-reunioes.py --conselho copam --limite 5   # amostra
  python scripts/coletar-sisre-reunioes.py --sem-rede                     # só cache
  python scripts/coletar-sisre-reunioes.py --renovar                      # refaz listas
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import unicodedata
from datetime import datetime
from email.utils import parsedate_to_datetime
from pathlib import Path

import requests

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

UA = "finweejur/github artur colito"
BASE = "https://ecosistemas.meioambiente.mg.gov.br"
API = f"{BASE}/sisre-api/api/publico"
PAGINA = f"{BASE}/sisre-ui/conselhos-transparencia"
PAUSA = 2.0
TIMEOUT = 60

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "apps" / "web" / "data" / "ambiental" / "sisre-reunioes.json"
CACHE = Path(__file__).resolve().parent / ".cache" / "sisre-reunioes"
PREFIXO = "[coletar-sisre-reunioes]"

# Ordem oficial da página (campo `ordem` do bundle /sisre-ui/).
CONSELHOS = [
    {"id": 1, "slug": "cbhs", "sigla": "CBHs", "nome": "Comitês de Bacias Hidrográficas", "orgao": "Igam", "ordem": 1},
    {"id": 3, "slug": "caief", "sigla": "CA/IEF", "nome": "Conselho de Administração do Instituto Estadual de Florestas", "orgao": "IEF", "ordem": 2},
    {"id": 5, "slug": "copam", "sigla": "COPAM", "nome": "Conselho Estadual de Política Ambiental", "orgao": "Semad", "ordem": 3},
    {"id": 4, "slug": "cerh", "sigla": "CERH", "nome": "Conselho Estadual de Recursos Hídricos", "orgao": "Semad", "ordem": 4},
    {"id": 2, "slug": "ucs", "sigla": "UCs", "nome": "Conselhos Gestores das Unidades de Conservação Estaduais", "orgao": "IEF", "ordem": 5},
]
POR_SLUG = {c["slug"]: c for c in CONSELHOS}
POR_ID = {c["id"]: c for c in CONSELHOS}

# Rótulos de `id_tipo_campo` do bundle público /sisre-ui (módulo 3878/9678).
TIPOS_DOCUMENTO = {
    1: {1: "Convocação/Pauta", 2: "Documento(s) inerente(s) à pauta", 3: "Deliberação(ões)", 4: "Ata Aprovada"},
    2: {5: "Convoca\u00e7\u00e3o e Pauta", 6: "Documento(s) inerente(s) \u00e0 pauta", 7: "Mo\u00e7\u00e3o(\u00f5es)", 8: "Ata aprovada", 9: "Lista de Presen\u00e7a", 10: "Apresenta\u00e7\u00e3o(\u00f5es) e material(is) complementar(es)"},
    3: {11: "Convoca\u00e7\u00e3o", 12: "Pauta", 13: "Documento(s) inerente(s) \u00e0 pauta", 14: "Relato(s) de vista", 15: "Mo\u00e7\u00e3o(\u00f5es)", 16: "Parecer(es) alterado(s)", 17: "Decis\u00e3o", 18: "Ata aprovada", 19: "Frequ\u00eancia", 20: "Apresenta\u00e7\u00e3o(\u00f5es) e material(is) complementar(es)"},
    4: {21: "Convoca\u00e7\u00e3o", 22: "Pauta", 23: "Documento(s) inerente(s) \u00e0 pauta", 24: "Relato(s) de vista", 25: "Mo\u00e7\u00e3o(\u00f5es)", 26: "Parecer(es) alterado(s)", 27: "Decis\u00e3o", 28: "Ata aprovada", 29: "Frequ\u00eancia", 30: "Apresenta\u00e7\u00e3o(\u00f5es) e material(is) complementar(es)"},
    5: {31: "Convoca\u00e7\u00e3o", 32: "Pauta", 33: "Documento(s) inerente(s) \u00e0 pauta", 34: "Relato(s) de vista", 35: "Mo\u00e7\u00e3o(\u00f5es)", 36: "Parecer(es) alterado(s)", 37: "Decis\u00e3o", 38: "Ata aprovada", 39: "Frequ\u00eancia", 40: "Apresenta\u00e7\u00e3o(\u00f5es) e material(is) complementar(es)"},
}

CAMPOS_PROIBIDOS = ("cpf", "usuario", "data_insercao", "created_at", "updated_at", "deleted_at")

# Rótulos fixos por conselho para o campo `tags` (português literal).
TAGS_CONSELHO = {
    1: ("recursos hídricos", "bacia hidrográfica"),
    2: ("unidade de conservação", "biodiversidade"),
    3: ("floresta",),
    4: ("recursos hídricos",),
    5: ("licenciamento ambiental",),
}
# Regras de tema (termo normalizado -> rótulo) aplicadas a título, sobre e unidades.
REGRAS_TEMA = (
    ("recursos hidricos", "recursos hídricos"),
    ("bacia hidrografica", "recursos hídricos"),
    ("outorga", "recursos hídricos"),
    ("cobranca", "recursos hídricos"),
    ("minerari", "mineração"),
    ("mineracao", "mineração"),
    ("biodiversidade", "biodiversidade"),
    ("unidade de conservacao", "unidade de conservação"),
    ("parque", "unidade de conservação"),
    ("reserva", "unidade de conservação"),
    ("conservacao", "unidade de conservação"),
    ("saneamento", "saneamento"),
    ("esgoto", "saneamento"),
    ("residuo", "resíduos"),
    ("clima", "clima"),
    ("agrossilvipastoril", "agropecuária"),
    ("agropecuaria", "agropecuária"),
    ("industria", "indústria"),
    ("energia", "energia"),
    ("infraestrutura", "infraestrutura"),
    ("floresta", "floresta"),
)
# Tipo de documento (normalizado) -> tag curta.
REGRAS_TAG_DOC = (
    ("ata", "ata"),
    ("pauta", "pauta"),
    ("delibera", "deliberação"),
    ("decisao", "decisão"),
    ("convoc", "convocação"),
    ("parecer", "parecer"),
    ("mocao", "moção"),
    ("frequencia", "frequência"),
    ("presenca", "frequência"),
    ("relato", "relato de vista"),
    ("apresenta", "apresentação"),
)
_RE_CPF = re.compile(r"(?<!\d)(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})(?!\d)")


class ColetaParada(RuntimeError):
    """Erro que interrompe a coleta (429/503 ou resposta inválida)."""


def log(msg: str) -> None:
    print(f"{PREFIXO} {msg}", flush=True)


def _cpf_valido(digitos: str) -> bool:
    if len(digitos) != 11 or len(set(digitos)) == 1:
        return False
    def dv(ate: int) -> int:
        soma = sum(int(digitos[i]) * (ate + 1 - i) for i in range(ate))
        resto = (soma * 10) % 11
        return 0 if resto == 10 else resto
    return dv(9) == int(digitos[9]) and dv(10) == int(digitos[10])


def cpfs_validos(texto: str) -> list[str]:
    """CPFs com dígitos verificadores válidos encontrados no texto (mod-11)."""
    achados = []
    for m in _RE_CPF.finditer(texto):
        bruto = m.group(0)
        digitos = re.sub(r"\D", "", bruto)
        if _cpf_valido(digitos):
            achados.append(bruto)
    return achados


def _caminho_filho(caminho: str, chave: str) -> str:
    return f"{caminho}.{chave}" if caminho else chave


def _exigir_chave_permitida(chave: str, caminho: str) -> None:
    if chave.lower() in CAMPOS_PROIBIDOS:
        raise ValueError(f"campo proibido {_caminho_filho(caminho, chave)} na saída")


def _verificar_chave(chave: str, valor, caminho: str) -> None:
    _exigir_chave_permitida(chave, caminho)
    _sem_campos_proibidos(valor, _caminho_filho(caminho, chave))


def _verificar_dict(obj: dict, caminho: str) -> None:
    for chave, valor in obj.items():
        _verificar_chave(chave, valor, caminho)


def _verificar_lista(obj: list, caminho: str) -> None:
    for i, valor in enumerate(obj):
        _sem_campos_proibidos(valor, f"{caminho}[{i}]")


def _sem_campos_proibidos(obj, caminho: str = "") -> None:
    if isinstance(obj, dict):
        _verificar_dict(obj, caminho)
    elif isinstance(obj, list):
        _verificar_lista(obj, caminho)


def _limpar_unidade(u) -> dict | None:
    if not isinstance(u, dict):
        return None
    return {"id_estrut_org": u.get("id_estrut_org"), "descricao": u.get("descricao"), "sigla": u.get("sigla")}


def _limpar_municipio(m) -> dict | None:
    if not isinstance(m, dict):
        return None
    return {
        "id_municipio": m.get("id_municipio"),
        "municipio": m.get("municipio"),
        "cod_ibge": m.get("cod_ibge"),
        "localidade": m.get("localidade"),
        "tipo_localidade": m.get("tipo_localidade"),
    }


def limpar_lista(m: dict) -> dict:
    """Só o necessário para indexar a lista — sem CPF/usuário nem campos de auditoria."""
    return {
        "id_reuniao": m.get("id_reuniao"),
        "titulo": m.get("titulo"),
        "data": m.get("data"),
        "data_postagem": m.get("data_postagem"),
        "status": m.get("status"),
    }


def _valido(x) -> bool:
    return bool(x)


def _limpar_lista(itens, limpador) -> list[dict]:
    return [x for x in (limpador(i) for i in itens or []) if _valido(x)]


def _documento_de_arquivo(a, tipos: dict) -> dict | None:
    if not isinstance(a, dict) or a.get("id_arquivo_reuniao") is None:
        return None
    id_arq = a.get("id_arquivo_reuniao")
    tipo_id = a.get("id_tipo_campo")
    return {
        "id_arquivo_reuniao": id_arq,
        "id_tipo_campo": tipo_id,
        "tipo": tipos.get(tipo_id, f"Tipo {tipo_id}") if tipo_id is not None else None,
        "nome": a.get("nome"),
        "extensao": a.get("extensao"),
        "descricao": a.get("descricao"),
        "id_municipio": a.get("id_municipio"),
        "municipio": _limpar_municipio(a.get("municipio")),
        "url": f"{API}/arquivo/{id_arq}/download",
    }


def limpar_detalhe(d: dict) -> dict:
    """Projeta o detalhe público por lista branca e anexa os links de fonte."""
    cid = int(d["id_conselho"])
    rid = int(d["id_reuniao"])
    conselho = POR_ID.get(cid)
    if conselho is None:
        raise ValueError(f"id_conselho desconhecido: {cid}")
    return {
        "id_reuniao": rid,
        "id_conselho": cid,
        "conselho": conselho["slug"],
        "titulo": d.get("titulo"),
        "sobre_reuniao": d.get("sobre_reuniao"),
        "data": d.get("data"),
        "data_postagem": d.get("data_postagem"),
        "horario": d.get("horario"),
        "endereco": d.get("endereco"),
        "status": d.get("status"),
        "id_municipio": d.get("id_municipio"),
        "unidades": _limpar_lista(d.get("unidades"), _limpar_unidade),
        "subunidades": _limpar_lista(d.get("subunidades"), _limpar_unidade),
        "municipios": _limpar_lista(d.get("municipios"), _limpar_municipio),
        "documentos": _limpar_lista(d.get("arquivos"),
                                   lambda a: _documento_de_arquivo(a, TIPOS_DOCUMENTO.get(cid, {}))),
        "links": {
            "pagina": f"{PAGINA}?conselho={conselho['slug']}",
            "api_detalhe": f"{API}/conselho/{cid}/reunioes/{rid}",
        },
    }


def _deve_tentar(tentativa: int, repetir_429: bool) -> bool:
    if tentativa == 0:
        return True
    if not repetir_429:
        return False
    return tentativa < 3


class Cliente:
    """GET JSON com UA honesto, pausa por host e respeito ao limite do servidor."""

    def __init__(self, pausa: float = PAUSA):
        self.pausa = pausa
        self.ultimo = 0.0
        self.liberar_em = 0.0
        self.sessao = requests.Session()
        self.sessao.headers.update({"User-Agent": UA, "Accept": "application/json"})

    def _esperar(self) -> None:
        agora = time.monotonic()
        espera = max(self.pausa - (agora - self.ultimo), self.liberar_em - agora)
        if espera > 0:
            time.sleep(espera)

    @staticmethod
    def _espera_limite(r) -> float:
        """Segundos até o limite reabrir (Retry-After ou X-RateLimit-Reset)."""
        retry = (r.headers.get("Retry-After") or "").strip()
        if retry:
            try:
                return max(1.0, float(retry))
            except ValueError:
                pass
        try:
            reset = float(r.headers.get("X-RateLimit-Reset"))
            servidor = parsedate_to_datetime(r.headers.get("Date")).timestamp()
            return max(1.0, reset - servidor)
        except (TypeError, ValueError):
            return 10.0

    def _absorver_limite(self, r, url: str) -> bool:
        """Se o servidor sinalizou limite, agenda a liberação e devolve True."""
        estourou = r.status_code == 429 or (r.headers.get("X-RateLimit-Remaining") or "").strip() == "0"
        if not estourou:
            return False
        espera = self._espera_limite(r) + 0.5
        self.liberar_em = max(self.liberar_em, time.monotonic() + espera)
        if r.status_code == 429:
            log(f"limite do servidor em {url}: aguardando {espera:.1f}s")
        return True

    @staticmethod
    def _erro_servidor(r, url: str) -> str | None:
        if r.status_code == 503:
            raise ColetaParada(f"HTTP 503 em {url} — coleta parada; tente mais tarde")
        if r.status_code in (500, 502, 504):
            return f"HTTP {r.status_code} em {url}"
        return None

    @staticmethod
    def _exigir_json(r, url: str) -> None:
        tipo = (r.headers.get("Content-Type") or "").lower()
        if "json" not in tipo:
            raise ColetaParada(f"resposta não-JSON em {url}: {r.headers.get('Content-Type')!r}")

    @staticmethod
    def _exigir_estrutura(dados, url: str) -> None:
        if not isinstance(dados, (dict, list)):
            raise ColetaParada(f"JSON inesperado em {url}: {type(dados).__name__}")

    def _resposta(self, r, url: str):
        """Valida uma resposta e devolve (dados, erro, repetir_429)."""
        repetir = self._absorver_limite(r, url)
        if repetir and r.status_code == 429:
            return None, f"HTTP 429 em {url}", True
        erro = self._erro_servidor(r, url)
        if erro:
            return None, erro, False
        r.raise_for_status()
        self._exigir_json(r, url)
        dados = r.json()
        self._exigir_estrutura(dados, url)
        return dados, None, False

    def _tentativa(self, url: str):
        self._esperar()
        self.ultimo = time.monotonic()  # espaça INÍCIOS de requisição em >= pausa
        try:
            with self.sessao.get(url, timeout=TIMEOUT) as r:
                return self._resposta(r, url)
        except requests.HTTPError as e:
            codigo = e.response.status_code if e.response is not None else "?"
            raise ColetaParada(f"HTTP {codigo} em {url}") from e
        except (requests.RequestException, ValueError) as e:
            return None, e, False

    def obter_json(self, url: str):
        ultimo_erro = None
        for tentativa in range(4):
            dados, erro, repetir_429 = self._tentativa(url)
            if erro is None:
                return dados
            ultimo_erro = erro
            if _deve_tentar(tentativa, repetir_429):
                continue
            raise ColetaParada(f"falha ao buscar {url}: {erro}")
        raise ColetaParada(f"falha ao buscar {url}: {ultimo_erro}")


def _gravar_json_atomico(caminho: Path, dados) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    tmp = caminho.with_suffix(caminho.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(dados, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(tmp, caminho)


def _gravar_saida(caminho: Path, saida: dict) -> None:
    """JSON compacto do catálogo: meta em 1 linha e 1 reunião por linha (diff por registro)."""
    caminho.parent.mkdir(parents=True, exist_ok=True)
    tmp = caminho.with_suffix(caminho.suffix + ".tmp")
    def compacto(v):
        return json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write('{"meta":' + compacto(saida["meta"]) + ',"reunioes":[\n')
        f.write(",\n".join(compacto(r) for r in saida["reunioes"]))
        f.write("\n]}\n")
    os.replace(tmp, caminho)


def _ler_json(caminho: Path):
    with open(caminho, encoding="utf-8") as f:
        return json.load(f)


def caminho_lista(cid: int) -> Path:
    return CACHE / f"lista-{cid}.json"


def caminho_detalhe(cid: int, rid: int) -> Path:
    return CACHE / "detalhes" / f"{cid}-{rid}.json"


def _validar_tamanho_lista(linhas: list[dict], total, slug: str) -> None:
    if total is not None and len(linhas) != total:
        raise ColetaParada(f"conselho {slug}: API declara total={total}, mas veio {len(linhas)}; não gravar lista incompleta")


def _validar_ids_lista(linhas: list[dict], slug: str) -> None:
    ids = [x["id_reuniao"] for x in linhas]
    if any(i is None for i in ids):
        raise ColetaParada(f"conselho {slug}: reunião sem id_reuniao na lista")
    if len(set(ids)) != len(ids):
        raise ColetaParada(f"conselho {slug}: id_reuniao duplicado na lista")


def _validar_lista(linhas: list[dict], meta: dict, slug: str) -> None:
    _validar_tamanho_lista(linhas, meta.get("total"), slug)
    _validar_ids_lista(linhas, slug)


def _validar_resposta_lista(dados, url: str) -> tuple[list, dict]:
    if not isinstance(dados, dict):
        raise ColetaParada(f"lista inválida em {url}")
    linhas = dados.get("data")
    meta = dados.get("meta")
    if not isinstance(linhas, list):
        raise ColetaParada(f"lista inválida em {url}")
    if not isinstance(meta, dict):
        raise ColetaParada(f"lista inválida em {url}")
    return linhas, meta


def buscar_lista(cliente: Cliente | None, conselho: dict, renovar: bool = False, sem_rede: bool = False) -> list[dict]:
    caminho = caminho_lista(conselho["id"])
    if caminho.exists():
        if not renovar:
            return _ler_json(caminho).get("data", [])
    if sem_rede:
        raise ColetaParada(f"lista do conselho {conselho['slug']} ausente no cache (--sem-rede)")
    url = f"{API}/conselho/{conselho['id']}/reunioes?page=1&per_page=9999&ordenacao_data=desc"
    dados = cliente.obter_json(url)
    linhas_brutas, meta = _validar_resposta_lista(dados, url)
    linhas = [limpar_lista(x) for x in linhas_brutas if isinstance(x, dict)]
    _validar_lista(linhas, meta, conselho["slug"])
    registro = {"id_conselho": conselho["id"], "obtido_em": datetime.now().isoformat(timespec="seconds"),
                "meta": meta, "data": linhas}
    _gravar_json_atomico(caminho, registro)
    return linhas


def _detalhe_pertence(bruto, conselho: dict, rid: int) -> bool:
    if not isinstance(bruto, dict):
        return False
    if bruto.get("id_reuniao") != rid:
        return False
    return int(bruto.get("id_conselho") or 0) == conselho["id"]


def _coletar_um_detalhe(cliente: Cliente | None, conselho: dict, rid: int, sem_rede: bool) -> None:
    if sem_rede:
        raise ColetaParada(f"detalhe {conselho['slug']}/{rid} ausente no cache (--sem-rede)")
    url = f"{API}/conselho/{conselho['id']}/reunioes/{rid}"
    bruto = cliente.obter_json(url)
    if not _detalhe_pertence(bruto, conselho, rid):
        raise ColetaParada(f"detalhe fora do esperado em {url}")
    _gravar_json_atomico(caminho_detalhe(conselho["id"], rid), limpar_detalhe(bruto))


def _deve_logar(i: int, total: int) -> bool:
    if i == 1:
        return True
    if i == total:
        return True
    return i % 25 == 0


def coletar_detalhes(cliente: Cliente | None, conselho: dict, linhas: list[dict], opcoes) -> int:
    limite = getattr(opcoes, "limite", None)
    sem_rede = getattr(opcoes, "sem_rede", False)
    pendentes = [x for x in linhas if not caminho_detalhe(conselho["id"], x["id_reuniao"]).exists()]
    if limite is not None:
        pendentes = pendentes[:limite]
    for i, linha in enumerate(pendentes, start=1):
        rid = linha["id_reuniao"]
        _coletar_um_detalhe(cliente, conselho, rid, sem_rede)
        if _deve_logar(i, len(pendentes)):
            log(f"{conselho['slug']}: {i}/{len(pendentes)} detalhes coletados (último id={rid})")
    return len(pendentes)


def _sem_acento(texto: str) -> str:
    """Minúsculas sem acento - a mesma chave de comparação das tags."""
    base = unicodedata.normalize("NFD", texto or "")
    return "".join(c for c in base if unicodedata.category(c) != "Mn").lower()


def _tag_documento(tipo: str | None) -> str | None:
    normalizado = _sem_acento(tipo or "")
    for termo, rotulo in REGRAS_TAG_DOC:
        if termo in normalizado:
            return rotulo
    return None


def _texto_da_reuniao(r: dict) -> str:
    unidades = [*(r.get("unidades") or []), *(r.get("subunidades") or [])]
    return _sem_acento(" ".join([
        r.get("titulo") or "",
        r.get("sobre_reuniao") or "",
        *(u.get("descricao") or "" for u in unidades),
    ]))


def _tem_ordinaria(texto: str) -> bool:
    if "ordinari" in texto:
        return True
    return bool(re.search(r"\bro\b", texto))


def _tags_modalidade(texto: str) -> list[str]:
    tags = []
    if "extraordinari" in texto:
        tags.append("reunião extraordinária")
    if _tem_ordinaria(texto):
        tags.append("reunião ordinária")
    if "virtual" in texto:
        tags.append("reunião virtual")
    return tags


def _tags_tema(texto: str) -> list[str]:
    return [rotulo for termo, rotulo in REGRAS_TEMA if termo in texto]


def _tags_documentos(documentos: list[dict]) -> list[str]:
    tags = []
    for doc in documentos:
        rotulo = _tag_documento(doc.get("tipo"))
        if rotulo:
            tags.append(rotulo)
    return tags


def _tags_da_reuniao(r: dict, conselho: dict) -> list[str]:
    """Tags determinísticas: conselho, tipo de reunião, temas e tipos de documento."""
    texto = _texto_da_reuniao(r)
    tags = [conselho["sigla"], *TAGS_CONSELHO.get(conselho["id"], ())]
    tags.extend(_tags_modalidade(texto))
    tags.extend(_tags_tema(texto))
    tags.extend(_tags_documentos(r.get("documentos") or []))
    return list(dict.fromkeys(tags))[:12]


def _data_br(iso: str | None) -> str:
    if not iso or len(iso) < 10:
        return iso or "data não informada"
    return f"{iso[8:10]}/{iso[5:7]}/{iso[:4]}"


def _orgaos_do_resumo(r: dict) -> list[str]:
    unidades = [*(r.get("unidades") or []), *(r.get("subunidades") or [])]
    return [u.get("descricao") for u in unidades if u.get("descricao")]


def _municipios_do_resumo(r: dict) -> list[str]:
    return [m.get("municipio") for m in r.get("municipios") or [] if m.get("municipio")]


def _parte_documentos(documentos: list[dict]) -> str:
    if not documentos:
        return "sem documentos anexados"
    tipos = list(dict.fromkeys(d.get("tipo") for d in documentos if d.get("tipo")))
    detalhe = f": {', '.join(tipos[:3])}" if tipos else ""
    return f"{len(documentos)} documento(s){detalhe}"


def _trecho_sobre(r: dict) -> str | None:
    sobre = " ".join(str(r.get("sobre_reuniao") or "").split())
    if not sobre:
        return None
    titulo = _sem_acento(str(r.get("titulo") or ""))
    if _sem_acento(sobre) in titulo:
        return None
    recorte = sobre[:140]
    if len(sobre) > 140:
        recorte += "..."
    return "Sobre: " + recorte


def _resumir_reuniao(r: dict, conselho: dict) -> str:
    """Resumo em português direto, derivado só dos campos da reunião."""
    partes = [f"{r.get('titulo') or 'Reunião'} ({_data_br(r.get('data'))})",
              f"Conselho: {conselho['nome']} ({conselho['sigla']})"]
    orgaos = _orgaos_do_resumo(r)
    if orgaos:
        partes.append("Órgão: " + " / ".join(dict.fromkeys(orgaos[:2])))
    municipios = _municipios_do_resumo(r)
    if municipios:
        partes.append("Município: " + ", ".join(dict.fromkeys(municipios)))
    partes.append(_parte_documentos(r.get("documentos") or []))
    sobre = _trecho_sobre(r)
    if sobre:
        partes.append(sobre)
    return ". ".join(partes) + "."


def _enriquecer_reuniao(r: dict, conselho: dict) -> dict:
    enriquecida = dict(r)
    enriquecida["resumo"] = _resumir_reuniao(r, conselho)
    enriquecida["tags"] = _tags_da_reuniao(r, conselho)
    return enriquecida


def _enriquecer_reunioes(reunioes: list[dict]) -> list[dict]:
    enriquecidas = []
    for r in reunioes:
        conselho = POR_ID.get(r.get("id_conselho"))
        if conselho is None:
            raise ValueError(f"id_conselho desconhecido: {r.get('id_conselho')}")
        enriquecidas.append(_enriquecer_reuniao(r, conselho))
    return enriquecidas


def _contar_por_conselho(ordenadas: list[dict]) -> dict:
    totais = {}
    for r in ordenadas:
        cid = r.get("id_conselho")
        item = totais.setdefault(cid, {"total": 0, "total_documentos": 0})
        item["total"] += 1
        item["total_documentos"] += len(r.get("documentos") or [])
    return totais


def _meta_dos_conselhos(conselhos_meta: list[dict], totais: dict) -> list[dict]:
    meta_conselhos = []
    for c in sorted(conselhos_meta, key=lambda x: x["ordem"]):
        contagem = totais.get(c["id"], {"total": 0, "total_documentos": 0})
        meta_conselhos.append({**c, **contagem})
    return meta_conselhos


def montar_saida(conselhos_meta: list[dict], reunioes: list[dict], coletado_em: str) -> dict:
    enriquecidas = _enriquecer_reunioes(reunioes)
    ordenadas = sorted(enriquecidas, key=lambda r: (r.get("data") or "", r.get("id_reuniao") or 0), reverse=True)
    totais = _contar_por_conselho(ordenadas)
    meta = {
        "fonte": "Portal Ecosistemas — Transparência — Sistema de Reuniões (SISRE)",
        "orgaos": "SISEMA (Semad, Igam e Ief)",
        "url_pagina": PAGINA,
        "url_api": API,
        "coletado_em": coletado_em,
        "robots_txt": "ausente (HTTP 404 em 25/12/2026)",
        "coleta": "Consulta pública sem login; User-Agent finweejur/github artur colito; pausa >=2 s entre requisições; "
                  "respeita X-RateLimit/Retry-After (limite 30/min); "
                  "sem baixar anexos; campos pessoais/de auditoria descartados na origem.",
        "campos_descartados": list(CAMPOS_PROIBIDOS),
        "total_reunioes": len(ordenadas),
        "total_documentos": sum(len(r.get("documentos") or []) for r in ordenadas),
        "conselhos": _meta_dos_conselhos(conselhos_meta, totais),
        "nota_links": "O portal não tem deep link por reunião: `links.pagina` abre a listagem do conselho "
                      "(?conselho=<slug>) e `links.api_detalhe` é o registro oficial da reunião na API pública.",
    }
    return {"meta": meta, "reunioes": ordenadas}


def _validar_campos_reuniao(r: dict) -> None:
    if not r.get("data"):
        raise ValueError(f"reunião sem data: {r.get('id_reuniao')}")
    if not r.get("titulo"):
        raise ValueError(f"reunião sem título: {r.get('id_reuniao')}")


def _validar_resumo_tags(r: dict) -> None:
    if not r.get("resumo"):
        raise ValueError(f"reunião sem resumo: {r.get('id_reuniao')}")
    if not isinstance(r.get("tags"), list):
        raise ValueError(f"reunião sem tags: {r.get('id_reuniao')}")
    if not r.get("tags"):
        raise ValueError(f"reunião sem tags: {r.get('id_reuniao')}")


def _validar_documentos(r: dict) -> None:
    for d in r.get("documentos") or []:
        if not d.get("url"):
            raise ValueError(f"documento sem url na reunião {r.get('id_reuniao')}")
        if not d.get("nome"):
            raise ValueError(f"documento sem nome na reunião {r.get('id_reuniao')}")


def _validar_reuniao(r: dict) -> None:
    _validar_campos_reuniao(r)
    _validar_resumo_tags(r)
    _validar_documentos(r)


def _validar_reunioes(reunioes: list[dict]) -> None:
    ids = [(r["id_conselho"], r["id_reuniao"]) for r in reunioes]
    if len(ids) != len(set(ids)):
        raise ValueError("id_reuniao duplicado na saída")
    for r in reunioes:
        _validar_reuniao(r)


def validar_saida(saida: dict) -> None:
    _sem_campos_proibidos(saida)
    achados = cpfs_validos(json.dumps(saida, ensure_ascii=False))
    if achados:
        raise ValueError(f"CPF válido encontrado na saída: {achados[:3]}")
    _validar_reunioes(saida["reunioes"])


def _configurar_cache(args) -> None:
    cache_override = getattr(args, "cache", None)
    if cache_override:
        global CACHE
        CACHE = Path(cache_override)


def _selecionar_conselhos(args) -> list[dict]:
    if not args.conselho:
        return CONSELHOS
    selecionados = []
    for nome in args.conselho:
        c = POR_SLUG.get(nome.lower())
        if not c:
            raise SystemExit(f"conselho desconhecido: {nome!r} (use: {', '.join(POR_SLUG)})")
        selecionados.append(c)
    return selecionados


def _reunioes_do_conselho(cliente, c: dict, args) -> tuple[dict, list[dict]]:
    linhas = buscar_lista(cliente, c, renovar=args.renovar, sem_rede=args.sem_rede)
    if linhas:
        coletar_detalhes(cliente, c, linhas, args)
    if args.limite is not None and args.limite < len(linhas):
        linhas = linhas[:args.limite]
    faltam = [x["id_reuniao"] for x in linhas if not caminho_detalhe(c["id"], x["id_reuniao"]).exists()]
    if faltam:
        raise ColetaParada(f"conselho {c['slug']}: {len(faltam)} detalhe(s) faltando (ex.: {faltam[:3]})")
    reunioes = [_ler_json(caminho_detalhe(c["id"], x["id_reuniao"])) for x in linhas]
    meta = {**c, "url_pagina": f"{PAGINA}?conselho={c['slug']}", "url_api_lista": f"{API}/conselho/{c['id']}/reunioes"}
    log(f"{c['slug']}: {len(linhas)} reunião(ões) prontas")
    return meta, reunioes


def executar(args) -> dict:
    _configurar_cache(args)
    selecionados = _selecionar_conselhos(args)
    cliente = None if args.sem_rede else Cliente(pausa=args.pausa)
    reunioes, conselhos_meta = [], []
    for c in CONSELHOS:
        if c not in selecionados:
            continue
        meta, do_conselho = _reunioes_do_conselho(cliente, c, args)
        conselhos_meta.append(meta)
        reunioes.extend(do_conselho)
    coletado_em = datetime.now().astimezone().date().isoformat()
    saida = montar_saida(conselhos_meta, reunioes, coletado_em)
    validar_saida(saida)
    if not args.nao_gravar:
        _gravar_saida(SAIDA, saida)
    return saida


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--conselho", action="append", help="slug do conselho (cbhs, caief, copam, cerh, ucs); repetível")
    p.add_argument("--limite", type=int, default=None, help="processa só as N primeiras reuniões de cada conselho (amostra)")
    p.add_argument("--renovar", action="store_true", help="refaz a listagem (não rebaixa detalhes já em cache)")
    p.add_argument("--sem-rede", action="store_true", help="monta a saída só com o cache local")
    p.add_argument("--nao-gravar", action="store_true", help="valida tudo, mas não grava a saída")
    p.add_argument("--pausa", type=float, default=PAUSA, help="segundos entre requisições (mínimo ético: 1; padrão 2,0; o servidor limita a 30/min)")
    p.add_argument("--cache", default=None, help="diretório de cache alternativo (testes)")
    args = p.parse_args(argv)
    if args.pausa < 1.0:
        p.error("--pausa não pode ser menor que 1 s (regra de coleta ética)")
    try:
        saida = executar(args)
    except (ColetaParada, ValueError) as e:
        log(f"ABORT: {e}")
        return 1
    meta = saida["meta"]
    log(f"fim: {meta['total_reunioes']} reuniões, {meta['total_documentos']} documentos referenciados"
        + ("" if args.nao_gravar else f" -> {SAIDA.relative_to(RAIZ)}"))
    for c in meta["conselhos"]:
        log(f"  {c['sigla']}: {c['total']} reuniões, {c['total_documentos']} documentos")
    return 0


if __name__ == "__main__":
    sys.exit(main())
