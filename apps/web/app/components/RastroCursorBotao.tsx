"use client";

/**
 * @file RastroCursorBotao.tsx
 * @description Interruptor do rastro mágico na pilha da esquerda.
 *
 * Pedido do dono (19/10/2026): a trilha de letras é opt-in — ninguém ganha a
 * corrente sem pedir. Desde 08/11/2026 este botão é o terceiro item da pilha,
 * ABAIXO do rádio (dono: rádio no topo): fica escondido até o ponteiro chegar
 * no Seu Nonô, abre o nome "Rastro mágico" no hover e continua visível
 * enquanto a trilha está LIGADA, senão não haveria como desligá-la sem caçar
 * o Seu Nonô. `z-[45]`: pinta por cima do rádio (`z-[44]`) e por baixo da
 * pata (`z-[46]`) e do FAB (`z-50`).
 *
 * Preferência compartilhada: `cp_rastro_cursor` (padrão DESLIGADO), com as
 * funções exportadas pelo próprio `RastroCursor.tsx` — mesma chave, mesmo
 * evento, nunca reescritos aqui. O cartão "Acessibilidade" do Seu Nonô
 * mostra o mesmo estado.
 *
 * Cor nunca é o único sinal: o botão usa `aria-pressed` e o pulso sai quando
 * ligado.
 *
 * ARRASTO (dono, 05/12/2026): o botão move como o Seu Nonô, a pata e o rádio
 * (posição em `cp_rastro_pos`); clique só alterna se o gesto não passou do
 * limiar de 5 px do `useArrastavel`.
 */

import { useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import {
  EVENTO_RASTRO_CURSOR,
  definirRastroCursor,
  lerRastroCursor,
} from "@/app/components/RastroCursor";
import PilhaBotao from "@/app/components/pilha/PilhaBotao";
import { useSlotPilha } from "@/app/components/pilha/estadoPilha";
import { useBotaoArrastavel } from "@/app/components/pilha/useBotaoArrastavel";

/** Assina a troca da preferência (mesmo barramento do botão do Seu Nonô). */
function inscrever(cb: () => void) {
  window.addEventListener(EVENTO_RASTRO_CURSOR, cb);
  return () => window.removeEventListener(EVENTO_RASTRO_CURSOR, cb);
}

/** Snapshot do servidor: desligada — é o padrão desde 19/10/2026. */
function snapshotServidor(): boolean {
  return false;
}

export default function RastroCursorBotao() {
  const ativo = useSyncExternalStore(inscrever, lerRastroCursor, snapshotServidor);
  const { visivel, indice } = useSlotPilha("rastro", ativo);
  // Arrasto próprio, como o FAB, a pata e o rádio (dono, 05/12/2026).
  const { estilo, props } = useBotaoArrastavel({
    chave: "cp_rastro_pos",
    aoClicar: () => definirRastroCursor(!ativo),
  });

  return (
    <div
      style={estilo}
      className={`fixed left-[calc(var(--cp-pilha-centro)-1.375rem)] z-[45] print:hidden ${
        visivel ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      data-cp-slot={indice}
      data-arrastavel-caixa
      data-cp-pilha
      inert={!visivel}
      aria-hidden={!visivel}
    >
      <PilhaBotao
        {...props}
        rotulo="Rastro mágico"
        ativo={ativo}
        estado={ativo ? "ligado" : undefined}
        icone={<Sparkles size={20} aria-hidden="true" />}
      />
    </div>
  );
}
