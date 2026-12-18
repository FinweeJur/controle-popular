#!/usr/bin/env python3
"""Importa o acervo academico do Antigravity (CAPES + Brasil/America Latina).

O QUE ESTE SCRIPT FAZ
---------------------
Le os CSVs gerados pela frente Antigravity em
`X:\\DevCoder\\Antigravity\\output` e grava os arquivos compactos que o portal
passa a servir na area de educacao:

- `apps/web/data/academico/panorama.json`       resumo + facetas (pequeno, lido no build)
- `apps/web/data/academico/pos-capes.json.gz`   programas CAPES/Sucupira (4.683 linhas)
- `apps/web/data/academico/catalogo-<cat>.json.gz`
  pesquisa, extensao, grupos e ligas academicas (228.192 linhas no total)

POR QUE COMPACTO E COMPRIMIDO
-----------------------------
O CSV mestre tem ~103 MB e o objeto JSON ingenuo passaria de 160 MB. O portal
ja tem arquivos versionados grandes (jurisprudencia-casos.json), mas o contexto
de build do Docker tem teto de 256 MB. Aqui cada arquivo vira tabela em
colunas com dicionario para valores repetidos (universidade, fonte, area) e e
comprimido com gzip: o mesmo conteudo cai para ~1/10 do tamanho cru e o
navegador nunca recebe o arquivo inteiro — a rota /api/academico filtra e
pagina no servidor (AGENTS 5.1).

REGRAS DE REVISAO APLICADAS (medidas na geracao)
------------------------------------------------
1. Nenhuma linha e apagada: as 228.192 linhas do CSV mestre sao preservadas.
2. `codigo_externo` NAO e chave unica: 40 codigos se repetem entre categorias
   diferentes (o CKAN usa o codigo do arquivo/recurso, nao do projeto). Por
   isso nao ha deduplicacao por codigo.
3. A coluna `status` de EXTENSAO veio desalinhada em parte das linhas (texto
   de descricao no lugar da situacao). O que nao parece situacao valida vira
   "Nao informado na fonte" e a contagem fica em `qualidade`.
4. CPF: varredura mod-11 em todos os campos nao acha CPF de pessoa real; os
   unicos acertos sao codigos de programa CAPES de 11 digitos com sufixo
   institucional (por exemplo, um codigo numerico seguido de P9), que sao
   codigo institucional e nao documento de pessoa. Mesmo assim, o codigo do
   programa e mantido com o sufixo (11001011075P1) para nao virar um token de
   11 digitos solto no JSON (a trava de CPF do repo varre JSON versionado).
5. `NAO_ENCONTRADO` em `email` vira campo vazio; `origem_email` preserva o
   codigo de origem para a tela explicar de onde veio o contato.

Uso:
    python scripts/importar-academico-antigravity.py
    python scripts/importar-academico-antigravity.py --origem <pasta> --destino <pasta>
"""

from __future__ import annotations

import argparse
import csv
import gzip
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

RAIZ = Path(__file__).resolve().parent.parent
ORIGEM_PADRAO = Path(r"X:\DevCoder\Antigravity\output")
DESTINO_PADRAO = RAIZ / "apps" / "web" / "data" / "academico"

CATEGORIAS = {
    "PESQUISA": ("pesquisa", "Pesquisa"),
    "EXTENSAO": ("extensao", "Extensão"),
    "GRUPO_ESTUDO_PESQUISA": ("grupos", "Grupos de estudo e pesquisa"),
    "LIGA_ACADEMICA": ("ligas", "Ligas acadêmicas"),
}

CAMPOS_CATALOGO = [
    "subtipo",
    "titulo",
    "responsavel",
    "email",
    "origem_email",
    "telefone",
    "redes_sociais",
    "links_principais",
    "universidade",
    "sigla_ies",
    "pais",
    "estado_regiao",
    "municipio",
    "area_conhecimento",
    "status",
    "ano_referencia",
    "vinculo_ppg_unidade",
    "codigo_externo",
    "fonte",
]

