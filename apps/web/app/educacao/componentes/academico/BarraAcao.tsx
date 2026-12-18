"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/BarraAcao.tsx
 * @description Ações da busca acadêmica: limpar filtros e baixar CSV do recorte.
 *
 * O link do CSV aponta para `/api/...` (rota, permitida como <a> cru) porque o
 * download vem com Content-Disposition e não é navegação de página interna.
 */

import { Download, RotateCcw } from "lucide-react";

interface BarraAcaoProps {
  temFiltro: boolean;
  onLimpar: () => void;
  csvHref: string;
}

export default function BarraAcao({ temFiltro, onLimpar, csvHref }: BarraAcaoProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {temFiltro ? (
        <button
          type="button"
          onClick={onLimpar}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold text-text-soft hover:text-text"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Limpar filtros
        </button>
      ) : null}
      <a
        href={csvHref}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Baixar CSV do filtro
      </a>
    </div>
  );
}
