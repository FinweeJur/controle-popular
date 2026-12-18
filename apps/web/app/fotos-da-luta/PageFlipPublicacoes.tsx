"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import type { GaleriaAti, OrganizacaoId } from "@/lib/fotos-da-luta/tipos";
import styles from "./FotosDaLuta.module.css";

const DURACAO_VIRADA = 680;

const CORES_ORG: Record<string, string> = {
  MAB: "bg-emerald-700 text-white",
  Aedas: "bg-amber-700 text-white",
  Adai: "bg-sky-800 text-white",
  Guaicuy: "bg-teal-800 text-white",
  Nacab: "bg-indigo-800 text-white",
};

function badgeOrg(org: OrganizacaoId): string {
  return CORES_ORG[org] ?? "bg-neutral-800 text-white";
}

interface Virada {
  dir: 1 | -1;
  de: number;
}

function direcaoVirada(novo: number, atual: number, total: number): 1 | -1 | 0 {
  if (novo < 0 || novo >= total || novo === atual) return 0;
  return novo > atual ? 1 : -1;
}

function prefereMovimentoReduzido(): boolean {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function useLivro3D(total: number) {
  const [indice, setIndice] = useState(0);
  const [virando, setVirando] = useState<Virada | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const idx = Math.min(indice, total - 1);
  const irPara = (novo: number) => {
    if (virando) return;
    const dir = direcaoVirada(novo, idx, total);
    if (dir === 0) return;
    if (prefereMovimentoReduzido()) {
      setIndice(novo);
      return;
    }
    setVirando({ dir, de: idx });
    timer.current = window.setTimeout(() => {
      setIndice(novo);
      setVirando(null);
      timer.current = null;
    }, DURACAO_VIRADA);
  };
  return { idx, virando, irPara };
}

function calcularLivro(idx: number, virando: Virada | null, total: number) {
  if (virando?.dir === 1) {
    return {
      idxEsq: idx - 1,
      idxDir: Math.min(total - 1, idx + 1),
      idxFolha: virando.de,
      podeVirar: false,
    };
  }
  if (virando?.dir === -1) {
    return {
      idxEsq: virando.de - 2,
      idxDir: idx,
      idxFolha: virando.de - 1,
      podeVirar: false,
    };
  }
  return { idxEsq: idx - 1, idxDir: idx, idxFolha: -1, podeVirar: idx < total - 1 };
}

function PaginaPublicacao({
  g,
  numero,
  onVirar,
}: {
  g: GaleriaAti;
  numero?: number;
  onVirar?: () => void;
}) {
  const imagem = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={g.capa}
      alt={`Foto de destaque da publicação: ${g.titulo} — crédito ${g.credito}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
      className="h-full w-full object-cover"
    />
  );
  return (
    <div className={styles.flipPagina}>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-surface-2">
        {onVirar ? (
          <button
            type="button"
            onClick={onVirar}
            className="block h-full w-full cursor-pointer text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
            aria-label={`Virar para a próxima publicação (atual: ${g.titulo})`}
          >
            {imagem}
          </button>
        ) : (
          <div className="h-full w-full">{imagem}</div>
        )}
        <span
          className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm ${badgeOrg(g.org)}`}
        >
          {g.org}
        </span>
        {numero ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
            {numero}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col gap-1 border-t border-border bg-surface p-3 text-text">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {g.data}
          {g.local ? ` · ${g.local}` : ""}
        </p>
        <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-text [overflow-wrap:anywhere]">
          {g.titulo}
        </h3>
        <p className="line-clamp-2 break-words text-xs leading-relaxed text-text-soft">
          Crédito: {g.credito}
        </p>
        <a
          href={g.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-2.5 py-2 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Publicação original
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      </div>
    </div>
  );
}

function CapaPublicacoes({ total }: { total: number }) {
  return (
    <div className={`${styles.flipPagina} ${styles.flipCapa}`}>
      <span className="inline-flex w-fit rounded-md bg-white/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
        Publicações das ATIs
      </span>
      <div className="space-y-2">
        <h3 className="font-display text-2xl font-semibold leading-tight">
          Álbum de matérias e notas com fotos
        </h3>
        <p className="text-sm leading-relaxed text-white/85">
          {total} publicações com crédito identificado nos sites oficiais de Aedas, Adai, Guaicuy
          e Nacab.
        </p>
      </div>
      <p className="text-xs leading-relaxed text-white/75">
        Clique na página da direita ou use o botão “Próxima” para virar cada folha. Cada página
        traz data, local, crédito e o link para a matéria original.
      </p>
    </div>
  );
}

function FolhaEsquerda({
  publicacoes,
  idxEsq,
  total,
}: {
  publicacoes: GaleriaAti[];
  idxEsq: number;
  total: number;
}) {
  if (idxEsq < 0) return <CapaPublicacoes total={total} />;
  return <PaginaPublicacao g={publicacoes[idxEsq]} numero={idxEsq + 1} />;
}

function FolhaDireita({
  publicacoes,
  idxDir,
  total,
  podeVirar,
  onVirar,
}: {
  publicacoes: GaleriaAti[];
  idxDir: number;
  total: number;
  podeVirar: boolean;
  onVirar: () => void;
}) {
  const posicao = Math.min(total - 1, idxDir);
  return (
    <PaginaPublicacao
      g={publicacoes[posicao]}
      numero={posicao + 1}
      onVirar={podeVirar ? onVirar : undefined}
    />
  );
}

function FolhaVirando({
  g,
  numero,
  dir,
}: {
  g: GaleriaAti;
  numero: number;
  dir: 1 | -1;
}) {
  return (
    <div
      className={`${styles.flipSobre} ${
        dir === 1 ? styles.flipProxima : styles.flipAnterior
      }`}
      aria-hidden="true"
    >
      <div className={`${styles.flipFace} ${styles.flipFrente}`}>
        <PaginaPublicacao g={g} numero={numero} />
      </div>
      <div className={`${styles.flipFace} ${styles.flipVerso}`}>
        <PaginaPublicacao g={g} numero={numero} />
      </div>
    </div>
  );
}

function ControlesFlip({
  idx,
  total,
  virando,
  onAnterior,
  onProxima,
}: {
  idx: number;
  total: number;
  virando: boolean;
  onAnterior: () => void;
  onProxima: () => void;
}) {
  const noInicio = idx === 0;
  const noFim = idx >= total - 1;
  const ocupado = Boolean(virando);
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onAnterior}
          disabled={noInicio || ocupado}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Anterior
        </button>
        <p aria-live="polite" className="text-xs font-semibold text-text-soft">
          Publicação {idx + 1} de {total}
        </p>
        <button
          type="button"
          onClick={onProxima}
          disabled={noFim || ocupado}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          Próxima
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <p className="text-center text-xs text-text-soft">
        Clique na foto da página da direita para virar a folha; “Publicação original” abre a
        matéria no site de origem.
      </p>
    </>
  );
}

