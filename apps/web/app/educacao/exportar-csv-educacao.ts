/**
 * @file apps/web/app/educacao/exportar-csv-educacao.ts
 * @description Monta o CSV de cada tópico do hub `/educacao` (dados no cliente).
 *
 * Qualidade 6 (exportar o que está na tela): o botão "Exportar CSV" do painel
 * baixa o conjunto do tópico ativo. Cada tópico tem sua função pequena para o
 * componente não virar um `if/else` gigante — e para o CSV de cada tema ser
 * revisável isoladamente. O download em si (Blob + link) fica no componente.
 */

import type { DepartamentoIntercambio, EditalProgramaIntercambio } from "@/lib/intercambio/tipos";
import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";
import type { GrupoPesquisa, Instituicao, ProjetoExtensao } from "@/lib/universidades/tipos";
import type { PeriodicoItem } from "./PainelEducacaoPeriodicos";
import type { MunicipioInep } from "./componentes/TopicoBasicaIdeb";
import type { TopicoEducacao } from "./componentes/KpisExecutivos";

export interface MetricasPeriodicosCsv {
  total_periodicos: number;
  total_fluxo_continuo: number;
  total_ciclicos_confirmados: number;
  gratuitos_diamond: number;
}

export interface CsvEducacaoContexto {
  topicoAtivo: TopicoEducacao;
  municipiosInep: MunicipioInep[];
  grupos: GrupoPesquisa[];
  projetos: ProjetoExtensao[];
  instituicoes: Instituicao[];
  programas: EditalProgramaIntercambio[];
  departamentos: DepartamentoIntercambio[];
  amostraEducacao: PeriodicoItem[];
  metricasPeriodicos: MetricasPeriodicosCsv;
  mapaUfInstituicao: Map<string, string>;
  panorama: PanoramaAcademico;
}

export interface CsvEducacao {
  nomeArquivo: string;
  cabecalhos: string[];
  linhas: Array<Array<string | number>>;
}

function csvBasica(ctx: CsvEducacaoContexto): CsvEducacao {
  return {
    nomeArquivo: "educacao-basica-censo-ideb",
    cabecalhos: ["Código IBGE", "Município", "População", "Escolas Públicas", "IDEB Inicial", "Meta 2025"],
    linhas: ctx.municipiosInep.map((m) => [
      `"${m.codigo_ibge}"`,
      `"${m.municipio}"`,
      m.populacao_estimada,
      m.escolas_publicas,
      m.ideb_anos_iniciais,
      m.ideb_projetado_2025,
    ]),
  };
}

function csvUniversidades(ctx: CsvEducacaoContexto): CsvEducacao {
  return {
    nomeArquivo: "universidades-grupos-pesquisa-cnpq",
    cabecalhos: ["Nome do Grupo", "Líder", "Instituição", "UF", "Grande Área", "Link CNPq"],
    linhas: ctx.grupos.map((g) => [
      `"${g.nome}"`,
      `"${g.lider || ""}"`,
      `"${g.instituicao}"`,
      `"${ctx.mapaUfInstituicao.get(g.instituicao.toUpperCase()) || ""}"`,
      `"${g.areaConhecimento || g.area || ""}"`,
      `"${g.fonteUrl || ""}"`,
    ]),
  };
}

function totalCategoria(panorama: PanoramaAcademico, chave: string): number {
  return panorama.porCategoria.find((c) => c.chave === chave)?.total ?? 0;
}

