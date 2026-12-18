import type { Metadata } from "next";
import NextLink from "next/link";
import FooterGlobal from "@/app/components/FooterGlobal";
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
import { CATALOGOS, ROTULO_GRUPO, dataBR, formatarBytes, type CatalogoCaso } from "@/lib/processos/catalogo";
import { GLOSSARIO_PROCESSOS, dataAbnt } from "@/lib/processos/textos";
import { formatNumberBR } from "@/lib/betim/format";

/**
 * `/paraopeba/processos` — cópia aberta e atualizada da página "Íntegra dos
 * Processos" do Projeto Brumadinho UFMG, somada à Plataforma Brumadinho UFMG.
 *
 * Fonte oficial: Projeto Brumadinho UFMG — Íntegra dos Processos
 * (projetobrumadinho.ufmg.br/integra-dos-processos) e Plataforma Brumadinho
 * UFMG (plataforma.projetobrumadinho.ufmg.br/proceedings).
 *
 * O dado vem de `apps/web/data/processos/brumadinho.json`, gerado por
 * `scripts/processos/coletar_processos.py` (ciclo semanal no home-pc). Esta
 * página publica METADADO com link para o PDF na UFMG — não republica o
 * PDF (o site declara "Todos Direitos Reservados") e não grava movimentação
 * do DataJud (consulta ao vivo). Processo com exibição suspensa pela UFMG
 * aparece com o selo, sem arquivo. Decisões em
 * `docs/planos/PLANO-CATALOGO-PROCESSOS.md`.
 *
 * ⟲ 17/12/2026: página refeita no esqueleto de PADRAO-PAGINA-WIKI.md e nas
 * oito qualidades da informação (QUALIDADES-DA-INFORMACAO.md): explicação
 * leiga (5.22), cartões com contador, data de coleta visível (`DataColeta`),
 * filtro e ordenação na tabela, citação ABNT e links relacionados. Todo
 * número da tela vem de `cobertura` do JSON — nenhum é digitado aqui.
 */
const c = CATALOGOS.brumadinho;

export const metadata: Metadata = {
  title: "Íntegra dos processos de Brumadinho — catálogo aberto | Controle Popular",
  description: `${c.cobertura.processos} processos judiciais da reparação de Brumadinho, com link para os autos publicados pelo Projeto Brumadinho UFMG, o que mudou e quando, e a movimentação consultada ao vivo no DataJud.`,
};

const SECOES = [
  { id: "resumo", titulo: "1. Resumo medido" },
  { id: "processos", titulo: "2. Lista dos processos" },
  { id: "regras", titulo: "3. O que o portal mostra e o que não mostra" },
  { id: "fonte", titulo: "4. Fonte e atualização" },
];

const LINKS_RELACIONADOS: LinkRelacionado[] = [
  {
    href: "/paraopeba/documentos",
    titulo: "Documentos por município",
    descricao: "Os documentos do processo indexados pela Plataforma UFMG, por cidade atingida.",
  },
  {
    href: "/paraopeba/pericia",
    titulo: "Perícia da UFMG",
    descricao: "O que a perícia judicial da UFMG mediu no Paraopeba.",
  },
  {
    href: "/paraopeba/execucao",
    titulo: "Execução do acordo",
    descricao: "Como o acordo de reparação está sendo cumprido.",
  },
  {
    href: "/riodoce/processos",
    titulo: "Processos do caso Rio Doce",
    descricao: "O mesmo catálogo para o rompimento de Fundão, em Mariana.",
  },
];

/** Cartões de topo: todo número sai de `cobertura` do JSON, com unidade e recorte. */
function cartoesBrumadinho(cob: CatalogoCaso["cobertura"], recorte: string) {
  const porGrupo = Object.entries(cob.por_grupo)
    .map(([g, n]) => `${n} ${ROTULO_GRUPO[g as keyof typeof ROTULO_GRUPO].toLowerCase()}`)
    .join(", ");
  return [
    {
      rotulo: "Processos",
      valor: cob.processos,
      detalhe: `${porGrupo} · ${recorte}`,
      destaque: true,
    },
    {
      rotulo: "Arquivos PDF na fonte",
      valor: cob.arquivos,
      detalhe: `${cob.bytes ? `${formatarBytes(cob.bytes)} ao todo · ` : ""}em ${formatNumberBR(cob.com_arquivos)} de ${formatNumberBR(cob.processos)} processos`,
    },
    {
      rotulo: "Documentos indexados na Plataforma UFMG",
      valor: cob.documentos_plataforma ?? 0,
      detalhe: "só a contagem, fora os processos suspensos",
    },
    {
      rotulo: "Com exibição suspensa",
      valor: cob.suspensos,
      detalhe: `${cob.suspensos} de ${cob.processos} processos · suspensos pela própria UFMG`,
      alerta: cob.suspensos > 0,
    },
  ];
}

