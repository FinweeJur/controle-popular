import artigosBrutos from "@/data/biblioteca-evidencias-cientificas.json";
import { TODAS_TESES, type Tese } from "@/lib/biblioteca/teses";
import { semAcento } from "@/lib/busca/normalizar";

import {
  ehItemBloqueadoPelaTriagem,
  type ItemBiblioteca,
} from "./biblioteca";

/**
 * Artigos científicos e teses/dissertações sobre o caso Paraopeba.
 *
 * ═══ POR QUE EXISTE ═══
 *
 * A biblioteca das ATIs (645 itens) e o acervo oficial do Acordo (129 itens)
 * não incluem a produção acadêmica sobre o caso. Ela já estava versionada em
 * dois arquivos — `data/biblioteca-evidencias-cientificas.json` (artigos) e
 * `data/biblioteca-teses-atingidos.json` (teses/dissertações) — mas ficava
 * fora do filtro "Tipo de material", numa sanfona separada. O dono pediu
 * (04/12/2026) os tipos **Artigo** e **Dissertação** dentro da biblioteca,
 * com as tags atualizadas. Este módulo faz a ponte, sem copiar arquivo:
 * metadado e link, como no resto do acervo.
 *
 * ═══ O QUE ENTRA ═══
 *
 * - **53 artigos** do conjunto de evidências científicas com `bacia:
 *   paraopeba` (o recorte de Brumadinho; os 65 do Rio Doce ficam no acervo
 *   de Mariana). O resumo do arquivo é uma ficha factual montada a partir do
 *   metadado (título, autoria, revista, DOI), não o abstract do periódico;
 *   por isso não vai para o cartão — título, autoria, ano e DOI bastam.
 * - **14 teses e dissertações** com `destino: brumadinho` no levantamento
 *   BibELO. O resumo é o do repositório oficial, copiado literalmente; o
 *   cartão o mostra como `resumo_origem: "fonte"`.
 *
 * ═══ TRIAGEM ═══
 *
 * A mesma `ehItemBloqueadoPelaTriagem` de `biblioteca.ts` roda aqui: tipo de
 * natureza pessoal ou título com dado pessoal não entra, nem em título.
 *
 * ═══ TAGS ═══
 *
 * Os artigos já trazem tags temáticas do coletor; elas são normalizadas para
 * o mesmo vocabulário sem acento das ATIs. As teses vêm sem tag de assunto,
 * então passam por `tagsAcademicas`, que aplica as mesmas palavras-chave do
 * classificador das ATIs (`scripts/classificar-biblioteca-ati-macro.py`).
 * Todo item acadêmico recebe `pesquisa academica`, para o filtro conseguir
 * isolar o conjunto.
 */

interface ArtigoBruto {
  id: string;
  desastre: string;
  bacia: string;
  uf: string | null;
  titulo: string;
  data: string | null;
  tipo: string;
  tipoOrigem: string;
  orgao: string;
  esfera: string;
  autores: string[];
  doi: string | null;
  tags: string[];
  resumo: string | null;
  url: string;
}

interface ArquivoArtigos {
  geradoEm: string;
  fonte: string;
  total: number;
  itens: ArtigoBruto[];
}

/** Vocabulário do coletor de evidências → vocabulário das ATIs (sem acento). */
const TAGS_ARTIGO: Record<string, string> = {
  "evidência científica": "evidencia cientifica",
  "água e sedimento": "agua e sedimento",
  "biota e peixe": "biota e peixe",
  "direito e reparação": "direito e reparacao",
  "saúde humana": "saude humana",
  "governança e participação": "governanca e participacao",
  "pesca e comunidades tradicionais": "pesca e comunidades tradicionais",
  "território e uso do solo": "territorio e uso do solo",
  "valoração econômica": "valoracao economica",
  "causa e risco da ruptura": "causa e risco da ruptura",
  outros: "outros",
};

/**
 * Palavras-chave das tags de assunto, na mesma régua do classificador das
 * ATIs. Só roda nas teses/dissertações, que chegam sem tag temática.
 */
const REGRAS_TAGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["meio ambiente", [
    "meio ambiente", "ambiental", "ambiente", "rejeito", "lama", "solo",
    "erosao", "bacia", "fauna", "flora", "peixe", "peixes", "sedimento",
    "contaminacao", "poluicao", "dano ambiental", "impacto ambiental",
  ]],
  ["saude", [
    "saude", "doenca", "pandemia", "covid", "epidemiologico", "saneamento",
  ]],
  ["indenizacao", ["indenizacao", "compensacao", "liquidacao coletiva"]],
  ["PTR", ["ptr", "programa de transferencia de renda", "transferencia de renda"]],
  ["cultura e lazer", ["cultura", "patrimonio", "memoria", "turismo", "lazer"]],
  ["agua", [
    "agua", "recursos hidricos", "saneamento", "abastecimento", "bacia",
    "rio paraopeba",
  ]],
  ["povos e comunidades tradicionais", [
    "povos e comunidades tradicionais", "comunidades tradicionais", "quilombo",
    "indigena", "povos tradicionais",
  ]],
  ["participacao", [
    "participacao", "participativo", "controle social", "consulta publica",
    "atingidos", "comunidades atingidas",
  ]],
  ["educacao", ["educacao", "formacao", "curso", "escola", "ensino"]],
  ["reparacao", [
    "reparacao", "acordo judicial", "reparacao integral",
    "reparacao socioambiental",
  ]],
  ["emergencial", ["emergencial", "emergencia", "auxilio emergencial"]],
  ["mulheres", ["mulheres", "mulher"]],
  ["criancas", ["criancas", "adolescentes", "infancia"]],
  ["populacao negra", ["populacao negra", "negra", "negro"]],
  ["pessoas com deficiencia", ["pessoas com deficiencia", "deficiencia", "pcd"]],
  ["regularizacao fundiaria", [
    "regularizacao fundiaria", "desapropriacao", "terra", "posse",
  ]],
  ["seguranca das estruturas", [
    "seguranca das estruturas", "barragem", "rompimento", "ruptura",
    "estabilidade", "liquefacao", "rejeito",
  ]],
  ["direitos humanos", [
    "direitos humanos", "defensoria publica", "ministerio publico", "justica",
    "judiciario", "tribunal",
  ]],
];

