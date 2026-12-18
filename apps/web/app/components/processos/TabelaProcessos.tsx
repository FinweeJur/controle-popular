"use client";

/**
 * Tabela do catálogo aberto de processos (um caso por vez), agrupada como a
 * fonte agrupa. Lista pequena (dezenas de linhas): vai inteira no props,
 * sem o fatiamento do `TabelaEstatica`.
 *
 * "Movimentação ao vivo" chama `/api/datajud` NA HORA do clique e mostra o
 * resultado sem gravar nada (Termo de Uso do DataJud, cláusulas 3.8/3.9).
 * ⟲ 17/12/2026: a rota aceita TJMG, TRF1, TRF2 e TRF6 (`indiceDatajud`),
 * e a tabela ganhou filtro por faceta e ordenação por coluna — 2ª e 3ª das
 * oito qualidades (`docs/04-arquitetura/QUALIDADES-DA-INFORMACAO.md`).
 * O CSV exporta o que está filtrado e na ordem da tela.
 */
import { useMemo, useState } from "react";
import BotoesExportar from "@/app/components/BotoesExportar";
import {
  ORDENACOES,
  ROTULO_FONTE,
  ROTULO_GRUPO,
  ROTULO_SITUACAO,
  agruparPorGrupo,
  facetas,
  filtrarProcessos,
  indiceDatajud,
  ordenarProcessos,
  type ChaveOrdenacao,
  type FiltroProcessos,
  type GrupoProcesso,
  dataBR,
  formatarBytes,
  intervaloPaginas,
  linhaCsv,
  totalPaginas,
  type ProcessoCatalogo,
} from "@/lib/processos/catalogo";

const COLUNAS_CSV = [
  { chave: "numero", rotulo: "Número CNJ" },
  { chave: "rotulo", rotulo: "Processo" },
  { chave: "grupo", rotulo: "Grupo" },
  { chave: "situacao", rotulo: "Situação" },
  { chave: "tribunal", rotulo: "Tribunal" },
  { chave: "arquivos", rotulo: "Arquivos" },
  { chave: "paginas", rotulo: "Páginas" },
  { chave: "tamanho", rotulo: "Tamanho" },
  { chave: "visto_em", rotulo: "Visto em" },
  { chave: "mudou_em", rotulo: "Mudou em" },
  { chave: "documentos_plataforma", rotulo: "Documentos na Plataforma UFMG" },
  { chave: "fontes", rotulo: "Onde aparece" },
  { chave: "fonte", rotulo: "Fonte" },
] as const;

type EstadoConsulta =
  | { fase: "carregando" }
  | { fase: "erro"; mensagem: string }
  | {
      fase: "ok";
      classe: string | null;
      orgao: string | null;
      movimentos: number;
      ultimo: { nome: string; dataHora: string } | null;
    }
  | { fase: "vazio" };

interface ProcessoDatajud {
  classe?: { nome?: string };
  orgaoJulgador?: { nome?: string };
  totalMovimentos?: number;
  ultimoMovimento?: { nome: string; dataHora: string };
}

/** Resposta da rota `/api/datajud` → estado da tela. Função pura (testável). */
function estadoDaResposta(
  ok: boolean,
  status: number,
  j: {
    ok?: boolean;
    erro?: string;
    resultado?: { processos?: ProcessoDatajud[] };
  }
): EstadoConsulta {
  if (!ok || !j.ok) return { fase: "erro", mensagem: j?.erro ?? `HTTP ${status}` };
  const p = j.resultado?.processos?.[0];
  if (!p) return { fase: "vazio" };
  return {
    fase: "ok",
    classe: p.classe?.nome ?? null,
    orgao: p.orgaoJulgador?.nome ?? null,
    movimentos: p.totalMovimentos ?? 0,
    ultimo: p.ultimoMovimento ?? null,
  };
}