function csvPos(ctx: CsvEducacaoContexto): CsvEducacao {
  const p = ctx.panorama;
  return {
    nomeArquivo: "educacao-pos-graduacao-pesquisa",
    cabecalhos: ["Dimensão", "Métrica", "Valor medido", "Fonte"],
    linhas: [
      ["Pós-graduação", "Programas CAPES/Sucupira", p.capes.total, "CAPES/Sucupira"],
      ["Pós-graduação", "Instituições com programa", p.capes.instituicoes, "CAPES/Sucupira"],
      ["Pós-graduação", "Municípios com programa", p.capes.municipios, "CAPES/Sucupira"],
      ["Pesquisa e extensão", "Registros na expansão", p.totalExpansao, "Expansão Brasil e América Latina"],
      ["Pesquisa e extensão", "Projetos de pesquisa", totalCategoria(p, "pesquisa"), "Expansão"],
      ["Pesquisa e extensão", "Projetos de extensão", totalCategoria(p, "extensao"), "Expansão"],
      ["Pesquisa e extensão", "Grupos de estudo e pesquisa", totalCategoria(p, "grupos"), "Expansão"],
      ["Pesquisa e extensão", "Ligas acadêmicas", totalCategoria(p, "ligas"), "Expansão"],
      ["Pesquisa e extensão", "Instituições na expansão", p.cobertura.instituicoes, "Expansão"],
      ["Pesquisa e extensão", "Países cobertos", p.cobertura.paises, "Expansão"],
    ],
  };
}

function csvPeriodicos(ctx: CsvEducacaoContexto): CsvEducacao {
  return {
    nomeArquivo: "periodicos-cientificos-abertos",
    cabecalhos: ["Título", "País", "Instituição", "Periodicidade", "Modelo", "Sem APC (Diamante)", "ISSN"],
    linhas: ctx.amostraEducacao.map((p) => [
      `"${p.titulo}"`,
      `"${p.pais}"`,
      `"${p.instituicao}"`,
      `"${p.periodicidade}"`,
      `"${p.tipo_modelo}"`,
      p.gratuito_diamond ? "Sim" : "Não",
      `"${p.issn_eletronico || ""}"`,
    ]),
  };
}

function csvIntercambio(ctx: CsvEducacaoContexto): CsvEducacao {
  return {
    nomeArquivo: "intercambio-programas-mobilidade",
    cabecalhos: ["Programa", "Sigla", "Órgão Financiador", "Destino", "Benefícios", "URL Oficial"],
    linhas: ctx.programas.map((p) => [
      `"${p.nome}"`,
      `"${p.sigla}"`,
      `"${p.orgaoFinanciador}"`,
      `"${p.regiaoDestino}"`,
      `"${p.beneficios || ""}"`,
      `"${p.urlOficial || ""}"`,
    ]),
  };
}

function csvPanorama(ctx: CsvEducacaoContexto): CsvEducacao {
  return {
    nomeArquivo: "educacao-panorama-executivo",
    cabecalhos: ["Dimensão", "Métrica Chave", "Valor Medido", "Fonte Oficial"],
    linhas: [
      ["Educação Básica", "Escolas Catalogadas", 178416, "Censo Escolar / INEP"],
      ["Educação Básica", "Matrículas Totais", "47,3 milhões", "INEP / MEC"],
      ["Educação Básica", "IDEB Médio Anos Iniciais", 5.8, "INEP"],
      ["Universidades", "Grupos de Pesquisa CNPq", ctx.grupos.length, "DGP / CNPq"],
      ["Universidades", "Projetos de Extensão", ctx.projetos.length, "Universidades"],
      ["Periódicos", "Títulos Abertos no Mundo", ctx.metricasPeriodicos.total_periodicos, "DOAJ / SciELO"],
      ["Periódicos", "Títulos Sem Taxa APC (Diamante)", ctx.metricasPeriodicos.gratuitos_diamond, "DOAJ"],
      ["Mobilidade", "Programas de Bolsas Internacionais", ctx.programas.length, "Editais DRI"],
      ["Mobilidade", "Diretorias DRI Mapeadas", ctx.departamentos.length, "Relações Internacionais"],
    ],
  };
}

/** Escolhe o CSV do tópico ativo do painel. */
export function montarCsvEducacao(ctx: CsvEducacaoContexto): CsvEducacao {
  if (ctx.topicoAtivo === "basica") return csvBasica(ctx);
  if (ctx.topicoAtivo === "universidades") return csvUniversidades(ctx);
  if (ctx.topicoAtivo === "pos") return csvPos(ctx);
  if (ctx.topicoAtivo === "periodicos") return csvPeriodicos(ctx);
  if (ctx.topicoAtivo === "intercambio") return csvIntercambio(ctx);
  return csvPanorama(ctx);
}
