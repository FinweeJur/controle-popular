/**
 * @file apps/web/app/educacao/componentes/academico/MetodoAcademico.tsx
 * @description Método, revisão e limites do acervo acadêmico na tela.
 *
 * Por que existe: número sem limite declarado vira afirmação absoluta. Aqui
 * ficam as medidas da revisão de 18/12/2026 (CPF, status desalinhado, códigos
 * repetidos, lacunas da fonte) e o glossário para quem não é da área.
 */

import SanfonaTema from "@/app/components/sistema/SanfonaTema";
import type { PanoramaAcademico } from "@/lib/educacao/academico-tipos";
import FonteAcademica from "./FonteAcademica";

const fmt = (n: number) => n.toLocaleString("pt-BR");

const GLOSSARIO: Array<{ termo: string; definicao: string }> = [
  {
    termo: "Pós-graduação Stricto Sensu",
    definicao: "Mestrado e doutorado (acadêmico ou profissional) avaliados pela CAPES.",
  },
  {
    termo: "Programa (PPG)",
    definicao: "Curso ou programa de pós-graduação reconhecido pela CAPES/Sucupira.",
  },
  {
    termo: "Conceito CAPES",
    definicao: "Nota de 3 a 7 (ou A, em rede de mestrado profissional) atribuída ao programa.",
  },
  {
    termo: "Extensão universitária",
    definicao: "Projeto que leva conhecimento da universidade à comunidade, fora da sala de aula.",
  },
  {
    termo: "Grupo de estudo ou pesquisa",
    definicao: "Coletivo de estudantes e pesquisadores organizado em torno de um tema.",
  },
  {
    termo: "Liga acadêmica",
    definicao: "Grupo de estudantes que complementa a formação com atividades práticas e científicas.",
  },
  {
    termo: "América Latina (24 países)",
    definicao: "Inclui Brasil e países cobertos pelos conectores latino-americanos do acervo.",
  },
  {
    termo: "Origem do e-mail",
    definicao: "Diz se o contato veio da CAPES, da instituição ou do site oficial.",
  },
];

function itensDeLimite(panorama: PanoramaAcademico): Array<{ titulo: string; texto: string }> {
  const q = panorama.qualidade;
  const c = panorama.cobertura;
  return [
    {
      titulo: "CPF",
      texto: `${fmt(q.cpfAcertos)} CPFs de pessoa real foram encontrados na varredura mod-11 em todos os campos. Os códigos CAPES de 11 dígitos têm sufixo (ex.: 11001011075P1) e são código de programa, não documento de pessoa.`,
    },
    {
      titulo: "Status desalinhado",
      texto: `${fmt(q.statusNaoInformado)} linhas de extensão vieram com texto no lugar da situação; viraram "Não informado na fonte".`,
    },
    {
      titulo: "Códigos repetidos",
      texto: `${fmt(q.codigosExternosRepetidos)} códigos externos aparecem em ${fmt(q.linhasEmCodigosRepetidos)} linhas de categorias diferentes — são códigos de recurso CKAN, não duplicatas; nenhuma linha foi excluída.`,
    },
    {
      titulo: "Títulos repetidos",
      texto: `${fmt(q.titulosInstituicaoRepetidos)} combinações de título e instituição se repetem em ${fmt(q.linhasEmTitulosRepetidos)} linhas, com responsáveis ou códigos diferentes; o portal mantém as duas.`,
    },
    {
      titulo: "Contato",
      texto: `${fmt(q.emailsValidos)} registros têm e-mail com formato válido. O e-mail e o telefone são os publicados pela fonte oficial; a origem vem ao lado.`,
    },
    {
      titulo: "Lacunas da fonte",
      texto: `${fmt(c.semResponsavel)} registros sem responsável e ${fmt(c.semUniversidade)} sem universidade no CSV original.`,
    },
  ];
}

export default function MetodoAcademico({ panorama }: { panorama: PanoramaAcademico }) {
  const limites = itensDeLimite(panorama);

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold text-text sm:text-xl">
        Método, revisão e limites do dado
      </h2>
      <p className="max-w-[72ch] text-sm leading-relaxed text-text-soft">
        Os arquivos foram revisados antes de entrar no portal. Nenhuma linha foi apagada: as{" "}
        {fmt(panorama.totalExpansao)} linhas do CSV mestre e os {fmt(panorama.capes.total)}{" "}
        programas da CAPES estão aqui. Onde a fonte veio desalinhada, o registro diz isso em vez
        de inventar valor.
      </p>

      <ul className="grid gap-2 text-sm text-text-soft sm:grid-cols-2">
        {limites.map((item) => (
          <li key={item.titulo}>
            <strong className="text-text">{item.titulo}:</strong> {item.texto}
          </li>
        ))}
      </ul>

      <SanfonaTema titulo="Glossário do acervo acadêmico">
        <dl className="grid gap-3 text-sm text-text-soft sm:grid-cols-2">
          {GLOSSARIO.map((item) => (
            <div key={item.termo}>
              <dt className="font-semibold text-text">{item.termo}</dt>
              <dd>{item.definicao}</dd>
            </div>
          ))}
        </dl>
      </SanfonaTema>

      <FonteAcademica />
    </section>
  );
}