CAMPOS_CAPES = [
    "nome",
    "email",
    "curso",
    "universidade",
    "graus_ofertados",
    "modalidade",
    "modalidade_ensino",
    "nome_programa",
    "codigo_programa",
    "conceito_capes",
    "sigla_ies",
    "ies_associadas",
    "uf",
    "municipio",
    "regiao",
    "grande_area",
    "area_avaliacao",
    "origem_email",
    "site_url",
    "telefone",
]

STATUS_RE = re.compile(
    r"(ANDAMENTO|EXECU|ATIVO|RENOVADO|REGISTRADO|CONSOLIDAD|APROVADO|ADEQUA|"
    r"EXPIRADO|NEGOU|AJUSTES|DESIST|COMISS|ANALISANDO|CERTIFICADO|PROPOSTA|"
    r"REGISTRO|MODIFICADO|ABERTO|COMPROVADO|EDIÇÃO|DESCLASSIFICADO|ENQUADRADA|"
    r"CONTRATADO|ELABORACAO|CORRECAO)",
    re.IGNORECASE,
)
STATUS_NAO_INFORMADO = "Não informado na fonte"

# Fronteira alfanumerica: codigo CAPES com sufixo (11001011075P1) NAO e CPF.
CPF_RE = re.compile(r"(?<![0-9A-Za-z])(\d{3}\.?\d{3}\.?\d{3}-?\d{2})(?![0-9A-Za-z])")
EMAIL_RE = re.compile(r"^[^@\s;,]+@[^@\s;,]+\.[A-Za-z]{2,}$")


def _dv(digitos: str, posicao: int) -> int:
    """Digito verificador de CPF por mod-11 ate a posicao pedida."""
    soma = sum(int(digitos[i]) * (posicao + 1 - i) for i in range(posicao))
    resto = (soma * 10) % 11
    return 0 if resto == 10 else resto


def cpf_valido(digitos: str) -> bool:
    """Valida CPF por mod-11 (mesma regua de sem-cpf-no-repo.test.ts)."""
    if len(digitos) != 11 or len(set(digitos)) == 1:
        return False
    return _dv(digitos, 9) == int(digitos[9]) and _dv(digitos, 10) == int(digitos[10])


def cpfs_validos_no_texto(valor: str) -> list[str]:
    """Devolve os CPFs mod-11 validos achados no texto (fronteira alfanumerica)."""
    achados = []
    for encontrado in CPF_RE.finditer(valor or ""):
        digitos = re.sub(r"\D", "", encontrado.group(1))
        if cpf_valido(digitos):
            achados.append(digitos)
    return achados


def revisar_cpfs(linhas: list[dict[str, str]]) -> dict:
    """Varredura mod-11 em todos os campos (devolve contagem e campo)."""
    campos: Counter[str] = Counter()
    for linha in linhas:
        for campo, valor in linha.items():
            achados = cpfs_validos_no_texto(valor)
            if achados:
                campos[campo] += len(achados)
    return {"ocorrencias": sum(campos.values()), "campos": dict(campos)}


def ler_csv(caminho: Path) -> list[dict[str, str]]:
    with caminho.open(encoding="utf-8-sig", errors="replace", newline="") as arquivo:
        return [
            {k: (v or "").strip() for k, v in row.items()}
            for row in csv.DictReader(arquivo)
        ]


def status_normalizado(valor: str) -> str:
    """Devolve a situacao se ela parece situacao; senao, o rotulo honesto."""
    v = valor.strip()
    if not v:
        return STATUS_NAO_INFORMADO
    if len(v) > 40:
        return STATUS_NAO_INFORMADO
    if not STATUS_RE.search(v):
        return STATUS_NAO_INFORMADO
    return v


def email_limpo(valor: str) -> str:
    v = valor.strip()
    if not v or v == "NAO_ENCONTRADO":
        return ""
    return v


def email_valido(valor: str) -> bool:
    if not valor:
        return False
    partes = re.split(r"[;,]", valor)
    return all(EMAIL_RE.match(p.strip()) for p in partes if p.strip())


