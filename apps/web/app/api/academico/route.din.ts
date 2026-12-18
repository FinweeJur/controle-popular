import { NextResponse } from "next/server";
import {
  buscarAcademico,
  ehConjuntoAcademico,
  filtroDaUrl,
  gerarCsvAcademico,
} from "@/lib/educacao/academico";

/**
 * GET /api/academico — busca paginada e exportação CSV do acervo acadêmico
 * (CAPES/Sucupira + pesquisa, extensão, grupos e ligas no Brasil e América Latina).
 *
 * POR QUE A ROTA EXISTE
 * A expansão tem 228.192 registros (~10 MB comprimidos). O filtro roda no
 * servidor e devolve 20 linhas por página; o cliente nunca recebe o arquivo
 * inteiro (AGENTS §5.1). O mesmo recorte pode sair em CSV com BOM UTF-8 e ';'.
 *
 * Parâmetros:
 *   conjunto = capes | pesquisa | extensao | grupos | ligas (padrão capes)
 *   q, uf, pais, regiao, grandeArea, grau, modalidade, conceito, ano, fonte,
 *   status, area, ordem, direcao, pagina, porPagina
 *   formato = csv (baixa todas as linhas do recorte filtrado)
 *
 * Resposta JSON: { conjunto, total, totalGeral, pagina, paginas, porPagina,
 *   itens, porAno } — o total é sempre do filtro, não só da página.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const pedido = sp.get("conjunto") ?? "capes";

  if (!ehConjuntoAcademico(pedido)) {
    return NextResponse.json(
      { erro: "Conjunto inválido. Use capes, pesquisa, extensao, grupos ou ligas." },
      { status: 400 }
    );
  }

  const filtro = filtroDaUrl(sp);

  try {
    if (sp.get("formato") === "csv") {
      const fluxo = gerarCsvAcademico(pedido, filtro);
      const arquivo = `academico-${pedido}-${new Date().toISOString().slice(0, 10)}.csv`;
      return new Response(fluxo, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="${arquivo}"`,
          "cache-control": "no-store",
        },
      });
    }

    const resultado = buscarAcademico(pedido, filtro);
    return NextResponse.json(resultado, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (erro) {
    // Arquivo ausente ou corrompido: resposta honesta, nunca 200 vazio.
    console.error("[api/academico] falha ao ler o acervo:", erro);
    return NextResponse.json(
      { erro: "Acervo acadêmico indisponível neste servidor." },
      { status: 503 }
    );
  }
}
