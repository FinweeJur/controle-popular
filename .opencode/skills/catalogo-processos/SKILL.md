---
name: catalogo-processos
description: Replicar o catálogo aberto de processos (metadado + link oficial, sem PDF republicado) num caso novo do Controle Popular, como Rio Doce, Mariana e futuros. Use para "caso novo de processos", "catálogo de processos", "replicar Brumadinho", "processos do Rio Doce", "nova fonte de processos", ou ao mexer em scripts/processos, apps/web/data/processos/casos.json ou nas páginas /processos.
---

# Catálogo aberto de processos: receita de caso novo

Base: `docs/planos/PLANO-CATALOGO-PROCESSOS.md` (Etapa 7 é o resumo desta skill).
Referência: Brumadinho (duas fontes da UFMG). Lista curada: Rio Doce.
Estado e armadilhas: `scripts/processos/HANDOFF.md`. Ética: `docs/06-fontes/COLETA-ETICA.md`.

## Antes de mexer

1. Trabalhe no worktree da branch do caso. Rode `git fetch` antes de afirmar algo sobre o estado.
2. Python: `& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"`. Nunca o `python` do shell: é o venv do Hermes, e um `pip install` ali quebra o agente.

## Regras que não se negociam

- **Público = metadado + link oficial**: número, rótulo, grupo, páginas, tamanho, contagem de documentos, "visto em" / "mudou em". Nunca resumo, autor, texto ou PDF republicado.
- **DataJud é consulta ao vivo**, pela página. Nada do DataJud é gravado.
- **Suspenso em qualquer fonte vence**: sem arquivo, sem contagem, sem HEAD, sem download. Item que volta a aparecer vira `reexibido` e espera revisão humana.
- **Pessoa física**: rótulo com nome vira "Execução individual (nome omitido)". Liste o número em `omitir_nome`. CPF nunca entra em arquivo público.
- **Área logada de tribunal**: o agente não navega, não loga e não baixa. A captura assistida (extensão Acervo) é ato do humano, e o que ela traz nunca vai ao catálogo público.
- **Sem LLM no cron**: a coleta é Python determinístico.
- **Ética de coleta**: UA `finweejur/github artur colito`, pausa de 2 s por host, `robots.txt` lido antes. Em 403, 429 ou CAPTCHA a coleta para: sem retry, sem trocar UA. Nunca roda na CI.
- **Git**: commit com `-F <arquivo>` (crase no `-m` executa comando). Push só com pedido do dono. Guarda de dado pessoal antes de commitar.

## Passo 1: Fase 0, medir todas as fontes

- Levante **todas** as fontes públicas do caso: portal do projeto, tribunais, DataJud, listas de órgão. Cruze as listas. Na UFMG, os dois sites tinham 47 e 41 processos, com união de 55: uma lista só subconta.
- Abra cada página no navegador antes de afirmar que algo não existe. `curl` vê a casca de uma SPA e conclui ausência à toa.
- Leia os termos de uso e o `robots.txt`. Se o `robots.txt` devolver HTML da SPA, ele não tem regra; registre a decisão no cabeçalho do adaptador.
- Meça: itens, suspensos, PDFs, tamanho (HEAD com o UA e a pausa da casa) e quais números o DataJud indexa (`api_publica_<tribunal>`).
- Registre em `docs/06-fontes/FONTES-<CASO>.md`, com data de medição e lacunas declaradas como lacunas.

## Passo 2: registro em `apps/web/data/processos/casos.json`

Uma entrada por caso: `id`, `nome`, `zona` (prefixo da rota), `fontes[]` (cada uma com `tipo`, `nome`, `url`, `medido_em`, `licenca_nota`), `omitir_nome` e `revisados_reexibidos`.

- Fonte `lista_curada`: `processos[]` com `numero`, `rotulo`, `grupo` (`principais`, `anexos`, `cumprimento` ou `outros`), `tribunal` e `citacao` (de onde saiu, com data).
- A **primeira fonte manda** no rótulo, no grupo e na página. Arquivos de fontes diferentes somam.

## Passo 3: adaptador (só se o tipo de fonte for inédito)

- Crie `scripts/processos/fontes/<tipo>.py` com `coletar(fonte, cliente, com_tamanho, log, **extra) -> (list[Processo], avisos)` e registre em `ADAPTADORES` de `coletar_processos.py`.
- Use sempre `ClienteEducado` (`http_educado.py`). Nunca `requests` ou `urllib` direto.
- Prefira a API JSON que a própria página usa (aba Rede do navegador) a raspar HTML. Ex.: `GET /api/docs/process`. Contagem de documentos pela faceta do Solr com `rows=0`, que não traz conteúdo.
- Valide o CNJ com `cnj.valido` (módulo 97) e descarte com aviso o que falhar.

## Passo 4: testes e idempotência

- Fixture real em `scripts/processos/tests/fixtures/`, com nome de pessoa física trocado por "FULANA DE TAL DA SILVA".
- Testes obrigatórios: o parser acha o total esperado; suspenso nunca é baixado; nome é omitido; a mesclagem respeita "suspenso vence"; DV inválido é descartado.
- Comandos, da raiz do repo:

