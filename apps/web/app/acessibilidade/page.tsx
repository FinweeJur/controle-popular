import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { metadataEditavel } from "@/lib/edicoes";

/**
 * `/acessibilidade` — declaração de acessibilidade do portal.
 *
 * O QUE É: a página que diz, em linguagem de gente, qual padrão o portal
 * segue, o que já está pronto, o que ainda não está e por onde reclamar
 * quando algo não funciona. Sem ela, quem encontra uma barreira não tem
 * canal e o compromisso fica só na intenção.
 *
 * POR QUE ESTES PADRÕES: WCAG 2.2 nível AA é o piso internacional; eMAG é
 * o modelo do governo brasileiro para sítios públicos; a ABNT NBR 17225 é
 * a norma brasileira de acessibilidade em conteúdo digital. O portal é
 * cívico e publica dado público — seguir o mesmo padrão do Estado que ele
 * fiscaliza é coerência, não enfeite.
 *
 * O QUE NÃO PROMETEMOS: conformidade total. A auditoria automatizada de
 * 09/12/2026 mediu Lighthouse 95/100; as correções estão no repositório e
 * o teste manual com leitor de tela e teclado é contínuo. A lista de
 * limitações abaixo é o que ainda não foi resolvido.
 */

export const metadata: Metadata = metadataEditavel("/acessibilidade", {
  title: "Acessibilidade — Controle Popular",
  description:
    "O padrão de acessibilidade que o portal segue (WCAG 2.2 AA, eMAG e ABNT NBR 17225), os recursos disponíveis, as limitações conhecidas e como reportar uma barreira.",
});

const EMAIL = "contato@controlepopular.com.br";
const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent("Barreira de acessibilidade no portal")}`;

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-2xl font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

function Cabecalho() {
  return (
    <div className="space-y-3">
      <p className="text-xs font-bold uppercase tracking-wider text-primary">
        Compromisso público
      </p>
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Acessibilidade</h1>
      <p className="text-base leading-relaxed text-text-soft">
        Este portal publica dado público para quem mais precisa dele: quem está
        sob estresse, quem usa leitor de tela, quem tem baixa visão, quem navega
        pelo celular com internet lenta. Acessibilidade aqui é parte da
        qualidade da informação, não um recurso extra.
      </p>
    </div>
  );
}

function SecaoPadrao() {
  return (
    <Secao titulo="O padrão que seguimos">
      <ul className="list-disc space-y-1.5 pl-6 text-base leading-relaxed">
        <li>
          <strong>WCAG 2.2, nível AA</strong> — as diretrizes internacionais de
          conteúdo web acessível.
        </li>
        <li>
          <strong>eMAG</strong> — o modelo de acessibilidade do governo
          brasileiro para sítios e serviços públicos.
        </li>
        <li>
          <strong>ABNT NBR 17225</strong> — a norma brasileira de acessibilidade
          em conteúdo e aplicações digitais.
        </li>
      </ul>
      <p className="text-base leading-relaxed text-text-soft">
        A meta é o nível AA. Onde o conteúdo permite, buscamos também o nível AAA
        em contraste e espaçamento de texto.
      </p>
    </Secao>
  );
}

function SecaoRecursos() {
  return (
    <Secao titulo="O que já está disponível">
      <ul className="list-disc space-y-1.5 pl-6 text-base leading-relaxed">
        <li>
          <strong>Tamanho do texto</strong> — controle A−/A+ na barra superior,
          com a escolha guardada no seu navegador.
        </li>
        <li>
          <strong>Temas</strong> — claro, escuro, alto contraste e paletas de
          bioma, respeitando a preferência do sistema.
        </li>
        <li>
          <strong>Paleta segura para daltonismo</strong> — troca o vermelho e o
          verde de alerta por azul e laranja.
        </li>
        <li>
          <strong>Ouvir a página</strong> — leitura em voz alta pelo sintetizador
          do próprio navegador, com pausar e parar.
        </li>
        <li>
          <strong>Libras</strong> — o VLibras do gov.br carrega pelo botão
          “Libras”, só quando você pede.
        </li>
        <li>
          <strong>Navegação por teclado</strong> — atalho “Pular para o
          conteúdo”, foco visível e todos os controles alcançáveis por Tab.
        </li>
      </ul>
    </Secao>
  );
}

function SecaoLimitacoes() {
  return (
    <Secao titulo="Limitações conhecidas">
      <p className="text-base leading-relaxed text-text-soft">
        A auditoria automatizada de 09/12/2026 encontrou e já corrigiu: contraste
        de selos no tema escuro, ordem de títulos no rodapé, marcos duplicados em
        páginas de eixo e nome de link divergente do texto visível. Ainda falta:
      </p>
      <ul className="list-disc space-y-1.5 pl-6 text-base leading-relaxed">
        <li>
          Algumas tabelas muito grandes ainda exigem rolagem horizontal no
          celular.
        </li>
        <li>
          O teste com leitores de tela (NVDA e VoiceOver) é feito por amostragem,
          não nas mais de 600 rotas.
        </li>
        <li>
          Vídeos e áudios publicados por terceiros podem não ter legenda ou
          transcrição.
        </li>
      </ul>
    </Secao>
  );
}

function SecaoContato() {
  return (
    <Secao titulo="Encontrou uma barreira? Fale com a gente">
      <p className="text-base leading-relaxed">
        Se alguma página não funciona com o seu leitor de tela, seu teclado, seu
        zoom ou seu celular, escreva para{" "}
        <a className="text-primary underline underline-offset-2" href={MAILTO}>
          {EMAIL}
        </a>
        . Diga a página, o que você tentou fazer e qual tecnologia assistiva usa
        — isso basta para localizarmos o problema.
      </p>
      <p className="text-base leading-relaxed text-text-soft">
        O prazo de resposta é de até 10 dias úteis. Se a correção não for
        possível, explicamos o motivo e a alternativa.
      </p>
    </Secao>
  );
}

function SecaoManutencao() {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="font-display text-xl font-semibold">
        Como esta declaração é mantida
      </h2>
      <p className="text-base leading-relaxed text-text-soft">
        A cada auditoria, esta página é revisada. A última revisão foi em 09 de
        dezembro de 2026. O código do portal é aberto: as correções de
        acessibilidade ficam registradas no{" "}
        <a
          className="text-primary underline underline-offset-2"
          href="https://github.com/FinweeJur/controle-popular"
        >
          repositório do projeto
        </a>
        .
      </p>
      <p className="text-sm text-text-soft">
        Veja também{" "}
        <Link className="text-primary underline underline-offset-2" href="/termos">
          termos de uso e origem dos dados
        </Link>{" "}
        e{" "}
        <Link className="text-primary underline underline-offset-2" href="/sobre">
          sobre o projeto
        </Link>
        .
      </p>
    </section>
  );
}

export default function AcessibilidadePage() {
  return (
    <main
      id="conteudo-principal"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:py-16"
    >
      <Cabecalho />
      <SecaoPadrao />
      <SecaoRecursos />
      <SecaoLimitacoes />
      <SecaoContato />
      <SecaoManutencao />
    </main>
  );
}
