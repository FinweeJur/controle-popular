"use client";

/**
 * LeituraFacilToggle — liga o modo de leitura para dislexia.
 *
 * O QUE FAZ: põe `data-leitura="facil"` no `<html>` e guarda a escolha no
 * localStorage. O CSS vive em `app/globals.css` (bloco "LEITURA FÁCIL"):
 * fonte de traço simples, espaçamento entre letras e palavras, entrelinha
 * 1.8, texto à esquerda e linha curta.
 *
 * O QUE NÃO FAZ: não "trata" nem "cura" dislexia. É preferência de leitura,
 * como o tamanho da fonte — o texto e o contraste não mudam.
 *
 * POR QUE `useSyncExternalStore`: o estado mora no atributo do `<html>`
 * (como `data-fs` e `data-theme`), não em `useState`. Assim o botão lê a
 * verdade do DOM, sobrevive à hidratação e não cai na regra de lint que
 * proíbe `setState` dentro de efeito.
 */

import { useEffect, useSyncExternalStore } from "react";

const CHAVE = "leitura-facil";
const ouvintes = new Set<() => void>();

function inscrever(cb: () => void) {
  ouvintes.add(cb);
  return () => ouvintes.delete(cb);
}

function lerAtivo() {
  return document.documentElement.getAttribute("data-leitura") === "facil";
}

function lerNoServidor() {
  return false;
}

function aplicar(novo: boolean) {
  document.documentElement.setAttribute(
    "data-leitura",
    novo ? "facil" : "padrao",
  );
  try {
    window.localStorage.setItem(CHAVE, novo ? "1" : "0");
  } catch {
    /* navegador sem storage: o modo vale só nesta página */
  }
  ouvintes.forEach((cb) => cb());
}

export default function LeituraFacilToggle() {
  const ativo = useSyncExternalStore(inscrever, lerAtivo, lerNoServidor);

  useEffect(() => {
    let salvo = false;
    try {
      salvo = window.localStorage.getItem(CHAVE) === "1";
    } catch {
      salvo = false;
    }
    document.documentElement.setAttribute(
      "data-leitura",
      salvo ? "facil" : "padrao",
    );
    ouvintes.forEach((cb) => cb());
  }, []);

  return (
    <button
      type="button"
      onClick={() => aplicar(!ativo)}
      aria-pressed={ativo}
      title="Leitura fácil: fonte e espaçamento para quem tem dislexia"
      className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-semibold text-text-soft transition-colors duration-150 hover:border-primary hover:text-primary"
    >
      <span aria-hidden="true">Aa</span>
      <span className="hidden sm:inline">Leitura fácil</span>
      <span className="sr-only">
        {ativo ? "Desativar leitura fácil" : "Ativar leitura fácil"}
      </span>
    </button>
  );
}
