"use client";

import { useMemo, useState } from "react";

import { formatDateBR, formatNumberBR } from "@/lib/betim/format";
import { semAcento } from "@/lib/busca/normalizar";
import BarraAnimada from "@/app/components/dados/BarraAnimada";
import type { AtiBiblioteca, ItemBiblioteca } from "@/lib/paraopeba/biblioteca";

/**
 * `/paraopeba/biblioteca` — filtro sobre o acervo publicado pelas ATIs.
 *
 * ═══ POR QUE OS DADOS VÊM POR PROP, E NÃO POR IMPORT ═══
 *
 * `lib/paraopeba/biblioteca.ts` lê um JSON com `node:fs` — importá-lo daqui
 * arrastaria `fs` para o pacote do navegador e quebraria o build. Só o TIPO é
 * importado (`import type`, apagado na compilação); o dado chega da página
 * servidora, que é quem tem direito a tocar o disco. É a mesma divisão que
 * `radar.ts` obriga, e a razão de `biblioteca.ts` não estar no barril
 * `lib/paraopeba/index.ts`.
 *
 * ═══ POR QUE A LISTA COMEÇA CORTADA ═══
 *
 * São 597 itens. Imprimir os 597 de uma vez faz uma página que rola por meio
 * minuto e um DOM que trava celular antigo — e o portal é lido no celular de
 * quem foi atingido. O corte é de exibição, não de acervo: o contador sempre
 * mostra o total filtrado, e o botão revela o resto sem ir à rede.
 */

type Ordem = "recente" | "antigo" | "az";

/** Quantos itens a lista mostra antes do primeiro "ver mais". */
const LOTE = 60;

/** Percentual com uma casa, no padrão brasileiro (vírgula). */
function formatarPct(pct: number): string {
  const arredondado = Math.round(pct * 10) / 10;
  return `${arredondado.toFixed(1).replace(".", ",")}%`;
}

/**
 * Rótulos com acento para valores que o dado guarda sem acento.
 *
 * O classificador das ATIs e o montador do Pró-Brumadinho gravam
 * `macro_categoria` e `tags` em ASCII (`participacao`, `saude`,
 * `Publicacoes e produtos diversos`). O valor cru continua sendo a chave do
 * filtro; aqui só se corrige o que aparece na tela — acento e hífen.
 */
const ROTULO_MACRO: Record<string, string> = {
  "Publicacoes e produtos diversos": "Publicações e produtos diversos",
  "Videos, audio e imagens": "Vídeos, áudio e imagens",
  "Jornais e materias": "Jornais e matérias",
  "Estudos e relatorios tecnicos": "Estudos e relatórios técnicos",
  "Sem classificacao": "Sem classificação",
  "Pesquisa academica": "Pesquisa acadêmica",
  Deliberacao: "Deliberação",
  Legislacao: "Legislação",
  "Manual e comunicacao": "Manual e comunicação",
  "Prestacao de contas": "Prestação de contas",
  "Relatorio ambiental": "Relatório ambiental",
};

const ROTULO_TAG: Record<string, string> = {
  participacao: "participação",
  reparacao: "reparação",
  saude: "saúde",
  educacao: "educação",
  indenizacao: "indenização",
  agua: "água",
  "seguranca das estruturas": "segurança das estruturas",
  "regularizacao fundiaria": "regularização fundiária",
  criancas: "crianças",
  "populacao negra": "população negra",
  "pesquisa academica": "pesquisa acadêmica",
  "evidencia cientifica": "evidência científica",
  "direito e reparacao": "direito e reparação",
  "agua e sedimento": "água e sedimento",
  "saude humana": "saúde humana",
  "governanca e participacao": "governança e participação",
  "territorio e uso do solo": "território e uso do solo",
  "valoracao economica": "valoração econômica",
  "pessoas com deficiencia": "pessoas com deficiência",
  "acordo-judicial": "acordo judicial",
  "fortalecimento-servico-publico": "fortalecimento do serviço público",
  "governanca-comites": "governança e comitês",
  "historico-rompimento": "histórico do rompimento",
  legislacao: "legislação",
  "participacao-popular": "participação popular",
  "pesquisa-academica": "pesquisa acadêmica",
  "prestacao-de-contas": "prestação de contas",
  "qualidade-da-agua": "qualidade da água",
  "reparacao-socioambiental": "reparação socioambiental",
  "reparacao-socioeconomica": "reparação socioeconômica",
  "seguranca-hidrica": "segurança hídrica",
  "valores-e-financas": "valores e finanças",
};

