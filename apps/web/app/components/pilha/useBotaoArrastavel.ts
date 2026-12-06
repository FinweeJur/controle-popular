"use client";

/**
 * @file useBotaoArrastavel.ts
 * @description Arrasto + clique seguro para um item da pilha da esquerda.
 *
 * O `useArrastavel` cuida do gesto e da memória da posição; aqui ficam as
 * três regras que todo botão da pilha repete (Seu Nonô, pata, rádio e rastro):
 *
 * - o clique só dispara quando o gesto NÃO passou do limiar de 5 px, senão
 *   arrastar o botão tocaria a rádio ou ligaria o rastro por acidente;
 * - o `pointerdown` pode avisar o dono antes de começar (`aoPegar`) — o rádio
 *   usa isso para fechar o índice de estações, que cobria a tela no arrasto;
 * - `style` volta separado porque o `translate` mora no CONTAINER fixo, não no
 *   botão, e a caixa medida pelo hook é a do container (`data-arrastavel-caixa`).
 */

import type { PointerEvent as ReactPointerEvent } from "react";
import { useArrastavel } from "@/lib/usarArrastavel";

export interface OpcoesBotaoArrastavel {
  /** Chave do `localStorage` (cada item tem a posição própria). */
  chave: string;
  /** Ação do clique, executada só quando o gesto não foi arrasto. */
  aoClicar: () => void;
  /** Roda no `pointerdown`, antes do gesto (ex.: fechar um painel aberto). */
  aoPegar?: () => void;
}

export function useBotaoArrastavel({
  chave,
  aoClicar,
  aoPegar,
}: OpcoesBotaoArrastavel) {
  const { estilo, arrastando, foiArrasto, handlers, resetar } =
    useArrastavel(chave);

  return {
    /** Vai no container que se move (`data-arrastavel-caixa`). */
    estilo,
    /** Espalhar no `PilhaBotao`. */
    props: {
      ...handlers,
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        aoPegar?.();
        handlers.onPointerDown(e);
      },
      // Duplo clique devolve o botão ao lugar original (mesma convenção da
      // pata e do FAB).
      onDoubleClick: resetar,
      onClick: () => {
        if (!foiArrasto()) aoClicar();
      },
      className: arrastando ? "cursor-grabbing" : "cursor-grab",
    },
  };
}