```
$py = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
& $py -I -m pytest scripts/processos/tests -q -p no:cacheprovider
& $py -u scripts/processos/coletar_processos.py --caso <id> --simular --sem-tamanho
& $py -u scripts/processos/coletar_processos.py --caso <id> --simular
```

- Prova de idempotência: a segunda rodada de `--simular` tem de dar **0 eventos**. Se não der, há erro de chave ou de URL.
- Guardas limpas: `scripts/checar-dado-pessoal-em-dado.py` e `apps/web/lib/sem-cpf-no-repo.test.ts`.

## Passo 5: página pública

- `apps/web/app/<zona>/processos/page.tsx`, usando `TabelaProcessos` (`app/components/processos/`) e o carregamento de `apps/web/lib/processos/catalogo.ts`. Mostre o crédito da fonte e a data em que foi visto.
- Selo "exibição suspensa pela fonte", link oficial ↗, botão "movimentação ao vivo" (rota `/api/datajud`).
- Registros de subrota (os que `/paraopeba/processos` precisou, em 17/12/2026): `apps/web/lib/navegacao/mapa.ts` (lista `rotas` da frente), `lib/sitemap/rotas-descobertas.ts`, `lib/busca/paginas-portal.ts`, `lib/assistente/catalogo.ts` (Seu Nonô), o menu do `layout.tsx` da zona e os links do hub da zona. Para achar outros: `grep -rn "<rota irmã>" apps/web/lib apps/web/app`.
- Allowlist do espelho público: `apps/web/data/processos/*.json` em `docs/planos/PLANO-ESPELHO-PUBLICO-V1.md`.
- Exemplos prontos: `app/paraopeba/processos/page.tsx` (página nova, duas fontes) e `app/riodoce/processos/page.tsx` (tabela dentro de seção com `h2`: passe `nivelTitulo="h3"`). A consulta ao vivo da rota `/api/datajud` cobre TJMG, TRF1, TRF2 e TRF6 (`tribunal=` na lista fechada de `lib/judiciario/tribunais-datajud.ts`); tribunal novo entra nessa lista, nunca como texto livre na URL.

- **Régua de qualidade** (`docs/04-arquitetura/QUALIDADES-DA-INFORMACAO.md`, `PADRAO-PAGINA-WIKI.md`, regra dura 5.22): `ExplicadorDaPagina` (frase, o que você vai ver, glossário de `lib/processos/textos.ts`), `CartoesResumo` com número tirado de `cobertura`/`facetas` (nunca digitado), `DataColeta` sob o título, `IndiceWiki` + `SecaoWiki` + `MiniSumarioLateral`, citação ABNT (`dataAbnt`), `LinksRelacionados`, entrada no Seu Nonô (`lib/assistente/catalogo.ts`) e 390 px sem rolagem lateral. Lacuna e ressalva ficam escritas na página, coladas ao número.
- **Número curado envelhece**: vara e tribunal mudam (as varas federais de MG foram do TRF1 para o TRF6). Confira no índice atual antes de rotular.

## Passo 6: projetos que consomem o catálogo (opcional)

- Só se o caso tiver processo vinculado num projeto. Vaire: `processos_vinculados` do caso, escolha do dono. Foz Juris: uso do DataJud é não comercial; decisão do dono antes de ligar.

## Passo 7: verificação e entrega

- `tsc` exige `NODE_OPTIONS=--max-old-space-size=12288`. Depois, eslint nos arquivos tocados e `node scripts/testar-lib.mjs lib/processos/catalogo.test.ts lib/sem-cpf-no-repo.test.ts` (em `apps/web`). Rodar dezenas de suítes juntas dá timeout falso de 30 s nas do assistente; rode-as sozinhas antes de concluir que quebraram.
- Preview em 390 px e no desktop: agrupamento, selo, CSV, link oficial. Na aba Rede, nada gravado.
- Um commit por etapa, com `-F`. Push e merge só com pedido do dono. Atualizar a wiki do vault é tarefa à parte.

## Armadilhas já pagas

- **Duas listas da UFMG** (47 × 41, união 55): usar uma só some com 8 processos.
- **Suspenso em uma fonte, aberto em outra**: a Plataforma expõe milhares de documentos de processos que o Drupal suspendeu. Mesclar sem "suspenso vence" publicaria o que a fonte proibiu.
- **PDF com 404** (Chamada 55): o processo entra sem arquivo. Não derruba a coleta.
- **`robots.txt` que devolve HTML da SPA**: lido como "sem regras", com a decisão escrita no adaptador.
- **Chave pública do DataJud rotaciona**: 401 significa chave trocada. Pegue a atual na documentação do CNJ e atualize a constante. Não tente outra chave.
- **Timeout**: o CNJ leva de 8 a 39 s. Timeout de 10 s dá erro falso; a rota usa 45 s.
- **Índice de busca sem banco** (`npm run indice:busca` sem `DATABASE_URL`) grava índice vazio. Não rode local; regere no build.
- **Nome de pessoa física** em rótulo: omitir pela heurística e também pelo `omitir_nome` do caso.
- **Espaço em disco**: meça com HEAD antes de baixar e aborte abaixo do mínimo (20 GB). O X: é um VHD que mora no C:, então confira os dois.
