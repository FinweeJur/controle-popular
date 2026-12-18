import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ORDEM_ORGANIZACOES,
  chaveDataAlbum,
  misturarLevemente,
  ordenarAlbuns,
  ordenarFotos,
  prioridadeOrganizacao,
  selecionarImagensHero,
  urlImagem,
  urlOriginal,
} from "./ordem";
import type { AlbumFotos, CatalogoFotos, CatalogoGaleriasAtis, FotoLinha } from "./tipos";

const catalogo = JSON.parse(
  readFileSync(
    new URL("../../public/data/fotos-da-luta/catalogo.json", import.meta.url),
    "utf8",
  ),
) as CatalogoFotos;

const galerias = JSON.parse(
  readFileSync(
    new URL("../../public/data/fotos-da-luta/galerias-atis.json", import.meta.url),
    "utf8",
  ),
) as CatalogoGaleriasAtis;

function album(org: AlbumFotos["org"], id: string, dataIso: string, titulo = id): AlbumFotos {
  return {
    id,
    org,
    prioridade: prioridadeOrganizacao(org) + 1,
    titulo,
    data: dataIso,
    dataIso,
    credito: "Credito de teste",
    capaCredito: "Credito de teste",
    total: 1,
    conta: "conta",
    local: "Belo Horizonte",
    tags: ["ato"],
    link: `https://www.flickr.com/photos/conta/albums/${id}`,
    capa: "",
    capaQ: "",
    capaOriginal: `https://www.flickr.com/photos/conta/${id}/in/album-${id}`,
  };
}

describe("ordem editorial das organizacoes", () => {
  it("segue MAB, Aedas, Adai, Guaicuy, Nacab", () => {
    expect([...ORDEM_ORGANIZACOES]).toEqual(["MAB", "Aedas", "Adai", "Guaicuy", "Nacab"]);
    expect(prioridadeOrganizacao("MAB")).toBeLessThan(prioridadeOrganizacao("Aedas"));
    expect(prioridadeOrganizacao("Aedas")).toBeLessThan(prioridadeOrganizacao("Adai"));
    expect(prioridadeOrganizacao("Adai")).toBeLessThan(prioridadeOrganizacao("Guaicuy"));
    expect(prioridadeOrganizacao("Guaicuy")).toBeLessThan(prioridadeOrganizacao("Nacab"));
  });

  it("ordena albuns por organizacao e depois do mais recente para o mais antigo", () => {
    const ordenados = ordenarAlbuns([
      album("Nacab", "n1", "2023-01-01"),
      album("MAB", "m1", "2024-01-01"),
      album("MAB", "m2", "2026-01-01"),
      album("Guaicuy", "g1", "2025-01-01"),
      album("Aedas", "a1", "2026-01-01"),
    ]);
    expect(ordenados.map((a) => a.id)).toEqual(["m2", "m1", "a1", "g1", "n1"]);
  });

  it("mistura leve: primeiro item fica no grupo principal, poucos itens vem de grupos posteriores", () => {
    const itens = [
      ...Array.from({ length: 20 }, (_, i) => ({ org: "MAB", i })),
      ...Array.from({ length: 8 }, (_, i) => ({ org: "Nacab", i: 100 + i })),
      ...Array.from({ length: 4 }, (_, i) => ({ org: "Guaicuy", i: 200 + i })),
    ];
    const saida = misturarLevemente(itens, 12);
    expect(saida).toHaveLength(itens.length);
    expect(new Set(saida).size).toBe(itens.length);
    expect(saida[0].org).toBe("MAB");
    // posição 11 (12º item) é a janela de mistura: vem do próximo grupo disponível (Nacab)
    expect(saida[11].org).toBe("Nacab");
    const mab = saida.filter((x) => x.org === "MAB").length;
    expect(mab).toBe(20);
    // espinha dorsal: primeiros 12 itens tem 11 MAB
    expect(saida.slice(0, 12).filter((x) => x.org === "MAB").length).toBe(11);
  });

  it("mistura leve é neutra com um grupo só", () => {
    const itens = Array.from({ length: 10 }, (_, i) => ({ org: "Adai", i }));
    expect(misturarLevemente(itens, 6)).toEqual(itens);
  });
});

