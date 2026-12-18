"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, FolderOpen, Pause, Play } from "lucide-react";
import type { MetaCatalogo } from "@/lib/fotos-da-luta/tipos";
import styles from "./FotosDaLuta.module.css";

interface Dome {
  isFallback?: boolean;
  setPaused: (valor: boolean) => void;
  isPaused?: () => boolean;
  destroy: () => void;
}

declare global {
  interface Window {
    createInfiniteDrift2?: (
      host: HTMLElement,
      options: Record<string, unknown>,
    ) => Dome;
  }
}

interface Props {
  imagens: string[];
  meta: MetaCatalogo;
  totalAlbuns: number;
  totalFotos: number;
  totalPublicacoes: number;
}

/**
 * Hero da pagina com o Infinite Drift 2 (Lightswind UI): domo WebGL de fotos
 * em tile infinito, com o titulo da pagina por cima. O porte em JS puro
 * (`/fotos-da-luta/infinite-drift-2.js`) e carregado sob demanda; sem WebGL
 * ou com falha de script cai num mosaico estatico de fotos.
 */
export default function DriftHero({
  imagens,
  meta,
  totalAlbuns,
  totalFotos,
  totalPublicacoes,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const domeRef = useRef<Dome | null>(null);
  const imagensRef = useRef(imagens);
  const qtdImagens = imagens.length;
  const [pausado, setPausado] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    imagensRef.current = imagens;
  }, [imagens]);

  useEffect(() => {
    let cancelado = false;
    let timer = 0;

    const iniciar = () => {
      if (cancelado) return;
      const host = hostRef.current;
      if (!host) return;
      const criar = window.createInfiniteDrift2;
      if (!criar) return;
      if (domeRef.current) return;
      host.replaceChildren();
      const reduz = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const dome = criar(host, {
        images: imagensRef.current,
        tileWidth: 206,
        tileHeight: 254,
        gap: 16,
        borderRadius: 18,
        curve: 0.35,
        curveRadius: 1.5,
        zoom: 0.08,
        grayscale: 0,
        vignette: 0.38,
        autoScrollX: 0.16,
        autoScrollY: 0.06,
        enableDrag: true,
        dpr: 1.65,
      });
      domeRef.current = dome;
      setPausado(dome.isPaused ? dome.isPaused() : Boolean(reduz));
      if (dome.isFallback) setFallback(true);
    };

    const carregar = async () => {
      if (!window.createInfiniteDrift2) {
        const existente = document.querySelector<HTMLScriptElement>(
          "script[data-drift2]",
        );
        if (existente) {
          await new Promise<void>((resolve) => {
            if (window.createInfiniteDrift2) return resolve();
            const t = window.setTimeout(resolve, 1800);
            existente.addEventListener(
              "load",
              () => {
                window.clearTimeout(t);
                resolve();
              },
              { once: true },
            );
          });
        } else {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "/fotos-da-luta/infinite-drift-2.js";
            script.async = true;
            script.dataset.drift2 = "1";
            script.addEventListener("load", () => resolve(), { once: true });
            script.addEventListener(
              "error",
              () => reject(new Error("falha ao carregar Infinite Drift 2")),
              { once: true },
            );
            document.body.appendChild(script);
          });
        }
      }
      if (cancelado) return;
      if (!window.createInfiniteDrift2) {
        setFallback(true);
        return;
      }
      timer = window.setTimeout(iniciar, 0);
    };

    carregar().catch(() => {
      if (!cancelado) setFallback(true);
    });

    return () => {
      cancelado = true;
      window.clearTimeout(timer);
      try {
        domeRef.current?.destroy();
      } catch {
        /* noop */
      }
      domeRef.current = null;
      hostRef.current?.replaceChildren();
    };
  }, [qtdImagens]);

  const alternarMovimento = () => {
    const dome = domeRef.current;
    if (!dome) return;
    const proximo = !pausado;
    dome.setPaused(proximo);
    setPausado(proximo);
  };

  return (
    <header
      className={`${styles.driftHero} relative overflow-hidden rounded-3xl border border-border bg-neutral-950 text-white`}
    >
      <div
        ref={hostRef}
        className={`${styles.driftHost} absolute inset-0`}
        aria-hidden="true"
      />
      {fallback ? (
        <div className={styles.driftFallback} aria-hidden="true">
          {imagens.slice(0, 12).map((url) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
      ) : null}
      <div className={styles.driftOverlay} aria-hidden="true" />

      <div
        className={`${styles.driftConteudo} relative z-20 flex flex-col justify-center gap-5 px-5 py-10 sm:px-10 lg:px-14`}
      >
        <div className="max-w-3xl space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Acervo fotográfico · {meta.geradoEm}
          </p>
          <h1 className="break-words text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.55)] font-display text-[clamp(1.9rem,7vw,3.6rem)] font-semibold leading-[1.04] tracking-tight">
            Fotos da Luta dos Atingidos por Barragens
          </h1>
          <p className="max-w-2xl break-words text-[1.05em] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.6)]">
            {meta.subtitulo}. São{" "}
            <strong className="text-white">{totalAlbuns} álbuns</strong> de MAB, Aedas, Adai,
            Instituto Guaicuy e Nacab, com{" "}
            <strong className="text-white">{totalFotos.toLocaleString("pt-BR")} fotos</strong>{" "}
            de atos, marchas, jornadas e romarias — cada uma com o crédito de quem fotografou e o
            link para a publicação original. As {totalPublicacoes} publicações das ATIs ficam em
            seção própria.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#acervo-fotos"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Explorar as fotos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#albuns"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              Ver álbuns
            </a>
            <a
              href="#linha-do-tempo"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Linha do tempo
            </a>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={alternarMovimento}
        aria-pressed={pausado}
        className="absolute bottom-4 right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-black/50 px-3 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {pausado ? (
          <Play className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Pause className="h-4 w-4" aria-hidden="true" />
        )}
        {pausado ? "Retomar movimento" : "Pausar movimento"}
      </button>
      <p className="pointer-events-none absolute bottom-5 left-5 z-20 hidden text-xs font-medium text-white/75 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)] sm:block">
        Arraste para explorar as fotos
      </p>
    </header>
  );
}