function ResultadoConsulta({ estado, tribunal }: { estado: EstadoConsulta; tribunal: string }) {
  switch (estado.fase) {
    case "carregando":
      return <span>Consultando o CNJ… pode levar até 40 segundos.</span>;
    case "erro":
      return <span className="text-text-soft">Não foi possível consultar: {estado.mensagem}</span>;
    case "vazio":
      return (
        <span className="text-text-soft">
          O número não está no índice público do DataJud ({tribunal.toUpperCase()}). Não estar no índice não quer dizer
          que o processo não existe.
        </span>
      );
    case "ok":
      return (
        <span>
          {estado.classe ?? "—"} · {estado.orgao ?? "—"} · {estado.movimentos} movimentações
          {estado.ultimo && (
            <>
              {" "}
              · última: {estado.ultimo.nome} em {dataBR(estado.ultimo.dataHora)}
            </>
          )}
          <span className="block text-text-soft">
            Fonte: API Pública do DataJud (CNJ), consultada agora. Nada foi gravado.
          </span>
        </span>
      );
  }
}

function ConsultaAoVivo({ numero, tribunal }: { numero: string; tribunal: string }) {
  const [estado, setEstado] = useState<EstadoConsulta | null>(null);

  async function consultar() {
    setEstado({ fase: "carregando" });
    try {
      const r = await fetch(`/api/datajud?numeroProcesso=${numero.replace(/\D/g, "")}&tribunal=${tribunal}&tamanho=1`);
      setEstado(estadoDaResposta(r.ok, r.status, await r.json()));
    } catch {
      setEstado({
        fase: "erro",
        mensagem: "sem resposta do servidor (a consulta ao vivo não existe na versão estática do site)",
      });
    }
  }

  if (!estado) {
    return (
      <button
        type="button"
        onClick={consultar}
        className="rounded border border-border px-2 py-1 text-[.82em] font-medium text-primary hover:bg-surface"
      >
        Movimentação ao vivo (DataJud · {tribunal.toUpperCase()})
      </button>
    );
  }
  return (
    <div className="mt-1 rounded bg-surface/60 p-2 text-[.82em]" aria-live="polite">
      <ResultadoConsulta estado={estado} tribunal={tribunal} />
    </div>
  );
}

function SelosProcesso({ p }: { p: ProcessoCatalogo }) {
  return (
    <>
      {p.status === "suspenso" && (
        <span className="rounded bg-amber-100 px-2 py-0.5 text-[.78em] font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
          exibição suspensa na fonte
        </span>
      )}
      {p.nome_omitido && (
        <span
          className="rounded bg-surface px-2 py-0.5 text-[.78em] text-text-soft"
          title="O rótulo da fonte trazia o nome de uma pessoa física"
        >
          nome omitido
        </span>
      )}
    </>
  );
}

/** "3 arquivo(s) · 497 páginas · 12,1 MB" — só as partes que existem. */
function resumoArquivos(p: ProcessoCatalogo): string {
  if (p.arquivos.length === 0) return "";
  const paginas = totalPaginas(p);
  const bytes = p.arquivos.reduce((s, a) => s + (a.bytes ?? 0), 0);
  return [
    ` · ${p.arquivos.length} arquivo(s)`,
    paginas ? ` · ${paginas} páginas` : "",
    bytes ? ` · ${formatarBytes(bytes)}` : "",
  ].join("");
}

function MetadadosProcesso({ p }: { p: ProcessoCatalogo }) {
  return (
    <p className="mt-1 text-[.85em] text-text-soft">
      {p.tribunal ?? "Tribunal não identificado"}
      {resumoArquivos(p)}
      {p.documentos_plataforma ? ` · ${p.documentos_plataforma} documento(s) indexado(s) na Plataforma UFMG` : ""} ·
      visto em {dataBR(p.visto_em)} · mudou em {dataBR(p.mudou_em)}
      {p.citacao && <> · {p.citacao}</>}
    </p>
  );
}

