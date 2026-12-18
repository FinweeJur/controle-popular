"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/ResumoBusca.tsx
 * @description Linha viva (`aria-live`) com o total do recorte acadêmico.
 *
 * Estados honestos: carregando, erro, sem resultado, ou "N registros
 * encontrados de M · página P de K". Nada de "0" quando na verdade é falha de
 * rede — erro e vazio são coisas diferentes.
 */

import type { ItemCatalogo, ItemPos, PaginaAcademico } from "@/lib/educacao/academico-tipos";

const fmt = (n: number) => n.toLocaleString("pt-BR");

interface ResumoBuscaProps {
  resultado: PaginaAcademico<ItemPos | ItemCatalogo> | null;
  carregando: boolean;
  erro: string | null;
}

function textoResumo({ resultado, carregando, erro }: ResumoBuscaProps): string {
  if (carregando) return "Carregando registros.";
  if (erro) return erro;
  if (!resultado) return "Informe um termo ou escolha os filtros.";
  const plural = resultado.total === 1 ? "registro encontrado" : "registros encontrados";
  return `${fmt(resultado.total)} ${plural} de ${fmt(resultado.totalGeral)} · página ${resultado.pagina} de ${resultado.paginas}`;
}

export default function ResumoBusca(props: ResumoBuscaProps) {
  return (
    <div className="text-sm text-text" aria-live="polite">
      {textoResumo(props)}
    </div>
  );
}
