import type { CSSProperties } from "react";
import { ExternalLink } from "lucide-react";
import type { GaleriaAti, OrganizacaoId } from "@/lib/fotos-da-luta/tipos";
import styles from "./FotosDaLuta.module.css";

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

/** Cartão de publicação (matéria/nota com fotos) — seção separada dos álbuns. */
export default function CartaoPublicacao({ g, i }: { g: GaleriaAti; i: number }) {
  return (
    <article
      className={`${styles.cardReveal} group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transform-none`}
      style={{ "--i": Math.min(i, 14) } as CSSProperties}
    >
      <a
        href={g.link}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-[16/10] overflow-hidden bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        aria-label={`Abrir publicação original: ${g.titulo} (nova aba)`}
      >
        <img
          src={g.capa}
          alt={`Foto de destaque da publicação: ${g.titulo} — crédito ${g.credito}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          className={`${styles.zoomImg} h-full w-full object-cover`}
        />
        <span
          className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm ${badgeOrg(g.org)}`}
        >
          {g.org}
        </span>
        <span className="absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
          publicação · {g.total} {g.total === 1 ? "foto" : "fotos"}
        </span>
      </a>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-text-soft">
          {g.data}
          {g.local ? ` · ${g.local}` : ""}
        </p>
        <h3 className="font-display text-base font-semibold leading-snug text-text [overflow-wrap:anywhere]">
          {g.titulo}
        </h3>
        <p className="break-words text-xs leading-relaxed text-text-soft">Crédito: {g.credito}</p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {g.tags.slice(0, 4).map((t) => (
            <span
              key={t}
              className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-soft"
            >
              #{t}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <a
            href={g.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Publicação original
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">(abre em nova aba)</span>
          </a>
        </div>
      </div>
    </article>
  );
}
