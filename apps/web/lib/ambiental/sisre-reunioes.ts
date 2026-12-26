/**
 * apps/web/lib/ambiental/sisre-reunioes.ts
 *
 * Reuniões públicas dos conselhos do SISEMA (SISRE - Portal Ecosistemas):
 * CBHs, UCs, CA/IEF, CERH e COPAM. Server-only: lê o JSON de
 * `data/ambiental/sisre-reunioes.json` (19 MB) com `fs`, por isso o cliente
 * recebe só a página pedida e os agregados.
 *
 * Fonte oficial: Portal Ecosistemas -> Transparência -> Sistema de Reuniões
 * (`https://ecosistemas.meioambiente.mg.gov.br/sisre-ui/conselhos-transparencia`),
 * API pública `/sisre-api/api/publico`. Coletor:
 * `scripts/coletar-sisre-reunioes.py`.
 *
 * Regras que a página herda daqui:
 * - nada de CPF/usuário/auditoria: o coletor já descartou na origem;
 * - busca tolerante a acento/caixa, filtros por faceta real e ordenação;
 * - `resumo` e `tags` vêm prontos do coletor (determinísticos, em português);
 * - CSV com `;` e BOM UTF-8, só do que está filtrado.
 */
import { lerDadoDeArquivo } from "./dado-de-arquivo";
import { semAcento } from "@/lib/busca/normalizar";

export interface SisreDocumento {
  id_arquivo_reuniao: number;
  id_tipo_campo: number | null;
  tipo: string | null;
  nome: string | null;
  extensao: string | null;
  descricao: string | null;
  id_municipio: number | null;
  municipio: SisreMunicipio | null;
  url: string;
}

export interface SisreUnidade {
  id_estrut_org: number | null;
  descricao: string | null;
  sigla: string | null;
}

export interface SisreMunicipio {
  id_municipio: number | null;
  municipio: string | null;
  cod_ibge: string | null;
  localidade: string | null;
  tipo_localidade: string | null;
}

export interface SisreReuniao {
  id_reuniao: number;
  id_conselho: number;
  conselho: string;
  titulo: string | null;
  sobre_reuniao: string | null;
  data: string | null;
  data_postagem: string | null;
  horario: string | null;
  endereco: string | null;
  status: boolean | null;
  id_municipio: number | null;
  unidades: SisreUnidade[];
  subunidades: SisreUnidade[];
  municipios: SisreMunicipio[];
  documentos: SisreDocumento[];
  links: { pagina: string; api_detalhe: string };
  resumo: string;
  tags: string[];
}

export interface SisreConselhoMeta {
  id: number;
  slug: string;
  sigla: string;
  nome: string;
  orgao: string;
  ordem: number;
  total: number;
  total_documentos: number;
  url_pagina: string;
  url_api_lista: string;
}

export interface SisreMeta {
  fonte: string;
  orgaos: string;
  url_pagina: string;
  url_api: string;
  coletado_em: string;
  robots_txt: string;
  coleta: string;
  campos_descartados: string[];
  total_reunioes: number;
  total_documentos: number;
  conselhos: SisreConselhoMeta[];
  nota_links: string;
}

export interface SisreArquivo {
  meta: SisreMeta;
  reunioes: SisreReuniao[];
}

export const ORDENACOES = ["data", "titulo", "conselho", "municipio", "documentos"] as const;
export type OrdenacaoSisre = (typeof ORDENACOES)[number];
export type DirecaoSisre = "asc" | "desc";

export interface FiltroSisre {
  q?: string;
  conselho?: string;
  ano?: string;
  tag?: string;
  tipo?: string;
  unidade?: string;
  municipio?: string;
  ordenar?: OrdenacaoSisre | string;
  direcao?: DirecaoSisre | string;
  pagina?: number;
  porPagina?: number;
}

export interface ItemGraficoSisre {
  rotulo: string;
  valor: number;
}

export interface ResultadoBuscaSisre {
  total: number;
  totalDocumentos: number;
  pagina: number;
  paginas: number;
  porAno: ItemGraficoSisre[];
  porConselho: ItemGraficoSisre[];
  itens: SisreReuniao[];
}

export interface ResumoSisre {
  fonte: string;
  orgaos: string;
  urlPagina: string;
  urlApi: string;
  coletadoEm: string;
  totalReunioes: number;
  totalDocumentos: number;
  totalConselhosComReuniao: number;
  totalConselhos: number;
  totalMunicipios: number;
  anoInicial: string;
  anoFinal: string;
  porConselho: Array<{
    slug: string;
    sigla: string;
    nome: string;
    total: number;
    documentos: number;
  }>;
  porAno: ItemGraficoSisre[];
}

