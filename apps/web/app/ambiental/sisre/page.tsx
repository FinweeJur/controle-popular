import type { Metadata } from "next";
import Link from "next/link";
import DataColeta from "@/app/components/DataColeta";
import CartoesResumo from "@/app/components/CartoesResumo";
import GraficoBarrasSvg from "@/app/components/GraficoBarrasSvg";
import MeioAmbienteRelacionado from "@/app/components/MeioAmbienteRelacionado";
import { formatNumberBR } from "@/lib/betim/format";
import { metadataEditavel } from "@/lib/edicoes";
import {
  facetasSisre,
  resumoSisre,
  type ResumoSisre,
} from "@/lib/ambiental/sisre-reunioes";
import BuscaSisre from "./BuscaSisre";

export const metadata: Metadata = metadataEditavel("/ambiental/sisre", {
  title: "Reuniões dos conselhos ambientais de Minas Gerais (SISRE) | Controle Popular",
  description:
    "Reuniões públicas dos conselhos do SISEMA em Minas Gerais: CBHs, UCs, CA/IEF, CERH e COPAM, com data, município, pauta, ata, deliberações e links diretos para os documentos oficiais. 3.253 reuniões e 40.827 documentos referenciados.",
});

/**
 * `/ambiental/sisre` - acervo das reuniões públicas dos conselhos do SISEMA
 * (CBHs, UCs, CA/IEF, CERH e COPAM), coletado do Portal Ecosistemas ->
 * Transparência -> Sistema de Reuniões (SISRE).
 *
 * O arquivo versionado tem 19 MB e fica só no servidor: esta página importa
 * os agregados (`resumoSisre`) e as opções de filtro (`facetasSisre`); a
 * busca, a ordenação e a paginação passam por `/api/sisre/reunioes`.
 *
 * O que o acervo NÃO tem: CA/IEF aparece com 0 reunião porque a API pública
 * devolve lista vazia; CPF/usuário/auditoria do cadastro foram descartados
 * na coleta; o portal não abre uma reunião específica por link (cada registro
 * aponta para a listagem do conselho e para o endpoint oficial da reunião).
 */
function CabecalhoSisre({ resumo }: { resumo: ResumoSisre }) {
  return (
    <header className="mb-4 space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Ambiental &gt; Estadual &gt; Conselhos
      </p>
      <h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
        Reuniões dos conselhos ambientais de Minas Gerais (SISRE)
      </h1>
      <p className="max-w-3xl text-base text-text-soft">
        As reuniões públicas dos conselhos do Sistema Estadual de Meio Ambiente (SISEMA):{" "}
        <strong>{formatNumberBR(resumo.totalReunioes)} reuniões</strong> e{" "}
        <strong>{formatNumberBR(resumo.totalDocumentos)} documentos referenciados</strong> em{" "}
        <strong>
          {resumo.anoInicial}–{resumo.anoFinal}
        </strong>
        , dos Comitês de Bacias Hidrográficas (CBHs), Conselhos Gestores de Unidades de
        Conservação (UCs), Conselho de Administração do IEF (CA/IEF), Conselho Estadual de
        Recursos Hídricos (CERH) e Conselho Estadual de Política Ambiental (COPAM).
      </p>
      <p className="max-w-3xl text-base text-text-soft">
        Cada registro traz título, data, órgão, município, resumo em português, tags e links
        diretos para os documentos oficiais (pauta, ata, deliberação, decisão e outros anexos).{" "}
        <strong className="text-text">Reunião publicada não é decisão cumprida</strong> — o
        documento é o registro oficial do que foi pautado ou deliberado.
      </p>
    </header>
  );
}

function CartoesSisre({ resumo, semReuniao }: { resumo: ResumoSisre; semReuniao: string[] }) {
  const alerta = semReuniao.length
    ? `${semReuniao.join(", ")} sem reunião na API pública`
    : "Todos com reunião";
  const itens = [
    {
      rotulo: "Reuniões",
      valor: formatNumberBR(resumo.totalReunioes),
      detalhe: `De ${resumo.anoInicial} a ${resumo.anoFinal}`,
    },
    {
      rotulo: "Documentos referenciados",
      valor: formatNumberBR(resumo.totalDocumentos),
      detalhe: "Links diretos para o arquivo oficial",
    },
    {
      rotulo: "Municípios citados",
      valor: formatNumberBR(resumo.totalMunicipios),
      detalhe: "Onde a reunião ou um documento ocorre",
    },
    {
      rotulo: "Conselhos com reunião",
      valor: `${resumo.totalConselhosComReuniao} de ${resumo.totalConselhos}`,
      detalhe: alerta,
    },
  ];
  return (
    <section className="mb-8 mt-6" aria-label="Agregados do acervo SISRE">
      <CartoesResumo colunas={4} itens={itens} />
    </section>
  );
}

