import { describe, expect, test } from "vitest";

import {
  bibliotecaAcademica,
  decodificarEntidades,
  tagsAcademicas,
} from "./biblioteca-academica";

/**
 * Contrato do acervo acadêmico do Paraopeba — a ponte entre os dois JSON
 * versionados (artigos e teses) e a lista filtrável da biblioteca.
 *
 * O que estes testes travam é a REGRA, não o número exato: só entra o recorte
 * do Paraopeba, todo item tem link, todo resumo exibido é o da fonte e nenhum
 * traz entidade HTML crua. Um coletor futuro que quebre qualquer uma dessas
 * coisas vira erro aqui e não vira cartão na tela.
 */
describe("biblioteca acadêmica", () => {
  test("o recorte existe e tem os dois conjuntos", () => {
    const itens = bibliotecaAcademica();
    expect(itens.length).toBeGreaterThan(50);
    expect(itens.some((i) => i.tipo === "Artigo")).toBe(true);
    expect(itens.some((i) => i.tipo === "Dissertação" || i.tipo === "Tese")).toBe(true);
  });

  test("todo item tem id único e link para a fonte", () => {
    const itens = bibliotecaAcademica();
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    for (const item of itens) {
      expect(item.url).toMatch(/^https?:\/\//);
      expect(item.titulo.trim()).not.toBe("");
      // Autoria não pode terminar em separador — o dado traz "…Piovezan||".
      expect(item.autoria ?? "").not.toMatch(/[|;]\s*$/);
    }
  });

  test("todo item acadêmico carrega a tag que o filtro usa", () => {
    for (const item of bibliotecaAcademica()) {
      expect(item.tags).toContain("pesquisa academica");
      expect(item.ati).toBe("academico");
    }
  });

  test("nenhum resumo exibido traz entidade HTML crua", () => {
    for (const item of bibliotecaAcademica()) {
      if (!item.resumo) continue;
      expect(item.resumo).not.toMatch(/&(quot|amp|apos|lt|gt|#\d+);/i);
    }
  });

  test("decodifica as entidades que o repositório manda", () => {
    expect(decodificarEntidades("&quot;finos&quot; &amp; &lt;secos&gt;")).toBe(
      '"finos" & <secos>',
    );
    expect(decodificarEntidades("&#39;apos&#x27;")).toBe("'apos'");
    // Entidade desconhecida fica intacta: nada de virar markup por acidente.
    expect(decodificarEntidades("&naoexiste;")).toBe("&naoexiste;");
  });

  test("tagsAcademicas marca assunto sem repetir a tag base", () => {
    const tags = tagsAcademicas("Rompimento da barragem e saúde das crianças", null);
    expect(tags[0]).toBe("pesquisa academica");
    expect(tags).toContain("seguranca das estruturas");
    expect(tags).toContain("saude");
    expect(new Set(tags).size).toBe(tags.length);
  });
});
