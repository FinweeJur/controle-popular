"""Modelo do catálogo público de processos, regra de nome omitido e cálculo de mudanças.

═══ O QUE É PÚBLICO E O QUE NÃO É ═══

O catálogo publica METADADO com link para a fonte oficial: número CNJ,
rótulo, grupo, intervalo de páginas, tamanho, data em que foi visto, data em
que mudou. Nunca o PDF (o site da UFMG declara "Todos Direitos Reservados";
o acervo de PDFs é privado, no disco do home-pc) e nunca resultado do
DataJud (Termo de Uso, cláusulas 3.8/3.9: a movimentação é consultada ao
vivo pela rota `/api/datajud`, nada gravado).

═══ NOME DE PESSOA FÍSICA ═══

A fonte pode titular um processo com o nome de uma pessoa (ex.: execução
individual de atingida). Republicar esse nome num repositório público não
acrescenta nada ao controle social e expõe a pessoa: o rótulo vira
"Execução individual (nome omitido)" e o link para a subpágina (cujo slug
também traz o nome) sai — ficam só os links dos PDFs, que trazem apenas o
número CNJ. Nome de organização fica. A decisão é por heurística E por lista
explícita em `casos.json` (`omitir_nome`); qualquer uma das duas basta.

═══ ITEM SUSPENSO ═══

"Exibição suspensa temporariamente" é decisão de quem publica. O catálogo
mostra que o processo existe e que está suspenso na fonte, e o coletor NUNCA
baixa arquivo dele. Se voltar a ser exibido, vira `reexibido` e fica com
`aguardando_revisao: true` até alguém liberar em `casos.json`
(`revisados_reexibidos`).
"""
from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from pathlib import Path

GRUPOS_ORDEM = ("principais", "anexos", "cumprimento", "outros")
ROTULO_NOME_OMITIDO = "Execução individual (nome omitido)"

# Marcadores INEQUÍVOCOS de pessoa jurídica ou ente público: se aparecem no
# rótulo, ele não é tratado como nome de pessoa física. A lista é estreita de
# propósito — errar para o lado de omitir o nome de uma empresa custa menos
# que publicar o de uma pessoa (por isso "Vale" NÃO está aqui: há gente com
# "do Vale" no nome; a empresa aparece como "S.A."/"S/A").
_ORGANIZACAO = re.compile(
    r"\b(ASSOCIA\w*|INSTITUT\w*|FUNDA[ÇC][ÃA]O|MINIST[ÉE]RIO|MUNIC[ÍI]PIO|ESTADO|"
    r"UNI[ÃA]O|DEFENSORIA|LTDA|EIRELI|COOPERATIVA|SINDICATO|CONS[ÓO]RCIO|"
    r"AUTARQUIA|PREFEITURA|"
    # ⟲ 17/12/2026: órgão judicial e instrumento do acordo também não são
    # pessoa. Sem isto, "Cumprimento de sentença — 4ª Vara Federal de BH" e
    # "Execução do TTAC — …" (rótulos escritos à mão na lista curada do Rio
    # Doce) viravam "nome omitido" — rótulo errado na tela, publicado.
    r"VARA|JU[ÍI]ZO|COMARCA|TRIBUNAL|TTAC|TAC|ACORDO|EIXO|CL[ÁA]USULA|ANEXO)\b"
    r"|\bS\.\s?A\.?(?!\w)|\bS/A\b",
    re.I,
)
# "EXECUÇÃO <NOME>", "CUMPRIMENTO DE SENTENÇA <NOME>" etc.
_ACAO_INDIVIDUAL = re.compile(
    r"^\s*(EXECU[ÇC][ÃA]O|CUMPRIMENTO(\s+DE\s+SENTEN[ÇC]A)?|LIQUIDA[ÇC][ÃA]O)\s+(?P<resto>.+)$",
    re.I,
)


def nomeia_pessoa_fisica(rotulo: str) -> bool:
    m = _ACAO_INDIVIDUAL.match(rotulo or "")
    if not m:
        return False
    resto = m.group("resto")
    if _ORGANIZACAO.search(resto):
        return False
    palavras = [p for p in re.split(r"\s+", resto.strip()) if p]
    # Duas ou mais palavras alfabéticas = nome próprio provável.
    return sum(1 for p in palavras if re.fullmatch(r"[^\W\d_]+", p)) >= 2


@dataclass
class Arquivo:
    rotulo: str
    url: str
    pagina_inicial: int | None = None
    pagina_final: int | None = None
    bytes: int | None = None
    modificado_fonte: str | None = None  # cabeçalho Last-Modified, se houver
    etag: str | None = None

    def assinatura(self) -> tuple:
        """O que conta como 'mudou' para um arquivo."""
        return (self.url, self.bytes, self.modificado_fonte, self.etag)


@dataclass
class Processo:
    numero: str
    rotulo: str
    grupo: str
    status: str  # disponivel | suspenso | catalogado
    pagina_url: str | None = None
    arquivos: list[Arquivo] = field(default_factory=list)
    tribunal: str | None = None
    nome_omitido: bool = False
    aguardando_revisao: bool = False
    citacao: str | None = None
    visto_em: str | None = None
    mudou_em: str | None = None
    # Documentos indexados na Plataforma UFMG (contagem do Solr, nunca o
    # conteúdo). None = processo fora da Plataforma OU suspenso numa fonte.
    documentos_plataforma: int | None = None
    # Tipos de fonte em que o número aparece (`ufmg_drupal`, `ufmg_plataforma`…).
    fontes: list[str] = field(default_factory=list)

    @staticmethod
    def de_dict(d: dict) -> "Processo":
        arqs = [Arquivo(**a) for a in d.get("arquivos", [])]
        campos = {k: v for k, v in d.items() if k != "arquivos" and k in Processo.__dataclass_fields__}
        return Processo(arquivos=arqs, **campos)


