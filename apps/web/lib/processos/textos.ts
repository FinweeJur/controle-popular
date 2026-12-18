/**
 * Textos de leitura leiga das páginas `/<zona>/processos` (regra dura 5.22):
 * glossário comum e citação ABNT da fonte (PADRAO-PAGINA-WIKI, item 9).
 *
 * Fonte oficial: as definições descrevem o dado que as páginas publicam —
 * número único do CNJ (Resolução CNJ 65/2008) e a API Pública do DataJud.
 * Nenhum termo novo é inventado.
 */
import type { TermoDaPagina } from "@/app/components/ExplicadorDaPagina";

export const GLOSSARIO_PROCESSOS: TermoDaPagina[] = [
  {
    termo: "Número CNJ",
    definicao:
      "Número único de 20 dígitos que todo processo judicial do Brasil recebe (NNNNNNN-DD.AAAA.J.TR.OOOO). Os dois dígitos depois do traço conferem se o número foi digitado certo.",
  },
  {
    termo: "CNJ (Conselho Nacional de Justiça)",
    definicao: "Órgão que fiscaliza o Judiciário e mantém o DataJud, a base pública com os dados dos processos.",
  },
  {
    termo: "DataJud",
    definicao:
      "Base do CNJ com classe, órgão e movimentações dos processos de cada tribunal. O portal consulta na hora do clique e não guarda o resultado.",
  },
  {
    termo: "TJMG, TRF1, TRF6",
    definicao:
      "Tribunal de Justiça de Minas Gerais (justiça estadual); Tribunal Regional Federal da 1ª Região e da 6ª Região. Desde 2022 a justiça federal de Minas Gerais fica no TRF6.",
  },
  {
    termo: "Ação Civil Pública (ACP)",
    definicao: "Ação que defende direito coletivo, como o meio ambiente, movida por Ministério Público, Defensoria ou associação.",
  },
  {
    termo: "Cumprimento de sentença",
    definicao: "Fase do processo em que se cobra o que a decisão ou o acordo homologado mandou fazer.",
  },
  {
    termo: "Exibição suspensa",
    definicao:
      "A própria fonte tirou os arquivos do ar. O portal mostra que o processo existe, mas não busca, não conta e não guarda os autos dele.",
  },
];

const MESES_ABNT = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

/** "2026-12-17" → "17 dez. 2026" (data de acesso no formato da ABNT NBR 6023). */
export function dataAbnt(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "data não registrada";
  return `${Number(m[3])} ${MESES_ABNT[Number(m[2]) - 1]} ${m[1]}`;
}
