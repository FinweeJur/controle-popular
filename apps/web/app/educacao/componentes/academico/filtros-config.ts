/**
 * @file apps/web/app/educacao/componentes/academico/filtros-config.ts
 * @description Configuração dos filtros de cada conjunto do acervo acadêmico.
 *
 * Papel no portal: tirar do componente a lista de selects e opções. As opções
 * saem do `panorama.json` (contagens reais), nunca digitadas à mão; assim o
 * valor exibido "(881)" é o mesmo que o servidor usa para filtrar.
 */

import type {
  ContagemRotulo,
  FiltroAcademico,
  PanoramaAcademico,
} from "@/lib/educacao/academico-tipos";

export type CampoFiltroChave = Exclude<
  keyof FiltroAcademico,
  "q" | "ordem" | "direcao" | "pagina" | "porPagina"
>;

export interface OpcaoFiltro {
  valor: string;
  rotulo: string;
}

export interface CampoFiltro {
  chave: CampoFiltroChave;
  rotulo: string;
  opcoes: OpcaoFiltro[];
}

const fmt = (n: number) => n.toLocaleString("pt-BR");

function deContagem(itens: ContagemRotulo[]): OpcaoFiltro[] {
  return itens.map((item) => ({
    valor: item.rotulo,
    rotulo: `${item.rotulo} (${fmt(item.total)})`,
  }));
}

/** Filtros disponíveis para os programas de pós-graduação da CAPES. */
export function camposCapes(panorama: PanoramaAcademico): CampoFiltro[] {
  const capes = panorama.capes;
  return [
    { chave: "uf", rotulo: "UF", opcoes: deContagem(capes.porUf) },
    { chave: "grandeArea", rotulo: "Grande área", opcoes: deContagem(capes.porGrandeArea) },
    { chave: "grau", rotulo: "Grau ofertado", opcoes: deContagem(capes.porGrau) },
    { chave: "conceito", rotulo: "Conceito CAPES", opcoes: deContagem(capes.porConceito) },
    { chave: "modalidade", rotulo: "Modalidade", opcoes: deContagem(capes.porModalidade) },
  ];
}

/** Filtros disponíveis para a expansão Brasil/América Latina. */
export function camposExpansao(panorama: PanoramaAcademico): CampoFiltro[] {
  return [
    { chave: "pais", rotulo: "País", opcoes: deContagem(panorama.porPais) },
    { chave: "uf", rotulo: "UF (Brasil)", opcoes: deContagem(panorama.ufBrasil) },
    {
      chave: "ano",
      rotulo: "Ano de referência",
      opcoes: deContagem([...panorama.porAno].reverse()),
    },
    { chave: "fonte", rotulo: "Fonte", opcoes: deContagem(panorama.porFonte) },
  ];
}

export function ordensCapes(): OpcaoFiltro[] {
  return [
    { valor: "nome", rotulo: "Nome do coordenador" },
    { valor: "curso", rotulo: "Curso" },
    { valor: "universidade", rotulo: "Universidade" },
    { valor: "uf", rotulo: "UF" },
    { valor: "conceito", rotulo: "Conceito CAPES" },
    { valor: "grandeArea", rotulo: "Grande área" },
  ];
}

export function ordensExpansao(): OpcaoFiltro[] {
  return [
    { valor: "titulo", rotulo: "Título" },
    { valor: "ano", rotulo: "Ano de referência" },
    { valor: "universidade", rotulo: "Universidade" },
    { valor: "responsavel", rotulo: "Responsável" },
    { valor: "area", rotulo: "Área do conhecimento" },
    { valor: "pais", rotulo: "País" },
  ];
}
