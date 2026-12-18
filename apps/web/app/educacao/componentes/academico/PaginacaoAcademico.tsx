"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/PaginacaoAcademico.tsx
 * @description Paginação da lista de resultados do acervo acadêmico.
 *
 * Botões com alvo mínimo de 40 px e estado desabilitado visível; o leitor de
 * tela ouve "Página P de K" na navegação.
 */

interface PaginacaoAcademicoProps {
  pagina: number;
  paginas: number;
  onPagina: (pagina: number) => void;
}

export default function PaginacaoAcademico({
  pagina,
  paginas,
  onPagina,
}: PaginacaoAcademicoProps) {
  return (
    <nav
      className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm"
      aria-label="Paginação do acervo acadêmico"
    >
      <button
        type="button"
        disabled={pagina <= 1}
        onClick={() => onPagina(pagina - 1)}
        className="min-h-10 rounded-lg border border-border px-4 py-2 font-semibold disabled:opacity-40"
      >
        ← Anterior
      </button>
      <span className="text-text-soft">
        Página {pagina} de {paginas}
      </span>
      <button
        type="button"
        disabled={pagina >= paginas}
        onClick={() => onPagina(pagina + 1)}
        className="min-h-10 rounded-lg border border-border px-4 py-2 font-semibold disabled:opacity-40"
      >
        Próxima →
      </button>
    </nav>
  );
}