def preenchidos(linhas: list[dict[str, str]], campo: str) -> int:
    """Quantas linhas tem o campo preenchido."""
    return sum(1 for linha in linhas if linha[campo])


def facetas(
    linhas: list[dict[str, str]],
    campo: str,
    *,
    top: int | None = None,
    apenas_brasil: bool = False,
) -> list[dict]:
    """Conta valores nao vazios de um campo e devolve a lista ordenada."""
    valores = []
    for linha in linhas:
        if apenas_brasil and linha["pais"] != "Brasil":
            continue
        if linha[campo]:
            valores.append(linha[campo])
    contagem = Counter(valores)
    return [{"rotulo": k, "total": v} for k, v in contagem.most_common(top)]


def resumo_categoria(linhas: list[dict[str, str]], slug: str, rotulo: str) -> dict:
    """Resumo de uma categoria da expansao."""
    return {
        "chave": slug,
        "rotulo": rotulo,
        "total": len(linhas),
        "comEmail": preenchidos(linhas, "email"),
        "comTelefone": preenchidos(linhas, "telefone"),
        "comLinks": preenchidos(linhas, "links_principais"),
        "comRedes": preenchidos(linhas, "redes_sociais"),
    }


def listar_categorias(mapeamento: list[dict[str, str]]) -> list[dict]:
    return [
        resumo_categoria(
            [linha for linha in mapeamento if linha["categoria"] == categoria],
            slug,
            rotulo,
        )
        for categoria, (slug, rotulo) in CATEGORIAS.items()
    ]


def contar_repeticoes(chaves: list[str]) -> tuple[int, int]:
    """Devolve (grupos repetidos, linhas nesses grupos) ignorando chave vazia."""
    contagem = Counter(k for k in chaves if k)
    grupos = {k: n for k, n in contagem.items() if n > 1}
    return len(grupos), sum(grupos.values())


def duplicidades(mapeamento: list[dict[str, str]]) -> dict:
    codigos = contar_repeticoes([r["codigo_externo"] for r in mapeamento])
    chaves_titulo = [
        f'{r["titulo"].strip().lower()}|{r["universidade"].strip().lower()}|{r["categoria"]}'
        for r in mapeamento
    ]
    titulos = contar_repeticoes(chaves_titulo)
    return {
        "codigosExternosRepetidos": codigos[0],
        "linhasEmCodigosRepetidos": codigos[1],
        "titulosInstituicaoRepetidos": titulos[0],
        "linhasEmTitulosRepetidos": titulos[1],
    }


def cobertura(mapeamento: list[dict[str, str]]) -> dict:
    """Cobertura de contato e alcance territorial da expansao."""
    instituicoes = {r["universidade"] for r in mapeamento} - {""}
    paises = {r["pais"] for r in mapeamento} - {""}
    return {
        "comEmail": preenchidos(mapeamento, "email"),
        "comTelefone": preenchidos(mapeamento, "telefone"),
        "comLinks": preenchidos(mapeamento, "links_principais"),
        "comRedes": preenchidos(mapeamento, "redes_sociais"),
        "semResponsavel": sum(1 for r in mapeamento if not r["responsavel"]),
        "semUniversidade": sum(1 for r in mapeamento if not r["universidade"]),
        "instituicoes": len(instituicoes),
        "paises": len(paises),
    }


def qualidade(mapeamento: list[dict[str, str]], revisao: dict) -> dict:
    """Contagens da revisao de 18/12/2026 (exibidas na tela)."""
    dup = duplicidades(mapeamento)
    return {
        "linhasPreservadas": True,
        "statusNaoInformado": sum(
            1 for r in mapeamento if r["status"] == STATUS_NAO_INFORMADO
        ),
        "emailsValidos": sum(1 for r in mapeamento if email_valido(r["email"])),
        **dup,
        "cpfAcertos": revisao.get("cpf", {}).get("ocorrencias", 0),
        "cpfCampos": revisao.get("cpf", {}).get("campos", {}),
    }


