"""Número único de processo (CNJ, Res. 65/2008): extrair, validar e formatar.

Formato: NNNNNNN-DD.AAAA.J.TR.OOOO
  N = sequencial, D = dígito verificador, A = ano, J = segmento da Justiça,
  TR = tribunal, O = órgão de origem.

O dígito verificador é o "módulo 97" da norma ISO 7064 (o mesmo do IBAN):
  DV = 98 - (int(N + A + J + TR + O + "00") mod 97)

Por que validar: o catálogo público não pode exibir número digitado errado
pela fonte como se fosse processo real. Número que não fecha o DV entra no
relatório da coleta como aviso, nunca na tela.
"""
from __future__ import annotations

import re

# Aceita com ou sem pontuação. As fontes misturam espaço fino, NBSP e pontuação.
_RE_CNJ = re.compile(
    r"(?<!\d)(\d{7})-?(\d{2})\.?(\d{4})\.?(\d)\.?(\d{2})\.?(\d{4})(?!\d)"
)

# Segmento J + tribunal TR → sigla usada pelo DataJud e pelos apps da casa.
_TRIBUNAIS = {
    ("8", "13"): "TJMG",
    ("4", "01"): "TRF1",
    ("4", "02"): "TRF2",  # ES: o Rio Doce também corre na Justiça Federal capixaba
    ("4", "06"): "TRF6",
}


def digito_verificador(n: str, sufixo: str) -> str:
    """DV do número CNJ (módulo 97, Res. CNJ 65/2008). `sufixo` = ano + J + TR + órgão."""
    resto = int(f"{n}{sufixo}00") % 97
    return f"{98 - resto:02d}"


def extrair(texto: str) -> list[str]:
    """Todos os números CNJ do texto, já formatados, na ordem em que aparecem."""
    return [_formatar_partes(m.groups()) for m in _RE_CNJ.finditer(texto or "")]


def valido(numero: str) -> bool:
    m = _RE_CNJ.fullmatch((numero or "").strip())
    if not m:
        return False
    n, dv, ano, j, tr, orgao = m.groups()
    return digito_verificador(n, f"{ano}{j}{tr}{orgao}") == dv


def formatar(numero: str) -> str:
    """Normaliza para NNNNNNN-DD.AAAA.J.TR.OOOO. Levanta ValueError se não for CNJ."""
    m = _RE_CNJ.fullmatch((numero or "").strip())
    if not m:
        raise ValueError(f"não é número CNJ: {numero!r}")
    return _formatar_partes(m.groups())


def digitos(numero: str) -> str:
    """Só os 20 dígitos, o formato que a API do DataJud espera."""
    return re.sub(r"\D", "", numero or "")


def tribunal(numero: str) -> str | None:
    """Sigla do tribunal pelo segmento do número, ou None se não mapeado."""
    m = _RE_CNJ.fullmatch((numero or "").strip())
    if not m:
        return None
    _, _, _, j, tr, _ = m.groups()
    return _TRIBUNAIS.get((j, tr))


def _formatar_partes(g: tuple[str, ...]) -> str:
    n, dv, ano, j, tr, orgao = g
    return f"{n}-{dv}.{ano}.{j}.{tr}.{orgao}"
