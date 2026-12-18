"use client";

/**
 * @file apps/web/app/educacao/componentes/academico/FiltrosBusca.tsx
 * @description Barra de busca e selects do acervo acadêmico.
 *
 * Um único componente serve CAPES e expansão: os campos e opções chegam por
 * configuração (`filtros-config.ts`), montada a partir das contagens reais do
 * panorama. Isso evita duas telas de filtro quase iguais e mantém o total de
 * cada opção igual ao que o servidor filtra.
 */

import { Search } from "lucide-react";
import type { FiltroAcademico } from "@/lib/educacao/academico-tipos";
import CampoSelect from "./CampoSelect";
import type { CampoFiltro, CampoFiltroChave, OpcaoFiltro } from "./filtros-config";

interface FiltrosBuscaProps {
  filtro: FiltroAcademico;
  onMudar: (campo: CampoFiltroChave | "q" | "ordem" | "direcao", valor: string) => void;
  campos: CampoFiltro[];
  ordens: OpcaoFiltro[];
  placeholder: string;
}

export default function FiltrosBusca({
  filtro,
  onMudar,
  campos,
  ordens,
  placeholder,
}: FiltrosBuscaProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-text-soft sm:col-span-2 lg:col-span-3">
        Buscar no acervo
        <div className="relative w-full min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filtro.q ?? ""}
            onChange={(e) => onMudar("q", e.target.value)}
            placeholder={placeholder}
            className="min-h-10 w-full rounded-lg border border-border bg-surface-2 py-2 pl-9 pr-3 text-sm font-normal text-text"
          />
        </div>
      </label>

      {campos.map((campo) => (
        <CampoSelect
          key={campo.chave}
          rotulo={campo.rotulo}
          valor={filtro[campo.chave] ?? ""}
          onChange={(valor) => onMudar(campo.chave, valor)}
        >
          <option value="">Todos</option>
          {campo.opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </CampoSelect>
      ))}

      <CampoSelect
        rotulo="Ordenar por"
        valor={filtro.ordem ?? ""}
        onChange={(valor) => onMudar("ordem", valor)}
      >
        <option value="">Ordem da fonte</option>
        {ordens.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </CampoSelect>

      <CampoSelect
        rotulo="Direção"
        valor={filtro.direcao ?? "asc"}
        onChange={(valor) => onMudar("direcao", valor)}
      >
        <option value="asc">Crescente</option>
        <option value="desc">Decrescente</option>
      </CampoSelect>
    </div>
  );
}
