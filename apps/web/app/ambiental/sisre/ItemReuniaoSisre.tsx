"use client";

import { formatDateBR } from "@/lib/betim/format";
import type { SisreDocumento, SisreReuniao } from "@/lib/ambiental/sisre-reunioes";

/**
 * Uma reunião do SISRE na tabela, com painel de documentos e links oficiais
 * aberto por "Ver documentos e links". Sem import de runtime do módulo
 * server-only: o cliente só usa os tipos e os dados já serializados.
 */
function municipiosTexto(r: SisreReuniao): string {
  const nomes = new Set<string>();
  for (const m of r.municipios ?? []) if (m.municipio) nomes.add(m.municipio);
  for (const d of r.documentos ?? []) {
    if (d.municipio?.municipio) nomes.add(d.municipio.municipio);
  }
  return [...nomes].join(", ");
}

function orgaosTexto(r: SisreReuniao): string {
  const nomes = [...(r.unidades ?? []), ...(r.subunidades ?? [])]
    .map((u) => u.descricao)
    .filter((d): d is string => Boolean(d));
  return [...new Set(nomes)].join(" / ");
}

function siglaConselho(r: SisreReuniao): string {
  return r.conselho.toUpperCase() === "CAIEF" ? "CA/IEF" : r.conselho.toUpperCase();
}

function DocumentoItem({ d }: { d: SisreDocumento }) {
  const extensao = d.extensao ? `, ${d.extensao}` : "";
  const municipio = d.municipio?.municipio ? ` — ${d.municipio.municipio}` : "";
  return (
    <li>
      <a
        href={d.url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline"
      >
        {d.nome || `Documento ${d.id_arquivo_reuniao}`}
      </a>{" "}
      <span>
        ({d.tipo || "tipo não informado"}
        {extensao})
      </span>
      {municipio && <span>{municipio}</span>}
      {d.descricao && <span className="block text-xs text-text-soft">{d.descricao}</span>}
    </li>
  );
}

function ListaDocumentos({ documentos }: { documentos: SisreDocumento[] }) {
  if (documentos.length === 0) {
    return <p>Esta reunião não tem documento anexado na fonte.</p>;
  }
  return (
    <ul className="mt-1 list-disc space-y-1 pl-5">
      {documentos.map((d) => (
        <DocumentoItem key={d.id_arquivo_reuniao} d={d} />
      ))}
    </ul>
  );
}

function DadosReuniao({ r }: { r: SisreReuniao }) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      <div>
        <dt className="font-semibold text-text">Órgão / unidade</dt>
        <dd>{orgaosTexto(r) || "Não informado"}</dd>
      </div>
      <div>
        <dt className="font-semibold text-text">Data e horário</dt>
        <dd>
          {r.data ? formatDateBR(r.data) : "Sem data"}
          {r.horario ? ` — ${r.horario}` : ""}
        </dd>
      </div>
      <div>
        <dt className="font-semibold text-text">Endereço</dt>
        <dd>{r.endereco || "Não informado"}</dd>
      </div>
      <div>
        <dt className="font-semibold text-text">Sobre a reunião</dt>
        <dd>{r.sobre_reuniao || "Sem descrição na fonte"}</dd>
      </div>
    </dl>
  );
}

function LinksOficiais({ r }: { r: SisreReuniao }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      <a
        href={r.links.pagina}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline"
      >
        Listagem oficial do conselho no Portal Ecosistemas
      </a>
      <a
        href={r.links.api_detalhe}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline"
      >
        Registro da reunião na API pública
      </a>
    </div>
  );
}

function DetalheReuniao({ r }: { r: SisreReuniao }) {
  const documentos = r.documentos ?? [];
  return (
    <tr className="border-t border-border bg-surface-2">
      <td colSpan={5} className="px-3 py-4">
        <div id={`detalhe-reuniao-${r.id_reuniao}`} className="space-y-3 text-sm text-text-soft">
          <DadosReuniao r={r} />
          <div>
            <p className="font-semibold text-text">Documentos ({documentos.length})</p>
            <ListaDocumentos documentos={documentos} />
          </div>
          <LinksOficiais r={r} />
        </div>
      </td>
    </tr>
  );
}

function TagReuniao({ tag }: { tag: string }) {
  return (
    <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-soft">
      {tag}
    </span>
  );
}

export default function ItemReuniaoSisre({
  reuniao: r,
  aberto,
  onToggle,
}: {
  reuniao: SisreReuniao;
  aberto: boolean;
  onToggle: () => void;
}) {
  const documentos = r.documentos ?? [];
  const tags = r.tags ?? [];
  return (
    <>
      <tr className="border-t border-border align-top">
        <td className="whitespace-nowrap px-3 py-3 text-sm font-tabular text-text-soft">
          {r.data ? formatDateBR(r.data) : "Sem data"}
        </td>
        <td className="min-w-[280px] px-3 py-3">
          <p className="font-display text-base font-semibold text-text">
            {r.titulo || "Reunião sem título"}
          </p>
          {r.resumo && <p className="mt-1 text-sm text-text-soft">{r.resumo}</p>}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Tags da reunião">
              {tags.map((tag) => (
                <TagReuniao key={tag} tag={tag} />
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={aberto}
            aria-controls={`detalhe-reuniao-${r.id_reuniao}`}
            className="mt-3 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-text hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {aberto ? "Ocultar detalhes" : "Ver documentos e links"}
          </button>
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-sm text-text">{siglaConselho(r)}</td>
        <td className="min-w-[130px] px-3 py-3 text-sm text-text-soft">
          {municipiosTexto(r) || "Não informado"}
        </td>
        <td className="px-3 py-3 text-right text-sm font-tabular text-text">
          {documentos.length}
        </td>
      </tr>
      {aberto && <DetalheReuniao r={r} />}
    </>
  );
}