function ArquivosNaFonte({ p }: { p: ProcessoCatalogo }) {
  if (p.arquivos.length === 0) return null;
  return (
    <details className="mt-1 text-[.85em]">
      <summary className="cursor-pointer text-primary">Ver os arquivos na fonte oficial</summary>
      {p.fontes && p.fontes.length > 1 && (
        <p className="mt-1 text-text-soft">Aparece em: {p.fontes.map((f) => ROTULO_FONTE[f] ?? f).join(" e ")}.</p>
      )}
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        {p.arquivos.map((a) => (
          <li key={a.url}>
            <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              {intervaloPaginas(a) ? `p. ${intervaloPaginas(a)}` : "arquivo"} ↗
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function LinhaProcesso({ p }: { p: ProcessoCatalogo }) {
  const indice = indiceDatajud(p);
  return (
    <li className="border-b border-border py-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-[.9em] tabular-nums">{p.numero}</span>
        <span className="font-medium">{p.rotulo}</span>
        <SelosProcesso p={p} />
      </div>
      <MetadadosProcesso p={p} />
      <ArquivosNaFonte p={p} />
      <div className="mt-2">
        {indice ? (
          <ConsultaAoVivo numero={p.numero} tribunal={indice} />
        ) : (
          <span className="text-[.8em] text-text-soft">
            Consulta ao vivo indisponível: o tribunal deste processo não foi identificado.
          </span>
        )}
      </div>
    </li>
  );
}

// ═══ FILTROS ═══

const ROTULO_CAMPO = "flex flex-col text-[.9em]";
const CAMPO = "mt-1 rounded border border-border bg-bg px-3 py-2";

/** Select de faceta: só aparece quando há mais de um valor (faceta que dá vazio não entra). */
function Faceta<V extends string>({
  rotulo,
  todos,
  valor,
  aoMudar,
  opcoes,
  nomear,
}: {
  rotulo: string;
  todos: string;
  valor: V | "";
  aoMudar: (v: V | "") => void;
  opcoes: [V, number][];
  nomear: (v: V) => string;
}) {
  if (opcoes.length < 2) return null;
  return (
    <label className={ROTULO_CAMPO}>
      <span className="font-medium">{rotulo}</span>
      <select value={valor} onChange={(e) => aoMudar(e.target.value as V | "")} className={CAMPO}>
        <option value="">{todos}</option>
        {opcoes.map(([v, n]) => (
          <option key={v} value={v}>
            {nomear(v)} ({n})
          </option>
        ))}
      </select>
    </label>
  );
}

const FILTRO_VAZIO: FiltroProcessos = {
  busca: "",
  grupo: "",
  tribunal: "",
  situacao: "",
};

function useCatalogoNaTela(processos: ProcessoCatalogo[]) {
  const [filtro, setFiltro] = useState<FiltroProcessos>(FILTRO_VAZIO);
  const [ordem, setOrdem] = useState<ChaveOrdenacao>("grupo");
  const [sentido, setSentido] = useState<"asc" | "desc">("asc");
  const opcoes = useMemo(() => facetas(processos), [processos]);
  const filtrados = useMemo(
    () => ordenarProcessos(filtrarProcessos(processos, filtro), ordem, sentido),
    [processos, filtro, ordem, sentido]
  );
  const mudar = (parcial: Partial<FiltroProcessos>) => setFiltro((f) => ({ ...f, ...parcial }));
  const temFiltro = Object.values(filtro).some(Boolean);
  return {
    filtro,
    mudar,
    limpar: () => setFiltro(FILTRO_VAZIO),
    temFiltro,
    ordem,
    setOrdem,
    sentido,
    setSentido,
    opcoes,
    filtrados,
  };
}

type CatalogoNaTela = ReturnType<typeof useCatalogoNaTela>;

function Filtros({ t }: { t: CatalogoNaTela }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className={ROTULO_CAMPO}>
        <span className="font-medium">Buscar por número ou nome do processo</span>
        <input
          type="search"
          value={t.filtro.busca}
          onChange={(e) => t.mudar({ busca: e.target.value })}
          placeholder="ex.: Chamada 22, Anexo I.1, 5059535"
          className={`${CAMPO} w-[min(28rem,90vw)]`}
        />
      </label>
      <Faceta
        rotulo="Grupo"
        todos="Todos"
        valor={t.filtro.grupo ?? ""}
        aoMudar={(v) => t.mudar({ grupo: v })}
        opcoes={t.opcoes.grupo}
        nomear={(g) => ROTULO_GRUPO[g]}
      />
      <Faceta
        rotulo="Tribunal"
        todos="Todos"
        valor={t.filtro.tribunal ?? ""}
        aoMudar={(v) => t.mudar({ tribunal: v })}
        opcoes={t.opcoes.tribunal}
        nomear={(v) => v}
      />
      <Faceta
        rotulo="Situação na fonte"
        todos="Todas"
        valor={t.filtro.situacao ?? ""}
        aoMudar={(v) => t.mudar({ situacao: v })}
        opcoes={t.opcoes.situacao}
        nomear={(s) => ROTULO_SITUACAO[s]}
      />
      <label className={ROTULO_CAMPO}>
        <span className="font-medium">Ordenar por</span>
        <select value={t.ordem} onChange={(e) => t.setOrdem(e.target.value as ChaveOrdenacao)} className={CAMPO}>
          {Object.entries(ORDENACOES).map(([k, r]) => (
            <option key={k} value={k}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => t.setSentido((s) => (s === "asc" ? "desc" : "asc"))}
        className="rounded border border-border px-3 py-2 text-[.9em]"
        aria-label={
          t.sentido === "asc" ? "Ordem crescente; clique para decrescente" : "Ordem decrescente; clique para crescente"
        }
      >
        {t.sentido === "asc" ? "↑ crescente" : "↓ decrescente"}
      </button>
    </div>
  );
}

/**
 * Em "Grupo da fonte" a tela agrupa como a fonte; nas outras ordens, lista
 * corrida — agrupar desfaria a ordenação que o leitor pediu.
 */
function blocosDaTela(t: CatalogoNaTela): [GrupoProcesso | null, ProcessoCatalogo[]][] {
  if (t.ordem !== "grupo") return [[null, t.filtrados]];
  const grupos = agruparPorGrupo(t.filtrados);
  return t.sentido === "asc" ? grupos : grupos.reverse();
}

export default function TabelaProcessos({
  processos,
  nomeArquivo,
  nivelTitulo = "h2",
}: {
  processos: ProcessoCatalogo[];
  nomeArquivo: string;
  /** "h3" quando a tabela fica dentro de uma seção que já tem `h2`. */
  nivelTitulo?: "h2" | "h3";
}) {
  const Titulo = nivelTitulo;
  const t = useCatalogoNaTela(processos);
  const linhas = useMemo(() => t.filtrados.map(linhaCsv), [t.filtrados]);

  return (
    <div>
      <Filtros t={t} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[.85em] text-text-soft" aria-live="polite">
          {t.filtrados.length} de {processos.length} processos
          {t.temFiltro && (
            <>
              {" "}
              ·{" "}
              <button type="button" className="text-primary underline" onClick={t.limpar}>
                limpar filtros
              </button>
            </>
          )}
        </p>
        <BotoesExportar dados={linhas} colunas={COLUNAS_CSV} nomeArquivo={nomeArquivo} />
      </div>
      {t.filtrados.length === 0 && <p className="mt-6 text-text-soft">Nenhum processo com esses filtros.</p>}
      {blocosDaTela(t).map(([g, lista]) => (
        <section key={g ?? "todos"} aria-labelledby={`grupo-${g ?? "todos"}`} className="mt-6">
          <Titulo id={`grupo-${g ?? "todos"}`} className="font-display text-xl font-semibold">
            {g ? ROTULO_GRUPO[g] : `Ordenados por ${ORDENACOES[t.ordem].toLowerCase()}`}{" "}
            <span className="text-[.7em] font-normal text-text-soft">({lista.length})</span>
          </Titulo>
          <ul className="mt-2">
            {lista.map((p) => (
              <LinhaProcesso key={p.numero} p={p} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
