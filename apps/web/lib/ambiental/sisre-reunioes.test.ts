import { describe, expect, test } from "vitest";
import {
  buscarSisre,
  csvFiltradoSisre,
  facetasSisre,
  resumoSisre,
  textoBuscavel,
  type SisreArquivo,
  type SisreReuniao,
} from "./sisre-reunioes";

/**
 * Invariantes da busca das reuniões do SISRE:
 * - busca ignora acento/caixa e aceita vários termos;
 * - filtros de conselho, ano, tag, tipo de documento, unidade e município
 *   são reais (vêm dos campos do arquivo);
 * - ordenação por coluna com direção e paginação;
 * - CSV do filtro inteiro com BOM e separador `;`;
 * - agregados derivados do arquivo, sem número digitado à mão.
 */
const reunioes: SisreReuniao[] = [
  {
    id_reuniao: 1,
    id_conselho: 5,
    conselho: "copam",
    titulo: "Reunião Ordinária do COPAM",
    sobre_reuniao: null,
    data: "2026-12-23",
    data_postagem: "2026-12-23",
    horario: "09:00",
    endereco: null,
    status: true,
    id_municipio: 1,
    unidades: [{ id_estrut_org: 1, descricao: "Câmara de Atividades Minerárias", sigla: "CMI" }],
    subunidades: [],
    municipios: [{ id_municipio: 1, municipio: "Belo Horizonte", cod_ibge: null, localidade: null, tipo_localidade: null }],
    documentos: [
      {
        id_arquivo_reuniao: 10,
        id_tipo_campo: 1,
        tipo: "Pauta",
        nome: "Pauta COPAM",
        extensao: "pdf",
        descricao: null,
        id_municipio: null,
        municipio: null,
        url: "https://exemplo/api/publico/arquivo/10/download",
      },
    ],
    links: { pagina: "https://exemplo/sisre?conselho=copam", api_detalhe: "https://exemplo/api/5/1" },
    resumo: "Reunião Ordinária do COPAM (23/12/2026). Conselho: COPAM. 1 documento(s): Pauta.",
    tags: ["COPAM", "licenciamento ambiental", "reunião ordinária", "mineração", "pauta"],
  },
  {
    id_reuniao: 2,
    id_conselho: 1,
    conselho: "cbhs",
    titulo: "Reunião do CBH Rio das Velhas",
    sobre_reuniao: "Bacia hidrográfica e saneamento.",
    data: "2025-06-10",
    data_postagem: "2025-06-11",
    horario: null,
    endereco: null,
    status: true,
    id_municipio: null,
    unidades: [],
    subunidades: [],
    municipios: [{ id_municipio: 2, municipio: "São José da Lapa", cod_ibge: null, localidade: null, tipo_localidade: null }],
    documentos: [
      {
        id_arquivo_reuniao: 20,
        id_tipo_campo: 5,
        tipo: "Ata",
        nome: "Ata aprovada",
        extensao: "docx",
        descricao: null,
        id_municipio: null,
        municipio: null,
        url: "https://exemplo/api/publico/arquivo/20/download",
      },
      {
        id_arquivo_reuniao: 21,
        id_tipo_campo: 6,
        tipo: "Convocação/Pauta",
        nome: "Convocação",
        extensao: "pdf",
        descricao: null,
        id_municipio: null,
        municipio: null,
        url: "https://exemplo/api/publico/arquivo/21/download",
      },
    ],
    links: { pagina: "https://exemplo/sisre?conselho=cbhs", api_detalhe: "https://exemplo/api/1/2" },
    resumo: "Reunião do CBH Rio das Velhas (10/06/2025). Conselho: CBHs.",
    tags: ["CBHs", "recursos hídricos", "bacia hidrográfica", "ata", "saneamento"],
  },
];