export interface FacetasSisre {
  conselhos: Array<{ slug: string; sigla: string; nome: string; total: number }>;
  anos: string[];
  tags: string[];
  tipos: string[];
  unidades: string[];
  municipios: string[];
}

export const SIGLA_CONSELHO: Record<string, string> = {
  cbhs: "CBHs",
  ucs: "UCs",
  caief: "CA/IEF",
  cerh: "CERH",
  copam: "COPAM",
};

function normalizar(valor: string): string {
  return semAcento(valor).replace(/[^a-z0-9]+/g, " ").trim();
}

function tokens(valor: string): string[] {
  const texto = normalizar(valor);
  return texto ? texto.split(" ") : [];
}

const textoCache = new WeakMap<SisreReuniao, string>();

/** Texto normalizado para a busca: título, resumo, tags, unidades, municípios e documentos. */
export function textoBuscavel(r: SisreReuniao): string {
  const guardado = textoCache.get(r);
  if (guardado !== undefined) return guardado;
  const partes: Array<string | null | undefined> = [
    r.titulo,
    r.sobre_reuniao,
    r.resumo,
    r.conselho,
    r.conselho ? SIGLA_CONSELHO[r.conselho] : null,
    r.data,
    String(r.id_reuniao),
    ...(r.tags ?? []),
    ...(r.unidades ?? []).map((u) => u.descricao),
    ...(r.subunidades ?? []).map((u) => u.descricao),
    ...(r.municipios ?? []).map((m) => m.municipio),
    ...(r.documentos ?? []).flatMap((d) => [
      d.nome,
      d.tipo,
      d.descricao,
      d.municipio?.municipio,
    ]),
  ];
  const texto = normalizar(partes.filter(Boolean).join(" "));
  textoCache.set(r, texto);
  return texto;
}

/** Nomes de município citados na reunião (campo próprio ou documento). */
export function municipiosDaReuniao(r: SisreReuniao): string[] {
  const nomes = new Set<string>();
  for (const m of r.municipios ?? []) if (m.municipio) nomes.add(m.municipio);
  for (const d of r.documentos ?? []) {
    if (d.municipio?.municipio) nomes.add(d.municipio.municipio);
  }
  return [...nomes];
}

/** Órgãos citados na reunião (unidades e subunidades), sem duplicata. */
export function orgaosDaReuniao(r: SisreReuniao): string[] {
  const nomes = [...(r.unidades ?? []), ...(r.subunidades ?? [])]
    .map((u) => u.descricao)
    .filter((d): d is string => Boolean(d));
  return [...new Set(nomes)];
}

interface FiltroPreparado {
  conselho: string;
  ano: string;
  tag: string;
  tipo: string;
  unidade: string;
  municipio: string;
  termos: string[];
}

function prepararFiltro(filtro: FiltroSisre): FiltroPreparado {
  return {
    conselho: (filtro.conselho ?? "").trim().toLowerCase(),
    ano: (filtro.ano ?? "").trim(),
    tag: (filtro.tag ?? "").trim(),
    tipo: (filtro.tipo ?? "").trim(),
    unidade: normalizar(filtro.unidade ?? ""),
    municipio: normalizar(filtro.municipio ?? ""),
    termos: tokens(filtro.q ?? ""),
  };
}

/** Predicados pequenos: um filtro real cada, para a busca ser testável e legível. */
function predicadosSisre(f: FiltroPreparado): Array<(r: SisreReuniao) => boolean> {
  return [
    (r) => !f.conselho || r.conselho === f.conselho,
    (r) => !f.ano || (r.data ?? "").slice(0, 4) === f.ano,
    (r) => !f.tag || (r.tags ?? []).includes(f.tag),
    (r) => !f.tipo || (r.documentos ?? []).some((d) => d.tipo === f.tipo),
    (r) => !f.unidade || orgaosDaReuniao(r).some((u) => normalizar(u) === f.unidade),
    (r) =>
      !f.municipio ||
      municipiosDaReuniao(r).some((m) => normalizar(m) === f.municipio),
    (r) => {
      if (f.termos.length === 0) return true;
      const texto = textoBuscavel(r);
      return f.termos.every((termo) => texto.includes(termo));
    },
  ];
}

/** Aplica as facetas reais e a busca textual (todos os termos, sem acento/caixa). */
export function filtrarSisre(reunioes: SisreReuniao[], filtro: FiltroSisre): SisreReuniao[] {
  const filtros = predicadosSisre(prepararFiltro(filtro));
  return reunioes.filter((r) => filtros.every((passa) => passa(r)));
}

