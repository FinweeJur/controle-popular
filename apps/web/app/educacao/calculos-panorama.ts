/**
 * @file apps/web/app/educacao/calculos-panorama.ts
 * @description Cálculos puros dos gráficos do panorama de educação.
 *
 * Papel: tirar do componente `PainelEducacaoPowerBI` os laços de agregação de
 * grupos CNPq, fluxo de mobilidade e mapa sigla→UF. Recebe os arrays já
 * carregados e devolve as métricas que `TopicoPanoramaGeral` desenha; nenhum
 * total é digitado à mão.
 */

import type { DepartamentoIntercambio, EditalProgramaIntercambio } from "@/lib/intercambio/tipos";
import type { CursoCoordenador } from "@/lib/intercambio/tipos";
import type { GrupoPesquisa, Instituicao, ProjetoExtensao } from "@/lib/universidades/tipos";

export interface MetricasGruposPanorama {
  totalGrupos: number;
  totalProjetos: number;
  totalInstituicoes: number;
  areas: Array<{ nome: string; quantidade: number; pct: number }>;
}

export interface MetricasIntercambioPanorama {
  totalProgramas: number;
  totalDepartamentos: number;
  totalCursos: number;
  regioes: Array<{ regiao: string; count: number }>;
}

/** Agrupa os grupos CNPq por grande área e devolve a distribuição percentual. */
export function calcularMetricasGrupos(entrada: {
  grupos: GrupoPesquisa[];
  projetos: ProjetoExtensao[];
  instituicoes: Instituicao[];
}): MetricasGruposPanorama {
  const contagemAreas: Record<string, number> = {};
  for (const grupo of entrada.grupos) {
    const area = grupo.areaConhecimento || grupo.area || "Não Informada";
    contagemAreas[area] = (contagemAreas[area] || 0) + 1;
  }
  const total = entrada.grupos.length || 1;
  const areas = Object.entries(contagemAreas)
    .map(([nome, quantidade]) => ({
      nome,
      quantidade,
      pct: Math.round((quantidade / total) * 100),
    }))
    .sort((a, b) => b.quantidade - a.quantidade);
  return {
    totalGrupos: entrada.grupos.length,
    totalProjetos: entrada.projetos.length,
    totalInstituicoes: entrada.instituicoes.length,
    areas,
  };
}

/** Agrupa as diretorias de relações internacionais por região. */
export function calcularMetricasIntercambio(entrada: {
  departamentos: DepartamentoIntercambio[];
  programas: EditalProgramaIntercambio[];
  cursos: CursoCoordenador[];
}): MetricasIntercambioPanorama {
  const contagemRegioes: Record<string, number> = {};
  for (const departamento of entrada.departamentos) {
    const regiao = departamento.regiao || "Outros";
    contagemRegioes[regiao] = (contagemRegioes[regiao] || 0) + 1;
  }
  const regioes = Object.entries(contagemRegioes).map(([regiao, count]) => ({
    regiao,
    count,
  }));
  return {
    totalProgramas: entrada.programas.length,
    totalDepartamentos: entrada.departamentos.length,
    totalCursos: entrada.cursos.length,
    regioes,
  };
}

/** Mapa sigla (maiúscula) → UF da instituição, para o CSV de universidades. */
export function montarMapaUf(instituicoes: Instituicao[]): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const instituicao of instituicoes) {
    mapa.set(instituicao.sigla.toUpperCase(), instituicao.uf);
  }
  return mapa;
}
