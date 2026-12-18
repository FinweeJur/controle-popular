import type { Metadata } from "next";
import NextLink from "next/link";
import FooterGlobal from "@/app/components/FooterGlobal";
import TabelaProcessos from "@/app/components/processos/TabelaProcessos";
import { CATALOGOS, ROTULO_GRUPO, dataBR, formatarBytes } from "@/lib/processos/catalogo";
import { formatNumberBR } from "@/lib/betim/format";

/**
 * `/paraopeba/processos` — cópia aberta e atualizada da página "Íntegra dos
 * Processos" do Projeto Brumadinho UFMG.
 *
 * O dado vem de `apps/web/data/processos/brumadinho.json`, gerado por
 * `scripts/processos/coletar_processos.py` (ciclo semanal no home-pc). Esta
 * página publica METADADO com link para o PDF na UFMG — não republica o
 * PDF (o site declara "Todos Direitos Reservados") e não grava movimentação
 * do DataJud (consulta ao vivo). Processo com exibição suspensa pela UFMG
 * aparece com o selo, sem arquivo. Decisões em
 * `docs/planos/PLANO-CATALOGO-PROCESSOS.md`.
 */
const c = CATALOGOS.brumadinho;

export const metadata: Metadata = {
  title: "Íntegra dos processos de Brumadinho — catálogo aberto | Controle Popular",
  description: `${c.cobertura.processos} processos judiciais da reparação de Brumadinho, com link para os autos publicados pelo Projeto Brumadinho UFMG, o que mudou e quando, e a movimentação consultada ao vivo no DataJud.`,
};

export default function ProcessosParaopebaPage() {
  const cob = c.cobertura;
  return (
    <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
      <nav className="mb-4 text-[.82em] text-text-soft">
        <NextLink href="/paraopeba" className="hover:text-primary">
          Paraopeba
        </NextLink>{" "}
        · <span className="text-text">Íntegra dos processos</span>
      </nav>

      <h1 className="font-display text-[clamp(1.7em,4vw,2.4em)] leading-tight font-bold tracking-tight">
        Íntegra dos processos de Brumadinho
      </h1>
      <p className="mt-2 max-w-2xl text-[1.02em] text-text-soft">
        Os processos judiciais da reparação do rompimento da Barragem I, juntando as duas listas que
        o Projeto Brumadinho UFMG publica: a página &ldquo;Íntegra dos Processos&rdquo; e a
        Plataforma Brumadinho UFMG, que não trazem os mesmos processos. Cada arquivo leva ao PDF
        original na UFMG; o portal só cataloga, confere toda semana o que mudou e consulta a
        movimentação ao vivo no CNJ.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="font-tabular text-3xl font-bold">{formatNumberBR(cob.processos)}</p>
          <p className="text-sm text-text-soft">
            processos —{" "}
            {Object.entries(cob.por_grupo)
              .map(([g, n]) => `${n} ${ROTULO_GRUPO[g as keyof typeof ROTULO_GRUPO].toLowerCase()}`)
              .join(", ")}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="font-tabular text-3xl font-bold">{formatNumberBR(cob.arquivos)}</p>
          <p className="text-sm text-text-soft">
            arquivos PDF na fonte{cob.bytes ? `, ${formatarBytes(cob.bytes)} ao todo` : ""}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="font-tabular text-3xl font-bold">{formatNumberBR(cob.suspensos)}</p>
          <p className="text-sm text-text-soft">com exibição suspensa pela própria UFMG</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface-2 p-5 text-sm text-text-soft">
        <p>
          <strong className="text-text">Suspensos:</strong> os {cob.suspensos} processos principais
          estão com &ldquo;exibição suspensa temporariamente&rdquo; na página &ldquo;Íntegra dos
          Processos&rdquo; da UFMG. O portal mostra que eles existem e consulta a movimentação no
          CNJ, mas não busca, não conta e não guarda os autos deles, nem pela Plataforma.
        </p>
        <p className="mt-2">
          <strong className="text-text">Privacidade:</strong> quando o título de um processo traz o
          nome de uma pessoa (uma execução individual), o nome é omitido aqui.
        </p>
      </div>

      <div className="mt-8">
        <TabelaProcessos processos={c.processos} nomeArquivo="processos-brumadinho" />
      </div>

      <section aria-labelledby="fonte" className="mt-10 border-t border-border pt-6 text-sm text-text-soft">
        <h2 id="fonte" className="font-display text-lg font-semibold text-text">
          Fonte e atualização
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {c.fontes.map((f) => (
            <li key={f.tipo}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                {f.nome} ↗
              </a>
              . {f.licenca_nota}
            </li>
          ))}
        </ul>
        <p className="mt-2">Conferido em {dataBR(c.verificado_em)}.</p>
        <p className="mt-2">
          A movimentação vem da API Pública do DataJud (CNJ), consultada na hora do clique e nunca
          gravada (Termo de Uso da API, cláusulas 3.8 e 3.9). Veja também os{" "}
          <NextLink href="/paraopeba/documentos" className="text-primary hover:underline">
            documentos do processo por município
          </NextLink>{" "}
          e a{" "}
          <NextLink href="/paraopeba/pericia" className="text-primary hover:underline">
            perícia da UFMG
          </NextLink>
          .
        </p>
      </section>

      <FooterGlobal />
    </main>
  );
}