function normalizarTexto(texto: string): string {
  return semAcento(texto).replace(/[^a-z0-9]+/g, " ").trim();
}

/** Entidades HTML que aparecem nos resumos copiados do repositório. */
const ENTIDADES: Record<string, string> = {
  quot: '"',
  amp: "&",
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

/** Converte `#39` ou `#x27` em caractere; `null` quando fora da faixa. */
function codigoNumerico(codigo: string): string | null {
  const hex = /^#[xX]/.test(codigo);
  const n = hex ? parseInt(codigo.slice(2), 16) : parseInt(codigo.slice(1), 10);
  if (!Number.isFinite(n)) return null;
  if (n < 1) return null;
  if (n > 0x10ffff) return null;
  return String.fromCodePoint(n);
}

/**
 * Desfaz entidades HTML do resumo da fonte (`&quot;`, `&amp;`, `&#39;`…).
 *
 * Cinco teses do levantamento trazem o resumo com entidade crua. Sem isto, o
 * cartão exibiria literalmente `&quot;finos, poeirentos…&quot;` no meio da
 * frase. Só decodifica entidade conhecida; o resto fica como veio, para não
 * transformar texto em markup por acidente.
 */
export function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z]+);/g, (todo, codigo: string) =>
    codigo.startsWith("#")
      ? (codigoNumerico(codigo) ?? todo)
      : (ENTIDADES[codigo.toLowerCase()] ?? todo),
  );
}

function temTermo(textoNormalizado: string, termo: string): boolean {
  const alvo = normalizarTexto(termo);
  if (!alvo) return false;
  return new RegExp(`(^| )${alvo}( |$)`).test(textoNormalizado);
}

/** Tags de assunto para uma tese/dissertação, a partir de título e resumo. */
export function tagsAcademicas(titulo: string, resumo: string | null): string[] {
  const texto = normalizarTexto(`${titulo} ${resumo ?? ""}`);
  const tags = REGRAS_TAGS.filter(([, termos]) =>
    termos.some((termo) => temTermo(texto, termo)),
  ).map(([tag]) => tag);
  return [...new Set(["pesquisa academica", ...tags])];
}

function tagsDoArtigo(tags: string[]): string[] {
  const convertidas = tags
    .map((tag) => TAGS_ARTIGO[tag] ?? normalizarTexto(tag))
    .filter(Boolean);
  return [...new Set(["pesquisa academica", ...convertidas])];
}

/**
 * Autoria legível: o levantamento separa autores por `|` e uma ficha termina
 * com `||` (artefato da planilha). Sem limpar, o cartão exibe "…Piovezan||".
 */
function limparAutoria(autor: string | null): string | null {
  const limpo = (autor ?? "")
    .replace(/\s*\|\s*/g, "; ")
    .replace(/\s*;\s*(?:;\s*)*/g, "; ")
    .replace(/[;\s]+$/, "")
    .trim();
  return limpo || null;
}

function artigoParaItem(artigo: ArtigoBruto): ItemBiblioteca {
  const autoria = artigo.autores.length > 0 ? artigo.autores.join("; ") : artigo.orgao;
  return {
    id: `artigo:${artigo.id}`,
    ati: "academico",
    fonte_id: "evidencias-cientificas",
    titulo: artigo.titulo,
    data: artigo.data,
    tipo: "Artigo",
    macro_categoria: "Pesquisa academica",
    tags: tagsDoArtigo(artigo.tags),
    temas: [],
    origem: null,
    colecoes: ["Evidências científicas do Paraopeba"],
    url: artigo.url,
    autoria: autoria || null,
    // A ficha do arquivo repete título/autoria/revista; o cartão já mostra
    // esses campos, então não vira resumo na tela.
    resumo: null,
  };
}

function teseParaItem(tese: Tese): ItemBiblioteca {
  return {
    id: `tese:${tese.id}`,
    ati: "academico",
    fonte_id: "bibelo",
    titulo: tese.titulo,
    data: tese.ano ? `${tese.ano}-01-01` : null,
    tipo: tese.tipo,
    macro_categoria: "Pesquisa academica",
    tags: tagsAcademicas(tese.titulo, tese.resumo),
    temas: [],
    origem: null,
    colecoes: ["Teses e dissertações do caso"],
    url: tese.links[0] ?? "",
    autoria: limparAutoria(tese.autor),
    resumo: tese.resumo ? decodificarEntidades(tese.resumo) : tese.resumo,
    resumo_origem: "fonte",
  };
}

const ARTIGOS = (artigosBrutos as ArquivoArtigos).itens.filter(
  (artigo) => artigo.bacia === "paraopeba",
);

const TESES = TODAS_TESES.filter((tese) => tese.destino === "brumadinho");

/** Acervo acadêmico do Paraopeba, já triado — pronto para a lista filtrável. */
export function bibliotecaAcademica(): ItemBiblioteca[] {
  const itens = [
    ...ARTIGOS.map(artigoParaItem),
    ...TESES.map(teseParaItem),
  ];
  return itens.filter((item) => !ehItemBloqueadoPelaTriagem(item));
}
