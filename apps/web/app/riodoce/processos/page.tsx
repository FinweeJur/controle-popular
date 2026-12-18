import type { Metadata } from "next";
import CaminhoSistema from "@/app/components/CaminhoSistema";
import CartoesResumo from "@/app/components/CartoesResumo";
import DataColeta from "@/app/components/DataColeta";
import ExplicadorDaPagina from "@/app/components/ExplicadorDaPagina";
import ResumoExpandivel from "@/app/components/ResumoExpandivel";
import TabelaProcessos from "@/app/components/processos/TabelaProcessos";
import {
  IndiceWiki,
  LinksRelacionados,
  MiniSumarioLateral,
  SecaoWiki,
  type LinkRelacionado,
} from "@/app/components/wiki";
import { metadataEditavel } from "@/lib/edicoes";
import { CATALOGOS, ROTULO_GRUPO, dataBR, facetas } from "@/lib/processos/catalogo";
import { GLOSSARIO_PROCESSOS, dataAbnt } from "@/lib/processos/textos";

const rioDoce = CATALOGOS["rio-doce"];

/**
 * `/riodoce/processos` — processos-chave da reparação do Rio Doce.
 *
 * ═══ O QUE ESTA PÁGINA FAZ E O QUE ELA NÃO FAZ ═══
 *
 * A plataforma Brumadinho UFMG (modelo deste caso) espelha metadado dos
 * autos do PJe. NÓS NÃO ESPELHAMOS NADA: o Termo de Uso da API Pública do
 * DataJud (CNJ), cláusulas 3.8/3.9, veda republicar derivado do acervo —
 * regra já gravada no cabeçalho de `lib/judiciario/datajud.ts` e na rota
 * `app/api/datajud/route.din.ts`. O papel deste portal é consultar AO VIVO,
 * catalogar as fontes oficiais e linkar.
 *
 * ═══ ESTADO DESTA PÁGINA ═══
 *
 * ⟲ 17/12/2026: a lista de processos-chave entrou, vinda do catálogo aberto
 * (`lib/processos/catalogo.ts` ← `apps/web/data/processos/rio-doce.json`,
 * plano em `docs/planos/PLANO-CATALOGO-PROCESSOS.md`). Só entram números
 * confirmados no DataJud (`docs/06-fontes/FONTES-RIO-DOCE.md`): 8 em
 * 12/10/2026 e mais 4, levantados no MPF, em 17/12/2026.
 * NENHUM número é inventado — o que não foi checado (TTAC, TAC-Gov, ACP da
 * União, ACPs do MPMG de 2015) segue declarado como lacuna na tela (§7).
 * A consulta ao vivo da rota `/api/datajud` cobre TJMG, TRF1, TRF2 e TRF6
 * (⟲ 17/12/2026; antes só o TJMG).
 *
 * Fonte oficial: API Pública do DataJud (CNJ) e as páginas do caso Samarco
 * no MPF (1ª e 2ª instância), de onde saíram os números.
 *
 * ⟲ 17/12/2026: página refeita no esqueleto de PADRAO-PAGINA-WIKI.md e nas
 * oito qualidades da informação — explicação leiga (5.22), cartões com
 * contador derivados do JSON, data de coleta visível, filtro e ordenação.
 *
 * A medição de 12/10 mostrou ainda um cuidado que a Fase 1b tem de
 * respeitar: filtrar o DataJud por `orgaoJulgador.codigoMunicipioIBGE`
 * (3144805 = Mariana) devolveu a "3ª Câmara Cível" como primeiro hit —
 * código de município NÃO equivale a vara do caso.
 */
export const metadata: Metadata = metadataEditavel("/riodoce/processos", {
  title: "Processos do caso Rio Doce — consulta ao vivo no DataJud | Controle Popular",
  description:
    "Os processos-chave da reparação do Rio Doce, com a movimentação consultada ao vivo na API pública do DataJud (CNJ). O portal não arquiva nem republica autos.",
});

const SECOES = [
  { id: "resumo", titulo: "1. Resumo medido" },
  {
    id: "processos-chave",
    titulo: "2. Processos-chave confirmados no DataJud",
  },
  { id: "como-consultar", titulo: "3. Como a consulta funciona" },
  { id: "fontes", titulo: "4. Fontes oficiais" },
];