function valorOrdenacao(r: SisreReuniao, coluna: OrdenacaoSisre): string | number {
  switch (coluna) {
    case "titulo":
      return semAcento(r.titulo ?? "");
    case "conselho":
      return semAcento(SIGLA_CONSELHO[r.conselho] ?? r.conselho);
    case "municipio":
      return semAcento(municipiosDaReuniao(r).join(", "));
    case "documentos":
      return (r.documentos ?? []).length;
    case "data":
    default:
      return r.data ?? "";
  }
}

/** Ordena por coluna; desempata por data e id para a ordem ser estável. */
export function ordenarSisre(
  reunioes: SisreReuniao[],
  opcoes: Pick<FiltroSisre, "ordenar" | "direcao"> = {}
): SisreReuniao[] {
  const coluna = (ORDENACOES as readonly string[]).includes(opcoes.ordenar ?? "")
    ? (opcoes.ordenar as OrdenacaoSisre)
    : "data";
  const sinal = opcoes.direcao === "asc" ? 1 : -1;
  return [...reunioes].sort((a, b) => {
    const va = valorOrdenacao(a, coluna);
    const vb = valorOrdenacao(b, coluna);
    let cmp =
      typeof va === "number" && typeof vb === "number"
        ? va - vb
        : String(va).localeCompare(String(vb), "pt-BR");
    if (cmp === 0) {
      cmp = (a.data ?? "").localeCompare(b.data ?? "") || a.id_reuniao - b.id_reuniao;
    }
    return cmp * sinal;
  });
}

