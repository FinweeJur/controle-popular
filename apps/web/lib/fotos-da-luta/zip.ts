/**
 * ZIP minimo (metodo "store", sem compressao) para baixar varias fotos do
 * acervo em um unico arquivo pelo navegador, sem dependencia externa.
 * As imagens Ja estao em JPEG/WebP otimizado no CDN do Flickr; recompactar
 * aqui so gastaria CPU e memoria.
 */

export interface ArquivoZip {
  nome: string;
  dados: Uint8Array;
}

const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(dados: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < dados.length; i++) {
    c = TABELA_CRC[(c ^ dados[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function escreverU16(buf: Uint8Array, pos: number, valor: number) {
  buf[pos] = valor & 0xff;
  buf[pos + 1] = (valor >>> 8) & 0xff;
}

function escreverU32(buf: Uint8Array, pos: number, valor: number) {
  buf[pos] = valor & 0xff;
  buf[pos + 1] = (valor >>> 8) & 0xff;
  buf[pos + 2] = (valor >>> 16) & 0xff;
  buf[pos + 3] = (valor >>> 24) & 0xff;
}

const HORA_DOS = 0;
// 18/12/2026 no formato DOS: ((ano-1980)<<9) | (mes<<5) | dia
const DATA_DOS = ((2026 - 1980) << 9) | (12 << 5) | 18;
const FLAGS_UTF8 = 0x0800;

export function criarZip(arquivos: readonly ArquivoZip[]): Uint8Array {
  const codificador = new TextEncoder();
  const itens = arquivos.map((a) => {
    const nome = codificador.encode(a.nome.replace(/\\/g, "/"));
    return { nome, dados: a.dados, crc: crc32(a.dados), offset: 0 };
  });

  let totalLocal = 0;
  let totalCentral = 0;
  for (const it of itens) {
    totalLocal += 30 + it.nome.length + it.dados.length;
    totalCentral += 46 + it.nome.length;
  }
  const total = totalLocal + totalCentral + 22;
  const saida = new Uint8Array(total);
  let pos = 0;

  for (const it of itens) {
    it.offset = pos;
    escreverU32(saida, pos, 0x04034b50);
    escreverU16(saida, pos + 4, 20);
    escreverU16(saida, pos + 6, FLAGS_UTF8);
    escreverU16(saida, pos + 8, 0);
    escreverU16(saida, pos + 10, HORA_DOS);
    escreverU16(saida, pos + 12, DATA_DOS);
    escreverU32(saida, pos + 14, it.crc);
    escreverU32(saida, pos + 18, it.dados.length);
    escreverU32(saida, pos + 22, it.dados.length);
    escreverU16(saida, pos + 26, it.nome.length);
    escreverU16(saida, pos + 28, 0);
    saida.set(it.nome, pos + 30);
    saida.set(it.dados, pos + 30 + it.nome.length);
    pos += 30 + it.nome.length + it.dados.length;
  }

  const inicioCentral = pos;
  for (const it of itens) {
    escreverU32(saida, pos, 0x02014b50);
    escreverU16(saida, pos + 4, 20);
    escreverU16(saida, pos + 6, 20);
    escreverU16(saida, pos + 8, FLAGS_UTF8);
    escreverU16(saida, pos + 10, 0);
    escreverU16(saida, pos + 12, HORA_DOS);
    escreverU16(saida, pos + 14, DATA_DOS);
    escreverU32(saida, pos + 16, it.crc);
    escreverU32(saida, pos + 20, it.dados.length);
    escreverU32(saida, pos + 24, it.dados.length);
    escreverU16(saida, pos + 28, it.nome.length);
    escreverU16(saida, pos + 30, 0);
    escreverU16(saida, pos + 32, 0);
    escreverU16(saida, pos + 34, 0);
    escreverU16(saida, pos + 36, 0);
    escreverU32(saida, pos + 38, 0);
    escreverU32(saida, pos + 42, it.offset);
    saida.set(it.nome, pos + 46);
    pos += 46 + it.nome.length;
  }
  const tamanhoCentral = pos - inicioCentral;

  escreverU32(saida, pos, 0x06054b50);
  escreverU16(saida, pos + 4, 0);
  escreverU16(saida, pos + 6, 0);
  escreverU16(saida, pos + 8, itens.length);
  escreverU16(saida, pos + 10, itens.length);
  escreverU32(saida, pos + 12, tamanhoCentral);
  escreverU32(saida, pos + 16, inicioCentral);
  escreverU16(saida, pos + 20, 0);
  return saida;
}
