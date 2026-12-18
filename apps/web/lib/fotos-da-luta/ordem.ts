import type { AlbumFotos, FotoLinha, OrganizacaoId } from "./tipos";

/**
 * Ordem editorial das organizacoes no site:
 * MAB primeiro, depois Aedas, Adai, Guaicuy e Nacab.
 */
export const ORDEM_ORGANIZACOES: readonly OrganizacaoId[] = [
  "MAB",
  "Aedas",
  "Adai",
  "Guaicuy",
  "Nacab",
] as const;

export const NOME_ORGANIZACAO: Record<OrganizacaoId, string> = {
  MAB: "MAB",
  Aedas: "Aedas",
  Adai: "Adai",
  Guaicuy: "Guaicuy",
  Nacab: "Nacab",
};

export const DESCRICAO_ORGANIZACAO: Record<OrganizacaoId, string> = {
  MAB: "Movimento dos Atingidos por Barragens",
  Aedas: "Associação Estadual de Defesa Ambiental e Social",
  Adai: "Assessoria Técnica dos Atingidos e Atingidas",
  Guaicuy: "Instituto Guaicuy",
  Nacab: "Núcleo de Assessoria às Comunidades Atingidas por Barragens",
};

export function prioridadeOrganizacao(org: string): number {
  const i = ORDEM_ORGANIZACOES.indexOf(org as OrganizacaoId);
  return i === -1 ? ORDEM_ORGANIZACOES.length : i;
}

export function urlImagem(path: string): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return "https://live.staticflickr.com/" + path.replace(/^\/+/, "");
}

/** Link para a publicacao original da foto no Flickr (dentro do album). */
export function urlOriginal(
  album: Pick<AlbumFotos, "conta" | "id">,
  fotoId: string,
): string {
  return `https://www.flickr.com/photos/${album.conta}/${fotoId}/in/album-${album.id}`;
}

function compararTexto(a: string, b: string): number {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base" });
}

const MESES_PT: Record<string, string> = {
  jan: "01",
  fev: "02",
  mar: "03",
  abr: "04",
  mai: "05",
  jun: "06",
  jul: "07",
  ago: "08",
  set: "09",
  out: "10",
  nov: "11",
  dez: "12",
};

/**
 * Converte a data do álbum em chave ordenável YYYY-MM-DD.
 * Aceita ISO (dataIso), dd/mm/aaaa (inclusive faixas "29–30/10/2025")
 * e mês abreviado/ano ("out/2012", "set/2025"). Sem data vai para o fim.
 */
export function chaveDataAlbum(dataIso?: string, data?: string): string {
  if (dataIso && /^\d{4}-\d{2}-\d{2}/.test(dataIso)) return dataIso.slice(0, 10);
  const texto = (data || "").trim();
  const completo = texto.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (completo) {
    const [, d, m, y] = completo;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const mesAno = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/([a-z]{3})[a-z]*\s*\/\s*(\d{4})/);
  if (mesAno && MESES_PT[mesAno[1]]) return `${mesAno[2]}-${MESES_PT[mesAno[1]]}-01`;
  const soAno = texto.match(/\b(19|20)\d{2}\b/);
  if (soAno) return `${soAno[0]}-01-01`;
  return "9999-99-99";
}

/**
 * Ordena albuns por prioridade de organizacao (MAB, Aedas, Adai, Guaicuy,
 * Nacab) e, dentro de cada organizacao, do mais recente para o mais antigo.
 */
export function ordenarAlbuns<
  T extends Pick<AlbumFotos, "org" | "dataIso" | "titulo">,
>(albuns: readonly T[]): T[] {
  return [...albuns].sort((a, b) => {
    const pa = prioridadeOrganizacao(a.org);
    const pb = prioridadeOrganizacao(b.org);
    if (pa !== pb) return pa - pb;
    if (a.dataIso !== b.dataIso) return (b.dataIso || "").localeCompare(a.dataIso || "");
    return compararTexto(a.titulo, b.titulo);
  });
}

/**
 * Mistura leve: mantem a ordem por prioridade como espinha dorsal, mas a cada
 * `intervalo` itens "empresta" 1 item do proximo grupo ainda disponivel.
 *
 * - O primeiro item continua sendo do grupo de maior prioridade.
 * - ~1/`intervalo` dos itens vem de um grupo posterior (ex.: intervalo 12 => ~8%).
 * - Nenhum item se perde ou se repete; com um so grupo a saida e identica.
 */
