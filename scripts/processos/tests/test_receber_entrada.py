from __future__ import annotations

import json
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))

import receber_entrada  # noqa: E402

PDF = b"%PDF-1.4\n% teste\n"
NUM = "5059535-25.2021.8.13.0024"


def _salvar(entrada: Path, rel: str, conteudo: bytes = PDF) -> Path:
    p = entrada / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(conteudo)
    return p


def test_recebe_valida_e_deduplica(tmp_path):
    entrada, raiz = tmp_path / "entrada", tmp_path / "acervo"
    _salvar(entrada, f"brumadinho/{NUM}/decisao.pdf")
    r = receber_entrada.receber(entrada, raiz, {"brumadinho"})
    assert r == {"recebidos": 1, "duplicados": 0, "recusados": 0}
    manifesto = json.loads((raiz / "manifesto.json").read_text(encoding="utf-8"))
    (item,) = manifesto.values()
    assert item["origem"] == "captura-assistida" and item["numero"] == NUM
    assert (raiz / item["caminho"]).exists()
    # mesma captura de novo: não duplica
    _salvar(entrada, f"brumadinho/{NUM}/decisao (1).pdf")
    r2 = receber_entrada.receber(entrada, raiz, {"brumadinho"})
    assert r2["duplicados"] == 1 and r2["recebidos"] == 0
    assert len(json.loads((raiz / "manifesto.json").read_text(encoding="utf-8"))) == 1


def test_recusa_com_motivo_e_nao_apaga(tmp_path):
    entrada, raiz = tmp_path / "entrada", tmp_path / "acervo"
    _salvar(entrada, "brumadinho/5059535-26.2021.8.13.0024/x.pdf")  # DV errado
    _salvar(entrada, f"caso-inexistente/{NUM}/x.pdf")
    _salvar(entrada, f"brumadinho/{NUM}/pagina.html", b"<html>")
    _salvar(entrada, "solto.pdf")
    r = receber_entrada.receber(entrada, raiz, {"brumadinho"})
    assert r["recusados"] == 4 and r["recebidos"] == 0
    motivos = sorted(p.read_text(encoding="utf-8") for p in (entrada / "_recusados").rglob("*.motivo.txt"))
    assert any("número CNJ inválido" in m for m in motivos)
    assert any("caso desconhecido" in m for m in motivos)
    assert any("não é PDF" in m for m in motivos)


def test_ignora_download_em_andamento_e_simular_nao_mexe(tmp_path):
    entrada, raiz = tmp_path / "entrada", tmp_path / "acervo"
    _salvar(entrada, f"brumadinho/{NUM}/a.pdf.crdownload")
    p = _salvar(entrada, f"brumadinho/{NUM}/b.pdf")
    r = receber_entrada.receber(entrada, raiz, {"brumadinho"}, simular=True)
    assert r["recebidos"] == 1 and p.exists() and not (raiz / "manifesto.json").exists()
