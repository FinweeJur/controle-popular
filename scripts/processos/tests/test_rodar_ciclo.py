from __future__ import annotations

import json
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))

import rodar_ciclo  # noqa: E402


def test_acha_segredo_e_ignora_dado_limpo(tmp_path, monkeypatch):
    monkeypatch.setattr(rodar_ciclo, "RAIZ", tmp_path)
    limpo = tmp_path / "a.json"
    limpo.write_text('{"numero": "5059535-25.2021.8.13.0024"}', encoding="utf-8")
    sujo = tmp_path / "b.json"
    sujo.write_text('{"x": "ghp_' + "A" * 36 + '"}', encoding="utf-8")
    assert rodar_ciclo.achar_segredo([limpo, sujo]) == ["b.json"]


def test_resumo_conta_so_eventos_do_ciclo(tmp_path, monkeypatch):
    monkeypatch.setattr(rodar_ciclo, "DADOS", tmp_path)
    eventos = [
        {"em": "2026-12-10T03:30:00-03:00", "caso": "brumadinho", "evento": "novo"},
        {"em": "2026-12-17T03:31:00-03:00", "caso": "brumadinho", "evento": "alterado"},
        {"em": "2026-12-17T03:32:00-03:00", "caso": "brumadinho", "evento": "alterado"},
    ]
    (tmp_path / "mudancas.jsonl").write_text("\n".join(json.dumps(e) for e in eventos), encoding="utf-8")
    assert rodar_ciclo.resumo_mudancas("2026-12-17T03:30:00-03:00") == "brumadinho:alterado=2"


def test_recusa_rodar_na_ci(monkeypatch):
    monkeypatch.setenv("CI", "true")
    assert rodar_ciclo.main([]) == 2