/** Correções pontuais de tema declarado pela fonte (typo ou caixa). */
const ROTULO_TEMA: Record<string, string> = {
  "Marcadores Socias da Diferença": "Marcadores Sociais da Diferença",
  "Pessoas Com Deficiência": "Pessoas com Deficiência",
};

function rotuloMacro(valor: string): string {
  return ROTULO_MACRO[valor] ?? valor;
}

function rotuloTag(valor: string): string {
  return ROTULO_TAG[valor] ?? valor.replace(/-/g, " ");
}

function rotuloTema(valor: string): string {
  return ROTULO_TEMA[valor] ?? valor;
}

/** Filtro e ordenação do acervo — puro, para o compilador preservar a memoização. */
function filtrarBiblioteca(
  itens: ItemBiblioteca[],
  filtros: {
    busca: string;
    de: string;
    ate: string;
    ordem: Ordem;
    atisAtivas: Set<AtiBiblioteca>;
    tipo: string;
    tema: string;
    macro: string;
    tag: string;
  }
): ItemBiblioteca[] {
  const { busca, de, ate, ordem, atisAtivas, tipo, tema, macro, tag } = filtros;
  const termo = semAcento(busca.trim());
  const filtrada = itens.filter((i) => {
    if (!atisAtivas.has(i.ati)) return false;
    if (tipo !== "todos" && i.tipo !== tipo) return false;
    if (tema !== "todos" && !(i.temas ?? []).includes(tema)) return false;
    if (macro !== "todos" && i.macro_categoria !== macro) return false;
    if (tag !== "todos" && !(i.tags ?? []).includes(tag)) return false;
    // Item sem data não some quando há filtro de período: sumir seria o
    // portal decidir que "não sei quando" é "fora do intervalo". Ele só é
    // excluído se a data existir e estiver fora.
    if (i.data && de && i.data < de) return false;
    if (i.data && ate && i.data > ate) return false;
    if (!termo) return true;
    return (
      semAcento(i.titulo).includes(termo) ||
      (i.resumo && semAcento(i.resumo).includes(termo)) ||
      (i.autoria && semAcento(i.autoria).includes(termo)) ||
      (i.macro_categoria && semAcento(i.macro_categoria).includes(termo)) ||
      (i.temas ?? []).some((t) => semAcento(t).includes(termo)) ||
      (i.tags ?? []).some((t) => semAcento(t).includes(termo)) ||
      (i.colecoes ?? []).some((c) => semAcento(c).includes(termo))
    );
  });
  const copia = [...filtrada];
  if (ordem === "az") {
    return copia.sort(
      (a, b) => a.titulo.localeCompare(b.titulo, "pt") || (b.data ?? "").localeCompare(a.data ?? "")
    );
  }
  const sinal = ordem === "recente" ? -1 : 1;
  return copia.sort((a, b) => sinal * (a.data ?? "").localeCompare(b.data ?? ""));
}

function contar<T extends string>(valores: T[]): { valor: T; count: number }[] {
  const mapa = new Map<T, number>();
  for (const v of valores) mapa.set(v, (mapa.get(v) ?? 0) + 1);
  return [...mapa.entries()].map(([valor, count]) => ({ valor, count })).sort((a, b) => b.count - a.count);
}