function agruparPorOrg<T extends { org: string }>(itens: readonly T[]): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const item of itens) {
    const g = grupos.get(item.org);
    if (g) g.push(item);
    else grupos.set(item.org, [item]);
  }
  return grupos;
}

function primeiroGrupoComItens<T>(chaves: string[], grupos: Map<string, T[]>): string | undefined {
  for (const k of chaves) {
    if ((grupos.get(k)?.length ?? 0) > 0) return k;
  }
  return undefined;
}

function grupoPosteriorComItens<T>(
  chaves: string[],
  grupos: Map<string, T[]>,
  atual: string,
): string | undefined {
  let depois = false;
  for (const k of chaves) {
    if (!depois) {
      depois = k === atual;
      continue;
    }
    if ((grupos.get(k)?.length ?? 0) > 0) return k;
  }
  return undefined;
}

export function misturarLevemente<T extends { org: string }>(
  ordenados: readonly T[],
  intervalo = 12,
): T[] {
  if (intervalo <= 1 || ordenados.length < 2) return [...ordenados];
  const grupos = agruparPorOrg(ordenados);
  const chaves = [...grupos.keys()];
  if (chaves.length < 2) return [...ordenados];
  const saida: T[] = [];
  while (saida.length < ordenados.length) {
    const atual = primeiroGrupoComItens(chaves, grupos);
    if (!atual) break;
    const pos = saida.length;
    const naJanela = pos > 0 && pos % intervalo === intervalo - 1;
    const doProximo = naJanela ? grupoPosteriorComItens(chaves, grupos, atual) : undefined;
    const item = grupos.get(doProximo ?? atual)?.shift();
    if (item) saida.push(item);
  }
  return saida;
}

function caminhoPreview(foto: FotoLinha): string {
  return [foto[5], foto[4], foto[6]].find(Boolean) ?? "";
}

function caminhosPorAlbum(fotos: readonly FotoLinha[]): string[][] {
  const porAlbum = new Map<number, Set<string>>();
  for (const foto of fotos) {
    const caminho = caminhoPreview(foto);
    if (!caminho) continue;
    const conjunto = porAlbum.get(foto[0]) ?? new Set<string>();
    conjunto.add(caminho);
    porAlbum.set(foto[0], conjunto);
  }
  return [...porAlbum.values()].map((conjunto) => [...conjunto]);
}

/**
 * Seleciona URLs de fotos para o domo WebGL do hero (Infinite Drift 2):
 * 1 foto de cada album com preview + fotos extras de albuns diferentes ate
 * atingir o minimo, sempre sem repetir a mesma URL.
 */
export function selecionarImagensHero(fotos: readonly FotoLinha[]): string[] {
  const listas = caminhosPorAlbum(fotos);
  const primeiros = listas.flatMap((lista) => lista.slice(0, 1));
  const extras = listas.flatMap((lista) => lista.slice(1));
  const unicos = [...new Set([...primeiros, ...extras])];
  const limite = Math.max(60, new Set(primeiros).size);
  return unicos.slice(0, limite).map(urlImagem);
}

/**
 * Ordena as fotos pela ordem dos albuns (prioridade de organizacao + data) e
 * posicao dentro do album, depois aplica `misturarLevemente` para o toque de
 * mistura editorial. `albunsIndices` permite ordenar apenas um subconjunto.
 */
export function ordenarFotos(
  fotos: readonly FotoLinha[],
  albuns: readonly AlbumFotos[],
  opcoes: { intervalo?: number; albunsIndices?: readonly number[] } = {},
): FotoLinha[] {
  const { intervalo = 14, albunsIndices } = opcoes;
  const permitido = albunsIndices ? new Set(albunsIndices) : null;
  const ordemAlbum = new Map<number, number>();
  ordenarAlbuns(albuns).forEach((a, i) => {
    ordemAlbum.set(albuns.indexOf(a), i);
  });
  const base = fotos
    .filter((f) => !permitido || permitido.has(f[0]))
    .map((f, i) => ({ f, i }))
    .sort((x, y) => {
      const oa = ordemAlbum.get(x.f[0]) ?? 9999;
      const ob = ordemAlbum.get(y.f[0]) ?? 9999;
      if (oa !== ob) return oa - ob;
      return x.i - y.i;
    })
    .map(({ f }) => ({
      org: albuns[f[0]]?.org ?? "MAB",
      foto: f,
    }));
  return misturarLevemente(base, intervalo).map((x) => x.foto);
}
