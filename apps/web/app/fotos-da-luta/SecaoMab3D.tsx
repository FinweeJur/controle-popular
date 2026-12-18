"use client";

import { useMemo } from "react";
import type {
  AlbumFotos,
  FotoLinha,
  OrganizacaoId,
} from "@/lib/fotos-da-luta/tipos";
import Mab3DSlider from "./Mab3DSlider";

const LIMITE_FOTOS = 20;

interface Props {
  fotosCatalogo: FotoLinha[] | null;
  albuns: AlbumFotos[];
  creditos: string[];
  orgFiltro: OrganizacaoId | "todas";
  busca: string;
  onAbrir: (lista: FotoLinha[], indice: number) => void;
}

function correspondeBusca(
  album: AlbumFotos,
  credito: string,
  termo: string,
): boolean {
  if (!termo) return true;
  return `${album.titulo} ${credito} ${album.local} ${album.tags.join(" ")}`
    .toLowerCase()
    .includes(termo);
}

function agruparPorAlbum(
  fotos: readonly FotoLinha[],
  albuns: readonly AlbumFotos[],
  creditos: readonly string[],
  termo: string,
): Map<number, FotoLinha[]> {
  const porAlbum = new Map<number, FotoLinha[]>();
  for (const foto of fotos) {
    const album = albuns[foto[0]];
    if (!album || album.org !== "MAB") continue;
    if (!correspondeBusca(album, creditos[foto[2]] ?? "", termo)) continue;
    const lista = porAlbum.get(foto[0]);
    if (lista) lista.push(foto);
    else porAlbum.set(foto[0], [foto]);
  }
  return porAlbum;
}

function escolherFoto(
  lista: readonly FotoLinha[],
  fracao: number,
  ids: Set<string>,
): FotoLinha | undefined {
  const posicao = Math.min(
    lista.length - 1,
    Math.max(0, Math.floor(lista.length * fracao)),
  );
  const foto = lista[posicao];
  if (!foto || ids.has(foto[1])) return undefined;
  ids.add(foto[1]);
  return foto;
}

/**
 * Seleciona ate 20 fotos variadas dos albuns do MAB (35% e 70% de cada
 * album, nunca so as capas), respeitando busca e filtro de organizacao.
 */
export function selecionarFotosMab3D(
  fotos: readonly FotoLinha[] | null,
  albuns: readonly AlbumFotos[],
  creditos: readonly string[],
  orgFiltro: OrganizacaoId | "todas",
  busca: string,
): FotoLinha[] {
  if (!fotos) return [];
  if (orgFiltro !== "todas" && orgFiltro !== "MAB") return [];
  const porAlbum = agruparPorAlbum(fotos, albuns, creditos, busca.trim().toLowerCase());
  const escolhidas: FotoLinha[] = [];
  const ids = new Set<string>();
  const incluir = (lista: readonly FotoLinha[], fracao: number) => {
    const foto = escolherFoto(lista, fracao, ids);
    if (foto) escolhidas.push(foto);
  };
  const listas = [...porAlbum.values()];
  for (const lista of listas) incluir(lista, 0.35);
  for (const lista of listas) {
    if (escolhidas.length >= LIMITE_FOTOS) break;
    incluir(lista, 0.7);
  }
  return escolhidas.slice(0, LIMITE_FOTOS);
}

/**
 * Secao "Fotos dos albuns do MAB em 3D" (Lightswind 3D Image Slider):
 * anel de fotos clicaveis que abrem no carrossel/lightbox com credito e link.
 */
export default function SecaoMab3D({
  fotosCatalogo,
  albuns,
  creditos,
  orgFiltro,
  busca,
  onAbrir,
}: Props) {
  const mabFotos3d = useMemo(
    () => selecionarFotosMab3D(fotosCatalogo, albuns, creditos, orgFiltro, busca),
    [fotosCatalogo, albuns, creditos, orgFiltro, busca],
  );

  return (
    <section
      id="fotos-mab-3d"
      aria-labelledby="titulo-fotos-mab-3d"
      className="space-y-5 scroll-mt-24"
    >
      <div>
        <h2
          id="titulo-fotos-mab-3d"
          className="font-display text-2xl font-semibold text-text"
        >
          Fotos dos álbuns do MAB em 3D{mabFotos3d.length ? ` (${mabFotos3d.length})` : ""}
        </h2>
        <p className="max-w-3xl text-sm text-text-soft">
          Anel 3D com outras fotos dos álbuns do MAB: gire, passe o mouse para pausar e ver o
          tooltip com os créditos, e clique em qualquer foto para abrir no carrossel. O crédito
          também aparece no canto de cada foto.
        </p>
      </div>
      {mabFotos3d.length > 0 ? (
        <Mab3DSlider
          fotos={mabFotos3d}
          albuns={albuns}
          creditos={creditos}
          onAbrir={(i) => onAbrir(mabFotos3d, i)}
        />
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
          {fotosCatalogo
            ? "Nenhuma foto dos álbuns do MAB no recorte atual. Limpe a busca ou escolha MAB/Todas."
            : "Carregando fotos dos álbuns do MAB…"}
        </p>
      )}
    </section>
  );
}
