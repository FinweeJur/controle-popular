"use client";

/**
 * Tabela do catálogo aberto de processos (um caso por vez), agrupada como a
 * fonte agrupa. Lista pequena (dezenas de linhas): vai inteira no props,
 * sem o fatiamento do `TabelaEstatica`.
 *
 * "Movimentação ao vivo" chama `/api/datajud` NA HORA do clique e mostra o
 * resultado sem gravar nada (Termo de Uso do DataJud, cláusulas 3.8/3.9).
 * A rota só conhece o índice do TJMG; processo federal mostra o aviso.
 */
import { useMemo, useState } from "react";
import BotoesExportar from "@/app/components/BotoesExportar";
import {
  ROTULO_FONTE,
  ROTULO_GRUPO,
  agruparPorGrupo,
  dataBR,
  formatarBytes,
  intervaloPaginas,
  linhaCsv,
  temConsultaAoVivo,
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

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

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

function ConsultaAoVivo({ numero }: { numero: string }) {
  const [estado, setEstado] = useState<EstadoConsulta | null>(null);

  async function consultar() {
    setEstado({ fase: "carregando" });
    try {
      const r = await fetch(`/api/datajud?numeroProcesso=${numero.replace(/\D/g, "")}&tamanho=1`);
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
        Movimentação ao vivo (DataJud)
      </button>
    );
  }
  return (
    <div className="mt-1 rounded bg-surface/60 p-2 text-[.82em]" aria-live="polite">
      {estado.fase === "carregando" && <span>Consultando o CNJ… pode levar até 40 segundos.</span>}
      {estado.fase === "erro" && <span className="text-text-soft">Não foi possível consultar: {estado.mensagem}</span>}
      {estado.fase === "vazio" && <span className="text-text-soft">O número não está no índice público do DataJud.</span>}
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
        {temConsultaAoVivo(p) ? (
          <ConsultaAoVivo numero={p.numero} />
        ) : (
          <span className="text-[.8em] text-text-soft">
            Consulta ao vivo disponível só para processos do TJMG por enquanto.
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
  const filtrados = useMemo(() => {
    const q = normalizar(busca.trim());
    if (!q) return processos;
    return processos.filter((p) => normalizar(`${p.numero} ${p.rotulo} ${p.tribunal ?? ""}`).includes(q));
  }, [busca, processos]);
  const linhas = useMemo(() => filtrados.map(linhaCsv), [filtrados]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="flex flex-col text-[.9em]">
          <span className="font-medium">Buscar por número ou nome do processo</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="ex.: Chamada 22, Anexo I.1, 5059535"
            className="mt-1 w-[min(28rem,90vw)] rounded border border-border bg-bg px-3 py-2"
          />
        </label>
        <BotoesExportar dados={linhas} colunas={COLUNAS_CSV} nomeArquivo={nomeArquivo} />
      </div>
      <p className="mt-2 text-[.85em] text-text-soft" aria-live="polite">
        {filtrados.length} de {processos.length} processos
      </p>
      {agruparPorGrupo(filtrados).map(([grupo, lista]) => (
        <section key={grupo} aria-labelledby={`grupo-${grupo}`} className="mt-6">
          <Titulo id={`grupo-${grupo}`} className="font-display text-xl font-semibold">
            {ROTULO_GRUPO[grupo]} <span className="text-[.7em] font-normal text-text-soft">({lista.length})</span>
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
