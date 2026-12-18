/**
 * Tipos do acervo "Fotos da Luta dos Atingidos por Barragens".
 *
 * O catalogo versionado fica em `public/data/fotos-da-luta/catalogo.json` e e
 * carregado sob demanda pela pagina `/fotos-da-luta`. Cada foto carrega o
 * credito de quem fotografou (individual ou coletivo) e o link para a
 * publicacao original no Flickr; imagem sem credito nao entra no acervo.
 */

export type OrganizacaoId = "MAB" | "Aedas" | "Adai" | "Guaicuy" | "Nacab";

export interface MetaCatalogo {
  titulo: string;
  subtitulo: string;
  geradoEm: string;
  totalAlbuns: number;
  totalFotos: number;
  totalFotosComPreview: number;
  notaCreditos: string;
  contaOficial: string;
}

export interface AlbumFotos {
  id: string;
  org: OrganizacaoId;
  prioridade: number;
  titulo: string;
  data: string;
  dataIso: string;
  credito: string;
  /** crédito específico da foto de capa (usado na linha do tempo) */
  capaCredito: string;
  total: number;
  conta: string;
  /** local(is) do ato/evento, ex.: "Belo Horizonte · Brumadinho" */
  local: string;
  /** palavras-chave do evento para busca e lista compacta */
  tags: string[];
  link: string;
  /** caminho no CDN do Flickr, sem host (ex.: "65535/123_abc_z.jpg") */
  capa: string;
  capaQ: string;
  capaOriginal: string;
}

/**
 * Linha compacta de foto no JSON:
 * [albumIdx, id, creditoIdx, dataFoto, imgGrande, imgCartao, imgMedia, imgMini]
 * Os caminhos de imagem sao caminhos no CDN do Flickr, sem host.
 */
export type FotoLinha = [
  number,
  string,
  number,
  string,
  string,
  string,
  string,
  string,
];

export interface CatalogoFotos {
  meta: MetaCatalogo;
  creditos: string[];
  albuns: AlbumFotos[];
  fotos: FotoLinha[];
}

/** Galerias dos sites oficiais das ATIs e foto-reportagens com crédito. */
export type GaleriaTipo = "album" | "foto-reportagem";

export interface GaleriaAti {
  id: string;
  org: OrganizacaoId;
  tipo: GaleriaTipo;
  titulo: string;
  data: string;
  dataIso: string;
  credito: string;
  /** link original do álbum no Flickr ou da matéria/publicação */
  link: string;
  /** página da biblioteca ou documento na origem, quando houver */
  pagina?: string;
  capa: string;
  total: number;
  local: string;
  tags: string[];
}

export interface AvisoGaleria {
  org: string;
  titulo: string;
  url: string;
  texto: string;
}

export interface CatalogoGaleriasAtis {
  meta: {
    titulo: string;
    subtitulo: string;
    geradoEm: string;
    total: number;
    porOrg: Record<string, number>;
    notaCreditos: string;
  };
  galerias: GaleriaAti[];
  avisos: AvisoGaleria[];
}
