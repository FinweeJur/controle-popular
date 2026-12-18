import { describe, expect, test } from "vitest";
import {
  CATALOGOS,
  agruparPorGrupo,
  dataBR,
  formatarBytes,
  intervaloPaginas,
  linhaCsv,
  temConsultaAoVivo,
  totalPaginas,
  type ProcessoCatalogo,
} from "./catalogo";
import * as catalogo from "./catalogo";

const base: ProcessoCatalogo = {
  numero: "5059535-25.2021.8.13.0024",
  rotulo: "Anexo I.1",
  grupo: "cumprimento",
  status: "disponivel",
  pagina_url: "https://projetobrumadinho.ufmg.br/processos/anexo-I.1",
  arquivos: [
    { rotulo: "p. 1-100", url: "u1", pagina_inicial: 1, pagina_final: 100, bytes: 5 * 1024 ** 2, modificado_fonte: null, etag: null },
    { rotulo: "p. 101-106", url: "u2", pagina_inicial: 101, pagina_final: 106, bytes: 1024 ** 2, modificado_fonte: null, etag: null },
  ],
  tribunal: "TJMG",
  nome_omitido: false,
  aguardando_revisao: false,
  citacao: null,
  visto_em: "2026-12-17T22:30:00-03:00",
  mudou_em: "2026-12-17T22:30:00-03:00",
};

describe("catálogo de processos", () => {
  test("Brumadinho: 55 processos (Íntegra + Plataforma), 5 suspensos, nenhum nome de pessoa física", () => {
    const c = CATALOGOS.brumadinho;
    expect(c.processos).toHaveLength(55);
    // suspenso numa fonte fica sem arquivo E sem contagem, mesmo aberto na Plataforma
    expect(c.processos.filter((p) => p.status === "suspenso").every((p) => p.documentos_plataforma == null)).toBe(true);
    expect(c.processos.filter((p) => (p.fontes ?? []).length === 1 && p.fontes?.[0] === "ufmg_plataforma")).toHaveLength(8);
    expect(c.cobertura.suspensos).toBe(5);
    expect(c.processos.filter((p) => p.status === "suspenso").every((p) => p.arquivos.length === 0)).toBe(true);
    const omitidos = c.processos.filter((p) => p.nome_omitido);
    expect(omitidos.map((p) => p.numero)).toEqual(["5091044-71.2021.8.13.0024"]);
    expect(omitidos[0].pagina_url).toBeNull();
  });

  test("Rio Doce: 12 processos da lista curada, todos com citação, nenhum omitido", () => {
    const c = CATALOGOS["rio-doce"];
    expect(c.processos).toHaveLength(12);
    expect(c.processos.some((p) => p.nome_omitido)).toBe(false);
    expect(c.processos.every((p) => p.status === "catalogado" && p.citacao)).toBe(true);
  });

  test("consulta ao vivo nos índices da lista fechada (TJMG, TRF1, TRF2, TRF6)", () => {
    expect(temConsultaAoVivo({ tribunal: "TJMG" })).toBe(true);
    expect(temConsultaAoVivo({ tribunal: "TRF6" })).toBe(true);
    expect(temConsultaAoVivo({ tribunal: "TJSP" })).toBe(false);
  });

  test("páginas, bytes e datas", () => {
    expect(intervaloPaginas(base.arquivos[1])).toBe("101–106");
    expect(intervaloPaginas({ pagina_inicial: null, pagina_final: null })).toBeNull();
    expect(totalPaginas(base)).toBe(106);
    expect(formatarBytes(5 * 1024 ** 2)).toBe("5,0 MB");
    expect(formatarBytes(null)).toBe("—");
    expect(dataBR("2026-12-17T22:30:00-03:00")).toBe("17/12/2026");
  });

  test("agrupamento segue a ordem da fonte e omite grupo vazio", () => {
    const grupos = agruparPorGrupo([{ ...base, grupo: "anexos" }, base]);
    expect(grupos.map(([g]) => g)).toEqual(["anexos", "cumprimento"]);
  });

  test("linha do CSV", () => {
    const l = linhaCsv(base);
    expect(l.situacao).toBe("disponível");
    expect(l.paginas).toBe(106);
    expect(l.tamanho).toBe("6,0 MB");
  });
});

describe("filtros, facetas e ordenação (2ª e 3ª qualidades)", () => {
  const { filtrarProcessos, facetas, ordenarProcessos, indiceDatajud } = catalogo;
  const lista = CATALOGOS.brumadinho.processos;

  test("filtro por situação e por grupo usa os valores reais", () => {
    expect(filtrarProcessos(lista, { situacao: "suspenso" })).toHaveLength(5);
    const f = facetas(lista);
    for (const [g, n] of f.grupo) expect(filtrarProcessos(lista, { grupo: g })).toHaveLength(n);
  });

  test("busca tolera acento", () => {
    expect(filtrarProcessos(lista, { busca: "execucao" }).length).toBe(filtrarProcessos(lista, { busca: "Execução" }).length);
  });

  test("ordenação não muta e põe nulo no fim nos dois sentidos", () => {
    const asc = ordenarProcessos(lista, "paginas", "asc");
    const desc = ordenarProcessos(lista, "paginas", "desc");
    expect(asc).not.toBe(lista);
    expect(totalPaginas(asc.at(-1)!)).toBeNull();
    expect(totalPaginas(asc[0])).not.toBeNull();
    expect(totalPaginas(desc.at(-1)!)).toBeNull();
    expect(ordenarProcessos(lista, "numero", "asc")[0].numero <= ordenarProcessos(lista, "numero", "desc")[0].numero).toBe(true);
  });

  test("todo processo do Rio Doce tem índice do DataJud para conferir ao vivo", () => {
    expect(CATALOGOS["rio-doce"].processos.every((p) => indiceDatajud(p) !== null)).toBe(true);
    expect(indiceDatajud({ tribunal: "TRF6" })).toBe("trf6");
    expect(indiceDatajud({ tribunal: null })).toBeNull();
  });
});