def resumo_capes(capes: list[dict[str, str]]) -> dict:
    """Resumo medido dos programas CAPES/Sucupira."""
    municipios = {(r["uf"], r["municipio"]) for r in capes} - {("", "")}
    instituicoes = {r["sigla_ies"] for r in capes} - {""}
    areas = {r["area_avaliacao"] for r in capes} - {""}
    return {
        "total": len(capes),
        "comEmail": preenchidos(capes, "email"),
        "comTelefone": preenchidos(capes, "telefone"),
        "comSite": preenchidos(capes, "site_url"),
        "instituicoes": len(instituicoes),
        "municipios": len(municipios),
        "porRegiao": facetas(capes, "regiao"),
        "porGrau": facetas(capes, "graus_ofertados"),
        "porModalidade": facetas(capes, "modalidade"),
        "porGrandeArea": facetas(capes, "grande_area"),
        "porConceito": facetas(capes, "conceito_capes"),
        "porUf": facetas(capes, "uf", top=27),
        "topInstituicoes": facetas(capes, "universidade", top=20),
        "areasAvaliacao": len(areas),
        "porOrigemEmail": facetas(capes, "origem_email"),
    }


def montar_panorama(
    mapeamento: list[dict[str, str]],
    capes: list[dict[str, str]],
    gerado_em: str,
    revisao: dict,
) -> dict:
    """Monta o panorama.json medido a partir das linhas ja normalizadas."""
    return {
        "geradoEm": gerado_em,
        "fontes": {
            "capes": {
                "nome": "CAPES / Sucupira — Pós-Graduação Stricto Sensu (2026)",
                "url": "https://sucupira.capes.gov.br/",
                "rotulo": "CAPES / Sucupira",
            },
            "expansao": {
                "nome": "Brasil e América Latina — Pesquisa, Extensão, Grupos e Ligas (2024–2026)",
                "url": "https://sucupira.capes.gov.br/",
                "rotulo": "CAPES, portais CKAN, MinCiencias, ANID, CONCYTEC, CLACSO e entidades",
            },
            "revisadoEm": gerado_em,
        },
        "totalExpansao": len(mapeamento),
        "porCategoria": listar_categorias(mapeamento),
        "porPais": facetas(mapeamento, "pais"),
        "ufBrasil": facetas(mapeamento, "estado_regiao", apenas_brasil=True),
        "porGrandeArea": facetas(mapeamento, "area_conhecimento", top=25),
        "totalAreas": len({r["area_conhecimento"] for r in mapeamento} - {""}),
        "porAno": sorted(
            facetas(mapeamento, "ano_referencia"),
            key=lambda item: item["rotulo"],
        ),
        "porFonte": facetas(mapeamento, "fonte", top=20),
        "totalFontes": len({r["fonte"] for r in mapeamento} - {""}),
        "porStatus": facetas(mapeamento, "status", top=12),
        "topInstituicoes": facetas(mapeamento, "universidade", top=20),
        "cobertura": cobertura(mapeamento),
        "qualidade": qualidade(mapeamento, revisao),
        "capes": resumo_capes(capes),
    }


def compactar_colunas(
    linhas: list[list[str]],
    campos: list[str],
    gerado_em: str,
) -> dict:
    """Tabela em colunas: dicionario para coluna repetitiva, array para o resto."""
    dicionarios: dict[str, list[str]] = {}
    colunas: list[list] = []
    for idx, campo in enumerate(campos):
        valores = [linha[idx] for linha in linhas]
        unicos = sorted(set(valores))
        if len(unicos) > 1 and len(unicos) < len(valores) * 0.25:
            mapa = {v: i for i, v in enumerate(unicos)}
            dicionarios[campo] = unicos
            colunas.append([mapa[v] for v in valores])
        else:
            colunas.append(valores)
    return {
        "versao": 1,
        "geradoEm": gerado_em,
        "campos": campos,
        "dicionarios": dicionarios,
        "colunas": colunas,
    }


