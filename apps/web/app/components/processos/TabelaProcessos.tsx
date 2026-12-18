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
  type GrupoProcesso,
  type StatusProcesso,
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

function ConsultaAoVivo({ numero, tribunal }: { numero: string; tribunal: string }) {
  const [estado, setEstado] = useState<EstadoConsulta | null>(null);

  async function consultar() {
    setEstado({ fase: "carregando" });
    try {
      const r = await fetch(`/api/datajud?numeroProcesso=${numero.replace(/\D/g, "")}&tribunal=${tribunal}&tamanho=1`);
      const j = await r.json();
      if (!r.ok || !j.ok) {
        setEstado({ fase: "erro", mensagem: j?.erro ?? `HTTP ${r.status}` });
        return;
      }
      const p = j.resultado?.processos?.[0];
      if (!p) {
        setEstado({ fase: "vazio" });
        return;
      }
      setEstado({
        fase: "ok",
        classe: p.classe?.nome ?? null,
        orgao: p.orgaoJulgador?.nome ?? null,
        movimentos: p.totalMovimentos ?? 0,
        ultimo: p.ultimoMovimento ? { nome: p.ultimoMovimento.nome, dataHora: p.ultimoMovimento.dataHora } : null,
      });
    } catch {
      setEstado({ fase: "erro", mensagem: "sem resposta do servidor (a consulta ao vivo não existe na versão estática do site)" });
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
      {estado.fase === "carregando" && <span>Consultando o CNJ… pode levar até 40 segundos.</span>}
      {estado.fase === "erro" && <span className="text-text-soft">Não foi possível consultar: {estado.mensagem}</span>}
      {estado.fase === "vazio" && (
        <span className="text-text-soft">
          O número não está no índice público do DataJud ({tribunal.toUpperCase()}). Não estar no índice não quer dizer
          que o processo não existe.
        </span>
      )}
      {estado.fase === "ok" && (
        <span>
          {estado.classe ?? "—"} · {estado.orgao ?? "—"} · {estado.movimentos} movimentações
          {estado.ultimo && (
            <>
              {" "}· última: {estado.ultimo.nome} em {dataBR(estado.ultimo.dataHora)}
            </>
          )}
          <span className="block text-text-soft">Fonte: API Pública do DataJud (CNJ), consultada agora. Nada foi gravado.</span>
        </span>
      )}
    </div>
  );
}

function LinhaProcesso({ p }: { p: ProcessoCatalogo }) {
  const paginas = totalPaginas(p);
  const bytes = p.arquivos.reduce((s, a) => s + (a.bytes ?? 0), 0);
  return (
    <li className="border-b border-border py-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-[.9em] tabular-nums">{p.numero}</span>
        <span className="font-medium">{p.rotulo}</span>
        {p.status === "suspenso" && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-[.78em] font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
            exibição suspensa na fonte
          </span>
        )}
        {p.nome_omitido && (
          <span className="rounded bg-surface px-2 py-0.5 text-[.78em] text-text-soft" title="O rótulo da fonte trazia o nome de uma pessoa física">
            nome omitido
          </span>
        )}
      </div>
      <p className="mt-1 text-[.85em] text-text-soft">
        {p.tribunal ?? "Tribunal não identificado"}
        {p.arquivos.length > 0 && (
          <>
            {" "}· {p.arquivos.length} arquivo(s){paginas ? ` · ${paginas} páginas` : ""}
            {bytes ? ` · ${formatarBytes(bytes)}` : ""}
          </>
        )}
        {p.documentos_plataforma ? ` · ${p.documentos_plataforma} documento(s) indexado(s) na Plataforma UFMG` : ""}
        {" "}· visto em {dataBR(p.visto_em)} · mudou em {dataBR(p.mudou_em)}
        {p.citacao && <> · {p.citacao}</>}
      </p>
      {p.arquivos.length > 0 && (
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
      )}
      <div className="mt-2">
        {indiceDatajud(p) ? (
          <ConsultaAoVivo numero={p.numero} tribunal={indiceDatajud(p)!} />
        ) : (
          <span className="text-[.8em] text-text-soft">
            Consulta ao vivo indisponível: o tribunal deste processo não foi identificado.
          </span>
        )}
      </div>
    </li>
  );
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
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState<GrupoProcesso | "">("");
  const [tribunal, setTribunal] = useState("");
  const [situacao, setSituacao] = useState<StatusProcesso | "">("");
  const [ordem, setOrdem] = useState<ChaveOrdenacao>("grupo");
  const [sentido, setSentido] = useState<"asc" | "desc">("asc");

  const opcoes = useMemo(() => facetas(processos), [processos]);
  const filtrados = useMemo(
    () => ordenarProcessos(filtrarProcessos(processos, { busca, grupo, tribunal, situacao }), ordem, sentido),
    [processos, busca, grupo, tribunal, situacao, ordem, sentido]
  );
  const linhas = useMemo(() => filtrados.map(linhaCsv), [filtrados]);
  const temFiltro = Boolean(busca || grupo || tribunal || situacao);
  // Em "Grupo da fonte" a tela agrupa como a fonte; nas outras ordens, lista
  // corrida — agrupar desfaria a ordenação que o leitor pediu.
  const blocos: [GrupoProcesso | null, ProcessoCatalogo[]][] =
    ordem === "grupo"
      ? sentido === "asc"
        ? agruparPorGrupo(filtrados)
        : agruparPorGrupo(filtrados).reverse()
      : [[null, filtrados]];

  const rotuloCampo = "flex flex-col text-[.9em]";
  const campo = "mt-1 rounded border border-border bg-bg px-3 py-2";

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className={rotuloCampo}>
          <span className="font-medium">Buscar por número ou nome do processo</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="ex.: Chamada 22, Anexo I.1, 5059535"
            className={`${campo} w-[min(28rem,90vw)]`}
          />
        </label>
        {opcoes.grupo.length > 1 && (
          <label className={rotuloCampo}>
            <span className="font-medium">Grupo</span>
            <select value={grupo} onChange={(e) => setGrupo(e.target.value as GrupoProcesso | "")} className={campo}>
              <option value="">Todos</option>
              {opcoes.grupo.map(([g, n]) => (
                <option key={g} value={g}>
                  {ROTULO_GRUPO[g]} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
        {opcoes.tribunal.length > 1 && (
          <label className={rotuloCampo}>
            <span className="font-medium">Tribunal</span>
            <select value={tribunal} onChange={(e) => setTribunal(e.target.value)} className={campo}>
              <option value="">Todos</option>
              {opcoes.tribunal.map(([tr, n]) => (
                <option key={tr} value={tr}>
                  {tr} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
        {opcoes.situacao.length > 1 && (
          <label className={rotuloCampo}>
            <span className="font-medium">Situação na fonte</span>
            <select value={situacao} onChange={(e) => setSituacao(e.target.value as StatusProcesso | "")} className={campo}>
              <option value="">Todas</option>
              {opcoes.situacao.map(([s, n]) => (
                <option key={s} value={s}>
                  {ROTULO_SITUACAO[s]} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={rotuloCampo}>
          <span className="font-medium">Ordenar por</span>
          <select value={ordem} onChange={(e) => setOrdem(e.target.value as ChaveOrdenacao)} className={campo}>
            {Object.entries(ORDENACOES).map(([k, r]) => (
              <option key={k} value={k}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setSentido((s) => (s === "asc" ? "desc" : "asc"))}
          className="rounded border border-border px-3 py-2 text-[.9em]"
          aria-label={sentido === "asc" ? "Ordem crescente; clique para decrescente" : "Ordem decrescente; clique para crescente"}
        >
          {sentido === "asc" ? "↑ crescente" : "↓ decrescente"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[.85em] text-text-soft" aria-live="polite">
          {filtrados.length} de {processos.length} processos
          {temFiltro && (
            <>
              {" "}·{" "}
              <button
                type="button"
                className="text-primary underline"
                onClick={() => {
                  setBusca("");
                  setGrupo("");
                  setTribunal("");
                  setSituacao("");
                }}
              >
                limpar filtros
              </button>
            </>
          )}
        </p>
        <BotoesExportar dados={linhas} colunas={COLUNAS_CSV} nomeArquivo={nomeArquivo} />
      </div>
      {filtrados.length === 0 && (
        <p className="mt-6 text-text-soft">Nenhum processo com esses filtros.</p>
      )}
      {blocos.map(([g, lista]) => (
        <section key={g ?? "todos"} aria-labelledby={`grupo-${g ?? "todos"}`} className="mt-6">
          <Titulo id={`grupo-${g ?? "todos"}`} className="font-display text-xl font-semibold">
            {g ? ROTULO_GRUPO[g] : `Ordenados por ${ORDENACOES[ordem].toLowerCase()}`}{" "}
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
