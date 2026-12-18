"""Testes do coletor do catálogo de processos. Rodar da raiz do repo:

    python -I -m pytest scripts/processos/tests -q

Fixtures: HTML real da UFMG salvo em 17/12/2026, com o único nome de pessoa
física trocado por "FULANA DE TAL DA SILVA".
"""
from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

import pytest

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))

import acervo  # noqa: E402
import cnj  # noqa: E402
from catalogo import (  # noqa: E402
    ROTULO_NOME_OMITIDO, Arquivo, Processo, aplicar_privacidade,
    Rodada, calcular_mudancas, gravar_catalogo, ler_catalogo, nomeia_pessoa_fisica,
)
from fontes import lista_curada, ufmg_drupal  # noqa: E402

FX = AQUI / "fixtures"
BASE = "https://projetobrumadinho.ufmg.br/integra-dos-processos"
REGISTRO = AQUI.parents[2] / "apps" / "web" / "data" / "processos" / "casos.json"


def _indice():
    return ufmg_drupal.ler_indice((FX / "indice.html").read_text(encoding="utf-8"), BASE)


# ── CNJ ──────────────────────────────────────────────────────────────────


def test_dv_cnj_fecha_em_todos_os_47_numeros_da_fonte():
    processos, avisos = _indice()
    assert avisos == []
    assert all(cnj.valido(p.numero) for p in processos)


def test_dv_cnj_recusa_digito_errado():
    assert cnj.valido("5059535-25.2021.8.13.0024")
    assert not cnj.valido("5059535-26.2021.8.13.0024")


def test_tribunal_pelo_segmento():
    assert cnj.tribunal("5059535-25.2021.8.13.0024") == "TJMG"
    assert cnj.tribunal("6025194-97.2024.4.06.3800") == "TRF6"
    assert cnj.digitos("5059535-25.2021.8.13.0024") == "50595352520218130024"


# ── parser da UFMG ───────────────────────────────────────────────────────


def test_indice_tem_47_processos_em_tres_grupos_e_5_suspensos():
    processos, _ = _indice()
    assert len(processos) == 47
    grupos = {g: sum(p.grupo == g for p in processos) for g in ("principais", "anexos", "cumprimento")}
    assert grupos == {"principais": 5, "anexos": 28, "cumprimento": 14}
    suspensos = [p for p in processos if p.status == "suspenso"]
    assert len(suspensos) == 5 and all(p.grupo == "principais" for p in suspensos)
    assert all(p.pagina_url is None for p in suspensos)
    assert sum(p.pagina_url is not None for p in processos) == 42


def test_rotulo_vem_do_destaque():
    processos, _ = _indice()
    por_num = {p.numero: p for p in processos}
    assert por_num["5059535-25.2021.8.13.0024"].rotulo == "Anexo I.1"
    assert por_num["5067527-71.2020.8.13.0024"].rotulo == "Chamada 09 e 11"
    assert "Danos Ambientais" in por_num["5044954-73.2019.8.13.0024"].rotulo


def test_subpagina_lista_pdfs_com_intervalo_de_paginas():
    url = "https://projetobrumadinho.ufmg.br/processos/chamada-09-11"
    arqs = ufmg_drupal.ler_subpagina((FX / "chamada-09-11.html").read_text(encoding="utf-8"), url)
    assert len(arqs) == 6
    assert (arqs[0].pagina_inicial, arqs[0].pagina_final) == (1, 100)
    assert (arqs[4].pagina_inicial, arqs[4].pagina_final) == (401, 497)
    assert arqs[5].pagina_inicial is None  # PDF sem intervalo no nome
    assert arqs[0].url.startswith("https://projetobrumadinho.ufmg.br/sites/default/files/2022-06/")


# ── privacidade ──────────────────────────────────────────────────────────


