"use client";

import { useState, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { urlImagem } from "@/lib/fotos-da-luta/ordem";
import type { AlbumFotos, FotoLinha } from "@/lib/fotos-da-luta/tipos";
import styles from "./FotosDaLuta.module.css";

const CARD_W = 176;
const CARD_H = 252;

function fmtData(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

interface CartaoProps {
  foto: FotoLinha;
  album: AlbumFotos;
  credito: string;
  indice: number;
  angulo: number;
  raio: number;
  onAbrir: (indice: number) => void;
  onFoco: (indice: number) => void;
}

function CartaoMab3D({
  foto,
  album,
  credito,
  indice,
  angulo,
  raio,
  onAbrir,
  onFoco,
}: CartaoProps) {
  const dataFoto = foto[3] ? fmtData(foto[3]) : album.data;
  const src = urlImagem(foto[5] || foto[4] || foto[6]);
  return (
    <div
      className={styles.mab3dCard}
      style={{ transform: `rotateY(${indice * angulo}deg) translateZ(${raio}px)` }}
    >
      <button
        type="button"
        onClick={() => onAbrir(indice)}
        onFocus={() => onFoco(indice)}
        className={styles.mab3dBotao}
        aria-label={`Abrir foto de ${credito}, do álbum ${album.titulo} (${dataFoto})`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`Foto de ${credito} — ${album.titulo}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
          className={styles.mab3dImg}
        />
        <span className={styles.mab3dCredito} title={`Foto: ${credito}`}>
          Foto: {credito}
        </span>
      </button>
      <span role="tooltip" className={styles.mab3dTip}>
        <strong>Foto: {credito}</strong>
        <span>{album.titulo}</span>
        <span>
          {dataFoto}
          {album.local ? ` · ${album.local}` : ""}
        </span>
        <span className="text-white/70">Clique para abrir no carrossel</span>
      </span>
    </div>
  );
}

interface Props {
  fotos: FotoLinha[];
  albuns: AlbumFotos[];
  creditos: string[];
  onAbrir: (indice: number) => void;
}

/**
 * 3D Image Slider (Lightswind UI): anel de fotos dos álbuns do MAB girando
 * em 3D. Cada foto e clicavel (abre o carrossel/lightbox com link original),
 * mostra o credito no canto da imagem e um tooltip com creditos no hover/foco.
 */
export default function Mab3DSlider({ fotos, albuns, creditos, onAbrir }: Props) {
  const [pausado, setPausado] = useState(false);
  const [foco, setFoco] = useState<number | null>(null);
  const n = fotos.length;
  if (n === 0) return null;
  const angulo = 360 / n;
  const raio = Math.round(CARD_W / 2 / Math.tan(Math.PI / n));

  return (
    <div className={styles.mab3dWrap}>
      <div
        className={`${styles.mab3dStage} ${pausado ? styles.mab3dPausado : ""}`}
        style={
          {
            "--mab3d-cw": `${CARD_W}px`,
            "--mab3d-ch": `${CARD_H}px`,
          } as CSSProperties
        }
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFoco(null);
        }}
      >
        <div
          className={`${styles.mab3dRing} ${foco !== null ? styles.mab3dFoco : ""}`}
          style={
            {
              "--mab3d-dur": `${Math.max(26, n * 2)}s`,
              ...(foco !== null ? { transform: `rotateY(${-foco * angulo}deg)` } : {}),
            } as CSSProperties
          }
        >
          {fotos.map((f, i) => {
            const album = albuns[f[0]];
            if (!album) return null;
            return (
              <CartaoMab3D
                key={f[1]}
                foto={f}
                album={album}
                credito={creditos[f[2]] ?? album.credito}
                indice={i}
                angulo={angulo}
                raio={raio}
                onAbrir={onAbrir}
                onFoco={setFoco}
              />
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setPausado((v) => !v)}
          aria-pressed={pausado}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {pausado ? (
            <Play className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4" aria-hidden="true" />
          )}
          {pausado ? "Retomar rotação" : "Pausar rotação"}
        </button>
        <p className="text-xs text-text-soft">
          Passe o mouse para pausar e ver o tooltip com os créditos; clique em qualquer foto para
          abrir no carrossel.
        </p>
      </div>
    </div>
  );
}
