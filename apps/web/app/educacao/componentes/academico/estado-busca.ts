/**
 * @file apps/web/app/educacao/componentes/academico/estado-busca.ts
 * @description Estado do filtro da busca acadêmica (aba, conjunto, filtro e página).
 *
 * Reducer puro, sem React: trocar de aba ou de categoria zera filtro e página
 * para o leitor não herdar um filtro de CAPES (ex.: UF) numa consulta da
 * expansão; mudar qualquer filtro volta para a página 1.
 */

import type { ConjuntoAcademico, FiltroAcademico } from "@/lib/educacao/academico-tipos";

export type AbaBusca = "capes" | "expansao";

export interface EstadoBuscaUi {
  aba: AbaBusca;
  conjuntoExpansao: ConjuntoAcademico;
  filtro: FiltroAcademico;
  pagina: number;
}

export const ESTADO_BUSCA_INICIAL: EstadoBuscaUi = {
  aba: "capes",
  conjuntoExpansao: "pesquisa",
  filtro: {},
  pagina: 1,
};

export type AcaoBuscaUi =
  | { tipo: "aba"; aba: AbaBusca }
  | { tipo: "conjunto"; conjunto: ConjuntoAcademico }
  | { tipo: "filtro"; campo: keyof FiltroAcademico; valor: string }
  | { tipo: "limpar" }
  | { tipo: "pagina"; pagina: number };

/** Reduz uma ação de interface ao próximo estado da busca. */
export function reduzirBusca(estado: EstadoBuscaUi, acao: AcaoBuscaUi): EstadoBuscaUi {
  if (acao.tipo === "aba") {
    return { ...estado, aba: acao.aba, filtro: {}, pagina: 1 };
  }
  if (acao.tipo === "conjunto") {
    return { ...estado, conjuntoExpansao: acao.conjunto, filtro: {}, pagina: 1 };
  }
  if (acao.tipo === "limpar") {
    return { ...estado, filtro: {}, pagina: 1 };
  }
  if (acao.tipo === "pagina") {
    return { ...estado, pagina: acao.pagina };
  }
  return {
    ...estado,
    filtro: { ...estado.filtro, [acao.campo]: acao.valor || undefined },
    pagina: 1,
  };
}
