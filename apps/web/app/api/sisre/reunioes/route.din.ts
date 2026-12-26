import { NextResponse } from "next/server";
import {
  buscarSisre,
  carregarArquivoSisre,
  csvFiltradoSisre,
  type FiltroSisre,
} from "@/lib/ambiental/sisre-reunioes";

/**
 * GET /api/sisre/reunioes - busca paginada das reuniões dos conselhos do
 * SISEMA (SISRE), com filtros por conselho, ano, tag, tipo de documento,
 * unidade e município, busca textual e ordenação por coluna.
 *
 * O JSON tem 19 MB (3.253 reuniões): o filtro roda no servidor e o navegador
 * recebe só 20 linhas por página. `formato=csv` devolve o conjunto filtrado
 * inteiro em CSV (`;` + BOM UTF-8).
 */
export const dynamic = "force-dynamic";

function numero(param: string | null): number | undefined {
  if (param === null || param.trim() === "") return undefined;
  const valor = Number(param.replace(",", "."));
  return Number.isFinite(valor) ? valor : undefined;
}

function filtroDaUrl(searchParams: URLSearchParams): FiltroSisre {
  return {
    q: searchParams.get("q") ?? undefined,
    conselho: searchParams.get("conselho") ?? undefined,
    ano: searchParams.get("ano") ?? undefined,
    tag: searchParams.get("tag") ?? undefined,
    tipo: searchParams.get("tipo") ?? undefined,
    unidade: searchParams.get("unidade") ?? undefined,
    municipio: searchParams.get("municipio") ?? undefined,
    ordenar: searchParams.get("ordenar") ?? undefined,
    direcao: searchParams.get("direcao") ?? undefined,
    pagina: numero(searchParams.get("pagina")),
    porPagina: numero(searchParams.get("porPagina")),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filtro = filtroDaUrl(searchParams);

  if (searchParams.get("formato") === "csv") {
    const csv = csvFiltradoSisre(carregarArquivoSisre().reunioes, filtro);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="sisre-reunioes.csv"',
        "Cache-Control": "no-store",
      },
    });
  }

  const resultado = buscarSisre(carregarArquivoSisre().reunioes, filtro);
  return NextResponse.json(resultado, {
    headers: { "Cache-Control": "no-store" },
  });
}
