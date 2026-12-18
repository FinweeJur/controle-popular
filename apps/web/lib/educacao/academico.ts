/**
 * @file apps/web/lib/educacao/academico.ts
 * @description Consulta, filtro, ordenação e CSV do acervo acadêmico (servidor).
 *
 * Papel no portal: alimentar o tópico "Pós-Graduação e Pesquisa" do hub
 * `/educacao` e a rota `/api/academico` com os dados que vieram do Antigravity:
 *
 * - `data/academico/panorama.json`      resumo/facetas (12 KB, importado no build)
 * - `data/academico/pos-capes.json.gz`  CAPES/Sucupira, 4.683 programas
 * - `data/academico/catalogo-*.json.gz` pesquisa, extensão, grupos e ligas
 *
 * POR QUE O ARQUIVO GRANDE NÃO VAI COMO PROP (AGENTS 5.1)
 * A expansão tem 228.192 linhas. Mandar isso para o navegador ou como prop de
 * componente de cliente estouraria o payload. Por isso a leitura, o filtro, a
 * ordenação e a paginação rodam AQUI, no servidor, e a tela recebe 20 linhas
 * por vez. O arquivo comprimido fica fora do bundle do cliente e é carregado
 * sob demanda por categoria (só a categoria pedida é descomprimida).
 *
 * POR QUE GZIP + TABELA EM COLUNAS
 * O CSV mestre tem ~103 MB; o objeto JSON ingênuo passaria de 160 MB. Em
 * colunas com dicionário (universidade, fonte, área repetem muito) e gzip o
 * total cai para ~10 MB no repositório e o contexto de build do Docker cabe no
 * teto de 256 MB. O formato é gerado e conferido por
 * `scripts/importar-academico-antigravity.py`.
 *
 * REGRAS DE DADOS (revisão de 18/12/2026):
 * - 228.192 linhas preservadas, sem deduplicação automática: `codigo_externo`
 *   é código de recurso CKAN e se repete entre categorias diferentes.
 * - `status` desalinhado em 331 linhas de EXTENSÃO virou "Não informado na
 *   fonte" na importação; o resumo registra a contagem em `qualidade`.
 * - CPF: varredura mod-11 nos campos não achou documento de pessoa; os códigos
 *   CAPES de 11 dígitos tem sufixo (11001011075P1) e não são CPF.
 * - Contatos (nome, e-mail, telefone) são os publicados pela fonte oficial;
 *   a tela mostra a origem do e-mail (`origem_email`) ao lado do contato.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { semAcento, separarPalavras } from "@/lib/busca/normalizar";
import { PANORAMA_ACADEMICO } from "./panorama-academico";
import type {
  ConjuntoAcademico,
  ContagemRotulo,
  FiltroAcademico,
  ItemCatalogo,
  ItemPos,
  PaginaAcademico,
} from "./academico-tipos";

/** Resumo medido do acervo (reexportado para quem já importa `academico.ts`). */
export const PANORAMA = PANORAMA_ACADEMICO;

/** Um arquivo compacto por conjunto: carregado só quando aquele conjunto é pedido. */
const ARQUIVOS: Record<ConjuntoAcademico, string> = {
  capes: "pos-capes.json.gz",
  pesquisa: "catalogo-pesquisa.json.gz",
  extensao: "catalogo-extensao.json.gz",
  grupos: "catalogo-grupos.json.gz",
  ligas: "catalogo-ligas.json.gz",
};

interface TabelaBruta {
  versao: number;
  geradoEm: string;
  campos: string[];
  dicionarios: Record<string, string[]>;
  colunas: Array<Array<string | number>>;
}

/** Tabela em colunas já carregada; leitura e cache vivem no servidor. */
export interface Tabela {
  campos: string[];
  indice: Record<string, number>;
  dicionarios: Record<string, string[]>;
  colunas: Array<Array<string | number>>;
  total: number;
  geradoEm: string;
  /** Cache do texto normalizado por linha, quando alguma busca textual é feita. */
  busca?: string[];
}

/** Um leitor de coluna devolve o valor já decodificado para uma linha. */
type LeitorLinha = (linha: number) => string;

/** Pedido de leitura de uma célula: objeto para não espalhar primitivos. */
interface CelulaConsulta {
  tabela: Tabela;
  campo: string;
  linha: number;
}

/** Regra de faceta: igualdade ou "contém" sobre uma coluna. */
interface Regra {
  campo: string;
  valor: string;
  modo: "igual" | "contem";
}

