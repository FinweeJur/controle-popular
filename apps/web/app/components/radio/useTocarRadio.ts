"use client";

/**
 * @file useTocarRadio.ts
 * @description Carrega e alterna o stream do `<audio>` do player de rádio.
 *
 * Saiu do `PlayerRadio` (05/12/2026) porque o componente já é grande e o
 * CodeScene barrava qualquer linha a mais. As duas decisões que não são
 * óbvias:
 *
 * 1. **Estação lembrada não tem stream.** O `useRadioDoSistema` restaura o
 *    `idAtual` do `localStorage` sem dar autoplay; o `<audio>` nasce vazio.
 *    Se o clique cair no ramo de "mesma estação", `play()` rejeita em
 *    silêncio e a rádio "não sintoniza" (bug do dono, 05/12/2026). Por isso o
 *    ramo de retomar só vale quando já existe fonte (`src`/`currentSrc`).
 * 2. **HLS sob demanda.** `hls.js` só entra no bundle de quem toca uma
 *    estação `.m3u8` num navegador sem suporte nativo; o Safari toca direto.
 *
 * A falha de rede/autoplay não trava a interface: o estado de carregamento
 * volta para `false` e a pessoa tenta de novo.
 */

import { useCallback, useMemo, type RefObject } from "react";
import { estacaoPorId, type EstacaoRadio } from "@/lib/radio/estacoes";

type RefAudio = RefObject<HTMLAudioElement | null>;
type RefHls = RefObject<{ destroy: () => void } | null>;
type ConstrutorHls = (typeof import("hls.js"))["default"];

interface RefsRadio {
  audioRef: RefAudio;
  hlsRef: RefHls;
}

interface CallbacksRadio {
  setIdAtual: (id: string) => void;
  setCarregando: (carregando: boolean) => void;
  setTocando: (tocando: boolean) => void;
}

export interface OpcoesTocarRadio extends CallbacksRadio {
  /** Id da estação carregada no estado do player. */
  idAtual: string | null;
  /** O `<audio>` único do layout raiz. */
  audioRef: RefAudio;
  /** Instância do hls.js a destruir antes de cada troca. */
  hlsRef: RefHls;
}

/** `play()` que não derruba a interface quando o navegador barra o áudio. */
async function retomar(
  audio: HTMLAudioElement,
  aoFalhar: () => void,
): Promise<void> {
  try {
    await audio.play();
  } catch {
    aoFalhar();
  }
}

/**
 * Prepara o hls.js e liga o stream ao `<audio>`. Devolve `false` quando o
 * navegador não suporta ou o módulo não carrega.
 */
async function prepararHls(
  estacao: EstacaoRadio,
  audio: HTMLAudioElement,
  hlsRef: RefHls,
  { setCarregando, setTocando }: CallbacksRadio,
): Promise<boolean> {
  let Hls: ConstrutorHls;
  try {
    // Import sob demanda: o bundle inicial fica leve.
    Hls = (await import("hls.js")).default;
  } catch {
    return false;
  }
  if (!Hls.isSupported()) return false;

  const hls = new Hls({ enableWorker: false });
  hlsRef.current = hls;
  hls.on(Hls.Events.ERROR, (_evt: unknown, data: { fatal?: boolean }) => {
    if (!data?.fatal) return;
    setCarregando(false);
    setTocando(false);
  });
  hls.loadSource(estacao.stream);
  hls.attachMedia(audio);
  return true;
}

/** Carrega e toca uma estação (troca o stream do `<audio>`). */
async function carregarEstacao(
  estacao: EstacaoRadio,
  { audioRef, hlsRef }: RefsRadio,
  callbacks: CallbacksRadio,
): Promise<void> {
  const audio = audioRef.current;
  if (!audio) return;
  callbacks.setCarregando(true);
  callbacks.setIdAtual(estacao.id);

  // Limpa um HLS anterior antes de qualquer troca.
  if (hlsRef.current) {
    hlsRef.current.destroy();
    hlsRef.current = null;
  }
  audio.pause();

  const suporteHlsNativo =
    audio.canPlayType("application/vnd.apple.mpegurl") !== "";
  const precisaHls = estacao.formato === "hls" && !suporteHlsNativo;
  if (precisaHls) {
    const pronto = await prepararHls(estacao, audio, hlsRef, callbacks);
    if (!pronto) {
      callbacks.setCarregando(false);
      return;
    }
  } else {
    audio.src = estacao.stream;
  }

  audio.load();
  await retomar(audio, () => callbacks.setCarregando(false));
}

/** Toca/pausa a estação indicada (ou troca, se for outra). */
async function alternarEstacao(
  id: string,
  idAtual: string | null,
  refs: RefsRadio,
  callbacks: CallbacksRadio,
): Promise<void> {
  const estacao = estacaoPorId(id);
  const audio = refs.audioRef.current;
  if (!estacao || !audio) return;

  // Estação lembrada vem sem stream: sem fonte, `play()` rejeita.
  const temFonte = Boolean(audio.getAttribute("src") || audio.currentSrc);
  const mesmaComFonte = idAtual === id && temFonte;

  if (mesmaComFonte && !audio.paused) {
    audio.pause();
    return;
  }
  if (mesmaComFonte) {
    callbacks.setCarregando(true);
    await retomar(audio, () => callbacks.setCarregando(false));
    return;
  }
  await carregarEstacao(estacao, refs, callbacks);
}

export function useTocarRadio({
  idAtual,
  setIdAtual,
  audioRef,
  hlsRef,
  setCarregando,
  setTocando,
}: OpcoesTocarRadio) {
  // Os setters do `useState` são estáveis; o objeto também fica.
  const callbacks = useMemo(
    () => ({ setIdAtual, setCarregando, setTocando }),
    [setIdAtual, setCarregando, setTocando],
  );
  const refs = useMemo(() => ({ audioRef, hlsRef }), [audioRef, hlsRef]);

  const carregar = useCallback(
    (estacao: EstacaoRadio) => carregarEstacao(estacao, refs, callbacks),
    [refs, callbacks],
  );

  const tocar = useCallback(
    (id: string) => alternarEstacao(id, idAtual, refs, callbacks),
    [idAtual, refs, callbacks],
  );

  return { carregar, tocar };
}
