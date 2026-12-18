"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import styles from "./FotosDaLuta.module.css";

interface ItemTrail {
  id: number;
  x: number;
  y: number;
  src: string;
  rot: number;
}

interface Props {
  images: string[];
  children: ReactNode;
  triggerDistance?: number;
  maxTrailImages?: number;
}

/**
 * Image Trail Effect (Lightswind UI): fotos flutuantes seguem o ponteiro.
 * Ativo apenas em ponteiro fino (mouse) e sem prefers-reduced-motion; a
 * camada e pointer-events:none, entao nunca bloqueia cliques ou leitura.
 */
export default function ImageTrailZona({
  images,
  children,
  triggerDistance = 72,
  maxTrailImages = 6,
}: Props) {
  const zonaRef = useRef<HTMLDivElement | null>(null);
  const ultimo = useRef({ x: -9999, y: -9999 });
  const sequencia = useRef(0);
  const timers = useRef<Set<number>>(new Set());
  const [itens, setItens] = useState<ItemTrail[]>([]);

  useEffect(() => {
    const pendentes = timers.current;
    return () => {
      for (const t of pendentes) window.clearTimeout(t);
      pendentes.clear();
    };
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch" || images.length === 0) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const zona = zonaRef.current;
      if (!zona) return;
      const rect = zona.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dx = x - ultimo.current.x;
      const dy = y - ultimo.current.y;
      if (Math.hypot(dx, dy) < triggerDistance) return;
      ultimo.current = { x, y };
      const id = sequencia.current;
      sequencia.current += 1;
      const item: ItemTrail = {
        id,
        x,
        y,
        src: images[id % images.length],
        rot: ((id * 37) % 31) - 15,
      };
      setItens((prev) => [...prev.slice(-(maxTrailImages - 1)), item]);
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        setItens((prev) => prev.filter((i) => i.id !== id));
      }, 1100);
      timers.current.add(timer);
    },
    [images, triggerDistance, maxTrailImages],
  );

  return (
    <div ref={zonaRef} onPointerMove={onPointerMove} className="relative">
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      >
        {itens.map((it) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={it.id}
            src={it.src}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={styles.trailImg}
            style={
              {
                left: it.x,
                top: it.y,
                "--trail-rot": `${it.rot}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