export function contarPorAno(reunioes: SisreReuniao[]): ItemGraficoSisre[] {
  const mapa = new Map<string, number>();
  for (const r of reunioes) {
    const ano = (r.data ?? "").slice(0, 4);
    if (!/^\d{4}$/.test(ano)) continue;
    mapa.set(ano, (mapa.get(ano) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([ano, total]) => ({ rotulo: ano, valor: total }));
}

export function contarPorConselho(reunioes: SisreReuniao[]): ItemGraficoSisre[] {
  const mapa = new Map<string, number>();
  for (const r of reunioes) {
    const rotulo = SIGLA_CONSELHO[r.conselho] ?? r.conselho;
    mapa.set(rotulo, (mapa.get(rotulo) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
    .map(([rotulo, valor]) => ({ rotulo, valor }));
}

/** Filtro + ordenação + página do endpoint `/api/sisre/reunioes`. */
export function buscarSisre(reunioes: SisreReuniao[], filtro: FiltroSisre): ResultadoBuscaSisre {
  const filtrados = filtrarSisre(reunioes, filtro);
  const ordenados = ordenarSisre(filtrados, filtro);
  const brutoPagina = Math.trunc(filtro.porPagina ?? 20);
  const porPagina = Math.min(Math.max(Number.isFinite(brutoPagina) && brutoPagina > 0 ? brutoPagina : 20, 1), 100);
  const paginas = Math.max(1, Math.ceil(ordenados.length / porPagina));
  const brutoPag = Math.trunc(filtro.pagina ?? 1);
  const pagina = Math.min(Math.max(Number.isFinite(brutoPag) ? brutoPag : 1, 1), paginas);
  const inicio = (pagina - 1) * porPagina;
  return {
    total: ordenados.length,
    totalDocumentos: ordenados.reduce((soma, r) => soma + (r.documentos ?? []).length, 0),
    pagina,
    paginas,
    porAno: contarPorAno(ordenados),
    porConselho: contarPorConselho(ordenados),
    itens: ordenados.slice(inicio, inicio + porPagina),
  };
}

function escaparCampoCsv(valor: unknown): string {
  const texto = String(valor ?? "").replace(/\r?\n/g, " ").trim();
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

const COLUNAS_CSV = [
  "id_reuniao",
  "conselho",
  "data",
  "titulo",
  "municipios",
  "unidades",
  "tags",
  "documentos",
  "resumo",
  "link_pagina",
  "link_api",
  "links_documentos",
];

/** CSV (separador `;`, BOM UTF-8) de todas as reuniões filtradas - não só da página. */
export function gerarCsvSisre(reunioes: SisreReuniao[]): string {
  const linhas = reunioes.map((r) =>
    [
      r.id_reuniao,
      r.conselho,
      r.data ?? "",
      r.titulo ?? "",
      municipiosDaReuniao(r).join(", "),
      [...(r.unidades ?? []), ...(r.subunidades ?? [])]
        .map((u) => u.descricao)
        .filter(Boolean)
        .join(" / "),
      (r.tags ?? []).join(", "),
      (r.documentos ?? []).length,
      r.resumo ?? "",
      r.links?.pagina ?? "",
      r.links?.api_detalhe ?? "",
      (r.documentos ?? [])
        .map((d) => `${d.nome ?? "documento"} (${d.tipo ?? "tipo nao informado"}): ${d.url}`)
        .join(" | "),
    ]
      .map(escaparCampoCsv)
      .join(";")
  );
  return "\uFEFF" + [COLUNAS_CSV.join(";"), ...linhas].join("\r\n") + "\r\n";
}

export function csvFiltradoSisre(reunioes: SisreReuniao[], filtro: FiltroSisre): string {
  const filtrados = ordenarSisre(filtrarSisre(reunioes, filtro), filtro);
  return gerarCsvSisre(filtrados);
}

let cacheArquivo: SisreArquivo | null = null;

export function carregarArquivoSisre(): SisreArquivo {
  if (!cacheArquivo) {
    cacheArquivo = lerDadoDeArquivo<SisreArquivo>("ambiental/sisre-reunioes.json");
  }
  return cacheArquivo;
}

/** Agregados medidos para a página de servidor (sem mandar a lista inteira). */
export function resumoSisre(arquivo: SisreArquivo = carregarArquivoSisre()): ResumoSisre {
  const reunioes = arquivo.reunioes ?? [];
  const datas = reunioes.map((r) => r.data).filter((d): d is string => Boolean(d)).sort();
  const municipios = new Set(
    reunioes.flatMap((r) => municipiosDaReuniao(r)).map((m) => semAcento(m))
  );
  const porConselho = (arquivo.meta.conselhos ?? [])
    .map((c) => {
      const doConselho = reunioes.filter((r) => r.id_conselho === c.id);
      return {
        slug: c.slug,
        sigla: c.sigla,
        nome: c.nome,
        total: doConselho.length,
        documentos: doConselho.reduce((soma, r) => soma + (r.documentos ?? []).length, 0),
      };
    })
    .sort((a, b) => b.total - a.total || a.sigla.localeCompare(b.sigla, "pt-BR"));
  return {
    fonte: arquivo.meta.fonte,
    orgaos: arquivo.meta.orgaos,
    urlPagina: arquivo.meta.url_pagina,
    urlApi: arquivo.meta.url_api,
    coletadoEm: arquivo.meta.coletado_em,
    totalReunioes: reunioes.length,
    totalDocumentos: reunioes.reduce((soma, r) => soma + (r.documentos ?? []).length, 0),
    totalConselhosComReuniao: porConselho.filter((c) => c.total > 0).length,
    totalConselhos: (arquivo.meta.conselhos ?? []).length,
    totalMunicipios: municipios.size,
    anoInicial: datas[0]?.slice(0, 4) ?? "",
    anoFinal: datas[datas.length - 1]?.slice(0, 4) ?? "",
    porConselho,
    porAno: contarPorAno(reunioes),
  };
}

/** Opções reais dos filtros, medidas a partir do arquivo. */
export function facetasSisre(arquivo: SisreArquivo = carregarArquivoSisre()): FacetasSisre {
  const reunioes = arquivo.reunioes ?? [];
  const anos = new Set<string>();
  const tags = new Set<string>();
  const tipos = new Set<string>();
  const unidades = new Set<string>();
  const municipios = new Set<string>();
  for (const r of reunioes) {
    const ano = (r.data ?? "").slice(0, 4);
    if (/^\d{4}$/.test(ano)) anos.add(ano);
    for (const t of r.tags ?? []) tags.add(t);
    for (const d of r.documentos ?? []) if (d.tipo) tipos.add(d.tipo);
    for (const u of [...(r.unidades ?? []), ...(r.subunidades ?? [])]) {
      if (u.descricao) unidades.add(u.descricao);
    }
    for (const m of municipiosDaReuniao(r)) municipios.add(m);
  }
  const ordenar = (s: Set<string>) => [...s].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const conselhos = (arquivo.meta.conselhos ?? [])
    .map((c) => ({
      slug: c.slug,
      sigla: c.sigla,
      nome: c.nome,
      total: reunioes.filter((r) => r.id_conselho === c.id).length,
    }))
    .sort((a, b) => a.sigla.localeCompare(b.sigla, "pt-BR"));
  return {
    conselhos,
    anos: ordenar(anos),
    tags: ordenar(tags),
    tipos: ordenar(tipos),
    unidades: ordenar(unidades),
    municipios: ordenar(municipios),
  };
}
