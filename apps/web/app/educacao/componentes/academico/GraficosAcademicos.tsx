/**
 * @file apps/web/app/educacao/componentes/academico/GraficosAcademicos.tsx
 * @description Dois gráficos SVG nativos do acervo acadêmico.
 *
 * Fonte e denominador ficam logo abaixo de cada figura (qualidade 4 e regra
 * 5.18): o leitor liga barra → valor → origem sem sair do quadro. Sem
 * biblioteca de gráfico; usa `GraficoBarrasSvg` do portal.
 */

import GraficoBarrasSvg from "@/app/components/GraficoBarrasSvg";
import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";

const fmt = (n: number) => n.toLocaleString("pt-BR");

export default function GraficosAcademicos({ panorama }: { panorama: PanoramaAcademico }) {
  const somaAreas = panorama.capes.porGrandeArea.reduce((soma, c) => soma + c.total, 0);

  return (
    <section className="grid gap-6 lg:grid-cols-2" aria-label="Gráficos do acervo acadêmico">
      <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <GraficoBarrasSvg
          itens={panorama.capes.porGrandeArea.map((c) => ({ rotulo: c.rotulo, valor: c.total }))}
          titulo="Pós-graduação por grande área (CAPES)"
          subtitulo={`${fmt(panorama.capes.total)} programas em ${panorama.capes.porGrandeArea.length} grandes áreas`}
          descricaoAcessivel="Quantidade de programas de pós-graduação Stricto Sensu por grande área do conhecimento, segundo a CAPES."
          orientacao="horizontal"
          largura={640}
        />
        <p className="mt-3 text-xs text-text-soft">
          Fonte: CAPES/Sucupira. Soma dos programas por grande área = {fmt(somaAreas)}{" "}
          (denominador: {fmt(panorama.capes.total)} programas).
        </p>
      </div>

      <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <GraficoBarrasSvg
          itens={panorama.porCategoria.map((c) => ({ rotulo: c.rotulo, valor: c.total }))}
          titulo="Registros da expansão por categoria"
          subtitulo={`${fmt(panorama.totalExpansao)} registros em 4 categorias · Brasil e América Latina`}
          descricaoAcessivel="Quantidade de registros de pesquisa, extensão, grupos de estudo e ligas acadêmicas por categoria."
          orientacao="horizontal"
          largura={640}
        />
        <p className="mt-3 text-xs text-text-soft">
          Fonte: CAPES Sucupira Projetos 2024, portais CKAN, MinCiencias, ANID, CONCYTEC,
          CONICET e CLACSO. Categorias são conjuntos distintos; não se somam entre si.
        </p>
      </div>
    </section>
  );
}
