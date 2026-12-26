"""Teste offline de `coletar-sisre-reunioes.py`.

Cobre a lista branca (CPF/usuario/caminho nunca saem), os rótulos de tipo de
documento por conselho, a URL de download, o formato compacto da saída e a
régua de validação (CPF mod-11 e campo proibido). Sem rede.

  python scripts/coletar-sisre-reunioes_test.py
"""
from __future__ import annotations

import copy
import importlib.util
import json
import tempfile
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from types import SimpleNamespace

_spec = importlib.util.spec_from_file_location(
    "sisre", Path(__file__).resolve().parent / "coletar-sisre-reunioes.py")
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)


def _cpf_valido(base: str = "529982247") -> str:
    """Gera um CPF que passa no mod-11, sem literal de CPF válido no código."""
    dig = base
    for peso_inicial in (10, 11):
        soma = sum(int(dig[i]) * (peso_inicial - i) for i in range(len(dig)))
        resto = (soma * 10) % 11
        dig += str(0 if resto == 10 else resto)
    return dig


def _detalhe_bruto(cid: int = 5, rid: int = 10) -> dict:
    return {
        "id_reuniao": rid,
        "id_conselho": cid,
        "titulo": "Reunião Ordinária",
        "sobre_reuniao": None,
        "data": "2026-12-01",
        "data_postagem": "2026-11-20",
        "data_insercao": "2026-11-20 10:00:00",
        "cpf": "000.000.000-00",
        "usuario": "servidor",
        "created_at": "2026-11-20",
        "updated_at": "2026-11-20",
        "deleted_at": None,
        "id_municipio": 4407,
        "horario": "09:00",
        "endereco": "Rua X",
        "status": True,
        "unidades": [{"id_estrut_org": 1, "descricao": "Unidade", "sigla": "U"}],
        "subunidades": [{"id_estrut_org": 2, "descricao": "Plenária", "sigla": None}],
        "municipios": [{"id_municipio": 4407, "municipio": "Itabira", "cod_ibge": "3131703",
                        "localidade": "Itabira", "tipo_localidade": "MUNICÍPIO"}],
        "arquivos": [
            {"id_arquivo_reuniao": 99, "id_reuniao": rid, "nome": "Ata.pdf", "caminho": "/privado/ata.pdf",
             "extensao": "pdf", "id_tipo_campo": 38, "descricao": None,
             "id_municipio": None, "municipio": None},
            {"id_arquivo_reuniao": 100, "id_reuniao": rid, "nome": "Pauta.pdf", "caminho": "/privado/pauta.pdf",
             "extensao": "pdf", "id_tipo_campo": 32, "descricao": "Ordem do dia",
             "id_municipio": 4407,
             "municipio": {"id_municipio": 4407, "municipio": "Itabira", "cod_ibge": "3131703",
                           "localidade": "Itabira", "tipo_localidade": "MUNICÍPIO"}},
        ],
    }


def test_lista_descarta_cpf_usuario_e_auditoria() -> None:
    bruto = {"id_reuniao": 5, "titulo": "Reunião", "data": "2026-01-01", "data_postagem": None,
             "status": True, "cpf": "000.000.000-00", "usuario": "u", "created_at": "x"}
    limpo = m.limpar_lista(bruto)
    assert set(limpo) == {"id_reuniao", "titulo", "data", "data_postagem", "status"}
    texto = json.dumps(limpo)
    assert "cpf" not in texto and "usuario" not in texto


def test_detalhe_projeta_por_lista_branca_e_traduz_tipos() -> None:
    limpo = m.limpar_detalhe(_detalhe_bruto())
    texto = json.dumps(limpo)
    for proibido in ('"cpf"', '"usuario"', '"caminho"', '"arquivos"', "created_at", "deleted_at"):
        assert proibido not in texto, proibido
    assert limpo["conselho"] == "copam"
    assert limpo["id_municipio"] == 4407
    assert limpo["unidades"][0]["descricao"] == "Unidade"
    assert limpo["municipios"][0]["cod_ibge"] == "3131703"
    docs = limpo["documentos"]
    assert [d["tipo"] for d in docs] == ["Ata aprovada", "Pauta"]
    assert docs[0]["url"] == f"{m.API}/arquivo/99/download"
    assert docs[1]["municipio"]["municipio"] == "Itabira"
    assert limpo["links"]["api_detalhe"] == f"{m.API}/conselho/5/reunioes/10"
    assert limpo["links"]["pagina"] == f"{m.PAGINA}?conselho=copam"