def test_execucao_individual_tem_nome_omitido_e_sem_link_de_subpagina():
    processos, _ = _indice()
    p = next(p for p in processos if p.numero == "5091044-71.2021.8.13.0024")
    assert "FULANA" in p.rotulo  # o parser lê o que a fonte diz...
    aplicar_privacidade(p, set())  # ...e a heurística sozinha já omite
    assert p.rotulo == ROTULO_NOME_OMITIDO and p.nome_omitido and p.pagina_url is None


@pytest.mark.parametrize("rotulo,esperado", [
    ("EXECUÇÃO MARIA DO VALE SOUZA", True),
    ("Cumprimento de sentença João da Silva", True),
    ("EXECUÇÃO ASSOCIAÇÃO DOS ATINGIDOS", False),
    ("EXECUÇÃO VALE S.A.", False),
    ("ACP REDE DE ORGANIZAÇÕES NÃO GOVERNAMENTAIS MATA ATLÂNTICA", False),
    ("ETA Bela Fama", False),
    ("Chamada 09 e 11", False),
])
def test_heuristica_de_pessoa_fisica(rotulo, esperado):
    assert nomeia_pessoa_fisica(rotulo) is esperado


def test_lista_explicita_omite_mesmo_sem_heuristica():
    p = Processo("5106013-91.2021.8.13.0024", "ETA Bela Fama", "cumprimento", "disponivel", pagina_url="x")
    aplicar_privacidade(p, {"5106013-91.2021.8.13.0024"})
    assert p.nome_omitido and p.pagina_url is None


def test_catalogo_gravado_nao_contem_o_nome(tmp_path):
    processos, _ = _indice()
    for p in processos:
        aplicar_privacidade(p, set())
    caso = json.loads(REGISTRO.read_text(encoding="utf-8"))["casos"][0]
    destino = tmp_path / "brumadinho.json"
    gravar_catalogo(destino, caso, processos, "2026-12-17")
    assert "FULANA" not in destino.read_text(encoding="utf-8")


# ── mudanças ─────────────────────────────────────────────────────────────


def _com_arquivos():
    processos, _ = _indice()
    for p in processos:
        if p.status == "disponivel":
            p.arquivos = [Arquivo(f"{p.numero} - p. 1-100.pdf", f"https://x/{p.numero}-1.pdf", 1, 100, 1000, "d1", None)]
    return {p.numero: p for p in processos}


def test_primeira_rodada_tudo_novo_segunda_rodada_zero_eventos():
    primeira = _com_arquivos()
    ev1 = calcular_mudancas({}, primeira, Rodada("t1", "brumadinho"))
    assert len(ev1) == 47 and {e["evento"] for e in ev1} == {"novo"}
    segunda = _com_arquivos()
    assert calcular_mudancas(copy.deepcopy(primeira), segunda, Rodada("t2", "brumadinho")) == []
    assert all(p.mudou_em == "t1" and p.visto_em == "t2" for p in segunda.values())


def test_pdf_a_mais_vira_alterado():
    antes = _com_arquivos()
    calcular_mudancas({}, antes, Rodada("t1", "b"))
    depois = _com_arquivos()
    p = depois["5059535-25.2021.8.13.0024"]
    p.arquivos.append(Arquivo("p. 101-106", "https://x/novo.pdf", 101, 106, 50, "d2", None))
    ev = calcular_mudancas(antes, depois, Rodada("t2", "b"))
    assert [(e["evento"], e["numero"]) for e in ev] == [("alterado", p.numero)]
    assert "1 arquivo(s) novo(s)" in ev[0]["detalhe"] and p.mudou_em == "t2"