interface Alvo {
  leitor: LeitorLinha;
  alvo: string;
  modo: Regra["modo"];
}

interface ConsultaIndices {
  tabela: Tabela;
  regras: Regra[];
  q?: string;
  camposBusca: string[];
}

interface ConsultaOrdem {
  tabela: Tabela;
  indices: number[];
  campo?: string;
  direcao?: string;
}

interface ConsultaPagina {
  total: number;
  pagina?: number;
  porPagina?: number;
}

interface EstadoCsv {
  leitores: LeitorLinha[];
  indices: number[];
  prefixo?: string;
  cabecalho: string;
  cursor: number;
  iniciado: boolean;
}

const cache = new Map<ConjuntoAcademico, Tabela>();

/** Lê e descomprime um arquivo de catálogo. Cacheado por conjunto. */
function carregarTabela(conjunto: ConjuntoAcademico): Tabela {
  const aberta = cache.get(conjunto);
  if (aberta) return aberta;

  const arquivo = path.join(process.cwd(), "data", "academico", ARQUIVOS[conjunto]);
  const bruto = JSON.parse(gunzipSync(readFileSync(arquivo)).toString("utf8")) as TabelaBruta;
  const indice: Record<string, number> = {};
  bruto.campos.forEach((campo, i) => {
    indice[campo] = i;
  });
  const tabela: Tabela = {
    campos: bruto.campos,
    indice,
    dicionarios: bruto.dicionarios ?? {},
    colunas: bruto.colunas,
    total: bruto.colunas[0]?.length ?? 0,
    geradoEm: bruto.geradoEm,
  };
  cache.set(conjunto, tabela);
  return tabela;
}

/**
 * Abre uma coluna uma vez e devolve um leitor por linha.
 *
 * É o atalho para os laços de 197 mil linhas: o dicionário é resolvido uma
 * vez, não a cada célula. O parâmetro é objeto porque a função tem só um
 * argumento lógico (a coluna) — e o CodeScene mede a proporção de primitivos.
 */
function abrirColuna(acesso: { tabela: Tabela; campo: string }): LeitorLinha {
  const c = acesso.tabela.indice[acesso.campo];
  if (c === undefined) return () => "";
  const dados = acesso.tabela.colunas[c];
  const dicionario = acesso.tabela.dicionarios[acesso.campo];
  if (dicionario) {
    return (linha) => dicionario[Number(dados[linha])] ?? "";
  }
  return (linha) => (dados[linha] === undefined ? "" : String(dados[linha]));
}

/** Valor de uma célula (caminho avulso, fora dos laços grandes). */
function valor(celula: CelulaConsulta): string {
  const c = celula.tabela.indice[celula.campo];
  if (c === undefined) return "";
  const bruto = celula.tabela.colunas[c][celula.linha];
  const dicionario = celula.tabela.dicionarios[celula.campo];
  if (dicionario) return dicionario[Number(bruto)] ?? "";
  return bruto === undefined || bruto === null ? "" : String(bruto);
}

/** Índice de busca textual por linha; monta uma vez e guarda na tabela. */
function garantirBusca(consulta: { tabela: Tabela; campos: string[] }): string[] {
  if (consulta.tabela.busca) return consulta.tabela.busca;
  const leitores = consulta.campos.map((campo) =>
    abrirColuna({ tabela: consulta.tabela, campo })
  );
  const total = consulta.tabela.total;
  const busca = new Array<string>(total);
  for (let i = 0; i < total; i++) {
    let texto = "";
    for (const ler of leitores) {
      const v = ler(i);
      if (v) texto += (texto ? " " : "") + v;
    }
    busca[i] = semAcento(texto);
  }
  consulta.tabela.busca = busca;
  return busca;
}

/** A linha passa por todas as facetas? Para na primeira que falha. */
function linhaPassaFacetas(alvos: Alvo[], linha: number): boolean {
  for (const alvo of alvos) {
    const atual = semAcento(alvo.leitor(linha));
    const casou = alvo.modo === "igual" ? atual === alvo.alvo : atual.includes(alvo.alvo);
    if (!casou) return false;
  }
  return true;
}

/** A linha contém todos os termos digitados? (E, não OU) */
function textoContemTermos(consulta: { texto: string; termos: string[] }): boolean {
  for (const termo of consulta.termos) {
    if (!consulta.texto.includes(termo)) return false;
  }
  return true;
}