function csvEscape(valor: unknown): string {
  const s = valor === null || valor === undefined ? "" : String(valor);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function paraCsv(itens: ItemBiblioteca[]): string {
  const BOM = "﻿";
  const cabecalho = [
    "id",
    "ati",
    "titulo",
    "data",
    "macro_categoria",
    "tags",
    "tipo",
    "temas",
    "origem",
    "autoria",
    "url",
  ].join(";");
  const corpo = itens.map((i) =>
    [
      i.id,
      i.ati,
      i.titulo,
      i.data ?? "",
      i.macro_categoria ?? "",
      (i.tags ?? []).join(" | "),
      i.tipo,
      (i.temas ?? []).join(" | "),
      i.origem ?? "",
      i.autoria ?? "",
      i.url,
    ]
      .map(csvEscape)
      .join(";")
  );
  return BOM + [cabecalho, ...corpo].join("\r\n") + "\r\n";
}

function baixarCsv(conteudo: string, nomeArquivo: string) {
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Distribuição por macro-categoria em barras HTML.
 *
 * Antes era um SVG de 320 px com rótulo de 10 px colado na barra: fora do
 * padrão (fonte mínima 12 px, regra 5.16), espremido e sem respiro entre as
 * linhas. Agora cada categoria ocupa uma linha com rótulo e número na mesma
 * base, barra de 10 px de altura logo abaixo e 16 px entre linhas. A cor é
 * única (`primary`) porque a identidade vem do rótulo, não da cor — e as
 * antigas variáveis `--color-chart-1..6` nunca existiram no tema, então as
 * barras do SVG renderizavam sem preenchimento.
 */
function GraficoBarrasMacro({ dados }: { dados: { valor: string; count: number }[] }) {
  const total = dados.reduce((s, d) => s + d.count, 0);
  if (total === 0) return null;
  const maior = Math.max(...dados.map((d) => d.count));
  return (
    <ul className="flex flex-col gap-4">
      {dados.map((d) => (
        <li key={d.valor}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-medium text-text">{rotuloMacro(d.valor)}</span>
            <span className="shrink-0 text-xs tabular-nums text-text-soft">
              {formatNumberBR(d.count)} · {formatarPct((d.count / total) * 100)}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-chart-track"
          >
            <BarraAnimada
              valor={d.count}
              maximo={maior}
              className="h-full rounded-full bg-primary"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Cartões de topo e distribuição por categoria.
 *
 * Extraído do componente principal para ele não passar do teto de método
 * grande do CodeScene — e porque este bloco só LÊ números já calculados.
 */
function ResumoDoAcervo({
  itens,
  contagemMacro,
  contagemTag,
  comTag,
}: {
  itens: ItemBiblioteca[];
  contagemMacro: { valor: string; count: number }[];
  contagemTag: { valor: string; count: number }[];
  comTag: number;
}) {
  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-text-soft">Itens no acervo</p>
          <p className="mt-1 font-display text-2xl font-bold text-text">{formatNumberBR(itens.length)}</p>
          <p className="mt-0.5 text-xs text-text-soft">publicações e pesquisa</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-text-soft">Maior categoria</p>
          <p className="mt-1 font-display text-lg font-bold leading-tight text-text">
            {contagemMacro[0] ? rotuloMacro(contagemMacro[0].valor) : "—"}
          </p>
          <p className="mt-0.5 text-xs text-text-soft">
            {contagemMacro[0] ? `${formatNumberBR(contagemMacro[0].count)} itens` : ""}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-text-soft">Com tag de assunto</p>
          <p className="mt-1 font-display text-2xl font-bold text-text">{formatNumberBR(comTag)}</p>
          <p className="mt-0.5 text-xs text-text-soft">
            {formatNumberBR(itens.length - comTag)} sem tag
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-text-soft">Tag mais frequente</p>
          <p className="mt-1 font-display text-lg font-bold leading-tight text-text">
            {contagemTag[0] ? rotuloTag(contagemTag[0].valor) : "—"}
          </p>
          <p className="mt-0.5 text-xs text-text-soft">
            {contagemTag[0] ? `${formatNumberBR(contagemTag[0].count)} ocorrências` : ""}
          </p>
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-border bg-surface p-4">
        <p className="text-xs font-medium text-text-soft">Distribuição por categoria</p>
        <div className="mt-3">
          <GraficoBarrasMacro dados={contagemMacro} />
        </div>
        {/* Alternativa em texto para acessibilidade e para quem não vê as barras */}
        <dl className="mt-3 grid grid-cols-1 gap-1 text-xs text-text-soft sm:grid-cols-2">
          {contagemMacro.map((d) => (
            <div key={d.valor} className="flex justify-between gap-2">
              <dt>{rotuloMacro(d.valor)}</dt>
              <dd className="font-medium text-text">{formatNumberBR(d.count)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}

interface Props {
  itens: ItemBiblioteca[];
  tipos: string[];
  temas: string[];
  macros: string[];
  tags: string[];
  atis: AtiBiblioteca[];
  atiLabel: Record<AtiBiblioteca, string>;
  /**
   * Prefixo dos `id` do formulário. A página renderiza este componente duas
   * vezes (acervo das ATIs e acervo do Acordo); sem prefixo, os dois conjuntos
   * repetiriam `bib-tipo`, `titulo-acervo` etc. e o `htmlFor` do segundo
   * apontaria para o primeiro.
   */
  idPrefix?: string;
}

export default function BibliotecaClient({
  itens,
  tipos,
  temas,
  macros,
  tags,
  atis,
  atiLabel,
  idPrefix = "bib",
}: Props) {
  const id = (nome: string) => `${idPrefix}-${nome}`;
  const [busca, setBusca] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("recente");
  const [atisAtivas, setAtisAtivas] = useState<Set<AtiBiblioteca>>(new Set(atis));
  const [tipo, setTipo] = useState<string>("todos");
  const [tema, setTema] = useState<string>("todos");
  const [macro, setMacro] = useState<string>("todos");
  const [tag, setTag] = useState<string>("todos");
  const [visiveis, setVisiveis] = useState(LOTE);

  const faixa = useMemo(() => {
    const datas = itens.map((i) => i.data).filter((d): d is string => Boolean(d)).sort();
    return { min: datas[0] ?? "", max: datas[datas.length - 1] ?? "" };
  }, [itens]);

  /**
   * Só a AEDAS classifica por tema. Sem este número ao lado do seletor, filtrar
   * por "Saúde e ERSHRE" some com o Guaicuy inteiro e a tela dá a entender que
   * ele não publicou nada sobre o assunto — quando ele só não etiqueta.
   */
  const comTema = useMemo(() => itens.filter((i) => (i.temas?.length ?? 0) > 0).length, [itens]);

  const contagemMacro = useMemo(() => contar(itens.map((i) => i.macro_categoria)), [itens]);
  const contagemTag = useMemo(() => contar(itens.flatMap((i) => i.tags ?? [])), [itens]);
  const comTag = useMemo(() => itens.filter((i) => (i.tags?.length ?? 0) > 0).length, [itens]);

  const lista = useMemo(
    () =>
      filtrarBiblioteca(itens, {
        busca,
        de,
        ate,
        ordem,
        atisAtivas,
        tipo,
        tema,
        macro,
        tag,
      }),
    [itens, atisAtivas, tipo, tema, macro, tag, de, ate, busca, ordem]
  );

  function exportarCsv() {
    const hoje = new Date().toISOString().slice(0, 10);
    baixarCsv(paraCsv(lista), `paraopeba-biblioteca-ati-${hoje}.csv`);
  }

  const filtroAtivo =
    busca !== "" || de !== "" || ate !== "" || ordem !== "recente" || tipo !== "todos" ||
    tema !== "todos" || macro !== "todos" || tag !== "todos" || atisAtivas.size !== atis.length;

  function limpar() {
    setBusca("");
    setDe("");
    setAte("");
    setOrdem("recente");
    setAtisAtivas(new Set(atis));
    setTipo("todos");
    setTema("todos");
    setMacro("todos");
    setTag("todos");
    setVisiveis(LOTE);
  }

  const campo =
    "rounded-lg border border-border bg-bg px-3 py-1.5 text-sm text-text focus:border-primary focus:outline-none";

  return (
    <section className="mt-8" aria-labelledby={id("titulo-acervo")}>
      <h2 id={id("titulo-acervo")} className="sr-only">
        Acervo filtrável
      </h2>

      <ResumoDoAcervo
        itens={itens}
        contagemMacro={contagemMacro}
        contagemTag={contagemTag}
        comTag={comTag}
      />

      <div
        role="search"
        aria-label="Filtros"
        className="rounded-2xl border border-border bg-surface-2 p-4"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[200px] flex-[2] flex-col">
            <label htmlFor={id("busca")} className="mb-1 text-xs font-medium text-text-soft">
              Buscar
            </label>
            <input
              id={id("busca")}
              type="search"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setVisiveis(LOTE);
              }}
              placeholder="Título, tipo, tema, autoria ou região…"
              className={campo}
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor={id("de")} className="mb-1 text-xs font-medium text-text-soft">
              De
            </label>
            <input
              id={id("de")}
              type="date"
              value={de}
              min={faixa.min}
              max={faixa.max}
              onChange={(e) => setDe(e.target.value)}
              className={campo}
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor={id("ate")} className="mb-1 text-xs font-medium text-text-soft">
              Até
            </label>
            <input
              id={id("ate")}
              type="date"
              value={ate}
              min={faixa.min}
              max={faixa.max}
              onChange={(e) => setAte(e.target.value)}
              className={campo}
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor={id("ordem")} className="mb-1 text-xs font-medium text-text-soft">
              Ordenar
            </label>
            <select
              id={id("ordem")}
              value={ordem}
              onChange={(e) => setOrdem(e.target.value as Ordem)}
              className={campo}
            >
              <option value="recente">Mais recente</option>
              <option value="antigo">Mais antigo</option>
              <option value="az">Título (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="flex min-w-[180px] flex-1 flex-col">
            <label htmlFor={id("tipo")} className="mb-1 text-xs font-medium text-text-soft">
              Tipo de material
            </label>
            <select
              id={id("tipo")}
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value);
                setVisiveis(LOTE);
              }}
              className={campo}
            >
              <option value="todos">Todos os tipos</option>
              {tipos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-w-[180px] flex-1 flex-col">
            <label htmlFor={id("tema")} className="mb-1 text-xs font-medium text-text-soft">
              Tema{" "}
              <span className="font-normal">
                ({formatNumberBR(comTema)} dos {formatNumberBR(itens.length)} itens têm)
              </span>
            </label>
            <select
              id={id("tema")}
              value={tema}
              onChange={(e) => {
                setTema(e.target.value);
                setVisiveis(LOTE);
              }}
              className={campo}
            >
              <option value="todos">Todos os temas</option>
              {temas.map((t) => (
                <option key={t} value={t}>
                  {rotuloTema(t)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-w-[180px] flex-1 flex-col">
            <label htmlFor={id("macro")} className="mb-1 text-xs font-medium text-text-soft">
              Categoria
            </label>
            <select
              id={id("macro")}
              value={macro}
              onChange={(e) => {
                setMacro(e.target.value);
                setVisiveis(LOTE);
              }}
              className={campo}
            >
              <option value="todos">Todas as categorias</option>
              {macros.map((m) => (
                <option key={m} value={m}>
                  {rotuloMacro(m)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-w-[180px] flex-1 flex-col">
            <label htmlFor={id("tag")} className="mb-1 text-xs font-medium text-text-soft">
              Tag
            </label>
            <select
              id={id("tag")}
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
                setVisiveis(LOTE);
              }}
              className={campo}
            >
              <option value="todos">Todas as tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {rotuloTag(t)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar por fonte">
          {atis.map((sigla) => (
            <button
              key={sigla}
              type="button"
              aria-pressed={atisAtivas.has(sigla)}
              onClick={() => {
                setAtisAtivas((atual) => {
                  const novo = new Set(atual);
                  if (novo.has(sigla)) novo.delete(sigla);
                  else novo.add(sigla);
                  return novo;
                });
                setVisiveis(LOTE);
              }}
              className={`cp-btn-anim rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                atisAtivas.has(sigla)
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-border bg-surface text-text-soft"
              }`}
            >
              {atiLabel[sigla]}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-text-soft">
            Exibindo <strong className="text-text">{formatNumberBR(Math.min(visiveis, lista.length))}</strong>{" "}
            de {formatNumberBR(lista.length)}
            {lista.length !== itens.length && ` (acervo: ${formatNumberBR(itens.length)})`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportarCsv}
              disabled={lista.length === 0}
              className="cp-btn-anim rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-soft transition-colors hover:text-text disabled:cursor-not-allowed disabled:opacity-45"
            >
              Baixar CSV dos resultados ({formatNumberBR(lista.length)})
            </button>
            <button
              type="button"
              onClick={limpar}
              disabled={!filtroAtivo}
              className="cp-btn-anim rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-soft transition-colors hover:text-text disabled:cursor-not-allowed disabled:opacity-45"
            >
              Limpar filtros
            </button>
          </div>
        </div>
      </div>

      <ul className="mt-5 flex flex-col gap-3">
        {lista.slice(0, visiveis).map((item) => (
          <ItemDaBiblioteca key={item.id} item={item} atiLabel={atiLabel} onTermo={setBusca} />
        ))}
      </ul>

      {visiveis < lista.length && (
        <button
          type="button"
          onClick={() => setVisiveis((v) => v + LOTE)}
          className="cp-btn-anim mt-5 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text-soft transition-colors hover:text-text"
        >
          Ver mais {formatNumberBR(Math.min(LOTE, lista.length - visiveis))} (
          {formatNumberBR(lista.length - visiveis)} restantes)
        </button>
      )}

      {lista.length === 0 && (
        <p className="mt-6 rounded-2xl border border-border bg-surface p-5 text-sm text-text-soft">
          Nenhum resultado para os filtros selecionados.{" "}
          <button
            type="button"
            onClick={limpar}
            className="font-medium text-primary underline underline-offset-2 hover:text-accent"
          >
            Limpar filtros
          </button>
          .
        </p>
      )}
    </section>
  );
}

/**
 * Resumo do cartão com corte em três linhas.
 *
 * Os resumos das teses/dissertações vêm inteiros do repositório e chegam a
 * milhares de caracteres — sozinhos, faziam um cartão ocupar a tela toda. O
 * texto continua acessível: o corte é visual e o botão revela o restante.
 */
function ResumoDoCartao({
  texto,
  origem,
}: {
  texto: string;
  origem?: "fonte" | "modelo";
}) {
  const [aberto, setAberto] = useState(false);
  const longo = texto.length > 280;
  return (
    <div className="mt-1.5">
      <p
        className={`text-sm leading-snug text-text-soft ${
          longo && !aberto ? "line-clamp-3" : ""
        }`}
      >
        {texto}
        {origem === "modelo" && (
          <span className="ml-2 inline-block rounded bg-surface-2 px-1.5 py-0.5 text-[12px] font-medium text-text-soft">
            resumo gerado por IA
          </span>
        )}
      </p>
      {longo && (
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          className="mt-1 text-[12px] font-medium text-primary underline underline-offset-2 hover:text-accent"
        >
          {aberto ? "Ver menos" : "Ver resumo completo"}
        </button>
      )}
    </div>
  );
}

/**
 * Linha de metadado do cartão: tipo/selo, data, categoria, origem e autoria.
 *
 * Separada do cartão para o componente principal não passar do teto de
 * complexidade do CodeScene — e porque esta é a única parte que decide o que
 * mostrar em cada tipo de acervo.
 */
function MetaDoItem({
  item,
  atiLabel,
}: {
  item: ItemBiblioteca;
  atiLabel: Record<AtiBiblioteca, string>;
}) {
  /* Artigos e teses só têm ANO na fonte; o dado guarda 1º de janeiro como
     marcador. Mostrar "01/01/2025" inventaria um dia que ninguém publicou. */
  const dataTexto =
    item.ati === "academico" && item.data?.endsWith("-01-01")
      ? item.data.slice(0, 4)
      : item.data
        ? formatDateBR(item.data)
        : "sem data na fonte";
  return (
    <p className="mt-1 text-xs leading-snug text-text-soft">
      {item.ati === "academico" ? (
        <>
          <span className="font-medium text-text">{item.tipo}</span> ·{" "}
        </>
      ) : (
        <span className="mr-1.5 inline-block rounded-full bg-surface-2 px-2 py-0.5 align-middle text-[12px] font-medium text-text-soft">
          {atiLabel[item.ati]}
        </span>
      )}
      {" "}
      {dataTexto} · {rotuloMacro(item.macro_categoria)}
      {item.origem ? ` · ${item.origem}` : ""}
      {item.autoria ? ` · ${item.autoria}` : ""}
    </p>
  );
}

/**
 * Etiquetas clicáveis e o link da fonte.
 *
 * Origem e autoria NÃO entram aqui: as etiquetas filtram por ASSUNTO, e
 * "Produção de parceiros" é uma afirmação sobre quem escreveu.
 */
function EtiquetasDoItem({
  item,
  onTermo,
}: {
  item: ItemBiblioteca;
  onTermo: (t: string) => void;
}) {
  const tags = item.tags ?? [];
  const temas = item.temas ?? [];
  const colecoes = item.colecoes ?? [];
  const temEtiquetas = tags.length + temas.length + colecoes.length > 0;
  if (!temEtiquetas && !item.url) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      {temEtiquetas && (
        <div className="flex flex-wrap gap-1">
          {tags.map((t) => (
            <button
              key={`tag-${t}`}
              type="button"
              onClick={() => onTermo(t)}
              aria-label={`Filtrar por tag: ${rotuloTag(t)}`}
              className="cp-btn-anim rounded-full border border-border bg-surface px-2 py-0 text-[12px] leading-5 text-text-soft transition-colors hover:border-primary hover:text-primary"
            >
              {rotuloTag(t)}
            </button>
          ))}
          {temas.map((t) => (
            <button
              key={`tema-${t}`}
              type="button"
              onClick={() => onTermo(t)}
              aria-label={`Filtrar por: ${rotuloTema(t)}`}
              className="cp-btn-anim rounded-full bg-surface-2 px-2 py-0 text-[12px] leading-5 text-text-soft transition-colors hover:bg-primary hover:text-primary-ink"
            >
              {rotuloTema(t)}
            </button>
          ))}
          {colecoes.map((c) => (
            <button
              key={`colecao-${c}`}
              type="button"
              onClick={() => onTermo(c)}
              aria-label={`Filtrar por: ${c}`}
              className="cp-btn-anim rounded-full bg-surface-2 px-2 py-0 text-[12px] leading-5 text-text-soft transition-colors hover:bg-primary hover:text-primary-ink"
            >
              {c}
            </button>
          ))}
        </div>
      )}
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-primary underline underline-offset-2 hover:text-accent"
        >
          Abrir na fonte ↗
        </a>
      )}
    </div>
  );
}

function ItemDaBiblioteca({
  item,
  atiLabel,
  onTermo,
}: {
  item: ItemBiblioteca;
  atiLabel: Record<AtiBiblioteca, string>;
  onTermo: (t: string) => void;
}) {
  return (
    <li className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      {/* O título ocupa a largura inteira. Antes o selo da fonte ficava ao
          lado dele: no celular sobravam ~200 px para um título de 250
          caracteres, que virava 14 linhas. O selo desceu para a linha de
          metadado, onde cabe sem roubar largura do título. */}
      <p className="font-display font-semibold leading-snug text-text">{item.titulo}</p>
      <MetaDoItem item={item} atiLabel={atiLabel} />
      {item.resumo && item.resumo.trim().length > 0 && (
        <ResumoDoCartao texto={item.resumo} origem={item.resumo_origem} />
      )}
      <EtiquetasDoItem item={item} onTermo={onTermo} />
    </li>
  );
}
