"""Fonte `lista_curada`: números de processo checados por pessoa e citados com a origem.

Usada onde não existe página de "íntegra" para espelhar (Rio Doce): o
registro (`casos.json`) traz cada número com rótulo e citação da medição
que o confirmou. Esta fonte não faz requisição nenhuma; só valida o dígito
verificador e normaliza. A movimentação de cada número é consultada ao vivo
pelo site, nunca gravada.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cnj  # noqa: E402
from catalogo import Processo  # noqa: E402


def coletar(fonte: dict, cliente=None, com_tamanho: bool = True, log=print) -> tuple[list[Processo], list[str]]:
    processos: list[Processo] = []
    avisos: list[str] = []
    for item in fonte.get("processos", []):
        try:
            numero = cnj.formatar(item["numero"])
        except ValueError:
            avisos.append(f"lista curada: não é número CNJ: {item.get('numero')!r}")
            continue
        if not cnj.valido(numero):
            avisos.append(f"lista curada: dígito verificador inválido: {numero}")
            continue
        processos.append(Processo(
            numero=numero,
            rotulo=item.get("rotulo", ""),
            grupo=item.get("grupo", "outros"),
            status="catalogado",
            tribunal=item.get("tribunal") or cnj.tribunal(numero),
            citacao=item.get("citacao"),
        ))
    log(f"  lista curada: {len(processos)} processos")
    return processos, avisos