/** Monta os leitores das regras uma vez (alvo já normalizado). */
function prepararAlvos(consulta: { tabela: Tabela; regras: Regra[] }): Alvo[] {
  return consulta.regras.map((r) => ({
    leitor: abrirColuna({ tabela: consulta.tabela, campo: r.campo }),
    alvo: semAcento(r.valor),
    modo: r.modo,
  }));
}

/** Aplica facetas e busca textual; devolve os índices das linhas. */
function selecionarIndices(consulta: ConsultaIndices): number[] {
  const termos = separarPalavras(consulta.q ?? "");
  const busca = termos.length > 0 ? garantirBusca({
    tabela: consulta.tabela,
    campos: consulta.camposBusca,
  }) : null;
  const alvos = prepararAlvos({ tabela: consulta.tabela, regras: consulta.regras });
  const indices: number[] = [];

  for (let i = 0; i < consulta.tabela.total; i++) {
    if (!linhaPassaFacetas(alvos, i)) continue;
    if (busca && !textoContemTermos({ texto: busca[i], termos })) continue;
    indices.push(i);
  }
  return indices;
}

/** Converte a chave em número quando é número mesmo; vazio não é zero. */
function comoNumero(chave: string): number | null {
  if (chave === "") return null;
  const n = Number(chave);
  return Number.isFinite(n) ? n : null;
}

/** Compara duas chaves normalizadas: número como número, texto em pt-BR. */
function compararChaves(par: { a: string; b: string }): number {
  const na = comoNumero(par.a);
  const nb = comoNumero(par.b);
  if (na !== null && nb !== null) return na - nb;
  return par.a.localeCompare(par.b, "pt-BR", { numeric: true, sensitivity: "base" });
}

/** Ordena os índices por uma coluna, preservando a ordem original no empate. */
function ordenarIndices(consulta: ConsultaOrdem): number[] {
  if (!consulta.campo || consulta.tabela.indice[consulta.campo] === undefined) {
    return consulta.indices;
  }
  const ler = abrirColuna({ tabela: consulta.tabela, campo: consulta.campo });
  const desc = (consulta.direcao ?? "asc").toLowerCase() === "desc";
  const chaves = new Map<number, string>();
  for (const i of consulta.indices) chaves.set(i, semAcento(ler(i)));
  return [...consulta.indices].sort((a, b) => {
    const r = compararChaves({ a: chaves.get(a) ?? "", b: chaves.get(b) ?? "" });
    return desc ? -r : r;
  });
}

/** Fecha o recorte em página (1..páginas), limitado a 100 itens por página. */
function paginar(consulta: ConsultaPagina) {
  const porPagina = Math.min(Math.max(consulta.porPagina || 20, 1), 100);
  const paginas = Math.max(1, Math.ceil(consulta.total / porPagina));
  const pagina = Math.min(Math.max(consulta.pagina || 1, 1), paginas);
  const inicio = (pagina - 1) * porPagina;
  return { pagina, paginas, porPagina, inicio };
}