function GraficoSisre({ resumo }: { resumo: ResumoSisre }) {
  const itens = resumo.porConselho
    .filter((c) => c.total > 0)
    .map((c) => ({ rotulo: c.sigla, valor: c.total }));
  const data = resumo.coletadoEm.split("-").reverse().join("/");
  return (
    <section className="mb-10 rounded-2xl border border-border bg-surface p-5">
      <GraficoBarrasSvg
        itens={itens}
        titulo="Reuniões por conselho"
        subtitulo={`Acervo completo medido em ${data}`}
        descricaoAcessivel="Quantidade de reuniões publicadas por conselho do SISEMA no acervo."
        orientacao="horizontal"
        largura={700}
      />
    </section>
  );
}

function NotasSisre({ resumo, semReuniao }: { resumo: ResumoSisre; semReuniao: string[] }) {
  return (
    <div className="mt-10 space-y-3 rounded-2xl border border-border bg-surface-2 p-5 text-sm text-text-soft">
      <p>
        <strong className="text-text">Fonte oficial.</strong>{" "}
        <a
          href={resumo.urlPagina}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-primary"
        >
          Portal Ecosistemas — Transparência — Sistema de Reuniões (SISRE)
        </a>
        , mantido pela SISEMA (Semad, Igam e Ief). A API pública fica em{" "}
        <a
          href={resumo.urlApi}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-primary"
        >
          ecosistemas.meioambiente.mg.gov.br/sisre-api/api/publico
        </a>
        . Coletor: <code className="text-xs">scripts/coletar-sisre-reunioes.py</code>.
      </p>
      <p>
        <strong className="text-text">Privacidade.</strong> A API pública devolve CPF, usuário
        e campos de auditoria de quem cadastrou. O coletor descarta esses campos na origem; a
        base publicada não tem dado pessoal.
      </p>
      <p>
        <strong className="text-text">Lacuna declarada.</strong>{" "}
        {semReuniao.length
          ? `O conselho ${semReuniao.join(", ")} aparece com 0 reunião porque o endpoint público devolve lista vazia na data da coleta.`
          : "Todos os conselhos têm reunião na data da coleta."}{" "}
        O portal não tem endereço próprio por reunião: cada registro aponta para a listagem do
        conselho e para o registro da reunião na API pública, além dos arquivos de cada documento.
      </p>
    </div>
  );
}

export default function SisrePage() {
  const resumo = resumoSisre();
  const facetas = facetasSisre();
  const semReuniao = resumo.porConselho.filter((c) => c.total === 0).map((c) => c.sigla);

  return (
    <main id="conteudo-principal" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <nav className="mb-6 text-sm text-text-soft" aria-label="Trilha de navegação">
        <Link href="/" className="hover:text-primary">
          Início
        </Link>{" "}
        &gt;{" "}
        <Link href="/ambiental" className="hover:text-primary">
          Ambiental
        </Link>{" "}
        &gt; <span className="text-text">Reuniões dos conselhos</span>
      </nav>

      <CabecalhoSisre resumo={resumo} />
      <DataColeta
        coletadoEm={resumo.coletadoEm}
        fonte="Portal Ecosistemas — Transparência — Sistema de Reuniões (SISRE / SISEMA)"
        competencia="coleta pública própria; atualização sob demanda do coletor"
      />
      <CartoesSisre resumo={resumo} semReuniao={semReuniao} />
      <GraficoSisre resumo={resumo} />
      <BuscaSisre facetas={facetas} totalGeral={resumo.totalReunioes} fonteUrl={resumo.urlPagina} />
      <NotasSisre resumo={resumo} semReuniao={semReuniao} />

      <footer className="border-t border-border pt-8 text-sm text-text-soft">
        <p>
          Fonte: <strong>SISEMA (Semad, Igam e Ief)</strong> — Sistema de Reuniões (SISRE),
          Portal Ecosistemas. Dado público, sem login.
        </p>
        <div className="mt-6">
          <MeioAmbienteRelacionado />
        </div>
      </footer>
    </main>
  );
}
