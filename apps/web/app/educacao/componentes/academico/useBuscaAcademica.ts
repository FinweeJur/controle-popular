/**
 * @file apps/web/app/educacao/componentes/academico/useBuscaAcademica.ts
 * @description Estado e chamada da rota `/api/academico` para a busca paginada.
 *
 * A coleção tem 228.192 linhas; o componente nunca recebe o acervo inteiro
 * (AGENTS §5.1). Aqui só mora o `fetch` com cancelamento da consulta anterior,
 * debounce de 300 ms e os três estados honestos: carregando, resultado e erro.
 */

"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ConjuntoAcademico,
  FiltroAcademico,
  ItemCatalogo,
  ItemPos,
  PaginaAcademico,
} from "@/lib/educacao/academico-tipos";

/** Monta a query string do filtro; campo vazio não vai para a URL. */
export function montarParametros(
  conjunto: ConjuntoAcademico,
  filtro: FiltroAcademico,
  pagina: number
): string {
  const p = new URLSearchParams();
  p.set("conjunto", conjunto);
  for (const [chave, valor] of Object.entries(filtro)) {
    if (typeof valor === "string" && valor.trim()) p.set(chave, valor.trim());
  }
  p.set("pagina", String(pagina));
  return p.toString();
}

interface EstadoBusca {
  resultado: PaginaAcademico<ItemPos | ItemCatalogo> | null;
  carregando: boolean;
  erro: string | null;
}

/** Consulta a rota sempre que a query muda; devolve estado para a tela. */
export function useBuscaAcademica(parametros: string): EstadoBusca {
  const [resultado, setResultado] = useState<EstadoBusca["resultado"]>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controlador = new AbortController();
      abortRef.current = controlador;
      setCarregando(true);
      setErro(null);
      try {
        const resposta = await fetch(`/api/academico?${parametros}`, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        setResultado((await resposta.json()) as EstadoBusca["resultado"]);
      } catch (falha) {
        if ((falha as Error).name !== "AbortError") {
          setErro(
            "A busca dinâmica não respondeu. Os totais e gráficos acima continuam medidos do acervo."
          );
        }
      } finally {
        if (!controlador.signal.aborted) setCarregando(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [parametros]);

  return { resultado, carregando, erro };
}
