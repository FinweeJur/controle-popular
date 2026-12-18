"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/CampoSelect.tsx
 * @description Select rotulado e responsivo usado nos filtros do acervo acadêmico.
 *
 * Regra 5.14/5.16: largura total dentro do grid, `min-w-0` para option longa
 * não empurrar a coluna no celular, texto nunca menor que 12 px (`text-xs`).
 */

import type { ReactNode } from "react";

interface CampoSelectProps {
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  children: ReactNode;
}

export default function CampoSelect({ rotulo, valor, onChange, children }: CampoSelectProps) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-text-soft">
      {rotulo}
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-10 w-full min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm font-normal text-text"
      >
        {children}
      </select>
    </label>
  );
}
