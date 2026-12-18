import { describe, expect, it } from "vitest";
import { crc32, criarZip } from "./zip";

describe("zip minimo das fotos selecionadas", () => {
  it("calcula o CRC32 padrao", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("monta um ZIP store valido com os arquivos e tamanhos certos", () => {
    const a = new TextEncoder().encode("foto-a");
    const b = new TextEncoder().encode("foto-b-maior");
    const zip = criarZip([
      { nome: "MAB_2026-01-23_1.jpg", dados: a },
      { nome: "MAB_2026-01-23_2.jpg", dados: b },
    ]);
    // assinatura de arquivo local no inicio e EOCD no fim
    expect(Array.from(zip.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(Array.from(zip.slice(-22, -18))).toEqual([0x50, 0x4b, 0x05, 0x06]);
    // numero de entradas no EOCD (2 arquivos)
    expect(zip[zip.length - 12] | (zip[zip.length - 11] << 8)).toBe(2);
    // soma dos dados presente no arquivo
    expect(zip.length).toBeGreaterThan(a.length + b.length);
  });

  it("aceita lista vazia sem quebrar", () => {
    const zip = criarZip([]);
    expect(zip.length).toBe(22);
    expect(Array.from(zip.slice(0, 4))).toEqual([0x50, 0x4b, 0x05, 0x06]);
  });
});
