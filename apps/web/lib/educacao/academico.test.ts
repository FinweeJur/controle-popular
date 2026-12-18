import { describe, expect, test } from "vitest";
import {
  buscarAcademico,
  gerarCsvAcademico,
  PANORAMA,
} from "./academico";
import {
  rotuloConceitoCapes,
  rotuloOrigemEmail,
  urlSegura,
  type ItemCatalogo,
  type ItemPos,
} from "./academico-tipos";

/**
 * Testes do acervo acadêmico (CAPES + expansão Brasil/América Latina).
 *
 * Por que usa CAPES e LIGAS: são os dois arquivos comprimidos pequenos
 * (222 KB e 98 KB). O catálogo de PESQUISA tem 197 mil linhas (~9 MB gz) e
 * carregá-lo em toda rodada deixaria a suíte lenta; a mesma função de filtro
 * atende os quatro catálogos, então ligas prova o caminho de ponta a ponta.
 */

async function lerFluxo(fluxo: ReadableStream<Uint8Array>): Promise<string> {
  const leitor = fluxo.getReader();
  const partes: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    if (value) partes.push(value);
  }
  const total = partes.reduce((soma, p) => soma + p.byteLength, 0);
  const junto = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) {
    junto.set(p, pos);
    pos += p.byteLength;
  }
  // `ignoreBOM: true` preserva o BOM no texto decodificado; o padrão do
  // TextDecoder come o BOM e o teste não provaria a primeira qualidade do CSV.
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(junto);
}

describe("panorama acadêmico (medido do arquivo)", () => {
  test("conta os programas CAPES e as linhas da expansão", () => {
    expect(PANORAMA.capes.total).toBe(4683);
    expect(PANORAMA.totalExpansao).toBe(228192);
    const somaCategorias = PANORAMA.porCategoria.reduce((s, c) => s + c.total, 0);
    expect(somaCategorias).toBe(PANORAMA.totalExpansao);
  });

  test("não achou CPF de pessoa real na varredura mod-11", () => {
    expect(PANORAMA.qualidade.cpfAcertos).toBe(0);
    expect(Object.keys(PANORAMA.qualidade.cpfCampos)).toHaveLength(0);
  });

  test("números de cobertura não passam do total", () => {
    expect(PANORAMA.cobertura.comEmail).toBeLessThanOrEqual(PANORAMA.totalExpansao);
    expect(PANORAMA.capes.comEmail).toBeLessThanOrEqual(PANORAMA.capes.total);
    expect(PANORAMA.cobertura.paises).toBe(24);
  });
});

describe("busca na CAPES", () => {
  test("filtra por UF e o total bate com a faceta do panorama", () => {
    const facetaMg = PANORAMA.capes.porUf.find((u) => u.rotulo === "MG")?.total ?? 0;
    expect(facetaMg).toBeGreaterThan(0);
    const res = buscarAcademico("capes", { uf: "MG", porPagina: 100 });
    expect(res.total).toBe(facetaMg);
    expect(res.totalGeral).toBe(4683);
    for (const item of res.itens as ItemPos[]) {
      expect(item.uf).toBe("MG");
    }
  });

  test("filtra por grau e conceito", () => {
    const grau = PANORAMA.capes.porGrau.find((g) => g.rotulo === "Mestrado")?.total ?? 0;
    expect(buscarAcademico("capes", { grau: "Mestrado" }).total).toBe(grau);
    const conceito = PANORAMA.capes.porConceito.find((c) => c.rotulo === "7")?.total ?? 0;
    expect(buscarAcademico("capes", { conceito: "7" }).total).toBe(conceito);
  });

  test("busca é tolerante a acento: educacao acha educação", () => {
    const semAcento = buscarAcademico("capes", { q: "educacao", porPagina: 5 });
    const comAcento = buscarAcademico("capes", { q: "educação", porPagina: 5 });
    expect(semAcento.total).toBeGreaterThan(0);
    expect(semAcento.total).toBe(comAcento.total);
  });

  test("ordenação e paginação são estáveis", () => {
    const primeira = buscarAcademico("capes", {
      ordem: "nome",
      direcao: "asc",
      porPagina: 10,
      pagina: 1,
    });
    const segunda = buscarAcademico("capes", {
      ordem: "nome",
      direcao: "asc",
      porPagina: 10,
      pagina: 2,
    });
    expect(primeira.paginas).toBe(Math.ceil(4683 / 10));
    expect(primeira.itens).toHaveLength(10);
    expect(segunda.itens).toHaveLength(10);
    expect(primeira.itens[0]).not.toEqual(segunda.itens[0]);
    const nomes = (primeira.itens as ItemPos[]).map((i) => i.nome.toLocaleLowerCase("pt-BR"));
    expect([...nomes].sort((a, b) => a.localeCompare(b, "pt-BR"))).toEqual(nomes);
  });

  test("página fora da faixa é limitada à última página", () => {
    const res = buscarAcademico("capes", { pagina: 9999, porPagina: 20 });
    expect(res.pagina).toBe(res.paginas);
    expect(res.itens.length).toBeGreaterThan(0);
  });
});

describe("busca e CSV no catálogo (ligas acadêmicas)", () => {
  test("preserva o total da categoria e devolve itens decodificados", () => {
    const res = buscarAcademico("ligas", { porPagina: 10 });
    expect(res.total).toBe(1837);
    expect(res.itens).toHaveLength(10);
    const item = res.itens[0] as ItemCatalogo;
    expect(item.categoria).toBe("ligas");
    expect(Array.isArray(item.emails)).toBe(true);
    expect(Array.isArray(item.linksPrincipais)).toBe(true);
    expect(Array.isArray(item.redesSociais)).toBe(true);
  });

  test("busca e filtro de país casam com as facetas", () => {
    const brasil = PANORAMA.porPais.find((p) => p.rotulo === "Brasil")?.total ?? 0;
    expect(buscarAcademico("ligas", { pais: "Brasil" }).total).toBeGreaterThan(0);
    expect(brasil).toBeGreaterThan(0);
    const res = buscarAcademico("ligas", { q: "medicina", porPagina: 5 });
    expect(res.total).toBeGreaterThan(0);
  });

  test("CSV sai com BOM, ';' e o mesmo total do filtro", async () => {
    const filtro = { pais: "Brasil" as const };
    const total = buscarAcademico("ligas", filtro).total;
    const texto = await lerFluxo(gerarCsvAcademico("ligas", filtro));
    expect(texto.charCodeAt(0)).toBe(0xfeff);
    const linhas = texto.trim().split(/\r\n/);
    expect(linhas[0]).toContain(";");
    expect(linhas[0]).toContain("Título");
    expect(linhas.length - 1).toBe(total);
  });
});

describe("rótulos e utilidades de exibição", () => {
  test("origem do e-mail e conceito CAPES viram texto legível", () => {
    expect(rotuloOrigemEmail("CAPES_SUCUPIRA")).toBe("Cadastro CAPES/Sucupira");
    expect(rotuloOrigemEmail("CODIGO_NOVO")).toBe("CODIGO_NOVO");
    expect(rotuloConceitoCapes("7")).toBe("Conceito CAPES 7");
    expect(rotuloConceitoCapes("A")).toContain("Conceito A");
  });

  test("urlSegura só libera http(s)", () => {
    expect(urlSegura("https://example.org")).toBe("https://example.org");
    expect(urlSegura("http://example.org")).toBe("http://example.org");
    expect(urlSegura("javascript:alert(1)")).toBeNull();
    expect(urlSegura("data:text/html,oi")).toBeNull();
    expect(urlSegura("")).toBeNull();
  });
});
