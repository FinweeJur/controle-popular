/**
 * @file apps/web/lib/educacao/panorama-academico.ts
 * @description Resumo medido do acervo acadêmico (12 KB, seguro para cliente).
 *
 * Por que existe separado de `academico.ts`: o loader pesado usa `node:fs` e
 * `node:zlib` para abrir os catálogos `.json.gz` no servidor. A página
 * `/educacao` precisa apenas deste resumo para os cartões e gráficos, e pode
 * ser compilada para alvos sem `fs`. Este módulo isola o JSON pequeno.
 *
 * Fonte: gerado por `scripts/importar-academico-antigravity.py` a partir dos
 * CSVs de `X:\DevCoder\Antigravity\output` (revisão de 18/12/2026).
 */

import bruto from "@/data/academico/panorama.json";
import type { PanoramaAcademico } from "./academico-tipos";

/** Resumo, facetas e contagens de qualidade do acervo. */
export const PANORAMA_ACADEMICO = bruto as unknown as PanoramaAcademico;