function SecaoRegras({ suspensos }: { suspensos: number }) {
  return (
    <SecaoWiki id="regras" titulo="3. O que o portal mostra e o que não mostra">
      <ul className="list-disc space-y-2 pl-5 text-sm text-text-soft">
        <li>
          <strong className="text-text">Suspensos:</strong> os {suspensos} processos principais estão com
          &ldquo;exibição suspensa temporariamente&rdquo; na página &ldquo;Íntegra dos Processos&rdquo; da UFMG. O
          portal mostra que eles existem e consulta a movimentação no CNJ, mas não busca, não conta e não guarda os
          autos deles, nem pela Plataforma.
        </li>
        <li>
          <strong className="text-text">Privacidade:</strong> quando o título de um processo traz o nome de uma pessoa
          (uma execução individual), o nome é omitido aqui.
        </li>
        <li>
          <strong className="text-text">Sem cópia dos autos:</strong> o site da UFMG declara &ldquo;Todos Direitos
          Reservados&rdquo;. Por isso o portal publica só o número, o nome do processo e o link para o PDF original.
        </li>
        <li>
          <strong className="text-text">Duas listas:</strong> a página e a Plataforma da UFMG não trazem os mesmos
          processos. A coluna &ldquo;Aparece em&rdquo; diz em qual das duas cada um está.
        </li>
      </ul>
    </SecaoWiki>
  );
}

function SecaoFonte({ c }: { c: CatalogoCaso }) {
  const fonteDrupal = c.fontes.find((f) => f.tipo === "ufmg_drupal");
  return (
    <SecaoWiki id="fonte" titulo="4. Fonte e atualização">
      <ul className="list-disc space-y-1 pl-5 text-sm text-text-soft">
        {c.fontes.map((f) => (
          <li key={f.tipo}>
            <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              {f.nome} ↗
            </a>
            . {f.licenca_nota}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-text-soft">
        <strong className="text-text">Fonte (ABNT):</strong> UNIVERSIDADE FEDERAL DE MINAS GERAIS. Projeto Brumadinho
        UFMG. <em>Íntegra dos Processos</em>. Belo Horizonte: UFMG, [s.d.]. Disponível em:{" "}
        <a href={fonteDrupal?.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          {fonteDrupal?.url}
        </a>
        . Acesso em: {dataAbnt(c.verificado_em)}.
      </p>
      <p className="mt-3 text-sm text-text-soft">
        A lista é conferida toda semana por um coletor automático que respeita as regras do site, sem login e com pausa
        entre pedidos. A movimentação vem da API Pública do DataJud (CNJ), consultada na hora do clique e nunca gravada
        (Termo de Uso da API, cláusulas 3.8 e 3.9).
      </p>
    </SecaoWiki>
  );
}

export default function ProcessosParaopebaPage() {
  const cob = c.cobertura;
  const visto = dataBR(c.verificado_em);
  const recorte = `Brumadinho (MG) · conferido em ${visto}`;
  return (
    <>
      <MiniSumarioLateral itens={SECOES} />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8">
        <nav aria-label="Navegação estrutural" className="mb-4 text-sm text-text-soft">
          <NextLink href="/paraopeba" className="hover:text-primary">
            Paraopeba
          </NextLink>{" "}
          · <span className="text-text">Íntegra dos processos</span>
        </nav>

        <h1 className="font-display text-[clamp(1.7em,4vw,2.4em)] leading-tight font-bold tracking-tight">
          Íntegra dos processos de Brumadinho
        </h1>
        <ResumoExpandivel
          className="mt-2 max-w-2xl text-sm text-text-soft sm:text-base"
          texto="Os processos judiciais da reparação do rompimento da Barragem I, juntando as duas listas que o Projeto Brumadinho UFMG publica: a página “Íntegra dos Processos” e a Plataforma Brumadinho UFMG, que não trazem os mesmos processos. Cada arquivo leva ao PDF original na UFMG; o portal só cataloga, confere toda semana o que mudou e consulta a movimentação ao vivo no CNJ."
        />
        <DataColeta coletadoEm={c.verificado_em} fonte="Projeto Brumadinho UFMG" />

        <ExplicadorDaPagina
          frase="Lista os processos judiciais da reparação de Brumadinho, com link para os autos na UFMG."
          itens={[
            `Quantos processos existem e quantos a UFMG suspendeu (${recorte}).`,
            "Cada processo com número CNJ, grupo, arquivos PDF e páginas.",
            "Busca, filtro por grupo e situação, ordenação e planilha CSV do que está na tela.",
            "Botão que consulta a movimentação no CNJ na hora, sem guardar nada.",
          ]}
          glossario={GLOSSARIO_PROCESSOS}
        />

        <IndiceWiki itens={SECOES} />

        <SecaoWiki id="resumo" titulo="1. Resumo medido">
          <CartoesResumo colunas={4} itens={cartoesBrumadinho(cob, recorte)} />
          {cob.arquivos_sem_tamanho > 0 && (
            <p className="mt-2 text-sm text-text-soft">
              {cob.arquivos_sem_tamanho} arquivo(s) sem tamanho informado pela fonte ficam fora do total em GB.
            </p>
          )}
        </SecaoWiki>

        <SecaoWiki id="processos" titulo="2. Lista dos processos">
          <TabelaProcessos processos={c.processos} nomeArquivo="processos-brumadinho" nivelTitulo="h3" />
        </SecaoWiki>

        <SecaoRegras suspensos={cob.suspensos} />

        <SecaoFonte c={c} />

        <LinksRelacionados links={LINKS_RELACIONADOS} />
        <FooterGlobal />
      </main>
    </>
  );
}