describe("catalogo de fotos da luta", () => {
  it("tem 51 albuns (MAB, Aedas, Adai, Guaicuy, Nacab) e 3827 fotos com preview", () => {
    expect(catalogo.albuns).toHaveLength(51);
    expect(catalogo.fotos).toHaveLength(3827);
    expect(catalogo.meta.totalAlbuns).toBe(51);
    expect(catalogo.meta.totalFotosComPreview).toBe(catalogo.fotos.length);
    const orgs = new Set(catalogo.albuns.map((a) => a.org));
    expect([...orgs].sort()).toEqual(["Adai", "Aedas", "Guaicuy", "MAB", "Nacab"]);
    // soma dos totais dos albuns bate com o metadado
    const soma = catalogo.albuns.reduce((t, a) => t + a.total, 0);
    expect(catalogo.meta.totalFotos).toBe(soma);
  });

  it("toda foto tem credito nao vazio, album valido, data e imagem", () => {
    for (const linha of catalogo.fotos) {
      const [albumIdx, id, creditoIdx, dataFoto, imgGrande, imgCartao, imgMedia, imgMini] = linha;
      expect(Number.isInteger(albumIdx)).toBe(true);
      expect(catalogo.albuns[albumIdx]).toBeTruthy();
      expect(id).toMatch(/^\d{6,}$/);
      expect(dataFoto === "" || /^\d{4}-\d{2}-\d{2}$/.test(dataFoto)).toBe(true);
      const credito = catalogo.creditos[creditoIdx];
      expect(typeof credito).toBe("string");
      expect(credito.trim().length).toBeGreaterThan(1);
      expect(Boolean(imgGrande || imgCartao || imgMedia || imgMini)).toBe(true);
    }
  });

  it("todo album tem credito, capa e link original do Flickr", () => {
    for (const a of catalogo.albuns) {
      expect(a.titulo.trim().length).toBeGreaterThan(2);
      expect(a.credito.trim().length).toBeGreaterThan(1);
      expect(a.capaCredito.trim().length).toBeGreaterThan(1);
      expect(a.link).toMatch(/^https:\/\/www\.flickr\.com\/photos\/[^/]+\/albums\/\d+$/);
      expect(a.capaOriginal).toMatch(/^https:\/\/www\.flickr\.com\/photos\/[^/]+\/\d+\/in\/album-\d+$/);
      expect(a.capa.length).toBeGreaterThan(0);
      expect(a.total).toBeGreaterThan(0);
      expect(a.data.length).toBeGreaterThan(0);
      // metadados da lista compacta/busca: local e tags sempre preenchidos
      expect(a.local.trim().length).toBeGreaterThan(1);
      expect(Array.isArray(a.tags)).toBe(true);
      expect(a.tags.length).toBeGreaterThan(0);
    }
  });

  it("ordena fotos com MAB primeiro e mistura leve (~1/14) sem perder nem repetir", () => {
    const ordenadas = ordenarFotos(catalogo.fotos, catalogo.albuns, { intervalo: 14 });
    expect(ordenadas).toHaveLength(catalogo.fotos.length);
    expect(new Set(ordenadas.map((f) => f[1])).size).toBe(catalogo.fotos.length);
    const orgDa = (f: FotoLinha) => catalogo.albuns[f[0]].org;
    expect(orgDa(ordenadas[0])).toBe("MAB");
    const primeiras100 = ordenadas.slice(0, 100);
    const mab = primeiras100.filter((f) => orgDa(f) === "MAB").length;
    expect(mab).toBeGreaterThan(85);
    // a janela de mistura (14º item) traz alguem de organizacao posterior
    expect(orgDa(ordenadas[0])).toBe("MAB");
    expect(["Adai", "Guaicuy", "Nacab", "Aedas"]).toContain(orgDa(ordenadas[13]));
  });
});