def test_suspensao_reexibicao_e_remocao():
    antes = _com_arquivos()
    calcular_mudancas({}, antes, Rodada("t1", "b"))
    depois = _com_arquivos()
    alvo = "5059535-25.2021.8.13.0024"
    depois[alvo].status, depois[alvo].arquivos = "suspenso", []
    principal = "5010709-36.2019.8.13.0024"
    depois[principal].status = "disponivel"
    del depois["5106013-91.2021.8.13.0024"]
    ev = {e["numero"]: e["evento"] for e in calcular_mudancas(antes, depois, Rodada("t2", "b"))}
    assert ev == {alvo: "suspenso", principal: "reexibido", "5106013-91.2021.8.13.0024": "removido"}
    assert depois[principal].aguardando_revisao is True


def test_reexibido_liberado_em_casos_json_nao_aguarda_revisao():
    antes = _com_arquivos()
    calcular_mudancas({}, antes, Rodada("t1", "b"))
    depois = _com_arquivos()
    principal = "5010709-36.2019.8.13.0024"
    depois[principal].status = "disponivel"
    calcular_mudancas(antes, depois, Rodada("t2", "b", frozenset({principal})))
    assert depois[principal].aguardando_revisao is False


def test_ida_e_volta_pelo_json(tmp_path):
    atuais = _com_arquivos()
    calcular_mudancas({}, atuais, Rodada("t1", "brumadinho"))
    caso = json.loads(REGISTRO.read_text(encoding="utf-8"))["casos"][0]
    gravar_catalogo(tmp_path / "b.json", caso, list(atuais.values()), "2026-12-17")
    lidos = ler_catalogo(tmp_path / "b.json")
    assert calcular_mudancas(lidos, _com_arquivos(), Rodada("t2", "brumadinho")) == []


# ── acervo privado ───────────────────────────────────────────────────────


def test_acervo_nunca_planeja_suspenso_nem_aguardando_revisao():
    atuais = _com_arquivos()
    principal = atuais["5010709-36.2019.8.13.0024"]
    principal.arquivos = [Arquivo("x", "https://x/suspenso.pdf", bytes=1)]  # mesmo com URL conhecida
    revisao = atuais["5059535-25.2021.8.13.0024"]
    revisao.aguardando_revisao = True
    tarefas = acervo.planejar("b", list(atuais.values()), {})
    urls = {t.arquivo.url for t in tarefas}
    assert "https://x/suspenso.pdf" not in urls
    assert not any(t.processo.numero == revisao.numero for t in tarefas)
    assert len(tarefas) == 41


def test_acervo_pula_o_que_ja_tem_hash_com_mesma_assinatura():
    atuais = _com_arquivos()
    a = atuais["5059535-25.2021.8.13.0024"].arquivos[0]
    manifesto = {a.url: {"sha256": "abc", "assinatura": list(a.assinatura())}}
    tarefas = acervo.planejar("b", list(atuais.values()), manifesto)
    assert a.url not in {t.arquivo.url for t in tarefas} and len(tarefas) == 41


# ── registro e lista curada ──────────────────────────────────────────────


def test_registro_valido_e_lista_curada_do_rio_doce_fecha_dv():
    registro = json.loads(REGISTRO.read_text(encoding="utf-8"))
    ids = [c["id"] for c in registro["casos"]]
    assert ids == ["brumadinho", "rio-doce"]
    rio = registro["casos"][1]
    processos, avisos = lista_curada.coletar(rio["fontes"][0], log=lambda *_: None)
    assert avisos == [] and len(processos) == 12
    assert all(p.status == "catalogado" for p in processos)


def test_orgao_judicial_e_acordo_nao_sao_pessoa():
    from catalogo import nomeia_pessoa_fisica
    assert not nomeia_pessoa_fisica("Cumprimento de sentença — 12ª Vara Federal de BH")
    assert not nomeia_pessoa_fisica("Execução do TTAC — 4ª Vara Federal de BH")
    assert not nomeia_pessoa_fisica("Cumprimento de sentença — eixo 2")
    assert nomeia_pessoa_fisica("EXECUÇÃO FULANA DE TAL DA SILVA")
    assert nomeia_pessoa_fisica("Cumprimento de sentença Fulana de Tal")
