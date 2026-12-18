/**
 * @file apps/web/lib/educacao/academico-tipos.ts
 * @description Tipos e rótulos do acervo acadêmico (CAPES + Brasil/América Latina).
 *
 * Papel no portal: ser a fronteira segura entre servidor e cliente. Só tipos,
 * constantes e funções puras de exibição moram aqui — nada de `fs`, `zlib` nem
 * import de JSON grande. O componente cliente importa este arquivo; o loader
 * pesado mora em `academico.ts`, que roda só no servidor.
 *
 * Fonte oficial:
 * - Pós-graduação Stricto Sensu: CAPES / Sucupira (4.683 programas, 2026).
 * - Expansão Brasil + América Latina: CAPES Sucupira Projetos 2024, portais
 *   CKAN de universidades e institutos federais, MinCiencias (Colômbia), ANID
 *   (Chile), PROCIENCIA/CONCYTEC (Peru), MinCyT/CONICET (Argentina), CLACSO,
 *   ABLAC, ABNc, SBN/ABOT, DCFMUSP, DCC UNIFESP, PROEC UNIFAL-MG e outros.
 * - O arquivo compacto é gerado por `scripts/importar-academico-antigravity.py`
 *   a partir dos CSVs de `X:\DevCoder\Antigravity\output`.
 *
 * Regra editorial (QUALIDADES-DA-INFORMACAO.md): todo número exibido é
 * medido do arquivo; nada é digitado à mão. Campo vazio significa "a fonte não
 * publica" — nunca preenchido por suposição.
 */

/** Conjuntos consultáveis no hub: um CAPES e quatro categorias da expansão. */
export type ConjuntoAcademico =
  | "capes"
  | "pesquisa"
  | "extensao"
  | "grupos"
  | "ligas";

/** Nome legível de cada conjunto, na ordem em que a tela apresenta. */
export const CONJUNTOS_ACADEMICOS: Array<{
  chave: ConjuntoAcademico;
  rotulo: string;
  curto: string;
}> = [
  { chave: "capes", rotulo: "Pós-graduação CAPES", curto: "CAPES" },
  { chave: "pesquisa", rotulo: "Projetos de pesquisa", curto: "Pesquisa" },
  { chave: "extensao", rotulo: "Projetos de extensão", curto: "Extensão" },
  { chave: "grupos", rotulo: "Grupos de estudo e pesquisa", curto: "Grupos" },
  { chave: "ligas", rotulo: "Ligas acadêmicas", curto: "Ligas" },
];

/** Item de contagem usado nos gráficos e cartões (rótulo + total). */
export interface ContagemRotulo {
  rotulo: string;
  total: number;
}

/** Resumo de uma categoria da expansão. */
export interface CategoriaResumo {
  chave: "pesquisa" | "extensao" | "grupos" | "ligas";
  rotulo: string;
  total: number;
  comEmail: number;
  comTelefone: number;
  comLinks: number;
  comRedes: number;
}

/** Resumo medido da CAPES/Sucupira. */
export interface ResumoCapes {
  total: number;
  comEmail: number;
  comTelefone: number;
  comSite: number;
  instituicoes: number;
  municipios: number;
  porRegiao: ContagemRotulo[];
  porGrau: ContagemRotulo[];
  porModalidade: ContagemRotulo[];
  porGrandeArea: ContagemRotulo[];
  porConceito: ContagemRotulo[];
  porUf: ContagemRotulo[];
  topInstituicoes: ContagemRotulo[];
  areasAvaliacao: number;
  porOrigemEmail: ContagemRotulo[];
}

