"use client";

import { useEffect, useMemo, useState } from "react";
import GraficoBarrasSvg from "@/app/components/GraficoBarrasSvg";
import type {
  FacetasSisre,
  ItemGraficoSisre,
  OrdenacaoSisre,
  ResultadoBuscaSisre,
  SisreReuniao,
} from "@/lib/ambiental/sisre-reunioes";
import ItemReuniaoSisre from "./ItemReuniaoSisre";

/**
 * Busca, filtros, ordenação por coluna, gráfico e CSV das reuniões do SISRE.
 *
 * POR QUE CLIENTE E NÃO SERVIDOR
 * O JSON do acervo tem 19 MB (3.253 reuniões e 40.827 documentos): o filtro
 * roda em `/api/sisre/reunioes`, que devolve 20 linhas por página. O arquivo
 * nunca entra no bundle do navegador. O CSV sai do endpoint com o filtro
 * inteiro aplicado (`formato=csv`, BOM UTF-8 e separador `;`) e é baixado
 * como Blob.
 */
interface Props {
  facetas: FacetasSisre;
  totalGeral: number;
  fonteUrl: string;
}

interface ValoresFiltro {
  q: string;
  conselho: string;
  ano: string;
  tag: string;
  tipo: string;
  unidade: string;
  municipio: string;
}

interface OpcaoSelect {
  valor: string;
  rotulo: string;
}

const VAZIO: ValoresFiltro = {
  q: "",
  conselho: "",
  ano: "",
  tag: "",
  tipo: "",
  unidade: "",
  municipio: "",
};

const PAGINA_INICIAL: ResultadoBuscaSisre = {
  total: 0,
  totalDocumentos: 0,
  pagina: 1,
  paginas: 1,
  porAno: [],
  porConselho: [],
  itens: [],
};

function montarParametros(
  filtro: ValoresFiltro,
  ordenar: OrdenacaoSisre,
  direcao: "asc" | "desc",
  pagina: number,
  extra: Record<string, string> = {}
): URLSearchParams {
  const p = new URLSearchParams();
  const pares: Array<[string, string]> = [
    ["q", filtro.q.trim()],
    ["conselho", filtro.conselho],
    ["ano", filtro.ano],
    ["tag", filtro.tag],
    ["tipo", filtro.tipo],
    ["unidade", filtro.unidade],
    ["municipio", filtro.municipio.trim()],
  ];
  for (const [chave, valor] of pares) if (valor) p.set(chave, valor);
  p.set("ordenar", ordenar);
  p.set("direcao", direcao);
  p.set("pagina", String(pagina));
  for (const [chave, valor] of Object.entries(extra)) p.set(chave, valor);
  return p;
}

function temFiltro(filtro: ValoresFiltro): boolean {
  return Object.values(filtro).some((valor) => valor.trim() !== "");
}

const COLUNAS: Array<{ chave: OrdenacaoSisre; rotulo: string }> = [
  { chave: "data", rotulo: "Data" },
  { chave: "titulo", rotulo: "Reunião, resumo e tags" },
  { chave: "conselho", rotulo: "Conselho" },
  { chave: "municipio", rotulo: "Município" },
  { chave: "documentos", rotulo: "Docs" },
];

