/**
 * Índices da API Pública do DataJud que o portal consulta ao vivo.
 *
 * Arquivo à parte, sem dependência, para a tela (componente de cliente) e a
 * rota do servidor usarem a MESMA lista sem a tela importar
 * `lib/judiciario/datajud.ts`, que é código de servidor.
 *
 * ⟲ 17/12/2026: era só o TJMG, e os processos federais do Rio Doce
 * (TRF1/TRF6, e o capixaba no TRF2) não tinham como ser conferidos na fonte
 * — 1ª qualidade da informação (verificável à fonte oficial) furada. LISTA
 * FECHADA de propósito: o parâmetro vem do navegador e vira pedaço de URL;
 * nada fora desta lista chega ao `fetch`.
 */
export const TRIBUNAIS_DATAJUD = ["tjmg", "trf1", "trf2", "trf6"] as const;
export type TribunalDatajud = (typeof TRIBUNAIS_DATAJUD)[number];

export function ehTribunalDatajud(v: unknown): v is TribunalDatajud {
  return typeof v === "string" && (TRIBUNAIS_DATAJUD as readonly string[]).includes(v);
}
