/**
 * Prazo por provedor na cascata de geração do Seu Nonô.
 *
 * 17/12/2026: a Maritaca estava sem créditos (falhava rápido) e o DeepSeek
 * recebia só ~6 s porque a busca já tinha queimado 8 s; o DeepSeek estourava
 * e o chatbot respondia "Não consegui gerar o texto agora". Com o prazo
 * absoluto do pipeline repassado para cá, cada provedor fica com uma fatia
 * do que sobrou: quando ainda há outro na fila, 45% do restante; no último,
 * o restante inteiro, sempre limitado ao teto por provedor.
 *
 * Timeout PADRÃO por provedor: 15 s; env `IA_TIMEOUT_GERACAO_MS` sobrescreve
 * (valor inválido ou abaixo de 1 s é ignorado, para não derrubar o serviço
 * por env mal digitada).
 */

export const TIMEOUT_GERACAO_PADRAO_MS = (() => {
  const bruto = Number(process.env.IA_TIMEOUT_GERACAO_MS);
  return Number.isFinite(bruto) && bruto >= 1_000 ? bruto : 15_000;
})();

export interface PrazoGeracao {
  /** Teto por provedor em ms (padrão: `TIMEOUT_GERACAO_PADRAO_MS`). */
  timeoutMs?: number;
  /** Prazo absoluto (epoch ms) do pipeline inteiro. */
  prazoEm?: number;
}

export interface PedidoDeTempo {
  prazo: PrazoGeracao;
  /** Quantos provedores ainda estão na fila, contando o atual. */
  restantes: number;
}

/**
 * Tempo máximo da próxima tentativa. Com `prazoEm`, usa 45% do que sobrou
 * quando ainda há outro provedor depois; no último, o restante inteiro.
 * Mínimo de 50 ms para um fetch já vencido abortar rápido, sem pendurar.
 */
export function tempoDaTentativa({
  prazo: { timeoutMs = TIMEOUT_GERACAO_PADRAO_MS, prazoEm = Number.POSITIVE_INFINITY },
  restantes,
}: PedidoDeTempo): number {
  const restante = Math.max(0, prazoEm - Date.now());
  const fatia = restantes > 1 ? restante * 0.45 : restante;
  return Math.max(50, Math.floor(Math.min(timeoutMs, fatia)));
}
