/**
 * @file apps/web/app/educacao/componentes/academico/CartaoCatalogo.tsx
 * @description Cartão de um registro da expansão (pesquisa, extensão, grupo ou liga).
 *
 * Mostra título, categoria, situação, responsável, instituição, território,
 * ano, área, vínculo, fonte e contatos do registro. A situação só vira selo
 * quando a fonte declarou algo além de "Não informado na fonte".
 */

import { MapPin } from "lucide-react";
import {
  CONJUNTOS_ACADEMICOS,
  type ItemCatalogo,
} from "@/lib/educacao/academico-tipos";
import ContatosItem from "./ContatosItem";
import { textoOu } from "./contatos-util";

function rotuloCategoria(chave: string): string {
  return CONJUNTOS_ACADEMICOS.find((c) => c.chave === chave)?.rotulo ?? chave;
}

function localDoItem(item: ItemCatalogo): string {
  const partes = [item.municipio, item.estadoRegiao, item.pais].filter(Boolean);
  return textoOu(partes.join(", "), "Local não informado");
}

/** Monta "Rótulo: valor" ou string vazia quando a fonte não informa. */
function detalhe(rotulo: string, valor: string): string {
  const v = (valor || "").trim();
  return v ? `${rotulo}: ${v}` : "";
}

function instituicaoComSigla(item: ItemCatalogo): string {
  const nome = textoOu(item.universidade, "Instituição não informada");
  const sigla = item.siglaIes ? ` (${item.siglaIes})` : "";
  return `${nome}${sigla}`;
}

function SeloSituacao({ status }: { status: string }) {
  if (!status || status === "Não informado na fonte") return null;
  return (
    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
      {status}
    </span>
  );
}

function LinhaDetalhes({ item }: { item: ItemCatalogo }) {
  const itens = [
    detalhe("Ano de referência", item.anoReferencia),
    detalhe("Área", item.areaConhecimento),
    item.subtipo,
  ].filter(Boolean);
  if (itens.length === 0) return null;
  return <span>{itens.join(" · ")}</span>;
}

function LinhaVinculo({ item }: { item: ItemCatalogo }) {
  const texto = [detalhe("Vínculo", item.vinculoPpgUnidade), detalhe("Fonte", item.fonte)]
    .filter(Boolean)
    .join(" · ");
  if (!texto) return null;
  return <p className="mt-1 text-xs text-text-soft">{texto}</p>;
}

export default function CartaoCatalogo({ item }: { item: ItemCatalogo }) {
  return (
    <li className="rounded-2xl border border-border bg-surface p-4 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 font-display text-base font-semibold text-text">
          {textoOu(item.titulo, "Registro sem título")}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-text-soft">
            {rotuloCategoria(item.categoria)}
          </span>
          <SeloSituacao status={item.status} />
        </div>
      </div>

      <p className="mt-1 text-sm text-text">
        {textoOu(item.responsavel, "Responsável não informado")}
        <span className="text-text-soft"> · {instituicaoComSigla(item)}</span>
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-soft">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {localDoItem(item)}
        </span>
        <LinhaDetalhes item={item} />
      </div>

      <LinhaVinculo item={item} />

      <ContatosItem
        emails={item.emails}
        telefone={item.telefone}
        links={[...item.linksPrincipais, ...item.redesSociais]}
        origemEmail={item.origemEmail}
      />
    </li>
  );
}