def aplicar_privacidade(p: Processo, omitir_explicito: set[str]) -> Processo:
    if p.numero in omitir_explicito or nomeia_pessoa_fisica(p.rotulo):
        p.rotulo = ROTULO_NOME_OMITIDO
        p.pagina_url = None
        p.nome_omitido = True
    return p


# ── mudanças ─────────────────────────────────────────────────────────────


def calcular_mudancas(
    anteriores: dict[str, Processo],
    atuais: dict[str, Processo],
    agora: str,
    caso: str,
    revisados_reexibidos: set[str] = frozenset(),
) -> list[dict]:
    """Compara o catálogo anterior com o atual, marca `mudou_em`/`visto_em`
    nos atuais e devolve os eventos. Rodar duas vezes sobre a mesma fonte
    devolve lista vazia na segunda."""
    eventos: list[dict] = []

    def evento(tipo: str, numero: str, detalhe: str = "") -> None:
        eventos.append({"em": agora, "caso": caso, "evento": tipo, "numero": numero, "detalhe": detalhe})

    for numero, atual in atuais.items():
        atual.visto_em = agora
        antes = anteriores.get(numero)
        if antes is None:
            atual.mudou_em = agora
            evento("novo", numero, atual.rotulo)
            continue
        atual.mudou_em = antes.mudou_em
        atual.aguardando_revisao = antes.aguardando_revisao
        if antes.status == "suspenso" and atual.status == "disponivel":
            atual.mudou_em = agora
            atual.aguardando_revisao = numero not in revisados_reexibidos
            evento("reexibido", numero, "voltou a ser exibido na fonte; download só após revisão")
            continue
        if antes.status != "suspenso" and atual.status == "suspenso":
            atual.mudou_em = agora
            evento("suspenso", numero, "exibição suspensa na fonte")
            continue
        if numero in revisados_reexibidos:
            atual.aguardando_revisao = False
        # 1ª medição da contagem (None → n) não é mudança da fonte, é do coletor.
        docs_mudou = antes.documentos_plataforma is not None and antes.documentos_plataforma != atual.documentos_plataforma
        a_antes = {a.url: a.assinatura() for a in antes.arquivos}
        a_agora = {a.url: a.assinatura() for a in atual.arquivos}
        if a_antes != a_agora or antes.rotulo != atual.rotulo or docs_mudou:
            atual.mudou_em = agora
            novos = sorted(set(a_agora) - set(a_antes))
            sairam = sorted(set(a_antes) - set(a_agora))
            alterados = sorted(u for u in set(a_agora) & set(a_antes) if a_agora[u] != a_antes[u])
            partes = []
            if novos:
                partes.append(f"{len(novos)} arquivo(s) novo(s)")
            if sairam:
                partes.append(f"{len(sairam)} arquivo(s) retirado(s)")
            if alterados:
                partes.append(f"{len(alterados)} arquivo(s) alterado(s)")
            if antes.rotulo != atual.rotulo:
                partes.append("rótulo mudou")
            if docs_mudou:
                partes.append(f"documentos na Plataforma: {antes.documentos_plataforma} → {atual.documentos_plataforma}")
            evento("alterado", numero, "; ".join(partes))

    for numero in anteriores.keys() - atuais.keys():
        evento("removido", numero, "não aparece mais na fonte")
    return eventos


# ── leitura e escrita ────────────────────────────────────────────────────


def ler_catalogo(caminho: Path) -> dict[str, Processo]:
    if not caminho.exists():
        return {}
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    return {p["numero"]: Processo.de_dict(p) for p in dados.get("processos", [])}


def cobertura(processos: list[Processo]) -> dict:
    por_grupo = {g: 0 for g in GRUPOS_ORDEM}
    for p in processos:
        por_grupo[p.grupo] = por_grupo.get(p.grupo, 0) + 1
    arquivos = [a for p in processos for a in p.arquivos]
    return {
        "processos": len(processos),
        "por_grupo": {g: n for g, n in por_grupo.items() if n},
        "suspensos": sum(1 for p in processos if p.status == "suspenso"),
        "com_arquivos": sum(1 for p in processos if p.arquivos),
        "arquivos": len(arquivos),
        "bytes": sum(a.bytes or 0 for a in arquivos),
        "arquivos_sem_tamanho": sum(1 for a in arquivos if a.bytes is None),
        "documentos_plataforma": sum(p.documentos_plataforma or 0 for p in processos),
    }


def gravar_catalogo(caminho: Path, caso: dict, processos: list[Processo], verificado_em: str) -> None:
    ordem = {g: i for i, g in enumerate(GRUPOS_ORDEM)}
    processos = sorted(processos, key=lambda p: (ordem.get(p.grupo, 99), p.numero))
    dados = {
        "caso": caso["id"],
        "nome": caso["nome"],
        "fontes": [
            {k: f[k] for k in ("tipo", "url", "nome", "medido_em", "licenca_nota") if k in f}
            for f in caso["fontes"]
        ],
        "verificado_em": verificado_em,
        "cobertura": cobertura(processos),
        "processos": [asdict(p) for p in processos],
    }
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def anexar_mudancas(caminho: Path, eventos: list[dict]) -> None:
    if not eventos:
        return
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with caminho.open("a", encoding="utf-8") as f:
        for e in eventos:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
