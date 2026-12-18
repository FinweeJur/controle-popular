"use client";

/**
 * @file apps/web/app/educacao/componentes/TopicoPosGraduacaoPesquisa.tsx
 * @description Tópico "Pós-Graduação & Pesquisa" do hub `/educacao`.
 *
 * Arquivo de composição: cabeçalho e cartões, gráficos, busca paginada e
 * método/limites. Cada bloco tem arquivo próprio em `./academico/` para a
 * página continuar legível e o CodeScene medir cada função separadamente.
 *
 * Fonte: CAPES/Sucupira (4.683 programas, 2026) e expansão Brasil/América
 * Latina (228.192 registros). O acervo compacto vive em
 * `apps/web/data/academico/*.json.gz` e é filtrado no servidor por
 * `/api/academico` (AGENTS §5.1).
 */

import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";
import BuscaAcademica from "./academico/BuscaAcademica";
import CabecalhoAcademico from "./academico/CabecalhoAcademico";
import GraficosAcademicos from "./academico/GraficosAcademicos";
import MetodoAcademico from "./academico/MetodoAcademico";

interface TopicoPosGraduacaoPesquisaProps {
  panorama: PanoramaAcademico;
}

export default function TopicoPosGraduacaoPesquisa({
  panorama,
}: TopicoPosGraduacaoPesquisaProps) {
  return (
    <div className="mt-8 space-y-8">
      <CabecalhoAcademico panorama={panorama} />
      <GraficosAcademicos panorama={panorama} />
      <BuscaAcademica panorama={panorama} />
      <MetodoAcademico panorama={panorama} />
    </div>
  );
}