const LINKS_RELACIONADOS: LinkRelacionado[] = [
  {
    href: "/riodoce",
    titulo: "Plataforma Rio Doce",
    descricao: "O hub do caso, com as demais frentes.",
  },
  {
    href: "/ambiental/mariana",
    titulo: "Execução do Acordo em MG",
    descricao: "O lado orçamentário da reparação, empenho por empenho.",
  },
  {
    href: "/riodoce/linha-do-tempo",
    titulo: "Linha do tempo",
    descricao: "Do rompimento de Fundão em 2015 ao Novo Acordo de 2024.",
  },
  {
    href: "/paraopeba/processos",
    titulo: "Processos de Brumadinho",
    descricao: "O mesmo catálogo para o rompimento da Barragem I.",
  },
];

function SecaoComoConsultar() {
  return (
    <SecaoWiki id="como-consultar" titulo="3. Como a consulta funciona">
      <ol className="max-w-3xl list-decimal space-y-2 pl-5 text-sm text-text-soft">
        <li>
          A página pede ao servidor do portal (rota <code>/api/datajud</code>) o número do processo e o tribunal.
        </li>
        <li>O servidor consulta a API Pública do DataJud do CNJ em nome do portal, com a chave pública do CNJ.</li>
        <li>
          O resultado volta para a tela <strong>sem ser gravado</strong> em arquivo, tabela ou cache em disco — nem o
          servidor guarda cópia.
        </li>
        <li>
          A tela mostra classe, órgão, total de movimentações e a data da última que o CNJ devolveu, com o aviso de que
          a fonte é o DataJud e não este portal.
        </li>
      </ol>
      <p className="mt-4 max-w-3xl text-sm text-text-soft">
        O CNJ exige sempre um critério de busca (nunca varredura geral) e a API devolve no máximo 20 resultados por
        página. É consulta pontual, não exportação em massa — e é assim de propósito.
      </p>
    </SecaoWiki>
  );
}

function SecaoFontes({ acesso }: { acesso: string | null | undefined }) {
  return (
    <SecaoWiki id="fontes" titulo="4. Fontes oficiais">
      <ul className="max-w-3xl list-disc space-y-2 pl-5 text-sm text-text-soft">
        <li>
          <a
            href="https://datajud-wiki.cnj.jus.br/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent hover:underline"
          >
            API Pública do DataJud — documentação e Termo de Uso (CNJ) ↗
          </a>
        </li>
        <li>
          <a
            href="https://www.mpf.mp.br/atuacao/como-e-a-atuacao-do-mpf/casos-de-destaque/caso-samarco/atuacao-do-mpf/atuacao-na-1a-instancia/acoes"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent hover:underline"
          >
            Ministério Público Federal — caso Samarco, ações de 1ª instância ↗
          </a>{" "}
          e{" "}
          <a
            href="https://www.mpf.mp.br/atuacao/como-e-a-atuacao-do-mpf/casos-de-destaque/caso-samarco/atuacao-do-mpf/atuacao-na-2a-instancia/civel"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent hover:underline"
          >
            recursos de 2ª instância ↗
          </a>
        </li>
      </ul>
      <p className="mt-3 max-w-3xl text-sm text-text-soft">
        <strong className="text-text">Fonte (ABNT):</strong> CONSELHO NACIONAL DE JUSTIÇA.{" "}
        <em>API Pública do DataJud</em>. Brasília: CNJ, [s.d.]. Disponível em:{" "}
        <a
          href="https://datajud-wiki.cnj.jus.br/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          https://datajud-wiki.cnj.jus.br/
        </a>
        . Acesso em: {dataAbnt(acesso)}.
      </p>
    </SecaoWiki>
  );
}