/** Separa uma lista da fonte (e-mails ou links) e descarta vazios. */
function listaSeparada(entrada: { texto: string; separador: RegExp }): string[] {
  return entrada.texto
    .split(entrada.separador)
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Mapeia campo de origem → propriedade camelCase do objeto de saída. */
const MAPA_POS: Array<[chave: keyof ItemPos, campo: string]> = [
  ["nome", "nome"],
  ["email", "email"],
  ["curso", "curso"],
  ["universidade", "universidade"],
  ["grausOfertados", "graus_ofertados"],
  ["modalidade", "modalidade"],
  ["modalidadeEnsino", "modalidade_ensino"],
  ["nomePrograma", "nome_programa"],
  ["codigoPrograma", "codigo_programa"],
  ["conceitoCapes", "conceito_capes"],
  ["siglaIes", "sigla_ies"],
  ["iesAssociadas", "ies_associadas"],
  ["uf", "uf"],
  ["municipio", "municipio"],
  ["regiao", "regiao"],
  ["grandeArea", "grande_area"],
  ["areaAvaliacao", "area_avaliacao"],
  ["origemEmail", "origem_email"],
  ["siteUrl", "site_url"],
  ["telefone", "telefone"],
];

const MAPA_CATALOGO: Array<[chave: keyof Omit<ItemCatalogo, "categoria" | "emails" | "redesSociais" | "linksPrincipais">, campo: string]> = [
  ["subtipo", "subtipo"],
  ["titulo", "titulo"],
  ["responsavel", "responsavel"],
  ["origemEmail", "origem_email"],
  ["telefone", "telefone"],
  ["universidade", "universidade"],
  ["siglaIes", "sigla_ies"],
  ["pais", "pais"],
  ["estadoRegiao", "estado_regiao"],
  ["municipio", "municipio"],
  ["areaConhecimento", "area_conhecimento"],
  ["status", "status"],
  ["anoReferencia", "ano_referencia"],
  ["vinculoPpgUnidade", "vinculo_ppg_unidade"],
  ["codigoExterno", "codigo_externo"],
  ["fonte", "fonte"],
];

/** Decodifica uma linha da CAPES para o objeto que a tela entende. */
function decodificarPos(tabela: Tabela, linha: number): ItemPos {
  const registro: Record<string, string> = {};
  for (const [destino, campo] of MAPA_POS) {
    registro[destino] = valor({ tabela, campo, linha });
  }
  return registro as unknown as ItemPos;
}

/** Decodifica uma linha do catálogo de pesquisa/extensão/grupos/ligas. */
function decodificarCatalogo(
  tabela: Tabela,
  linha: number,
  categoria: string
): ItemCatalogo {
  const registro: Record<string, unknown> = { categoria };
  for (const [destino, campo] of MAPA_CATALOGO) {
    registro[destino] = valor({ tabela, campo, linha });
  }
  registro.emails = listaSeparada({
    texto: valor({ tabela, campo: "email", linha }),
    separador: /[;,]/,
  });
  registro.redesSociais = listaSeparada({
    texto: valor({ tabela, campo: "redes_sociais", linha }),
    separador: /;/,
  });
  registro.linksPrincipais = listaSeparada({
    texto: valor({ tabela, campo: "links_principais", linha }),
    separador: /;/,
  });
  return registro as unknown as ItemCatalogo;
}

const CAMPOS_BUSCA_CAPES = [
  "nome",
  "curso",
  "nome_programa",
  "universidade",
  "sigla_ies",
  "municipio",
  "uf",
  "grande_area",
  "area_avaliacao",
  "email",
];

const CAMPOS_BUSCA_CATALOGO = [
  "titulo",
  "responsavel",
  "universidade",
  "sigla_ies",
  "area_conhecimento",
  "municipio",
  "estado_regiao",
  "pais",
  "subtipo",
  "fonte",
  "vinculo_ppg_unidade",
  "email",
  "status",
];

const ORDEM_CAPES: Record<string, string> = {
  nome: "nome",
  curso: "curso",
  universidade: "universidade",
  uf: "uf",
  conceito: "conceito_capes",
  grandeArea: "grande_area",
  areaAvaliacao: "area_avaliacao",
  regiao: "regiao",
  municipio: "municipio",
};

const ORDEM_CATALOGO: Record<string, string> = {
  titulo: "titulo",
  ano: "ano_referencia",
  universidade: "universidade",
  responsavel: "responsavel",
  area: "area_conhecimento",
  pais: "pais",
  estado: "estado_regiao",
  fonte: "fonte",
};

/** Cria uma regra de faceta quando o valor veio preenchido da URL. */
function regraSePreenchido(config: {
  campo: string;
  valor?: string;
  modo?: Regra["modo"];
}): Regra[] {
  const v = (config.valor ?? "").trim();
  if (!v) return [];
  return [{ campo: config.campo, valor: v, modo: config.modo ?? "igual" }];
}

function regrasCapes(filtro: FiltroAcademico): Regra[] {
  return [
    ...regraSePreenchido({ campo: "uf", valor: filtro.uf }),
    ...regraSePreenchido({ campo: "regiao", valor: filtro.regiao }),
    ...regraSePreenchido({ campo: "grande_area", valor: filtro.grandeArea }),
    ...regraSePreenchido({ campo: "graus_ofertados", valor: filtro.grau }),
    ...regraSePreenchido({ campo: "modalidade", valor: filtro.modalidade }),
    ...regraSePreenchido({ campo: "conceito_capes", valor: filtro.conceito }),
  ];
}

function regrasCatalogo(filtro: FiltroAcademico): Regra[] {
  return [
    ...regraSePreenchido({ campo: "pais", valor: filtro.pais }),
    ...regraSePreenchido({ campo: "estado_regiao", valor: filtro.uf }),
    ...regraSePreenchido({ campo: "ano_referencia", valor: filtro.ano }),
    ...regraSePreenchido({ campo: "fonte", valor: filtro.fonte }),
    ...regraSePreenchido({ campo: "status", valor: filtro.status }),
    ...regraSePreenchido({ campo: "area_conhecimento", valor: filtro.area, modo: "contem" }),
  ];
}

/** Aplica o filtro sobre a tabela pedida e devolve os índices em ordem. */
function selecionarConjunto(entrada: {
  conjunto: ConjuntoAcademico;
  filtro: FiltroAcademico;
}): { tabela: Tabela; indices: number[] } {
  const { conjunto, filtro } = entrada;
  const tabela = carregarTabela(conjunto);
  const capes = conjunto === "capes";
  const indices = selecionarIndices({
    tabela,
    regras: capes ? regrasCapes(filtro) : regrasCatalogo(filtro),
    q: filtro.q?.trim(),
    camposBusca: capes ? CAMPOS_BUSCA_CAPES : CAMPOS_BUSCA_CATALOGO,
  });
  const mapa = capes ? ORDEM_CAPES : ORDEM_CATALOGO;
  return {
    tabela,
    indices: ordenarIndices({
      tabela,
      indices,
      campo: filtro.ordem ? mapa[filtro.ordem] : undefined,
      direcao: filtro.direcao,
    }),
  };
}

/** Conta registros por ano de referência (gráfico do recorte). */
function contarPorAno(entrada: { tabela: Tabela; indices: number[] }): ContagemRotulo[] {
  const lerAno = abrirColuna({ tabela: entrada.tabela, campo: "ano_referencia" });
  const contagem = new Map<string, number>();
  for (const i of entrada.indices) {
    const ano = lerAno(i).trim();
    if (!ano) continue;
    contagem.set(ano, (contagem.get(ano) ?? 0) + 1);
  }
  return [...contagem.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "pt-BR", { numeric: true }))
    .map(([rotulo, total]) => ({ rotulo, total }));
}