/** Estrutura de `apps/web/data/academico/panorama.json`. */
export interface PanoramaAcademico {
  geradoEm: string;
  fontes: {
    capes: { nome: string; url: string; rotulo: string };
    expansao: { nome: string; url: string; rotulo: string };
    revisadoEm: string;
  };
  totalExpansao: number;
  porCategoria: CategoriaResumo[];
  porPais: ContagemRotulo[];
  ufBrasil: ContagemRotulo[];
  porGrandeArea: ContagemRotulo[];
  totalAreas: number;
  porAno: ContagemRotulo[];
  porFonte: ContagemRotulo[];
  totalFontes: number;
  porStatus: ContagemRotulo[];
  topInstituicoes: ContagemRotulo[];
  cobertura: {
    comEmail: number;
    comTelefone: number;
    comLinks: number;
    comRedes: number;
    semResponsavel: number;
    semUniversidade: number;
    instituicoes: number;
    paises: number;
  };
  qualidade: {
    linhasPreservadas: boolean;
    statusNaoInformado: number;
    emailsValidos: number;
    codigosExternosRepetidos: number;
    linhasEmCodigosRepetidos: number;
    titulosInstituicaoRepetidos: number;
    linhasEmTitulosRepetidos: number;
    cpfAcertos: number;
    cpfCampos: Record<string, number>;
  };
  capes: ResumoCapes;
}

/** Um programa de pós-graduação Stricto Sensu da CAPES/Sucupira. */
export interface ItemPos {
  nome: string;
  email: string;
  curso: string;
  universidade: string;
  grausOfertados: string;
  modalidade: string;
  modalidadeEnsino: string;
  nomePrograma: string;
  codigoPrograma: string;
  conceitoCapes: string;
  siglaIes: string;
  iesAssociadas: string;
  uf: string;
  municipio: string;
  regiao: string;
  grandeArea: string;
  areaAvaliacao: string;
  origemEmail: string;
  siteUrl: string;
  telefone: string;
}

/** Um registro do catálogo Brasil/América Latina (pesquisa, extensão, grupo ou liga). */
export interface ItemCatalogo {
  categoria: string;
  subtipo: string;
  titulo: string;
  responsavel: string;
  emails: string[];
  origemEmail: string;
  telefone: string;
  redesSociais: string[];
  linksPrincipais: string[];
  universidade: string;
  siglaIes: string;
  pais: string;
  estadoRegiao: string;
  municipio: string;
  areaConhecimento: string;
  status: string;
  anoReferencia: string;
  vinculoPpgUnidade: string;
  codigoExterno: string;
  fonte: string;
}

/** Resposta paginada da API para um dos conjuntos. */
export interface PaginaAcademico<T> {
  conjunto: ConjuntoAcademico;
  total: number;
  totalGeral: number;
  pagina: number;
  paginas: number;
  porPagina: number;
  itens: T[];
  /** Distribuição por ano do recorte filtrado (para o gráfico da busca). */
  porAno: ContagemRotulo[];
}

/** Filtros aceitos pela rota `/api/academico`. */
export interface FiltroAcademico {
  q?: string;
  uf?: string;
  pais?: string;
  regiao?: string;
  grandeArea?: string;
  grau?: string;
  modalidade?: string;
  conceito?: string;
  ano?: string;
  fonte?: string;
  status?: string;
  area?: string;
  ordem?: string;
  direcao?: string;
  pagina?: number;
  porPagina?: number;
}

/** Traduz o código de origem do e-mail para linguagem de gente. */
export function rotuloOrigemEmail(codigo: string): string {
  const mapa: Record<string, string> = {
    CAPES_SUCUPIRA: "Cadastro CAPES/Sucupira",
    CAPES_IES: "Cadastro da instituição na CAPES",
    ENRIQUECIDO_SITE: "Enriquecido no site oficial",
    DIRETO_FONTE: "Publicado na fonte oficial",
    HERDADO_PPG_CAPES: "Herdado do PPG na CAPES",
    NAO_ENCONTRADO: "Não publicado pela fonte",
  };
  return mapa[codigo] ?? codigo ?? "";
}

/** Nome acessível do conceito CAPES. */
export function rotuloConceitoCapes(conceito: string): string {
  const c = (conceito || "").trim().toUpperCase();
  if (!c) return "Sem conceito publicado";
  if (c === "A") return "Conceito A (rede de mestrado profissional)";
  return `Conceito CAPES ${c}`;
}

/** Normaliza URL para exibição segura: só http(s) vira link clicável. */
export function urlSegura(url: string): string | null {
  const v = (url || "").trim();
  if (!/^https?:\/\//i.test(v)) return null;
  return v;
}
