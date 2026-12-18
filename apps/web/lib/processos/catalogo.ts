/**
 * Catálogo aberto de processos — leitura dos JSON gerados por
 * `scripts/processos/coletar_processos.py` (ver `scripts/processos/HANDOFF.md`).
 *
 * ═══ O QUE ESTE CATÁLOGO É E O QUE NÃO É ═══
 *
 * É METADADO com link para a fonte oficial (número CNJ, rótulo, grupo,
 * fatias de páginas, tamanho, quando foi visto, quando mudou). NÃO é o
 * acervo: os PDFs não são republicados (o site da UFMG declara "Todos
 * Direitos Reservados") e a movimentação processual é consultada ao vivo no
 * DataJud, nunca gravada (Termo de Uso, cláusulas 3.8/3.9).
 *
 * Processo com "exibição suspensa" na fonte aparece na lista COM o selo de
 * suspenso — dizer que ele existe é informação; mostrar o conteúdo, não.
 * Rótulo que nomeava pessoa física chega aqui já como "Execução individual
 * (nome omitido)" — a omissão é feita no coletor, antes de gravar.
 */
import brumadinho from "@/data/processos/brumadinho.json";
import rioDoce from "@/data/processos/rio-doce.json";

export type GrupoProcesso = "principais" | "anexos" | "cumprimento" | "outros";
export type StatusProcesso = "disponivel" | "suspenso" | "catalogado";

export interface ArquivoProcesso {
  rotulo: string;
  url: string;
  pagina_inicial: number | null;
  pagina_final: number | null;
  bytes: number | null;
  modificado_fonte: string | null;
  etag: string | null;
}

export interface ProcessoCatalogo {
  numero: string;
  rotulo: string;
  grupo: GrupoProcesso;
  status: StatusProcesso;
  pagina_url: string | null;
  arquivos: ArquivoProcesso[];
  tribunal: string | null;
  nome_omitido: boolean;
  aguardando_revisao: boolean;
  citacao: string | null;
  visto_em: string | null;
  mudou_em: string | null;
  /** Documentos indexados na Plataforma UFMG (só a contagem). null = fora dela ou suspenso. */
  documentos_plataforma?: number | null;
  /** Tipos de fonte em que o número aparece (`ufmg_drupal`, `ufmg_plataforma`…). */
  fontes?: string[];
}

export interface FonteCatalogo {
  tipo: string;
  nome?: string;
  url?: string;
  medido_em?: string;
  licenca_nota?: string;
}

export interface CoberturaCatalogo {
  processos: number;
  por_grupo: Partial<Record<GrupoProcesso, number>>;
  suspensos: number;
  com_arquivos: number;
  arquivos: number;
  bytes: number;
  arquivos_sem_tamanho: number;
  documentos_plataforma?: number;
}

export interface CatalogoCaso {
  caso: string;
  nome: string;
  fontes: FonteCatalogo[];
  verificado_em: string;
  cobertura: CoberturaCatalogo;
  processos: ProcessoCatalogo[];
}

export const CATALOGOS: Record<"brumadinho" | "rio-doce", CatalogoCaso> = {
  brumadinho: brumadinho as CatalogoCaso,
  "rio-doce": rioDoce as CatalogoCaso,
};

export const ROTULO_GRUPO: Record<GrupoProcesso, string> = {
  principais: "Processos principais",
  anexos: "Anexos",
  cumprimento: "Cumprimento do acordo",
  outros: "Outros processos",
};

export const ROTULO_FONTE: Record<string, string> = {
  ufmg_drupal: "Íntegra dos Processos (UFMG)",
  ufmg_plataforma: "Plataforma Brumadinho UFMG",
  lista_curada: "lista curada (DataJud)",
};

export const ORDEM_GRUPOS: GrupoProcesso[] = ["principais", "anexos", "cumprimento", "outros"];

/** A rota `/api/datajud` hoje consulta só o índice do TJMG. */
export function temConsultaAoVivo(p: Pick<ProcessoCatalogo, "tribunal">): boolean {
  return p.tribunal === "TJMG";
}

/** "1-100", "401-497" ou null quando o arquivo não traz intervalo. */
export function intervaloPaginas(a: Pick<ArquivoProcesso, "pagina_inicial" | "pagina_final">): string | null {
  if (a.pagina_inicial == null || a.pagina_final == null) return null;
  return `${a.pagina_inicial}–${a.pagina_final}`;
}

/** Total de páginas pelas fatias (o maior `pagina_final`), ou null. */
export function totalPaginas(p: Pick<ProcessoCatalogo, "arquivos">): number | null {
  const finais = p.arquivos.map((a) => a.pagina_final).filter((n): n is number => n != null);
  return finais.length ? Math.max(...finais) : null;
}

export function formatarBytes(bytes: number | null): string {
  if (bytes == null) return "—";
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** AAAA-MM-DD (ou ISO completo) → DD/MM/AAAA. */
export function dataBR(iso: string | null): string {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

export function agruparPorGrupo(processos: ProcessoCatalogo[]): Array<[GrupoProcesso, ProcessoCatalogo[]]> {
  return ORDEM_GRUPOS.map((g) => [g, processos.filter((p) => p.grupo === g)] as [GrupoProcesso, ProcessoCatalogo[]]).filter(
    ([, lista]) => lista.length > 0
  );
}

/** Linha plana para o CSV (uma por processo). */
export function linhaCsv(p: ProcessoCatalogo) {
  return {
    numero: p.numero,
    rotulo: p.rotulo,
    grupo: ROTULO_GRUPO[p.grupo],
    situacao: p.status === "suspenso" ? "exibição suspensa na fonte" : p.status === "catalogado" ? "catalogado" : "disponível",
    tribunal: p.tribunal ?? "",
    arquivos: p.arquivos.length,
    paginas: totalPaginas(p) ?? "",
    tamanho: formatarBytes(p.arquivos.reduce((s, a) => s + (a.bytes ?? 0), 0) || null),
    visto_em: dataBR(p.visto_em),
    mudou_em: dataBR(p.mudou_em),
    documentos_plataforma: p.documentos_plataforma ?? "",
    fontes: (p.fontes ?? []).map((f) => ROTULO_FONTE[f] ?? f).join(" + "),
    fonte: p.pagina_url ?? p.citacao ?? "",
  };
}
