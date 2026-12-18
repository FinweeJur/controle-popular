"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/BuscaAcademica.tsx
 * @description Orquestra a busca paginada do acervo acadêmico (CAPES + expansão).
 *
 * O estado mora em `estado-busca.ts` (reducer puro), a consulta em
 * `useBuscaAcademica.ts` (fetch com abort) e os pedaços visuais em
 * componentes próprios. Assim a tela não passa de cola — e o arquivo grande
 * continua no servidor (AGENTS §5.1).
 */

import { useReducer } from "react";
import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";
import AbasConjunto from "./AbasConjunto";
import BarraAcao from "./BarraAcao";
import FiltrosBusca from "./FiltrosBusca";
import ResultadoAcademico from "./ResultadoAcademico";
import ResumoBusca from "./ResumoBusca";
import { camposCapes, camposExpansao, ordensCapes, ordensExpansao } from "./filtros-config";
import { ESTADO_BUSCA_INICIAL, reduzirBusca } from "./estado-busca";
import { montarParametros, useBuscaAcademica } from "./useBuscaAcademica";

const PLACEHOLDER_CAPES = "Ex.: saúde coletiva, USP, educação...";
const PLACEHOLDER_EXPANSAO = "Ex.: educação ambiental, universidade federal, saúde...";

export default function BuscaAcademica({ panorama }: { panorama: PanoramaAcademico }) {
  const [estado, dispatch] = useReducer(reduzirBusca, ESTADO_BUSCA_INICIAL);
  const capes = estado.aba === "capes";
  const conjuntoAtivo = capes ? "capes" : estado.conjuntoExpansao;
  const parametros = montarParametros(conjuntoAtivo, estado.filtro, estado.pagina);
  const { resultado, carregando, erro } = useBuscaAcademica(parametros);

  const campos = capes ? camposCapes(panorama) : camposExpansao(panorama);
  const ordens = capes ? ordensCapes() : ordensExpansao();
  const temFiltro = Object.values(estado.filtro).some(
    (valor) => typeof valor === "string" && valor.trim() !== ""
  );

  return (
    <section
      className="rounded-3xl border border-border bg-surface p-5 sm:p-6"
      aria-label="Busca no acervo acadêmico"
    >
      <h2 className="font-display text-lg font-bold text-text sm:text-xl">Buscar no acervo</h2>
      <p className="mt-1 text-xs text-text-soft">
        Busca sem acento no servidor; 20 registros por página. O arquivo inteiro não vai ao
        navegador.
      </p>

      <div className="mt-4">
        <AbasConjunto
          aba={estado.aba}
          onAba={(aba) => dispatch({ tipo: "aba", aba })}
          conjuntoExpansao={estado.conjuntoExpansao}
          onConjunto={(conjunto) => dispatch({ tipo: "conjunto", conjunto })}
          panorama={panorama}
        />
      </div>

      <div className="mt-4">
        <FiltrosBusca
          key={estado.aba}
          filtro={estado.filtro}
          onMudar={(campo, valor) => dispatch({ tipo: "filtro", campo, valor })}
          campos={campos}
          ordens={ordens}
          placeholder={capes ? PLACEHOLDER_CAPES : PLACEHOLDER_EXPANSAO}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <ResumoBusca resultado={resultado} carregando={carregando} erro={erro} />
        <BarraAcao
          temFiltro={temFiltro}
          onLimpar={() => dispatch({ tipo: "limpar" })}
          csvHref={`/api/academico?${parametros}&formato=csv`}
        />
      </div>

      {erro ? null : (
        <ResultadoAcademico
          resultado={resultado}
          onPagina={(pagina) => dispatch({ tipo: "pagina", pagina })}
        />
      )}
    </section>
  );
}
