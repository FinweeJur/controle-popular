"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/ResultadoAcademico.tsx
 * @description Lista paginada, gráfico por ano e estados da busca acadêmica.
 *
 * Cada item vira `CartaoPos` (CAPES) ou `CartaoCatalogo` (expansão). O gráfico
 * por ano só aparece quando o conjunto tem ano de referência no recorte; a
 * mensagem de vazio é diferente de erro de rede (esse fica no ResumoBusca).
 */

import GraficoBarrasSvg from "@/app/components/GraficoBarrasSvg";
import type {
  ConjuntoAcademico,
  ItemCatalogo,
  ItemPos,
  PaginaAcademico,
} from "@/lib/educacao/academico-tipos";
import CartaoCatalogo from "./CartaoCatalogo";
import CartaoPos from "./CartaoPos";
import PaginacaoAcademico from "./PaginacaoAcademico";

const fmt = (n: number) => n.toLocaleString("pt-BR");

interface ResultadoAcademicoProps {
  resultado: PaginaAcademico<ItemPos | ItemCatalogo> | null;
  onPagina: (pagina: number) => void;
}

function ItemResultado({
  conjunto,
  item,
  indice,
}: {
  conjunto: ConjuntoAcademico;
  item: ItemPos | ItemCatalogo;
  indice: number;
}) {
  if (conjunto === "capes") {
    const pos = item as ItemPos;
    return <CartaoPos key={`${pos.codigoPrograma}-${indice}`} item={pos} />;
  }
  const catalogo = item as ItemCatalogo;
  return <CartaoCatalogo key={`${conjunto}-${indice}-${catalogo.codigoExterno}`} item={catalogo} />;
}

export default function ResultadoAcademico({ resultado, onPagina }: ResultadoAcademicoProps) {
  if (!resultado) return null;
  const conjunto = resultado.conjunto;

  return (
    <>
      {resultado.porAno.length > 0 ? (
        <div className="mt-5 rounded-2xl border border-border bg-surface-2 p-4">
          <GraficoBarrasSvg
            itens={resultado.porAno.map((a) => ({ rotulo: a.rotulo, valor: a.total }))}
            titulo="Registros por ano de referência (recorte filtrado)"
            subtitulo={`${fmt(resultado.total)} registros no recorte atual`}
            descricaoAcessivel="Distribuição dos registros do filtro atual por ano de referência."
            orientacao="vertical"
            largura={700}
          />
        </div>
      ) : null}

      <ul className="mt-5 flex flex-col gap-3">
        {resultado.itens.map((item, indice) => (
          <ItemResultado
            key={`${conjunto}-${indice}`}
            conjunto={conjunto}
            item={item}
            indice={indice}
          />
        ))}
      </ul>

      {resultado.total === 0 ? (
        <p className="mt-4 rounded-xl border border-border bg-surface-2 p-4 text-sm text-text-soft">
          Nenhum registro encontrado com esses filtros. Tente outra palavra ou limpe os filtros.
        </p>
      ) : null}

      {resultado.paginas > 1 ? (
        <PaginacaoAcademico
          pagina={resultado.pagina}
          paginas={resultado.paginas}
          onPagina={onPagina}
        />
      ) : null}
    </>
  );
}