function useResultadoSisre(parametros: string) {
  const [resultado, setResultado] = useState<ResultadoBuscaSisre>(PAGINA_INICIAL);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    const timer = setTimeout(async () => {
      setCarregando(true);
      setErro(null);
      try {
        const resposta = await fetch(`/api/sisre/reunioes?${parametros}`, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        setResultado((await resposta.json()) as ResultadoBuscaSisre);
      } catch (falha) {
        if ((falha as Error).name !== "AbortError") {
          setErro("Não foi possível carregar as reuniões.");
        }
      } finally {
        if (!controlador.signal.aborted) setCarregando(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controlador.abort();
    };
  }, [parametros]);

  return { resultado, carregando, erro };
}

function useBuscaSisre() {
  const [filtro, setFiltro] = useState<ValoresFiltro>(VAZIO);
  const [pagina, setPagina] = useState(1);
  const [ordenar, setOrdenar] = useState<OrdenacaoSisre>("data");
  const [direcao, setDirecao] = useState<"asc" | "desc">("desc");
  const [aberto, setAberto] = useState<number | null>(null);
  const [baixando, setBaixando] = useState(false);
  const [erroCsv, setErroCsv] = useState<string | null>(null);

  const parametros = useMemo(
    () => montarParametros(filtro, ordenar, direcao, pagina).toString(),
    [filtro, ordenar, direcao, pagina]
  );
  const consulta = useResultadoSisre(parametros);

  function mudar(campo: keyof ValoresFiltro, valor: string) {
    setFiltro((atual) => ({ ...atual, [campo]: valor }));
    setPagina(1);
    setAberto(null);
  }

  function limpar() {
    setFiltro(VAZIO);
    setOrdenar("data");
    setDirecao("desc");
    setPagina(1);
    setAberto(null);
  }

  function ordenarPor(coluna: OrdenacaoSisre) {
    if (ordenar === coluna) {
      setDirecao((atual) => (atual === "asc" ? "desc" : "asc"));
    } else {
      setOrdenar(coluna);
      setDirecao(coluna === "data" ? "desc" : "asc");
    }
    setPagina(1);
    setAberto(null);
  }

  function alternarAberto(id: number) {
    setAberto((atual) => (atual === id ? null : id));
  }

  function mudarPagina(nova: number) {
    setPagina(nova);
    setAberto(null);
  }

  async function baixarCsv() {
    setBaixando(true);
    setErroCsv(null);
    try {
      const query = montarParametros(filtro, ordenar, direcao, 1, { formato: "csv" }).toString();
      const resposta = await fetch(`/api/sisre/reunioes?${query}`, { cache: "no-store" });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      // CSV com BOM UTF-8 e separador `;` - já montado no servidor para o filtro inteiro.
      const blob = new Blob([await resposta.text()], { type: "text/csv; charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sisre-reunioes-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErroCsv("Não foi possível gerar o CSV.");
    } finally {
      setBaixando(false);
    }
  }

  return {
    filtro,
    ordenar,
    direcao,
    aberto,
    baixando,
    erro: erroCsv ?? consulta.erro,
    resultado: consulta.resultado,
    carregando: consulta.carregando,
    mudar,
    limpar,
    ordenarPor,
    alternarAberto,
    mudarPagina,
    baixarCsv,
  };
}

interface CampoSelecaoProps {
  rotulo: string;
  valor: string;
  vazio: string;
  opcoes: OpcaoSelect[];
  onChange: (valor: string) => void;
}

function CampoSelecao({ rotulo, valor, vazio, opcoes, onChange }: CampoSelecaoProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-text">
      {rotulo}
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-base text-text"
      >
        <option value="">{vazio}</option>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}

interface FiltrosSisreProps {
  facetas: FacetasSisre;
  filtro: ValoresFiltro;
  baixando: boolean;
  podeBaixar: boolean;
  onMudar: (campo: keyof ValoresFiltro, valor: string) => void;
  onLimpar: () => void;
  onBaixarCsv: () => void;
}

function FiltrosSisre({
  facetas,
  filtro,
  baixando,
  podeBaixar,
  onMudar,
  onLimpar,
  onBaixarCsv,
}: FiltrosSisreProps) {
  const selecoes: Array<{
    campo: keyof ValoresFiltro;
    rotulo: string;
    vazio: string;
    opcoes: OpcaoSelect[];
  }> = [
    {
      campo: "conselho",
      rotulo: "Conselho",
      vazio: "Todos os conselhos",
      opcoes: facetas.conselhos.map((c) => ({
        valor: c.slug,
        rotulo: `${c.sigla} — ${c.nome} (${c.total.toLocaleString("pt-BR")})`,
      })),
    },
    {
      campo: "ano",
      rotulo: "Ano",
      vazio: "Todos os anos",
      opcoes: facetas.anos.map((a) => ({ valor: a, rotulo: a })),
    },
    {
      campo: "tag",
      rotulo: "Tag",
      vazio: "Todas as tags",
      opcoes: facetas.tags.map((t) => ({ valor: t, rotulo: t })),
    },
    {
      campo: "tipo",
      rotulo: "Tipo de documento",
      vazio: "Todos os tipos",
      opcoes: facetas.tipos.map((t) => ({ valor: t, rotulo: t })),
    },
    {
      campo: "unidade",
      rotulo: "Órgão / unidade",
      vazio: "Todos os órgãos",
      opcoes: facetas.unidades.map((u) => ({ valor: u, rotulo: u })),
    },
    {
      campo: "municipio",
      rotulo: "Município",
      vazio: "Todos os municípios",
      opcoes: facetas.municipios.map((m) => ({ valor: m, rotulo: m })),
    },
  ];

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-3 print:hidden"
    >
      <label className="flex flex-col gap-1 text-sm font-medium text-text sm:col-span-2 lg:col-span-3">
        Buscar nas reuniões
        <input
          type="search"
          value={filtro.q}
          onChange={(e) => onMudar("q", e.target.value)}
          placeholder="Buscar por título, órgão, tag, documento ou município (sem acento)"
          className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-base text-text"
        />
      </label>

      {selecoes.map((s) => (
        <CampoSelecao
          key={s.campo}
          rotulo={s.rotulo}
          valor={filtro[s.campo]}
          vazio={s.vazio}
          opcoes={s.opcoes}
          onChange={(valor) => onMudar(s.campo, valor)}
        />
      ))}

      <div className="flex flex-wrap items-end gap-3">
        <button
          type="button"
          onClick={onLimpar}
          className="rounded-lg border border-border px-4 py-2 text-base text-text-soft hover:text-text"
        >
          Limpar filtros
        </button>
        <button
          type="button"
          onClick={onBaixarCsv}
          disabled={baixando || !podeBaixar}
          className="rounded-lg border border-primary px-4 py-2 text-base font-medium text-primary hover:bg-primary hover:text-white disabled:opacity-40"
        >
          {baixando ? "Gerando CSV..." : "Baixar CSV"}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg border border-border px-4 py-2 text-base text-text-soft hover:text-text"
        >
          Imprimir
        </button>
      </div>
    </form>
  );
}

interface ResumoResultadoProps {
  filtro: ValoresFiltro;
  erro: string | null;
  carregando: boolean;
  resultado: ResultadoBuscaSisre;
  totalGeral: number;
}

function ResumoResultado({ filtro, erro, carregando, resultado, totalGeral }: ResumoResultadoProps) {
  const total = resultado.total.toLocaleString("pt-BR");
  const totalDocs = resultado.totalDocumentos.toLocaleString("pt-BR");
  const ativos = Object.entries(filtro).filter(([, valor]) => valor.trim() !== "");
  return (
    <>
      <div aria-live="polite" className="text-base text-text-soft">
        {erro ? (
          <span className="text-alert">{erro}</span>
        ) : carregando ? (
          "Carregando reuniões."
        ) : (
          <>
            <strong className="text-text">{total}</strong>{" "}
            {resultado.total === 1 ? "reunião" : "reuniões"} — {totalDocs}{" "}
            {resultado.totalDocumentos === 1 ? "documento referenciado" : "documentos referenciados"}
            {temFiltro(filtro) ? "" : ` de ${totalGeral.toLocaleString("pt-BR")} no acervo`}
          </>
        )}
      </div>

      {!carregando && !erro && ativos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-text-soft print:hidden">
          <span>Filtros ativos:</span>
          {ativos.map(([campo, valor]) => (
            <span key={campo} className="rounded-full border border-border bg-surface-2 px-2 py-0.5">
              {campo}: {valor}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

function GraficoFiltroSisre({ itens }: { itens: ItemGraficoSisre[] }) {
  if (itens.length === 0) return null;
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <GraficoBarrasSvg
        itens={itens}
        titulo="Reuniões por ano no filtro"
        subtitulo="Distribuição anual das reuniões encontradas"
        descricaoAcessivel="Quantidade de reuniões do SISRE por ano no filtro atual."
        orientacao="horizontal"
        largura={700}
      />
    </div>
  );
}

interface TabelaReunioesProps {
  resultado: ResultadoBuscaSisre;
  ordenar: OrdenacaoSisre;
  direcao: "asc" | "desc";
  aberto: number | null;
  onOrdenar: (coluna: OrdenacaoSisre) => void;
  onAlternar: (id: number) => void;
}

function TabelaReunioesSisre({
  resultado,
  ordenar,
  direcao,
  aberto,
  onOrdenar,
  onAlternar,
}: TabelaReunioesProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <caption className="sr-only">
          Reuniões dos conselhos do SISEMA (SISRE) com data, conselho, município,
          resumo, tags e documentos oficiais.
        </caption>
        <thead className="bg-surface-2 text-sm text-text-soft">
          <tr>
            {COLUNAS.map((col) => {
              const ativa = ordenar === col.chave;
              const ariaSort = ativa ? (direcao === "asc" ? "ascending" : "descending") : "none";
              return (
                <th
                  key={col.chave}
                  scope="col"
                  aria-sort={ariaSort}
                  className={`px-3 py-3 font-semibold ${col.chave === "documentos" ? "text-right" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => onOrdenar(col.chave)}
                    className="inline-flex items-center gap-1 hover:text-text"
                    title={`Ordenar por ${col.rotulo}`}
                  >
                    {col.rotulo}
                    <span aria-hidden="true">{ativa ? (direcao === "asc" ? "▲" : "▼") : "↕"}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {resultado.itens.map((r: SisreReuniao) => (
            <ItemReuniaoSisre
              key={`${r.id_conselho}-${r.id_reuniao}`}
              reuniao={r}
              aberto={aberto === r.id_reuniao}
              onToggle={() => onAlternar(r.id_reuniao)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PaginacaoProps {
  pagina: number;
  paginas: number;
  onMudarPagina: (pagina: number) => void;
}

function PaginacaoSisre({ pagina, paginas, onMudarPagina }: PaginacaoProps) {
  if (paginas <= 1) return null;
  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 text-base print:hidden"
      aria-label="Paginação"
    >
      <button
        type="button"
        disabled={pagina <= 1}
        onClick={() => onMudarPagina(pagina - 1)}
        className="rounded-lg border border-border px-4 py-2 disabled:opacity-40"
      >
        ← Anterior
      </button>
      <span className="text-text-soft">
        Página {pagina} de {paginas}
      </span>
      <button
        type="button"
        disabled={pagina >= paginas}
        onClick={() => onMudarPagina(pagina + 1)}
        className="rounded-lg border border-border px-4 py-2 disabled:opacity-40"
      >
        Próxima →
      </button>
    </nav>
  );
}

export default function BuscaSisre({ facetas, totalGeral, fonteUrl }: Props) {
  const busca = useBuscaSisre();
  const vazio = busca.resultado.itens.length === 0 && !busca.carregando && !busca.erro;

  return (
    <section aria-label="Busca de reuniões dos conselhos ambientais" className="space-y-6">
      <FiltrosSisre
        facetas={facetas}
        filtro={busca.filtro}
        baixando={busca.baixando}
        podeBaixar={busca.resultado.total > 0}
        onMudar={busca.mudar}
        onLimpar={busca.limpar}
        onBaixarCsv={busca.baixarCsv}
      />

      <ResumoResultado
        filtro={busca.filtro}
        erro={busca.erro}
        carregando={busca.carregando}
        resultado={busca.resultado}
        totalGeral={totalGeral}
      />

      <GraficoFiltroSisre itens={busca.resultado.porAno} />

      {vazio ? (
        <p className="rounded-xl border border-border bg-surface-2 p-4 text-base text-text-soft">
          Nenhuma reunião encontrada com esses filtros. Tente outro conselho, ano, tag ou
          termo de busca.
        </p>
      ) : (
        <TabelaReunioesSisre
          resultado={busca.resultado}
          ordenar={busca.ordenar}
          direcao={busca.direcao}
          aberto={busca.aberto}
          onOrdenar={busca.ordenarPor}
          onAlternar={busca.alternarAberto}
        />
      )}

      <PaginacaoSisre
        pagina={busca.resultado.pagina}
        paginas={busca.resultado.paginas}
        onMudarPagina={busca.mudarPagina}
      />

      <p className="text-sm text-text-soft">
        Fonte oficial:{" "}
        <a
          href={fonteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline"
        >
          Portal Ecosistemas — Sistema de Reuniões (SISRE / SISEMA)
        </a>
        . O CSV baixado respeita os filtros e a ordenação atuais, com BOM UTF-8 e separador
        ponto e vírgula para abrir direto no Excel.
      </p>
    </section>
  );
}
