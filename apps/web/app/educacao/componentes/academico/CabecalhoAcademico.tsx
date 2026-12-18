/**
 * @file apps/web/app/educacao/componentes/academico/CabecalhoAcademico.tsx
 * @description Cabeçalho do tópico "Pós-Graduação & Pesquisa" do hub /educacao.
 *
 * Entrega, na ordem do padrão de leitura: título, "Em uma frase", o que o
 * leitor vai ver, data de coleta (DataColeta), unidade/território e os cartões
 * de topo com ContadorAnimado. Todo número sai do `panorama.json`.
 */

import { GraduationCap } from "lucide-react";
import CartoesResumo from "@/app/components/CartoesResumo";
import DataColeta from "@/app/components/DataColeta";
import ResumoExpandivel from "@/app/components/ResumoExpandivel";
import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";

const fmt = (n: number) => n.toLocaleString("pt-BR");

function pct(parte: number, total: number): string {
  if (total <= 0) return "0%";
  return `${((parte / total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

function totalDaCategoria(panorama: PanoramaAcademico, chave: string): number {
  return panorama.porCategoria.find((c) => c.chave === chave)?.total ?? 0;
}

export default function CabecalhoAcademico({ panorama }: { panorama: PanoramaAcademico }) {
  const totalCapes = panorama.capes.total;
  const totalExpansao = panorama.totalExpansao;
  const totalRegistros = totalCapes + totalExpansao;
  const comEmail = panorama.capes.comEmail + panorama.cobertura.comEmail;
  const dataRevisao = panorama.geradoEm.split("-").reverse().join("/");

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 shadow-xs sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-teal-500/10 p-2 text-teal-600 dark:text-teal-400">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-text sm:text-2xl">
              Pós-Graduação, Pesquisa e Extensão — Brasil e América Latina
            </h2>
            <p className="text-xs text-text-soft">
              CAPES/Sucupira 2026 + expansão 2024–2026 em {panorama.cobertura.paises} países
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold text-text-soft">
          Revisado em {dataRevisao}
        </span>
      </div>

      <p className="text-base text-text">
        <strong>Em uma frase:</strong> o portal reúne {fmt(totalCapes)} programas de
        pós-graduação da CAPES e {fmt(totalExpansao)} registros de pesquisa, extensão,
        grupos de estudo e ligas acadêmicas no Brasil e em {panorama.cobertura.paises} países.
      </p>

      <ul className="mt-3 grid gap-1 text-sm text-text-soft sm:grid-cols-2" aria-label="O que você vai ver">
        <li>• Programas de pós-graduação com conceito, área, coordenação e contato.</li>
        <li>• Projetos de pesquisa e extensão, grupos de estudo e ligas acadêmicas.</li>
        <li>• Gráficos e cartões medidos do acervo, com data da revisão.</li>
        <li>• Busca paginada no servidor e CSV do recorte filtrado.</li>
      </ul>

      <ResumoExpandivel
        className="mt-2 max-w-4xl text-sm leading-relaxed text-text-soft"
        texto={
          "Cada registro mostra de qual fonte oficial veio. Campo vazio significa que a fonte " +
          "não publicou aquele dado — nunca foi preenchido por suposição. Onde a fonte veio " +
          "desalinhada, o registro declara isso em vez de inventar valor."
        }
      />

      <DataColeta
        coletadoEm={panorama.geradoEm}
        fonte="CAPES/Sucupira, portais CKAN de universidades e institutos federais, MinCiencias, ANID, CONCYTEC, CONICET e CLACSO"
        competencia="programas CAPES 2026 · expansão 2024–2026"
      />

      <div className="mt-5 grid gap-2 rounded-2xl border border-border bg-surface-2 p-4 text-xs text-text-soft sm:grid-cols-2">
        <p>
          <strong className="text-text">Unidade:</strong> programa de pós-graduação (CAPES) ou
          registro de projeto, grupo ou liga (expansão).
        </p>
        <p>
          <strong className="text-text">Território:</strong> Brasil (27 UFs) e América Latina
          ({panorama.cobertura.paises} países). <strong className="text-text">Data de referência:</strong>{" "}
          programas 2026; projetos 2024–2026.
        </p>
        <p>
          <strong className="text-text">Com e-mail publicado:</strong> {fmt(comEmail)} de{" "}
          {fmt(totalRegistros)} registros ({pct(comEmail, totalRegistros)}).
        </p>
        <p>
          <strong className="text-text">Fonte por registro:</strong> cada cartão abaixo traz a
          fonte oficial e o link quando a fonte publica.
        </p>
      </div>

      <div className="mt-6">
        <CartoesResumo
          colunas={4}
          itens={[
            {
              rotulo: "Programas de pós-graduação (CAPES)",
              valor: totalCapes,
              destaque: true,
              detalhe: `${fmt(panorama.capes.instituicoes)} instituições · ${fmt(panorama.capes.municipios)} municípios`,
            },
            {
              rotulo: "Registros na expansão",
              valor: totalExpansao,
              destaque: true,
              detalhe: `${fmt(panorama.cobertura.instituicoes)} instituições · ${panorama.cobertura.paises} países`,
            },
            {
              rotulo: "Projetos de pesquisa",
              valor: totalDaCategoria(panorama, "pesquisa"),
              detalhe: `${pct(totalDaCategoria(panorama, "pesquisa"), totalExpansao)} da expansão`,
            },
            {
              rotulo: "Projetos de extensão",
              valor: totalDaCategoria(panorama, "extensao"),
              detalhe: `${pct(totalDaCategoria(panorama, "extensao"), totalExpansao)} da expansão`,
            },
            {
              rotulo: "Grupos de estudo e pesquisa",
              valor: totalDaCategoria(panorama, "grupos"),
              detalhe: `${pct(totalDaCategoria(panorama, "grupos"), totalExpansao)} da expansão`,
            },
            {
              rotulo: "Ligas acadêmicas",
              valor: totalDaCategoria(panorama, "ligas"),
              detalhe: `${pct(totalDaCategoria(panorama, "ligas"), totalExpansao)} da expansão`,
            },
          ]}
        />
      </div>
    </section>
  );
}
