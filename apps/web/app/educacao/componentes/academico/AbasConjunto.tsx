"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/AbasConjunto.tsx
 * @description Abas CAPES × expansão e pílulas de categoria da expansão.
 *
 * A escolha é um `tablist` acessível com `aria-selected`; na expansão, as
 * categorias viram botões `aria-pressed`, com o total medido de cada uma.
 */

import {
  CONJUNTOS_ACADEMICOS,
  type ConjuntoAcademico,
  type PanoramaAcademico,
} from "@/lib/educacao/academico-tipos";
import type { AbaBusca } from "./estado-busca";

const fmt = (n: number) => n.toLocaleString("pt-BR");

interface AbasConjuntoProps {
  aba: AbaBusca;
  onAba: (aba: AbaBusca) => void;
  conjuntoExpansao: ConjuntoAcademico;
  onConjunto: (conjunto: ConjuntoAcademico) => void;
  panorama: PanoramaAcademico;
}

function classeAba(ativo: boolean): string {
  const base = "min-h-9 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors";
  if (ativo) return `${base} border-primary bg-primary text-primary-foreground`;
  return `${base} border-border bg-surface-2 text-text-soft hover:text-text`;
}

function classeCategoria(ativo: boolean): string {
  const base = "min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors";
  if (ativo) return `${base} border-primary bg-primary/10 text-primary`;
  return `${base} border-border bg-surface-2 text-text-soft hover:text-text`;
}

export default function AbasConjunto({
  aba,
  onAba,
  conjuntoExpansao,
  onConjunto,
  panorama,
}: AbasConjuntoProps) {
  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Conjunto de dados">
        <button
          type="button"
          role="tab"
          aria-selected={aba === "capes"}
          onClick={() => onAba("capes")}
          className={classeAba(aba === "capes")}
        >
          Pós-graduação CAPES ({fmt(panorama.capes.total)})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "expansao"}
          onClick={() => onAba("expansao")}
          className={classeAba(aba === "expansao")}
        >
          Pesquisa, extensão, grupos e ligas ({fmt(panorama.totalExpansao)})
        </button>
      </div>

      {aba === "expansao" ? (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Categoria da expansão">
          {CONJUNTOS_ACADEMICOS.filter((c) => c.chave !== "capes").map((categoria) => {
            const total = panorama.porCategoria.find((x) => x.chave === categoria.chave)?.total ?? 0;
            const ativo = conjuntoExpansao === categoria.chave;
            return (
              <button
                key={categoria.chave}
                type="button"
                aria-pressed={ativo}
                onClick={() => onConjunto(categoria.chave)}
                className={classeCategoria(ativo)}
              >
                {categoria.curto} ({fmt(total)})
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
