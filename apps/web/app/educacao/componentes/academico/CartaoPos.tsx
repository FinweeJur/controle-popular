/**
 * @file apps/web/app/educacao/componentes/academico/CartaoPos.tsx
 * @description Cartão de um programa de pós-graduação CAPES/Sucupira.
 *
 * Decisão de exibição: nome, instituição, conceito, local, graus, área,
 * coordenação, código, contato e site ficam visíveis sem clique. Campo vazio
 * aparece como "não informado" em vez de desaparecer — lacuna é informação.
 */

import { MapPin } from "lucide-react";
import { rotuloConceitoCapes, type ItemPos } from "@/lib/educacao/academico-tipos";
import ContatosItem from "./ContatosItem";
import { textoOu } from "./contatos-util";

export default function CartaoPos({ item }: { item: ItemPos }) {
  const instituicao = textoOu(item.universidade, "Instituição não informada");
  const sigla = item.siglaIes ? ` (${item.siglaIes})` : "";
  const contatos = item.email ? [item.email] : [];
  const links = item.siteUrl ? [item.siteUrl] : [];

  return (
    <li className="rounded-2xl border border-border bg-surface p-4 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-text">
            {textoOu(item.curso, textoOu(item.nomePrograma, "Programa sem nome"))}
          </h3>
          <p className="mt-0.5 text-sm text-text-soft">
            {instituicao}
            {sigla}
          </p>
        </div>
        <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
          {rotuloConceitoCapes(item.conceitoCapes)}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-soft">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {item.municipio}/{item.uf} · {item.regiao}
        </span>
        <span>{item.grausOfertados}</span>
        <span>{item.modalidade}</span>
        <span>{item.modalidadeEnsino}</span>
      </div>

      <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs text-text-soft sm:grid-cols-2">
        <div>
          <dt className="inline font-semibold text-text">Programa: </dt>
          <dd className="inline">{textoOu(item.nomePrograma, "não informado")}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-text">Grande área: </dt>
          <dd className="inline">
            {item.grandeArea} · {item.areaAvaliacao}
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-text">Coordenação: </dt>
          <dd className="inline">{textoOu(item.nome, "não informada")}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-text">Código do programa: </dt>
          <dd className="inline">{textoOu(item.codigoPrograma, "não informado")}</dd>
        </div>
      </dl>

      <ContatosItem
        emails={contatos}
        telefone={item.telefone}
        links={links}
        origemEmail={item.origemEmail}
      />
    </li>
  );
}