const arquivo: SisreArquivo = {
  meta: {
    fonte: "SISRE",
    orgaos: "SISEMA",
    url_pagina: "https://exemplo/sisre",
    url_api: "https://exemplo/api",
    coletado_em: "2026-12-25",
    robots_txt: "404",
    coleta: "publica",
    campos_descartados: ["cpf", "usuario"],
    total_reunioes: 2,
    total_documentos: 3,
    conselhos: [
      { id: 1, slug: "cbhs", sigla: "CBHs", nome: "Comitês de Bacias Hidrográficas", orgao: "SISEMA", ordem: 1, total: 1, total_documentos: 2, url_pagina: "x", url_api_lista: "y" },
      { id: 3, slug: "caief", sigla: "CA/IEF", nome: "Conselho de Administração do IEF", orgao: "SISEMA", ordem: 3, total: 0, total_documentos: 0, url_pagina: "x", url_api_lista: "y" },
      { id: 5, slug: "copam", sigla: "COPAM", nome: "Conselho Estadual de Política Ambiental", orgao: "SISEMA", ordem: 5, total: 1, total_documentos: 1, url_pagina: "x", url_api_lista: "y" },
    ],
    nota_links: "x",
  },
  reunioes,
};

describe("sisre-reunioes", () => {
  test("busca ignora acento e caixa e casa vários termos", () => {
    expect(textoBuscavel(reunioes[1])).toContain("sao jose da lapa");
    const achados = buscarSisre(reunioes, { q: "SÃO JOSE bacia" });
    expect(achados.total).toBe(1);
    expect(achados.itens[0].id_reuniao).toBe(2);
  });

  test("filtros de conselho, ano, tag, tipo, unidade e município", () => {
    expect(buscarSisre(reunioes, { conselho: "copam" }).itens.map((r) => r.id_reuniao)).toEqual([1]);
    expect(buscarSisre(reunioes, { ano: "2025" }).itens.map((r) => r.id_reuniao)).toEqual([2]);
    expect(buscarSisre(reunioes, { tag: "mineração" }).itens.map((r) => r.id_reuniao)).toEqual([1]);
    expect(buscarSisre(reunioes, { tipo: "Ata" }).itens.map((r) => r.id_reuniao)).toEqual([2]);
    expect(buscarSisre(reunioes, { unidade: "camara de atividades minerarias" }).itens.map((r) => r.id_reuniao)).toEqual([1]);
    expect(buscarSisre(reunioes, { municipio: "sao jose da lapa" }).itens.map((r) => r.id_reuniao)).toEqual([2]);
  });

  test("ordena por coluna e pagina com limite", () => {
    const asc = buscarSisre(reunioes, { ordenar: "data", direcao: "asc" });
    expect(asc.itens.map((r) => r.id_reuniao)).toEqual([2, 1]);
    const porDocs = buscarSisre(reunioes, { ordenar: "documentos", direcao: "desc" });
    expect(porDocs.itens.map((r) => r.id_reuniao)).toEqual([2, 1]);
    const pag = buscarSisre(reunioes, { porPagina: 1, pagina: 2 });
    expect(pag.paginas).toBe(2);
    expect(pag.itens).toHaveLength(1);
    expect(pag.totalDocumentos).toBe(3);
  });

  test("CSV usa BOM, separador ; e respeita o filtro inteiro", () => {
    const csv = csvFiltradoSisre(reunioes, { conselho: "cbhs" });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("id_reuniao;conselho;data;titulo");
    expect(csv).toContain("2;cbhs;2025-06-10;Reunião do CBH Rio das Velhas");
    expect(csv).not.toContain("1;copam;");
    expect(csv).toContain("links_documentos");
  });

  test("agregados e facetas saem do arquivo", () => {
    const resumo = resumoSisre(arquivo);
    expect(resumo.totalReunioes).toBe(2);
    expect(resumo.totalDocumentos).toBe(3);
    expect(resumo.totalConselhosComReuniao).toBe(2);
    expect(resumo.totalConselhos).toBe(3);
    expect(resumo.anoInicial).toBe("2025");
    expect(resumo.anoFinal).toBe("2026");
    expect(resumo.totalMunicipios).toBe(2);
    const facetas = facetasSisre(arquivo);
    expect(facetas.anos).toEqual(["2025", "2026"]);
    expect(facetas.municipios).toEqual(["Belo Horizonte", "São José da Lapa"]);
    expect(facetas.tipos).toContain("Pauta");
    expect(facetas.tags).toContain("mineração");
    expect(facetas.conselhos.find((c) => c.slug === "caief")?.total).toBe(0);
  });
});