def gravar_gz_json(caminho: Path, objeto: dict) -> int:
    """JSON compacto comprimido com gzip deterministico (mtime=0)."""
    bruto = json.dumps(objeto, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    comprimido = gzip.compress(bruto, compresslevel=9, mtime=0)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_bytes(comprimido)
    return len(comprimido)


def gravar_json(caminho: Path, objeto: dict) -> int:
    bruto = (
        json.dumps(objeto, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        + b"\n"
    )
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_bytes(bruto)
    return len(bruto)


def normalizar_status(linhas: list[dict[str, str]]) -> int:
    """Normaliza a situacao e devolve quantas linhas mudaram."""
    trocados = 0
    for linha in linhas:
        limpo = status_normalizado(linha["status"])
        if limpo != linha["status"]:
            trocados += 1
        linha["status"] = limpo
    return trocados


def normalizar_emails(linhas: list[dict[str, str]]) -> None:
    for linha in linhas:
        linha["email"] = email_limpo(linha["email"])


def gravar_capes(destino: Path, capes: list[dict[str, str]], gerado_em: str) -> int:
    linhas = [[r[c] for c in CAMPOS_CAPES] for r in capes]
    return gravar_gz_json(
        destino / "pos-capes.json.gz",
        compactar_colunas(linhas, CAMPOS_CAPES, gerado_em),
    )


def gravar_catalogos(
    destino: Path,
    mapeamento: list[dict[str, str]],
    gerado_em: str,
) -> dict[str, int]:
    tamanhos: dict[str, int] = {}
    for categoria, (slug, _) in CATEGORIAS.items():
        da_categoria = [r for r in mapeamento if r["categoria"] == categoria]
        linhas = [[r[c] for c in CAMPOS_CATALOGO] for r in da_categoria]
        tamanhos[slug] = gravar_gz_json(
            destino / f"catalogo-{slug}.json.gz",
            compactar_colunas(linhas, CAMPOS_CATALOGO, gerado_em),
        )
        print(
            f"catalogo-{slug}.json.gz: {tamanhos[slug] / 1024:.1f} KB "
            f"({len(da_categoria)} linhas)"
        )
    return tamanhos


def ler_entradas(origem: Path) -> tuple[list[dict[str, str]], list[dict[str, str]]] | None:
    mestre = origem / "expansao" / "mapeamento_completo_br_latam.csv"
    capes = origem / "pos_graduacoes_brasil_capes.csv"
    if not mestre.exists() or not capes.exists():
        print(f"ERRO: CSV nao encontrado em {origem}", file=sys.stderr)
        return None
    return ler_csv(mestre), ler_csv(capes)


def construir_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origem", type=Path, default=ORIGEM_PADRAO)
    parser.add_argument("--destino", type=Path, default=DESTINO_PADRAO)
    parser.add_argument("--gerado-em", default=date.today().isoformat())
    return parser


def main() -> int:
    args = construir_parser().parse_args()
    entradas = ler_entradas(args.origem)
    if entradas is None:
        return 1
    mapeamento, capes = entradas

    revisao = {"cpf": revisar_cpfs(mapeamento), "cpfCapes": revisar_cpfs(capes)}
    revisao["cpf"]["ocorrencias"] += revisao["cpfCapes"]["ocorrencias"]

    status_invalido = normalizar_status(mapeamento)
    normalizar_emails(mapeamento)
    normalizar_emails(capes)

    print(f"Linhas mapeamento: {len(mapeamento)}; CAPES: {len(capes)}")
    print(
        "CPF mod-11 (falsos positivos esperados em codigo CAPES): "
        f"{revisao['cpf']['ocorrencias']} {revisao['cpf']['campos']}"
    )
    print(f"Status substituidos por '{STATUS_NAO_INFORMADO}': {status_invalido}")

    panorama = montar_panorama(mapeamento, capes, args.gerado_em, revisao)
    tamanho_panorama = gravar_json(args.destino / "panorama.json", panorama)
    print(f"panorama.json: {tamanho_panorama / 1024:.1f} KB")

    tamanho_capes = gravar_capes(args.destino, capes, args.gerado_em)
    print(f"pos-capes.json.gz: {tamanho_capes / 1024:.1f} KB ({len(capes)} linhas)")

    gravar_catalogos(args.destino, mapeamento, args.gerado_em)
    print("OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