interface Props {
  publicacoes: GaleriaAti[];
}

/**
 * 3D Image Pageflip (Lightswind UI): as publicações com fotos viram um livro
 * com duas páginas, folha girando em 3D no eixo da lombada, hover peek e
 * numeração. Crédito e link original ficam em cada página.
 */
export default function PageFlipPublicacoes({ publicacoes }: Props) {
  const total = publicacoes.length;
  const { idx, virando, irPara } = useLivro3D(total);
  if (total === 0) return null;
  const { idxEsq, idxDir, idxFolha, podeVirar } = calcularLivro(idx, virando, total);

  return (
    <div className={styles.flipWrap}>
      <div className={styles.flipPalco}>
        <div
          className={`${styles.flipLivro} ${virando ? styles.flipVirando : ""}`}
          aria-label={`Álbum de publicações: página ${idx + 1} de ${total}`}
        >
          <div className={`${styles.flipFolhaFixa} ${styles.flipEsquerda}`}>
            <FolhaEsquerda publicacoes={publicacoes} idxEsq={idxEsq} total={total} />
          </div>
          <div className={`${styles.flipFolhaFixa} ${styles.flipDireita}`}>
            <FolhaDireita
              publicacoes={publicacoes}
              idxDir={idxDir}
              total={total}
              podeVirar={podeVirar}
              onVirar={() => irPara(idx + 1)}
            />
          </div>
          {virando ? (
            <FolhaVirando
              g={publicacoes[idxFolha]}
              numero={idxFolha + 1}
              dir={virando.dir}
            />
          ) : null}
        </div>
      </div>
      <ControlesFlip
        idx={idx}
        total={total}
        virando={Boolean(virando)}
        onAnterior={() => irPara(idx - 1)}
        onProxima={() => irPara(idx + 1)}
      />
    </div>
  );
}