export default function RioDoceProcessos() {
  const f = facetas(rioDoce.processos);
  const visto = dataBR(rioDoce.fontes[0]?.medido_em ?? rioDoce.verificado_em);
  const porTribunal = f.tribunal.map(([tr, n]) => `${n} no ${tr}`).join(", ");
  const porGrupo = f.grupo.map(([g, n]) => `${n} ${ROTULO_GRUPO[g].toLowerCase()}`).join(", ");

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8">
      <MiniSumarioLateral itens={SECOES} />
      <CaminhoSistema rota="/riodoce/processos" />

      <h1 className="font-display text-[clamp(1.7em,4vw,2.4em)] leading-tight font-bold tracking-tight">
        Processos do caso Rio Doce
      </h1>
      <ResumoExpandivel
        className="mt-2 max-w-3xl text-sm text-text-soft sm:text-base"
        texto="Os processos judiciais da reparação do rompimento de Fundão, em Mariana (MG) — as Ações Civis Públicas, os cumprimentos de sentença e as apelações —, com a movimentação consultada ao vivo na API pública do DataJud (CNJ). Este portal não arquiva nem republica os autos: cada consulta vai ao CNJ na hora, porque o Termo de Uso da API veda distribuir derivado do acervo (cláusulas 3.8 e 3.9)."
      />
      <DataColeta coletadoEm={rioDoce.verificado_em} fonte="API Pública do DataJud (CNJ) e MPF" />

      <ExplicadorDaPagina
        frase="Lista os principais processos do caso Rio Doce, conferidos um a um no CNJ."
        itens={[
          `Quantos processos estão na lista e em que tribunal correm (todos em Minas Gerais, conferido em ${visto}).`,
          "Cada processo com número CNJ, vara, grupo e de onde o número saiu.",
          "Busca, filtro por tribunal e grupo, ordenação e planilha CSV do que está na tela.",
          "Botão que consulta a movimentação no CNJ na hora, sem guardar nada.",
          "O que ainda falta na lista, dito com todas as letras.",
        ]}
        glossario={GLOSSARIO_PROCESSOS}
      />

      <IndiceWiki itens={SECOES} />

      <SecaoWiki id="resumo" titulo="1. Resumo medido">
        <CartoesResumo
          colunas={3}
          itens={[
            {
              rotulo: "Processos na lista",
              valor: rioDoce.processos.length,
              detalhe: `números conferidos no DataJud · caso Rio Doce · última conferência em ${visto}`,
              destaque: true,
            },
            {
              rotulo: "Tribunais",
              valor: f.tribunal.length,
              detalhe: porTribunal,
            },
            { rotulo: "Grupos", valor: f.grupo.length, detalhe: porGrupo },
          ]}
        />
      </SecaoWiki>

      {/* ═══ PROCESSOS-CHAVE (catálogo aberto) ═══
          Números confirmados no DataJud, mantidos em
          `apps/web/data/processos/casos.json` com a citação da medição.
          Lacunas seguem declaradas: TTAC/TAC-GOV, ACP da União e as do MPMG
          de 2015 NÃO estão no índice público — número não indexado não é
          processo inexistente. */}
      <SecaoWiki id="processos-chave" titulo="2. Processos-chave confirmados no DataJud">
        <p className="max-w-3xl text-sm text-text-soft">
          {rioDoce.processos.length} números checados um a um na API pública; a última conferência foi em {visto}. Cada
          linha diz de onde o número saiu. Ainda faltam:
        </p>
        <ul className="mt-2 max-w-3xl list-disc space-y-1 pl-5 text-sm text-text-soft">
          <li>o TTAC, o TAC-Gov, a ACP da União e as ações do MPMG de 2015, que não estão no índice público do CNJ;</li>
          <li>
            dois números levantados nas páginas do MPF em 17/12/2026: um não pôde ser conferido (o CNJ recusou a
            consulta por excesso de pedidos) e outro não está no índice do TRF2. Não estar no índice não quer dizer que
            o processo não existe.
          </li>
        </ul>
        <div className="mt-4">
          <TabelaProcessos processos={rioDoce.processos} nomeArquivo="processos-rio-doce" nivelTitulo="h3" />
        </div>
      </SecaoWiki>

      <SecaoComoConsultar />

      <SecaoFontes acesso={rioDoce.fontes[0]?.medido_em ?? rioDoce.verificado_em} />

      <LinksRelacionados links={LINKS_RELACIONADOS} />
    </div>
  );
}