def test_tipos_de_documento_cobrem_os_cinco_conselhos() -> None:
    faixas = {1: range(1, 5), 2: range(5, 11), 3: range(11,21),
              4: range(21, 31), 5: range(31, 41)}
    for cid, faixa in faixas.items():
        tipos = m.TIPOS_DOCUMENTO[cid]
        assert set(tipos) == set(faixa), cid
        assert all(t.strip() for t in tipos.values()), cid
    assert m.TIPOS_DOCUMENTO[5][38] == "Ata aprovada"
    assert m.TIPOS_DOCUMENTO[3][19] == "Frequência"
    assert m.TIPOS_DOCUMENTO[2][9] == "Lista de Presença"


def test_resumo_e_tags_saem_em_portugues_e_sem_campo_proibido() -> None:
    bruto = _detalhe_bruto()
    bruto["titulo"] = "Reunião Ordinária do CBH Rio das Velhas"
    bruto["sobre_reuniao"] = "Pauta sobre saneamento e recursos hídricos."
    limpo = m.limpar_detalhe(bruto)
    saida = m.montar_saida([dict(m.POR_ID[5])], [limpo], "2026-12-25")
    reuniao = saida["reunioes"][0]
    assert reuniao["resumo"].startswith("Reunião Ordinária do CBH Rio das Velhas (01/12/2026)")
    assert "COPAM" in reuniao["tags"] and "reunião ordinária" in reuniao["tags"]
    assert "ata" in reuniao["tags"] and "pauta" in reuniao["tags"]
    assert "saneamento" in reuniao["tags"] and "recursos hídricos" in reuniao["tags"]
    assert isinstance(reuniao["resumo"], str) and len(reuniao["resumo"]) < 500
    texto = json.dumps(reuniao, ensure_ascii=False)
    for proibido in ('"cpf"', '"usuario"', '"caminho"'):
        assert proibido not in texto


def test_montar_saida_e_idempotente_para_regerar_do_cache() -> None:
    saida = m.montar_saida([dict(m.POR_ID[5])], [m.limpar_detalhe(_detalhe_bruto())], "2026-12-25")
    de_novo = m.montar_saida([dict(m.POR_ID[5])], saida["reunioes"], "2026-12-25")
    assert de_novo == saida


def _saida_exemplo() -> dict:
    limpo = m.limpar_detalhe(_detalhe_bruto())
    conselho = dict(m.POR_ID[5])
    return m.montar_saida([conselho], [limpo], "2026-12-25")


def test_validar_saida_aceita_limpa_e_barra_cpf_e_campo_proibido() -> None:
    saida = _saida_exemplo()
    m.validar_saida(saida)
    assert saida["meta"]["total_reunioes"] == 1
    assert saida["meta"]["total_documentos"] == 2

    com_campo = copy.deepcopy(saida)
    com_campo["reunioes"][0]["cpf"] = "000.000.000-00"
    try:
        m.validar_saida(com_campo)
        raise AssertionError("campo proibido passou")
    except ValueError:
        pass

    com_cpf = copy.deepcopy(saida)
    com_cpf["reunioes"][0]["titulo"] = f"Reunião de {_cpf_valido()}"
    try:
        m.validar_saida(com_cpf)
        raise AssertionError("CPF válido passou")
    except ValueError:
        pass

    duplicada = copy.deepcopy(saida)
    duplicada["reunioes"].append(copy.deepcopy(duplicada["reunioes"][0]))
    try:
        m.validar_saida(duplicada)
        raise AssertionError("id duplicado passou")
    except ValueError:
        pass


def test_espera_limite_le_retry_after_e_reset() -> None:
    r = SimpleNamespace(headers={"Retry-After": "7"})
    assert m.Cliente._espera_limite(r) == 7.0
    reset = datetime(2026, 12, 25, 21, 17, 4, tzinfo=timezone.utc)
    servidor = datetime(2026, 12, 25, 21, 16, 57, tzinfo=timezone.utc)
    r = SimpleNamespace(headers={"X-RateLimit-Reset": str(reset.timestamp()),
                                 "Date": format_datetime(servidor)})
    assert abs(m.Cliente._espera_limite(r) - 7.0) < 0.01


def test_gravar_saida_compacta_uma_reuniao_por_linha() -> None:
    saida = _saida_exemplo()
    with tempfile.TemporaryDirectory() as d:
        caminho = Path(d) / "sisre-reunioes.json"
        m._gravar_saida(caminho, saida)
        texto = caminho.read_text(encoding="utf-8")
        assert json.loads(texto) == saida
        linhas = texto.splitlines()
        assert len(linhas) == 3  # abertura com meta, 1 reunião, fechamento
        assert "\r" not in texto


if __name__ == "__main__":
    for nome, funcao in list(globals().items()):
        if nome.startswith("test_") and callable(funcao):
            funcao()
            print(f"ok {nome}")
    print("todos os testes passaram")
