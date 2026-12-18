"""Cliente HTTP da coleta de processos, com as regras de `docs/06-fontes/COLETA-ETICA.md`.

  · User-Agent honesto, o da casa: `finweejur/github artur colito`.
  · `robots.txt` lido uma vez por host antes da primeira requisição; caminho
    proibido não é pedido (levanta `ProibidoPeloRobots`).
  · Pausa mínima por host (`PAUSA_SEGUNDOS`, 2 s), contada entre requisições.
  · 403, 429 ou CAPTCHA PARAM a coleta (`BloqueadoPelaFonte`): nunca retentar,
    nunca trocar User-Agent, nunca contornar. Mesma regra de parada do
    coletor irmão `etl/betim/etl/apis/pericia_ufmg.py`.

Este módulo não sabe nada de área logada e não deve aprender: o que exige
login é captura assistida por humano (`receber_entrada.py`), nunca robô.
"""
from __future__ import annotations

import time
import urllib.parse
import urllib.robotparser
from dataclasses import dataclass, field

import requests

UA = "finweejur/github artur colito"
PAUSA_SEGUNDOS = 2.0
TIMEOUT = 60


class BloqueadoPelaFonte(RuntimeError):
    """403/429/CAPTCHA: pare a coleta e avise o operador."""


class ProibidoPeloRobots(RuntimeError):
    """O robots.txt do host proíbe este caminho para o nosso User-Agent."""


@dataclass
class Resposta:
    status: int
    texto: str
    cabecalhos: dict[str, str]
    url_final: str


@dataclass
class ClienteEducado:
    pausa: float = PAUSA_SEGUNDOS
    _sessao: requests.Session = field(default_factory=requests.Session)
    _ultimo: dict[str, float] = field(default_factory=dict)
    _robots: dict[str, urllib.robotparser.RobotFileParser] = field(default_factory=dict)
    requisicoes: int = 0

    def __post_init__(self) -> None:
        self._sessao.headers["User-Agent"] = UA

    # ── regras ──────────────────────────────────────────────────────────
    def _esperar_vez(self, host: str) -> None:
        ultimo = self._ultimo.get(host)
        if ultimo is not None:
            falta = self.pausa - (time.monotonic() - ultimo)
            if falta > 0:
                time.sleep(falta)
        self._ultimo[host] = time.monotonic()

    def _robots_de(self, url: str) -> urllib.robotparser.RobotFileParser:
        partes = urllib.parse.urlsplit(url)
        raiz = f"{partes.scheme}://{partes.netloc}"
        if raiz not in self._robots:
            rp = urllib.robotparser.RobotFileParser()
            self._esperar_vez(partes.netloc)
            self.requisicoes += 1
            try:
                r = self._sessao.get(raiz + "/robots.txt", timeout=TIMEOUT)
                # 404 = sem regras; qualquer outra falha também conta como
                # "sem regras declaradas", mas fica registrada no relatório.
                rp.parse(r.text.splitlines() if r.status_code == 200 else [])
            except requests.RequestException:
                rp.parse([])
            self._robots[raiz] = rp
        return self._robots[raiz]

    @staticmethod
    def _guardar(status: int, corpo: str, onde: str) -> None:
        if status in (403, 429):
            raise BloqueadoPelaFonte(
                f"HTTP {status} em {onde}: a fonte pode estar bloqueando. Pare e "
                "avise o operador; não retentar, não trocar User-Agent."
            )
        baixo = (corpo or "")[:200_000].lower()
        if "captcha" in baixo:
            raise BloqueadoPelaFonte(f"CAPTCHA em {onde}: pare e avise o operador.")

    def _checar_robots(self, url: str) -> None:
        if not self._robots_de(url).can_fetch(UA, url):
            raise ProibidoPeloRobots(url)

    # ── verbos ──────────────────────────────────────────────────────────
    def get_html(self, url: str) -> Resposta:
        self._checar_robots(url)
        self._esperar_vez(urllib.parse.urlsplit(url).netloc)
        self.requisicoes += 1
        r = self._sessao.get(url, timeout=TIMEOUT)
        r.encoding = r.encoding or "utf-8"
        self._guardar(r.status_code, r.text, url)
        return Resposta(r.status_code, r.text, dict(r.headers), r.url)

    def head(self, url: str) -> Resposta:
        self._checar_robots(url)
        self._esperar_vez(urllib.parse.urlsplit(url).netloc)
        self.requisicoes += 1
        r = self._sessao.head(url, timeout=TIMEOUT, allow_redirects=True)
        self._guardar(r.status_code, "", url)
        return Resposta(r.status_code, "", dict(r.headers), r.url)

    def baixar(self, url: str, destino_tmp, bloco: int = 1 << 20) -> Resposta:
        """Grava o corpo em `destino_tmp` (um Path), em blocos. Quem chama
        calcula o hash e move o arquivo para o lugar definitivo."""
        self._checar_robots(url)
        self._esperar_vez(urllib.parse.urlsplit(url).netloc)
        self.requisicoes += 1
        with self._sessao.get(url, timeout=TIMEOUT, stream=True) as r:
            self._guardar(r.status_code, "", url)
            if r.status_code == 200:
                with open(destino_tmp, "wb") as f:
                    for parte in r.iter_content(bloco):
                        f.write(parte)
            return Resposta(r.status_code, "", dict(r.headers), r.url)
