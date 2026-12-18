import type { Metadata } from "next";
import Link from "next/link";
import FooterGlobal from "@/app/components/FooterGlobal";
import type { CatalogoFotos, CatalogoGaleriasAtis } from "@/lib/fotos-da-luta/tipos";
import { selecionarImagensHero } from "@/lib/fotos-da-luta/ordem";
import catalogo from "../../public/data/fotos-da-luta/catalogo.json";
import galeriasAtisJson from "../../public/data/fotos-da-luta/galerias-atis.json";
import FotosDaLutaClient from "./FotosDaLutaClient";

/**
 * `/fotos-da-luta` - acervo fotografico "Fotos da Luta dos Atingidos por
 * Barragens".
 *
 * Exibe os albuns de manifestacoes, atos, marchas, jornadas e romarias de MAB,
 * Aedas, Adai, Instituto Guaicuy e Nacab em visao de lista ou de bloco (como
 * no Flickr), com carrossel/lightbox, filtros e busca. Cada foto mostra o
 * credito de quem fotografou e o link para a publicacao original no Flickr;
 * imagem sem credito nao entra no acervo.
 *
 * Estatica: os metadados leves vem do JSON versionado no build e o catalogo
 * completo de fotos e carregado sob demanda no cliente (`/data/fotos-da-luta/
 * catalogo.json`), sem depender de banco em runtime.
 */

const dados = catalogo as unknown as CatalogoFotos;
const dadosGalerias = galeriasAtisJson as unknown as CatalogoGaleriasAtis;
const albunsAtis = dadosGalerias.galerias.filter((g) => g.tipo === "album");
const totalAlbunsSite = dados.albuns.length + albunsAtis.length;
const totalFotosAlbunsSite =
  dados.meta.totalFotos + albunsAtis.reduce((total, g) => total + g.total, 0);
const totalPublicacoes = dadosGalerias.galerias.length - albunsAtis.length;
const heroImagens = selecionarImagensHero(dados.fotos);
const idsComPreview = new Set(
  dados.fotos.map((linha) => dados.albuns[linha[0]]?.id).filter((id): id is string => Boolean(id)),
);
const albunsSemPreview = dados.albuns.filter((a) => !idsComPreview.has(a.id)).map((a) => a.id);

export const metadata: Metadata = {
  title: "Fotos da Luta dos Atingidos por Barragens",
  description:
    "Acervo de fotos de manifestações, atos, marchas, jornadas e romarias dos atingidos por barragens em Minas Gerais: 55 álbuns (51 de MAB, Aedas, Adai, Instituto Guaicuy e Nacab + 4 álbuns das ATIs) e 4.179 fotos, mais 47 publicações com fotos em seção separada e linha do tempo com uma foto de cada álbum, com crédito e link original.",
  alternates: { canonical: "/fotos-da-luta" },
  keywords: [
    "fotos da luta",
    "atingidos por barragens",
    "Brumadinho",
    "Mariana",
    "Paraopeba",
    "Rio Doce",
    "MAB",
    "acervo fotográfico",
    "manifestações",
  ],
  openGraph: {
    title: "Fotos da Luta dos Atingidos por Barragens — Controle Popular",
    description:
      "55 álbuns (4.179 fotos) e 47 publicações com fotos de atos, marchas, jornadas e romarias contra as barragens e a mineração em Minas Gerais, com crédito e link original em cada imagem.",
    url: "https://www.controlepopular.com.br/fotos-da-luta",
    type: "website",
  },
};

export default function FotosDaLutaPage() {
  return (
    <main
      id="conteudo-principal"
      tabIndex={-1}
      className="mx-auto w-full min-w-0 max-w-7xl space-y-12 overflow-x-clip px-4 py-10 sm:px-6 sm:py-14"
    >
      <nav aria-label="Navegação estrutural" className="text-sm text-text-soft">
        <Link href="/" className="hover:text-primary">
          Início
        </Link>{" "}
        › <span className="font-medium text-text">Fotos da Luta</span>
      </nav>

      <FotosDaLutaClient
        meta={dados.meta}
        albuns={dados.albuns}
        creditos={dados.creditos}
        albunsSemPreview={albunsSemPreview}
        catalogoUrl="/data/fotos-da-luta/catalogo.json"
        heroImages={heroImagens}
        galeriasAtis={dadosGalerias.galerias}
        avisosGalerias={dadosGalerias.avisos}
      />

      <section
        aria-labelledby="titulo-sobre-acervo"
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7"
      >
        <h2 id="titulo-sobre-acervo" className="font-display text-2xl font-semibold text-text">
          Sobre o acervo, créditos e uso
        </h2>
        <div className="grid gap-4 text-sm leading-relaxed text-text-soft md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-text">O que é esta página</h3>
            <p>
              É uma vitrine pública de consulta e exibição das fotos da luta dos atingidos por
              barragens em Minas Gerais. O acervo reúne {totalAlbunsSite} álbuns de{" "}
              {totalFotosAlbunsSite.toLocaleString("pt-BR")} imagens publicadas nos perfis oficiais
              do MAB, Aedas, Adai, Instituto Guaicuy e Nacab no Flickr ({dados.meta.totalAlbuns}{" "}
              álbuns, {dados.meta.totalFotos.toLocaleString("pt-BR")} fotos) e na Biblioteca FOTOS
              da Aedas ({albunsAtis.length} álbuns,{" "}
              {(totalFotosAlbunsSite - dados.meta.totalFotos).toLocaleString("pt-BR")} fotos),
              organizadas em visão de bloco, de lista ou de lista compacta com metadados (fotógrafx,
              data, local e tags), com busca, filtros e carrossel. Em seção separada ficam as{" "}
              {totalPublicacoes} publicações (matérias e notas com fotos e crédito) dos sites
              oficiais das ATIs. A linha do tempo mostra uma foto de cada álbum, em ordem
              cronológica, com data, local e botão para o álbum original.
            </p>
            <p>
              As pré-visualizações são carregadas diretamente do Flickr. Ao clicar em uma foto, o
              botão &ldquo;Publicação original no Flickr&rdquo; leva à página de origem da imagem, e
              o botão &ldquo;Abrir álbum completo&rdquo; leva ao álbum onde ela foi publicada.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-text">
              Crédito obrigatório e uso responsável
            </h3>
            <p>
              <strong className="text-text">Toda foto exibe o crédito</strong> de quem fotografou,
              individual ou coletivo (por exemplo: &ldquo;Foto: Nívea Magno / MAB&rdquo; ou
              &ldquo;Foto: Instituto Guaicuy&rdquo;). Imagens sem crédito identificável não foram
              incluídas no acervo — inclusive galerias de sites das ATIs sem crédito verificável
              ficaram de fora e estão listadas nas observações da seção de galerias. Ao reutilizar
              qualquer imagem, cite o crédito exibido na foto e link para a publicação original.
            </p>
            <p>
              A lista compacta exibe título, link original, data, fotógrafx, local e tags — e pode
              ser copiada em um clique para pesquisas, relatórios e matérias.
            </p>
          </div>
        </div>
        <p className="text-xs text-text-soft">
          Acervo atualizado em {dados.meta.geradoEm}. Se você é fotógrafx ou organização e encontrou
          algum crédito incorreto, fale com a equipe do Controle Popular para correção.
        </p>
      </section>

      <FooterGlobal />
    </main>
  );
}