describe("créditos por foto dos álbuns MAB", () => {
  function contagem(albumId: string): Map<string, number> {
    const idx = catalogo.albuns.findIndex((a) => a.id === albumId);
    expect(idx).toBeGreaterThanOrEqual(0);
    const mapa = new Map<string, number>();
    for (const f of catalogo.fotos) {
      if (f[0] !== idx) continue;
      const c = catalogo.creditos[f[2]] ?? "";
      mapa.set(c, (mapa.get(c) ?? 0) + 1);
    }
    return mapa;
  }

  it("separa fotógrafx por foto e respeita as afiliações por época (Patrícia: Aedas em 2025, MAB em 2026; Joyce: MAB)", () => {
    // VII Romaria 7 anos (jan/2026): Felipe/Aedas 48, Nívea/MAB 34, Patrícia/MAB 25
    const romaria = contagem("72177720332696826");
    expect(romaria.get("Felipe Cunha / Aedas")).toBe(48);
    expect(romaria.get("Nívea Magno / MAB")).toBe(34);
    expect(romaria.get("Patrícia Sousa / MAB")).toBe(25);
    expect(romaria.get("Patrícia Sousa / Aedas")).toBeUndefined();

    // Ato 7 anos Brumadinho - ALMG (jan/2026): Patrícia/MAB 111, Nívea/MAB 105
    const almg = contagem("72177720332694597");
    expect(almg.get("Patrícia Sousa / MAB")).toBe(111);
    expect(almg.get("Patrícia Sousa / Aedas")).toBeUndefined();
    expect(almg.get("Nívea Magno / MAB")).toBe(105);

    // 1ª Marcha Barra Longa (52): Nicolas/Stephanne MAB + Emílio Pio/Aedas
    const marcha = contagem("72177720332697426");
    expect(marcha.get("Nicolas Xipu e Stephanne Biondo / MAB; Emílio Pio / Aedas")).toBe(52);

    // Jornada Mariana/Brumadinho (nov/2025): Patrícia/Aedas 87, Joyce/MAB 82,
    // Stephanne/MAB 45 (títulos truncados "Step"/"Stepha"), Felipe/Aedas 28,
    // Nívea/MAB 24 e coletivo 12
    const jornada = contagem("72177720331563279");
    expect(jornada.get("Patrícia Sousa / Aedas")).toBe(87);
    expect(jornada.get("Patrícia Sousa / MAB")).toBeUndefined();
    expect(jornada.get("Joyce Silva / MAB")).toBe(82);
    expect(jornada.get("Stephanne Biondo / MAB")).toBe(45);
    expect(jornada.get("Felipe Cunha / Aedas")).toBe(28);
    expect(jornada.get("Nívea Magno / MAB")).toBe(24);
    expect(jornada.get("Stephanne Biondo, Alex Bezerra e Emílio Pio / MAB")).toBe(12);

    // Patrícia sempre com organização explícita (Aedas ou MAB, conforme a época),
    // Joyce sempre com MAB; sem o typo "Souza"
    for (const c of catalogo.creditos) {
      if (/Patr[íi]cia/i.test(c)) expect(c).toMatch(/Patrícia Sousa \/ (Aedas|MAB)/);
      if (/Joyce/i.test(c)) expect(c).toContain("MAB");
      expect(c).not.toMatch(/Patrícia Souza/i);
    }
    // crédito do álbum também segue a época
    const alb = (id: string) => catalogo.albuns.find((a) => a.id === id)?.credito ?? "";
    expect(alb("72177720332696826")).toContain("Patrícia Sousa / MAB");
    expect(alb("72177720332694597")).toContain("Patrícia Sousa / MAB");
    expect(alb("72177720331563279")).toContain("Patrícia Sousa / Aedas");
  });
});