/**
 * Busca paginada de um dos cinco conjuntos. É a única porta que a rota
 * `/api/academico` usa; devolve itens prontos e a contagem total do filtro.
 */
export function buscarAcademico(
  conjunto: ConjuntoAcademico,
  filtro: FiltroAcademico
): PaginaAcademico<ItemPos | ItemCatalogo> {
  const { tabela, indices } = selecionarConjunto({ conjunto, filtro });
  const total = indices.length;
  const paginaInfo = paginar({
    total,
    pagina: filtro.pagina,
    porPagina: filtro.porPagina,
  });
  const fatia = indices.slice(paginaInfo.inicio, paginaInfo.inicio + paginaInfo.porPagina);
  const itens: Array<ItemPos | ItemCatalogo> =
    conjunto === "capes"
      ? fatia.map((i) => decodificarPos(tabela, i))
      : fatia.map((i) => decodificarCatalogo(tabela, i, conjunto));

  return {
    conjunto,
    total,
    totalGeral: tabela.total,
    pagina: paginaInfo.pagina,
    paginas: paginaInfo.paginas,
    porPagina: paginaInfo.porPagina,
    itens,
    porAno: conjunto === "capes" ? [] : contarPorAno({ tabela, indices }),
  };
}

/** Célula CSV entre aspas duplas, com quebra de linha virando espaço. */
function celulaCsv(texto: string): string {
  return `"${(texto ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
}

const CABECALHO_CAPES = [
  "Nome do coordenador",
  "E-mail",
  "Curso",
  "Universidade",
  "Graus ofertados",
  "Modalidade",
  "Modalidade de ensino",
  "Nome do programa",
  "Código do programa",
  "Conceito CAPES",
  "Sigla IES",
  "IES associadas",
  "UF",
  "Município",
  "Região",
  "Grande área",
  "Área de avaliação",
  "Origem do e-mail",
  "Site",
  "Telefone",
];

const CAMPOS_CSV_CAPES = [
  "nome",
  "email",
  "curso",
  "universidade",
  "graus_ofertados",
  "modalidade",
  "modalidade_ensino",
  "nome_programa",
  "codigo_programa",
  "conceito_capes",
  "sigla_ies",
  "ies_associadas",
  "uf",
  "municipio",
  "regiao",
  "grande_area",
  "area_avaliacao",
  "origem_email",
  "site_url",
  "telefone",
];

const CABECALHO_CATALOGO = [
  "Categoria",
  "Subtipo",
  "Título",
  "Responsável",
  "E-mail",
  "Origem do e-mail",
  "Telefone",
  "Redes sociais",
  "Links principais",
  "Universidade",
  "Sigla IES",
  "País",
  "Estado/Região",
  "Município",
  "Área do conhecimento",
  "Situação",
  "Ano de referência",
  "Vínculo PPG/unidade",
  "Código externo",
  "Fonte",
];

const CAMPOS_CSV_CATALOGO = [
  "subtipo",
  "titulo",
  "responsavel",
  "email",
  "origem_email",
  "telefone",
  "redes_sociais",
  "links_principais",
  "universidade",
  "sigla_ies",
  "pais",
  "estado_regiao",
  "municipio",
  "area_conhecimento",
  "status",
  "ano_referencia",
  "vinculo_ppg_unidade",
  "codigo_externo",
  "fonte",
];

/** Monta uma linha de CSV a partir dos leitores já abertos. */
function linhaCsv(estado: {
  leitores: LeitorLinha[];
  linha: number;
  prefixo?: string;
}): string {
  const valores = estado.leitores.map((ler) => celulaCsv(ler(estado.linha)));
  if (estado.prefixo !== undefined) valores.unshift(celulaCsv(estado.prefixo));
  return valores.join(";") + "\r\n";
}

/** Monta o próximo bloco de 500 linhas e avança o cursor. */
function proxBlocoCsv(estado: EstadoCsv): string {
  const fim = Math.min(estado.cursor + 500, estado.indices.length);
  let bloco = "";
  for (let k = estado.cursor; k < fim; k++) {
    bloco += linhaCsv({
      leitores: estado.leitores,
      linha: estado.indices[k],
      prefixo: estado.prefixo,
    });
  }
  estado.cursor = fim;
  return bloco;
}

/** Prepara o estado do fluxo CSV (cabeçalho, leitores e prefixo). */
function prepararCsv(conjunto: ConjuntoAcademico, filtro: FiltroAcademico): EstadoCsv {
  const { tabela, indices } = selecionarConjunto({ conjunto, filtro });
  const capes = conjunto === "capes";
  const campos = capes ? CAMPOS_CSV_CAPES : CAMPOS_CSV_CATALOGO;
  const cabecalho = (capes ? CABECALHO_CAPES : CABECALHO_CATALOGO).map(celulaCsv).join(";");
  return {
    leitores: campos.map((campo) => abrirColuna({ tabela, campo })),
    indices,
    prefixo: capes ? undefined : conjunto,
    cabecalho,
    cursor: 0,
    iniciado: false,
  };
}

/**
 * Gera o CSV do recorte filtrado (todas as linhas, não só a página visível),
 * com BOM UTF-8 e ';' para abrir direto no Excel brasileiro.
 *
 * Em fluxo (ReadableStream) para o recorte grande não virar string de dezenas
 * de MB na memória do pod: o total de linhas fica em memória, mas o texto sai
 * em blocos de 500 linhas.
 */
export function gerarCsvAcademico(
  conjunto: ConjuntoAcademico,
  filtro: FiltroAcademico
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const estado = prepararCsv(conjunto, filtro);

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (!estado.iniciado) {
        estado.iniciado = true;
        controller.enqueue(encoder.encode(`\uFEFF${estado.cabecalho}\r\n`));
        return;
      }
      if (estado.cursor >= estado.indices.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(proxBlocoCsv(estado)));
    },
  });
}

/** Interpreta os parâmetros da URL com a mesma normalização de todos os filtros. */
export function filtroDaUrl(sp: URLSearchParams): FiltroAcademico {
  const textos: Record<string, string | undefined> = {};
  for (const chave of [
    "q",
    "uf",
    "pais",
    "regiao",
    "grandeArea",
    "grau",
    "modalidade",
    "conceito",
    "ano",
    "fonte",
    "status",
    "area",
    "ordem",
    "direcao",
  ]) {
    const v = sp.get(chave);
    textos[chave] = v && v.trim() ? v.trim() : undefined;
  }
  const numero = (chave: string): number | undefined => {
    const v = sp.get(chave);
    if (!v || !v.trim()) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    ...textos,
    pagina: numero("pagina"),
    porPagina: numero("porPagina"),
  } as FiltroAcademico;
}

/** Valida o nome do conjunto vindo da URL. */
export function ehConjuntoAcademico(valor: string): valor is ConjuntoAcademico {
  return (
    valor === "capes" ||
    valor === "pesquisa" ||
    valor === "extensao" ||
    valor === "grupos" ||
    valor === "ligas"
  );
}
