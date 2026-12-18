"use client";

import { useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import type { OrganizacaoId } from "@/lib/fotos-da-luta/tipos";
import styles from "./FotosDaLuta.module.css";

export interface ItemLinhaTempo {
  id: string;
  org: OrganizacaoId;
  titulo: string;
  data: string;
  dataIso: string;
  local: string;
  capa: string;
  capaCredito: string;
  credito: string;
  total: number;
  link: string;
  pagina?: string;
  temPreview: boolean;
  albumId?: string;
  origem: "album" | "ati";
}

function badgeOrg(org: OrganizacaoId): string {
  switch (org) {
    case "MAB":
      return "bg-emerald-700 text-white";
    case "Aedas":
      return "bg-amber-700 text-white";
    case "Adai":
      return "bg-sky-800 text-white";
    case "Guaicuy":
      return "bg-teal-800 text-white";
    case "Nacab":
      return "bg-indigo-800 text-white";
    default:
      return "bg-neutral-800 text-white";
  }
}

interface Props {
  itens: ItemLinhaTempo[];
  onVerFotos: (albumId: string) => void;
}

/** Linha do tempo horizontal dos álbuns: uma foto de cada, data, local e botão com link. */
export default function LinhaDoTempoAlbuns({ itens, onVerFotos }: Props) {
  const trilhoRef = useRef<HTMLOListElement | null>(null);

  const rolar = useCallback((direcao: -1 | 1) => {
    const trilho = trilhoRef.current;
    if (!trilho) return;
    const reduz = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const passo = Math.max(300, Math.round(trilho.clientWidth * 0.8));
    trilho.scrollBy({ left: direcao * passo, behavior: reduz ? "auto" : "smooth" });
  }, []);

  return (
    <section
      id="linha-do-tempo"
      aria-labelledby="titulo-linha-do-tempo"
      className="space-y-4 scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="titulo-linha-do-tempo"
            className="font-display text-2xl font-semibold text-text"
          >
            Linha do tempo dos álbuns ({itens.length})
          </h2>
          <p className="max-w-3xl text-sm text-text-soft">
            Do mais antigo ao mais recente: <strong className="text-text">uma foto de cada álbum</strong>,
            com data, local, crédito e botão com link para o álbum original.
          </p>
        </div>
        <div
          className="flex shrink-0 items-center gap-2"
          role="group"
          aria-label="Rolar a linha do tempo"
        >
          <button
            type="button"
            onClick={() => rolar(-1)}
            aria-label="Rolar a linha do tempo para a esquerda"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => rolar(1)}
            aria-label="Rolar a linha do tempo para a direita"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {itens.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
          Nenhum álbum encontrado para o recorte atual.
        </p>
      ) : (
        <ol
          ref={trilhoRef}
          className={`${styles.timelineRail} relative flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-4 pt-6`}
          aria-label="Álbuns de fotos em ordem cronológica, do mais antigo ao mais recente"
        >
          {itens.map((it) => (
            <li
              key={it.id}
              className={`${styles.timelineItem} relative w-[78vw] max-w-xs shrink-0 snap-start sm:w-72`}
            >
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg motion-reduce:transform-none">
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
                  <a
                    href={it.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    aria-label={`Abrir álbum original: ${it.titulo} (nova aba)`}
                  >
                    <img
                      src={it.capa}
                      alt={`Foto do álbum ${it.titulo} — crédito ${it.capaCredito}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      className={`${styles.zoomImg} h-full w-full object-cover`}
                    />
                  </a>
                  <span
                    className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm ${badgeOrg(it.org)}`}
                  >
                    {it.org}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
                    {it.total} fotos
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {it.data}
                    {it.local ? ` · ${it.local}` : ""}
                  </p>
                  <h3 className="font-display text-[1.05em] font-semibold leading-snug text-text [overflow-wrap:anywhere]">
                    {it.titulo}
                  </h3>
                  <p className="break-words text-xs leading-relaxed text-text-soft">
                    Foto: {it.capaCredito}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-3">
                    {it.temPreview && it.albumId ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (it.albumId) onVerFotos(it.albumId);
                        }}
                        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Ver fotos
                      </button>
                    ) : null}
                    <a
                      href={it.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Abrir álbum
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">(abre em nova aba)</span>
                    </a>
                    {it.pagina ? (
                      <a
                        href={it.pagina}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Biblioteca
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">(abre em nova aba)</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