describe("hero com Infinite Drift 2", () => {
  it("seleciona pelo menos 50 fotos variadas de álbuns diferentes, sem repetir URL", () => {
    const hero = selecionarImagensHero(catalogo.fotos);
    expect(hero.length).toBeGreaterThanOrEqual(50);
    expect(new Set(hero).size).toBe(hero.length);
    expect(hero.every((u) => /^https:\/\/live\.staticflickr\.com\//.test(u))).toBe(true);
    const albunsComFoto = new Set(catalogo.fotos.map((f) => f[0]));
    expect(hero.length).toBeGreaterThanOrEqual(Math.min(albunsComFoto.size, 50));
  });
});

describe("linha do tempo dos álbuns", () => {
  it("converte datas ISO, dd/mm/aaaa, faixas e mês/ano em chave ordenável", () => {
    expect(chaveDataAlbum("2026-01-23", "23/01/2026")).toBe("2026-01-23");
    expect(chaveDataAlbum("", "25/01/2025")).toBe("2025-01-25");
    expect(chaveDataAlbum("", "29–30/10/2025")).toBe("2025-10-30");
    expect(chaveDataAlbum("", "out/2012")).toBe("2012-10-01");
    expect(chaveDataAlbum("", "set/2025")).toBe("2025-09-01");
    expect(chaveDataAlbum("", "")).toBe("9999-99-99");
  });

  it("tem capa e crédito de capa em todos os álbuns, inclusive os 4 das ATIs", () => {
    for (const a of catalogo.albuns) {
      expect(a.capa.length).toBeGreaterThan(3);
      expect(a.capaCredito.trim().length).toBeGreaterThan(1);
    }
    const atis = galerias.galerias.filter((g) => g.tipo === "album");
    expect(atis).toHaveLength(4);
    for (const g of atis) {
      expect(g.capa).toMatch(/^https:\/\//);
      expect(g.credito.trim().length).toBeGreaterThan(2);
      expect(g.local.trim().length).toBeGreaterThan(1);
    }
    // linha do tempo completa: 51 álbuns + 4 álbuns das ATIs = 55 entradas
    const total = catalogo.albuns.length + atis.length;
    expect(total).toBe(55);
    const ordenados = [
      ...catalogo.albuns.map((a) => chaveDataAlbum(a.dataIso, a.data)),
      ...atis.map((g) => chaveDataAlbum(g.dataIso, g.data)),
    ].sort();
    expect(ordenados[0]).toMatch(/^2012-/);
    expect(ordenados[ordenados.length - 1]).toMatch(/^2026-/);
  });
});

describe("galerias das ATIs importadas", () => {
  it("traz 4 álbuns da Biblioteca FOTOS da Aedas e foto-reportagens das demais ATIs, todas com crédito e link", () => {
    expect(galerias.galerias.length).toBe(51);
    expect(galerias.galerias.filter((g) => g.tipo === "album")).toHaveLength(4);
    expect(galerias.galerias.filter((g) => g.tipo === "foto-reportagem")).toHaveLength(47);
    const orgs = new Set(galerias.galerias.map((g) => g.org));
    expect([...orgs].sort()).toEqual(["Adai", "Aedas", "Guaicuy", "Nacab"]);
    for (const g of galerias.galerias) {
      expect(g.credito.trim().length).toBeGreaterThan(2);
      const c = g.credito.toLowerCase();
      expect(c).not.toContain("não subir");
      expect(c).not.toContain("sem crédito");
      expect(g.link).toMatch(/^https:\/\//);
      expect(g.capa).toMatch(/^https:\/\//);
      expect(g.total).toBeGreaterThan(0);
      expect(g.titulo.trim().length).toBeGreaterThan(5);
      expect(g.data).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    }
    expect(galerias.avisos.length).toBe(3);
    expect(galerias.avisos.map((a) => a.org).sort()).toEqual(["Adai", "IBGP ATI", "Nacab"]);
  });
});

describe("URLs", () => {
  it("monta URL de imagem e link original", () => {
    expect(urlImagem("65535/123_abc_z.jpg")).toBe("https://live.staticflickr.com/65535/123_abc_z.jpg");
    expect(urlImagem("")).toBe("");
    expect(urlOriginal({ conta: "mabbrasil", id: "721" }, "999")).toBe(
      "https://www.flickr.com/photos/mabbrasil/999/in/album-721",
    );
  });
});
