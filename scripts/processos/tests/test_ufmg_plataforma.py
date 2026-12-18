from __future__ import annotations

import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))

from catalogo import Arquivo, Processo, calcular_mudancas, Rodada  # noqa: E402
from coletar_processos import mesclar  # noqa: E402
from fontes import ufmg_plataforma as up  # noqa: E402
from http_educado import Resposta  # noqa: E402
import json  # noqa: E402

BASE = "https://plataforma.projetobrumadinho.ufmg.br"
# Formato real de /api/docs/process (17/12/2026), recortado.
LISTA = [
    {"id": "5010709-36.2019.8.13.0024", "name": "Autos do Processo n.º 5010709-36.2019.8.13.0024 Tutela Antecipada Antecedente", "deleted_at": None},
    {"id": "5036446-07.2020.8.13.0024", "name": "Autos do Processo n.º 5036446-07.2020.8.13.0024 Chamada 06", "deleted_at": None},
    {"id": "5095934-87.2020.8.13.0024", "name": "Autos do Processo n.º 5095934-87.2020.8.13.0024 Chamadas 41 e 42", "deleted_at": None},
    {"id": "5036446-08.2020.8.13.0024", "name": "DV errado", "deleted_at": None},
    {"id": "5036162-96.2020.8.13.0024", "name": "Autos do Processo n.º 5036162-96.2020.8.13.0024 Chamada 01", "deleted_at": "2026-01-01"},
]
SOLR = {"facet_counts": {"facet_fields": {"process_number": [
    "5010709-36.2019.8.13.0024", 1635, "5036446-07.2020.8.13.0024", 68, "5095934-87.2020.8.13.0024", 6]}}}


class ClienteFalso:
    def __init__(self):
        self.heads: list[str] = []

    def get_html(self, url):
        corpo = LISTA if url.endswith("/api/docs/process") else SOLR
        return Resposta(200, json.dumps(corpo), {}, url)

    def head(self, url):
        self.heads.append(url)
        return Resposta(200, "", {"Content-Length": "19299304", "Last-Modified": "Mon, 01 Mar 2021 12:29:46 GMT"}, url)


def test_rotulo_e_grupo():
    assert up.rotulo_de(LISTA[1]["name"]) == "Chamada 06"
    assert up.grupo_de("Chamadas 41 e 42") == "anexos"
    assert up.grupo_de("Tutela Antecipada Antecedente") == "principais"
    assert up.grupo_de("Anexo de Pesquisas Científicas") == "principais"


def test_lista_descarta_dv_invalido_e_apagado():
    processos, avisos = up.ler_processos(LISTA, BASE)
    assert [p.numero for p in processos] == [
        "5010709-36.2019.8.13.0024", "5036446-07.2020.8.13.0024", "5095934-87.2020.8.13.0024"]
    assert any("dígito verificador" in a for a in avisos)
    assert all(p.pagina_url == f"{BASE}/proceedings" and p.tribunal == "TJMG" for p in processos)


def test_contagem_do_solr():
    assert up.ler_contagem(SOLR)["5036446-07.2020.8.13.0024"] == 68
    assert "rows=0" in up.url_contagem(BASE) and "facet.field=process_number" in up.url_contagem(BASE)


def test_suspenso_nao_ganha_contagem_nem_head_e_drupal_nao_duplica_pdf():
    cli = ClienteFalso()
    processos, _ = up.coletar(
        {"url": f"{BASE}/proceedings"}, cli,
        ja_vistos=up.JaVistos(
            suspensos=frozenset({"5010709-36.2019.8.13.0024"}),
            com_arquivos=frozenset({"5095934-87.2020.8.13.0024"}),
        ),
    )
    por = {p.numero: p for p in processos}
    susp = por["5010709-36.2019.8.13.0024"]
    assert susp.documentos_plataforma is None and susp.arquivos == []
    assert por["5095934-87.2020.8.13.0024"].arquivos == []  # Drupal já dá os autos
    assert por["5095934-87.2020.8.13.0024"].documentos_plataforma == 6
    novo = por["5036446-07.2020.8.13.0024"]
    assert novo.documentos_plataforma == 68 and novo.arquivos[0].bytes == 19299304
    assert cli.heads == [f"{BASE}/api/static/proceedings/full/5036446-07.2020.8.13.0024.pdf"]


def test_mesclar_suspenso_vence_e_arquivos_somam():
    procs = {}
    drupal_susp = Processo("5010709-36.2019.8.13.0024", "Tutela", "principais", "suspenso")
    mesclar(procs, drupal_susp, "ufmg_drupal")
    plat = Processo("5010709-36.2019.8.13.0024", "Tutela", "principais", "disponivel",
                    arquivos=[Arquivo("x", "u-plat")], documentos_plataforma=1635)
    mesclar(procs, plat, "ufmg_plataforma")
    p = procs["5010709-36.2019.8.13.0024"]
    assert p.status == "suspenso" and p.arquivos == [] and p.documentos_plataforma is None
    assert p.fontes == ["ufmg_drupal", "ufmg_plataforma"]

    procs = {}
    mesclar(procs, Processo("5095934-87.2020.8.13.0024", "Chamadas 41 e 42", "anexos", "disponivel",
                            pagina_url="drupal", arquivos=[Arquivo("p. 1-100", "u1")]), "ufmg_drupal")
    mesclar(procs, Processo("5095934-87.2020.8.13.0024", "outro rótulo", "outros", "disponivel",
                            pagina_url="plat", documentos_plataforma=6), "ufmg_plataforma")
    p = procs["5095934-87.2020.8.13.0024"]
    assert (p.rotulo, p.grupo, p.pagina_url) == ("Chamadas 41 e 42", "anexos", "drupal")
    assert [a.url for a in p.arquivos] == ["u1"] and p.documentos_plataforma == 6


def test_contagem_primeira_vez_nao_e_evento_mas_mudanca_depois_e():
    antes = {"n": Processo("n", "Chamada 06", "anexos", "disponivel")}
    agora = {"n": Processo("n", "Chamada 06", "anexos", "disponivel", documentos_plataforma=68)}
    assert calcular_mudancas(antes, agora, Rodada("t1", "brumadinho")) == []
    depois = {"n": Processo("n", "Chamada 06", "anexos", "disponivel", documentos_plataforma=70)}
    ev = calcular_mudancas(agora, depois, Rodada("t2", "brumadinho"))
    assert ev[0]["evento"] == "alterado" and "68 → 70" in ev[0]["detalhe"]
