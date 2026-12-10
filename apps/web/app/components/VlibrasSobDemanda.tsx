"use client";

/**
 * VlibrasSobDemanda — carrega o VLibras só quando a pessoa pede.
 *
 * POR QUE SOB DEMANDA: o widget oficial pesa (script + avatar 3D) e cobre
 * parte da tela no celular. A skill de acessibilidade pede carga sob
 * demanda: o botão injeta o markup e o script na primeira ativação, e
 * depois só alterna a visibilidade.
 *
 * O VLibras é do gov.br (<https://vlibras.gov.br/app>) e traduz texto para
 * Libras. Não substitui intérprete humano em evento ao vivo.
 *
 * O botão entra na barra superior, ao lado dos controles de tema e de
 * leitura em voz alta (`OuvirPagina`), e mantém `aria-pressed` para dizer
 * o estado a leitores de tela.
 */

import { useCallback, useRef, useState } from "react";

const SCRIPT = "https://vlibras.gov.br/app/vlibras-plugin.js";

type VlibrasWindow = Window & {
  VLibras?: { Widget: new (url: string) => unknown };
};

export default function VlibrasSobDemanda() {
  const [ativo, setAtivo] = useState(false);
  const carregando = useRef(false);

  const ativar = useCallback(() => {
    if (ativo) {
      setAtivo(false);
      document.querySelector("[vw]")?.classList.remove("enabled");
      return;
    }
    setAtivo(true);

    const caixa = document.querySelector("[vw]");
    if (caixa) {
      caixa.classList.add("enabled");
      return;
    }
    if (carregando.current) return;
    carregando.current = true;

    const markup = document.createElement("div");
    markup.setAttribute("vw", "");
    markup.className = "enabled";
    markup.innerHTML =
      '<div vw-access-button class="active"></div>' +
      '<div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
    document.body.appendChild(markup);

    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const w = window as VlibrasWindow;
      if (w.VLibras?.Widget) new w.VLibras.Widget("https://vlibras.gov.br/app");
    };
    document.body.appendChild(script);
  }, [ativo]);

  return (
    <button
      type="button"
      onClick={ativar}
      aria-pressed={ativo}
      title="Traduzir a página para Libras (VLibras, do gov.br)"
      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-semibold text-text-soft transition-colors hover:border-primary/50 hover:text-primary"
    >
      <span aria-hidden="true">🤟</span>
      <span className="hidden sm:inline">Libras</span>
      <span className="sr-only">Ativar tradução em Libras</span>
    </button>
  );
}
