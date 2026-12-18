# ESTADO — o portal hoje, o que vem a seguir

> **Tipo:** ESTADO
> **Domínio:** global
> **Última medição:** 2026-12-18
> **Leitura estimada:** media (5-15 min)
> **Relacionados:** [RADAR-HOTSPOTS.md](RADAR-HOTSPOTS.md), [RELATORIOS-AGENTES.md](RELATORIOS-AGENTES.md), [PRODUTO.md](../01-produto/PRODUTO.md), [OPERACAO.md](../05-operacao/OPERACAO.md), [AGENTS.md](/AGENTS.md), [ARQUITETURA.md](../04-arquitetura/ARQUITETURA.md), [HANDOFF-22-09-COLETA-GUARA.md](/docs/historico/entregas/HANDOFF-22-09-COLETA-GUARA.md)
> **Palavras-chave:** estado, fila, bloqueios, divida, decisões, guara, azure, neon, heroku, codescene, tunnel, deploy, tts, shield, postgres, etl, coleta, dominio

## Sumário

- [Propósito](#propósito)
- [No ar agora](#no-ar-agora)
- [Decisões do dev](#decisões-do-dev)
- [Fila viva](#fila-viva)
- [Bloqueios](#bloqueios)
- [Dívida técnica registrada](#dívida-técnica-registrada)
- [Entregas recentes](#entregas-recentes)
- [Rito de trabalho](#rito-de-trabalho)
- [Origem](#origem)

## Propósito

Estado medido do portal. A porta de entrada é o [PRODUTO.md](../01-produto/PRODUTO.md).
Para escolher a próxima tarefa por intenção, use o
[RADAR-HOTSPOTS.md](RADAR-HOTSPOTS.md). O que cada agente entregou está em
[RELATORIOS-AGENTES.md](RELATORIOS-AGENTES.md).
Detalhe e medição antiga ficam em [`historico/`](../historico/).
Aqui vai ponteiro, não cópia. Mudou algo? Atualize aqui no mesmo commit.

## No ar agora

**Publicação no Guara Cloud (medido 17/12/2026).** O Azure foi desligado em
01/12/2026 (créditos encerrados) e o portal voltou para a Guara: o
`.com.br` roda no container `web-img-b1fb5b` (projeto `meu-projeto-f177`,
imagem `ghcr.io/finweejur/controle-popular:latest`), no ar desde 17/12 00:57
UTC depois de ~26 h de 503 por OOM do processo Node (heap 384 MB; corrigido
para 896 MB no `Dockerfile`). Em 17/12 a imagem foi reconstruída (13:59 UTC,
commit `811a7404`) com os fixes do Seu Nonô, acessibilidade e biblioteca; o
pod novo está no ar desde 14:17 UTC (448 MiB, 0 restarts) depois de o Guara
reciclar pods com `evicted_storage`. GLM grátis está em 1º na cascata
(`ZAI_API_KEY`); no teste ele respondeu HTTP 429 (sobrecarga) e o fallback
foi ao DeepSeek.

| Papel | Modo | Estado |
|---|---|---|
| **principal** | `www.controlepopular.com.br` → Guara Cloud (`web-img-b1fb5b`) | ✅ 17/12 — `/api/saude` `ok:true`; CNAME DNS only no Cloudflare |
| servidor 2 | `www.controlepopular.tech` → home-pc via Cloudflare Tunnel | ⛔ home-pc offline há 5 dias; dono vai religar; 530 esperado até lá |
| banco | **Postgres do Guara** `postgres-cb61f5` (SP, rede privada) | ✅ serve o `.com.br` desde 07/12; Heroku RDS segue no build e no `.tech`; Neon sem uso |
| fallback técnico | Worker Cloudflare (OpenNext), sem custom domains | ✅ deployado (`workers.dev`) |
| raízes `.com.br` e `.tech` | redirect 301 no Cloudflare → www | ✅ |
| esteira local (`CP-Rotina-Local`) | ETL local → build → deploy | 🚧 proxy `127.0.0.1:15432` → `postgres-cb61f5` (17/12); rotina ainda precisa de uma execução verde |

**Como publicar (manual, só com ordem do dono):** imagem →
`gh workflow run imagem-guara.yml`; restart do serviço →
`gh workflow run guara-deploy.yml` (`guara services restart -p meu-projeto-f177
-s web-img-b1fb5b`). Push não publica.

**Domínio:** o Guara não aceita apex; as raízes vivem de redirect 301 no
Cloudflare (apex `.com.br` e `.tech` → `www`).

**Status público:** `/status` e a cópia no GitHub Pages (`status-pages/`)
medem Guara, home-pc (`.tech`) e Worker (fallback); o Azure saiu da lista.

**Novos Hubs e Módulos Ativos (29/09):**
- `/internacional`: Hub multilateral (ONU/PNUD, UNESCO, OMS, OMC, commodities e povos originários) com modo trilíngue e 6 Qualidades.
- `/eua`: Transparência dos EUA (SEC EDGAR, barragens NID/USACE, compras USAspending.gov e BIA).
- `/canada`: Mineradoras na TSX operando no Brasil, emissões ECCC NPRI, caso Mount Polley vs Mariana e ouvidoria CORE.
- `/assembleias`: Hub e detalhe das 27 assembleias legislativas estaduais brasileiras.
- `/mineracao/cavas`: Série histórica de cavas de mineração em MG com modelo VLM calibrado no holdout de 88 negativos.
- `/laboratorio`: Caderno NotebookLM cívico offline (citações `[n]`, resumos) e widgets de Generative UI.
- Assistente Seu Nonô: escada determinística para 100 páginas, tolerância a digitação, grafo de conhecimento e leitura por voz (TTS).
- Infraestrutura Cívica: Vigia ETL de 397 bases, motor de fact-checking e espelho do código no GitLab e Hugging Face.

**Banco — o `.com.br` usa o Postgres do Guara desde 07/12 (medido 17/12).**
A história em quatro etapas, para ninguém decidir com número velho:

1. **Neon** até 06/10 — a conta continua lá em 94% (470/500 MB) **sem uso**;
   sobra decidir o desligamento, que é do dono.
2. **Postgres do Guara** (`cp-postgres-597bd0`, Postgres 17) de 06/10 a 08/10.
3. **Heroku Postgres** desde 08/10 — app `controle-popular`, add-on
   `postgresql-rectangular-44619`, plano `essential-0`. O secret
   `DATABASE_URL` foi atualizado em 08/10 15:16 UTC, e o host gravado em
   `apps/web/.env.local` é **idêntico** ao do app Heroku (mesmo banco).
   Segue no build da imagem e no `.tech`.
4. **Postgres do Guara `postgres-cb61f5` (SP)** desde 07/12 — serve o
   `.com.br` pela rede privada; a esteira local chega nele pelo proxy
   `127.0.0.1:15432` (`scripts/start-proxy.ps1`). O Guara voltou a rodar
   depois do desligamento do Azure em 01/12 (créditos encerrados).

**Coleta 18/10 (Heroku) — licenciamento completo:** `ambiental_licenciamento`
=**19.713 linhas em 831 municípios** (rodada completa, commit `95007a2c`).
A coleta de 22/09 abaixo parou no município 145 — era essa a causa do bug
"zero licença" na maioria das cidades. Medido direto no Heroku em 18/10:
`cnpj_raiz` preenchido em 14.831 linhas (75,2%), 10.941 raízes.

**Coleta 22/09 (Guara) — fechada 22/09 21:30:** `copam_reunioes`=479,
`convenios_federais`=167, `contratos`=11.471, `licitacoes`=4.869,
`ambiental_licenciamento`=8.612, `atos_oficiais`=10.344. Contagem e
retomada em [HANDOFF-22-09-COLETA-GUARA.md](/docs/historico/entregas/HANDOFF-22-09-COLETA-GUARA.md).

**Alerta:** página que lê do banco no build congela HTML sem a variável de
build. Restart não resolve; resolve `guara deploy` de imagem nova.
Medido em 19/09 (deploys `de291a9b` e `5a4a08cc`). `/betim/emendas` com
"Em breve" é o mesmo efeito: `configured=false` no build antigo.

## Decisões do dev

Decisões de 22/08, numa sessão única. **Não reabrir sem remensurar.**

| # | Decisão | Estado |
|---|---|---|
| 1 | Diário oficial: nomeação e exoneração publicadas; CPF de pessoa física continua cortado | ✅ coleta completa (16.601 atos) |
| 2 | Cérebro do chatbot: Maritaca/Sabiá (BR), com DeepSeek como alternativa | na Fase 5 do chatbot |
| 3 | Acervo do chatbot: tudo que o determinístico não cobre | parte do plano |
| 4 | Ressalva de IA sempre visível, com citação da fonte | ✅ implementado |
| 5 | Terras e Paraopeba com cabeçalho enxuto | ✅ entregue |
| 6 | DataJud fica em consulta ao vivo, sem coleta | decisão mantida |
| 7 | Espelho dos 467 PDFs da AJRI é público, destino R2 | fase 2, bloqueada por cookie |
| 8 | Home com linha de orientação sobre a grade das cidades | ✅ entregue (22/08) |
| 9 | GitHub Pages fora da fila | ✅ decisão mantida |
| 10 | Diário de Itinga: `www.itinga.mg.gov.br/diario` | ✅ corrigido |
| 11 | Protocolo da LAI do INCRA: o dev cuida | ⚠️ respondido; resposta insatisfatória (17/12); prazo venceu em 28/08 — falta anotar o protocolo no Fala.BR e avaliar recurso (art. 15) |
| 12 | ETL antigo da FGV continua vivo e alinhado | ✅ decisão mantida |
| 13 | Espelho do código fora do GitHub | ✅ GitLab no lugar do Gitee (29/09) |
| 14 | Backfill do diário oficial desde jan/2020 | ✅ concluído (30/08) |
| 15 | Estrutura investigativa do diário: 7 eixos | registrado, sem implementação |
| 16 | **Checkout canônico só em `X:\DevCoder\controle-popular`** | ✅ executado 18/10: clone de `C:\Users\teste` removido (bundle em `_backup-git`); 9 worktrees arquivadas em `origin/archive/2026-10-18/*`; regra em [CHECKOUT-CANONICO.md](../03-desenvolvimento/CHECKOUT-CANONICO.md) |

## Fila viva

Organizada por custo e benefício. Esforço pequeno primeiro.

### Bloco A — fazer agora

| # | Tarefa | Estado | Nota |
|---|---|---|---|
| A1 | **Troca de casas dos domínios** | ✅ | `www.controlepopular.com.br` no Guara (`web-img-b1fb5b`, desde 17/12) e `www.controlepopular.tech` no home-pc via Cloudflare Tunnel; raízes com redirect 301 no Cloudflare. O Azure foi desligado em 01/12 |
| A2 | **Redeploy do Guara (`guara deploy`) para o `.tech` voltar** | ✅ | resolvido 17/12: serviço `web-img-b1fb5b` running/healthy com imagem nova; a cota do Starter já não bloqueia. Deploy continua manual, só com ordem do dono |
| A3 | **Ligar o banco em runtime no Guara** | ✅ | `.com.br` usa o Postgres do Guara `postgres-cb61f5` (SP) desde 07/12; o Heroku RDS segue no build da imagem e no `.tech`. O Azure foi desligado em 01/12 |
| A4 | **Fase 4: migrar app Neon → banco novo** | ✅ | migração feita (Heroku desde 08/10); sobra **desligar a conta Neon** — ação do dono, fora do terminal |
| A5 | **SEO Fases 1–3 (canonical, sitemap, robots) + Fases 4–5** | ✅ | código em `main` desde 04/10 e no ar na imagem de 17/12; revalidar canonical/sitemap/robots no `.com.br` antes de fechar. Baseline em [auditoria-seo-2026-10-04](../relatorios-automacao/auditoria-seo-2026-10-04.md) |
| A6 | **Bot Telegram com 14 links quebrados** | ✅ | mapeados e corrigidos em `b9a84e7f` (05/10); no ar na imagem de 17/12 — revalidar os 14 links. ⚠️ a nota antiga citava `scripts/escuta-telegram-correcao.mts` "no disco sem track"; **medido 09/10: o arquivo não existe** em nenhum checkout |
| A7 | **Piso da rotina local em 1000 abortava toda rodada boa** | ✅ | `PISO_PAGINAS` 1000 → 300 (`df61439a`); medido 05/10: saudável = 621 rotas prerenderizadas (12 cidades ativas), sem banco = 21, regime antigo = 1.471 |
| A8 | **Ligar a integração de PR do CodeScene** | ⛔ | os arquivos estão no repo (`.codescene/custom-quality-gates.json`, `0d862fdb`), mas o portão só passa a valer quando o dono ligar "automated pull request integration" em **codescene.io → projeto 85760**. Nem CLI nem MCP abrem essa chave |

**Nota A3:** scan `guara services vulnerabilities` (19/09) achou 3 CRITICAL,
28 HIGH, 22 MEDIUM. Os críticos: `next` 16.2.12 (fix em 16.3.x) e `tar`
6.2.1 (fix em 7.5.x). `npm audit fix` aplicado; sobem os transitivos.
`guara security findings` está com bug no CLI — use `services vulnerabilities`.

**Nota A4 — o banco mudou de casa em 08/10 e ainda não foi re-caracterizado.**

| Fato | Valor | Quando medido |
|---|---|---|
| Banco do `.com.br` | Postgres do Guara `postgres-cb61f5` (SP, rede privada) | 17/12/2026 |
| Banco do `.tech` e do build da imagem | Heroku Postgres, add-on `postgresql-rectangular-44619` | 09/10/2026, via API do Heroku |
| Plano Heroku | `heroku-postgresql:essential-0` | 09/10/2026 |
| Host e nome do banco | idênticos aos de `apps/web/.env.local` — mesmo banco Heroku | 09/10/2026 |
| `DATABASE_URL` no GitHub | atualizado em 08/10/2026 15:16 UTC | `gh secret list` |
| pgvector / PostGIS | ⚠️ **não medido no Heroku**. O "catálogo sem pgvector" era do **Guara** (medido 30/09) e não vale mais como resposta | pendente |

O RAG do assistente roda em memória (397 pedaços) e **não depende de
pgvector** — ver [PLANO-RAG-COMPLETO.md](/docs/historico/planos/PLANO-RAG-COMPLETO.md).
O que sobra da Fase 4 é **desligar a conta Neon** (ação do dono).

⚠️ **`scripts/rotina-local.mts` só aceita banco local ou RDS com
`PERMITIR_BANCO_REMOTO=1`**: a esteira local usa o proxy
`127.0.0.1:15432` → Postgres do Guara `postgres-cb61f5`; Neon continua
recusada mesmo com a variável ligada. Mudar a guarda de novo exige decisão
explícita do dono.

### Bloco B — destravadas, aguardando ordem

| # | Tarefa | Estado | Nota |
|---|---|---|---|
| B1 | Voz própria do TTS: CosyVoice 3 (Alibaba, Apache 2.0) no servidor | ⛔ | protótipo barato hoje: Edge TTS; spike: Piper/Vozz no browser |
| B2 | Cidades novas do `CIDADES_DO_BUILD`: revisar testes do assistente junto | ✅ | feitos no 19/09; repetir o ritto a cada adição |
| B3 | Confirmar deploy pós `-b` renderizou as páginas com dado | 🚧 | depende de A1 |
| B4 | Globo 3D: rastreamento de cavas de mineração (detectar atividade sem cadastro ANM) | 🚧 | Fases 0, 1, 3 e 5 publicadas em 29/09: duas camadas no globo, página `/mineracao/cavas`, deep-link `?camada=` e contexto no chatbot. Gate v7 PASSOU (11/10, primeiro com os 31 flips na pasta certa); v6 (05/10, recortes 2 m) passou mas não superou o v5 — seguir no 8 m, ver **Nota B4**. Sentinel ainda ⛔ (ver FONTES.md); Fases 2 e 4 na fila: [PLANO-GLOBO-CAVAS-MINERACAO.md](/docs/historico/planos/PLANO-GLOBO-CAVAS-MINERACAO.md) |
| B5 | Expansão PNCP: coleta da fila (89 cidades) e delegação das 30 grandes ao Gemini | 🚧 | medido 25/09 11:26 — 47 completas; ver [HANDOFF-24-09](../HANDOFF-24-09-FECHAMENTO-PNCP.md) |
| B6 | Remuneração de servidores + QSA de empresas (novas APIs, 1–2 semanas) | ⛔ | aguarda ordem; fontes no [PLANO-FILA arquivado §8](/docs/historico/planos/PLANO-FILA-PROXIMA-SESSAO.md) |
| B7 | **Turbopack no build (decisão do dono 05/10: manter se melhor)** | ✅ | Home PC ✅ medido 05/10: 338s vs 369–398s webpack, pico 3.886 MB vs 5.392 MB, `.next` 754 MB vs 1.501 MB, 621 rotas iguais, Drizzle 73 KB gzip vs 60 KB, server 32,0 vs 32,2 MB gzip, type-check roda no turbo (Next 16.3.5). Guara-proxy ✅ verde: imagem podman `cp-turbo-test` (Linux/standalone, 1,12 GB, build frio ~46 min) construída e servidor servindo páginas reais (delta 543 vs 621 rotas = ausência de `DATABASE_URL` no container, não do bundler). **Adotado:** `apps/web/package.json` `build` → `--turbopack`. Deploy real na próxima janela de cota (~08/10); `cf:build` herda a flag — fumaça antes de usar o fallback Cloudflare. Azure pulado (ordem do dono 05/10). Worktree `med-turbo` guarda as medições — não apagar |
| B8 | **Expansão ambiental para 853 cidades** | 🚧 | **licenciamento ✅** (18/10): `listarMunicipiosComLicenciamento` virou LEFT JOIN a partir de `ref_municipios_mg` com corte `like '31%'` — busca lista os 853, os **22 sem dado** aparecem "sem registro na fonte" sem link; cartões contam os **831 com dado** (medido no Heroku em 18/10: 19.713 licenças, rodada completa `95007a2c` — antes 145 cidades/8.612, coleta de 22/09 interrompida no município 145); `generateStaticParams` filtra `total > 0`. **link do buscador ✅** (não era bug: o `Link` de `@/lib/ambiental/link` prefixa `/ambiental` sozinho — documentado). **CAR 🚧**: texto de amostra (56 imóveis/45 cidades) na tela; cobertura municipal completa exige coleta da base de 1,16 mi em ETL + agregado server-side (§5.1). **outorga IGAM ⏳**: grade não expõe Município; UI diz "não exposto pela fonte"; rotas possíveis (export xlsx com CSRF, detalhe por portaria) não implementadas |
| B9 | **Plataforma Rio Doce — hub `/riodoce` (modelo do Projeto Brumadinho)** | 🚧 | Plano de 12/10: [PLANO-PLATAFORMA-RIO-DOCE.md](/docs/historico/planos/PLANO-PLATAFORMA-RIO-DOCE.md). Decisões do dono (12/10): zona nova `/riodoce` e Fase 1 = busca + processos. **Fase 0 concluída em 12/10** ([FONTES-RIO-DOCE.md](../06-fontes/FONTES-RIO-DOCE.md)): 8 processos CNJ confirmados no DataJud (TTAC/STF fora do índice público), 38 camadas SEMAD medidas (mancha do Fundão **1.243 feições**, 132,7 MB), ArcGIS REST da Renova com 87 tables públicas, CKAN MG sem dataset novo de Repactuação. **Esqueleto `/riodoce` no ar no mesmo dia** (hub + `/riodoce/processos` com lacuna declarada). Próximo: Fase 1b — lista dos 8 CNJ na tela + consulta ao vivo via `/api/datajud` |
| B10 | **CNDH: PDFs específicos dos relatórios (2023 bacias Doce/Paraopeba e 2024 semiário)** | ⛔ | O `linkOficial` de cada entrada aponta para a página de relatórios do MDH (`gov.br/mdh/.../cndh/relatorios`); o PDF específico não foi achado publicamente — provável publicação interna ou bloqueio do defeso eleitoral. Ação: buscar o PDF direto **após o defeso** e atualizar `apps/web/data/relatorios-direitos-humanos.json`. Registrado em 15/10/2026 no [PLANO-CI-RAG-INGESTAO-UNIDADES.md, Pendencias](/docs/historico/entregas/PLANO-CI-RAG-INGESTAO-UNIDADES.md#pendencias-registradas) (linhas do commit `6c0d1efc` já corrigiram a página; falta o PDF) |
| B11 | **Autarquias federais — INCRA e ANM (atos, relatórios, documentos, produtos, atividades)** | ⛔ | Plano medido em 11/11/2026 e escrito em 16/11: [PLANO-AUTARQUIAS-INCRA-ANM.md](/docs/planos/PLANO-AUTARQUIAS-INCRA-ANM.md). **ANM ✅ fácil** — `dadosabertos.anm.gov.br` é servidor de arquivos (14 pastas, 29 arquivos medidos, sem API e sem chave); SIGMINE, SIGBM e CFEM já estão no ar. **INCRA ⛔ duro** — `painel`, `acervofundiario` e `sigef` não responderam (DNS/timeout), `sncr.serpro.gov.br` deu 403 e a página das Superintendências Regionais devolve "Em breve". **Banco ✅ medido 16/11**: 537 MB de 1 GB (487 MB livres) — SCM + CFEM autuação cabem. Decididos em 16/11: nome de titular PF aparece sem CPF, Power BI só por via lícita (resto LAI) e relatório com link + cópia em R2. Abertos: rota `/autarquias`, escopo do DOU e autorização dos 2 LAIs do INCRA. Custo: zero |

**Nota B4 — geração de imagem vai para a VM; a rede local é o teto (04/10).**
O lote v6 (recortes 2 m) roda no `home-pc`, mas é **limitado pela rede**, não
pela máquina. Medido em 04/10: o gerador usa **35% de 1 núcleo** (de 16), a
GPU fica em **0%** e o **link entrega ~8 Mbps** (2 medições). CPU/GPU/RAM
ociosas **não** aceleram — paralelizar dividiria o mesmo cano e arriscaria OOM
(RAM livre 1,2 GB, consumida por apps e outras sessões). Decisão: a **geração
pesada de rede migra para a VM** (sessão do Azure); aqui fica a **GPU**
(treino/gate). Ganho local restante seria cache da cena (18,7 recortes/cena
reusam a mesma imagem). Estado 05/10: a geração **passou de 95%** e o **treino
v6 iniciou** (GPU 43%, 3.150 MiB). O gate só sai se o PC ficar ligado ~1 h; se
desligar, re-rodar `fecha-v6.ps1` retoma e vai direto ao treino. **Veredito v6
(05/10): PASSOU, mas o 2 m NÃO superou o v5** — sobreamostragem, holdout 1.043,
limiar 0,33: precisão 0,782 / recall 0,888 / acurácia bal. 0,799, contra
0,811 / 0,886 / 0,823 do v5 (8 m). Decisão: **seguir no 8 m**; não gastar banda
gerando 2 m para o restante.

**Conserto 11/10 — o workflow da VM (`cavas-preparador.yml`, commit `226f1045`):**
ficou em **3 jobs** (ligar → vigiar → desligar), cada um com login próprio,
com desligamento **sempre** (`if: always()`) e com prova de fim no Blob.
Medido antes do conserto: o `az vm run-command` segurava até **53 min** e o
`az` tentava reautenticar com o assertion do OIDC, que vale **5 min**
(`AADSTS700024`) — derrubou **6 runs seguidos** (05→10/10); e o container
`cavas` tinha **0 blobs depois de 7 execuções**: nenhuma coleta terminou, e
o run de 11/10 aparecia verde só por ter iniciado o disparo. O job `vigiar`
agora falha quando nenhum `manifesto-*.json` novo aparece (o preparador só
envia no fim da coleta) e o `desligar` puxa o fim do
`/var/log/preparador-cavas.log` antes de desligar. ⏳ **Validação feita em
12/10 — 3 runs do `cavas-preparador.yml` e nenhum fechou coleta.** Achados:
a VM nunca teve `rasterio` (o preparador morre no 1º candidato negativo),
`shallow.lock` travado no `.git` derruba todo fetch com rc128, e o canal
novo de log por Blob **funcionou** nos dois casos. Os três defeitos
ganharam correção no mesmo dia (rasterio no apt, limpeza de lock, cache
vazio de positivos). Medição completa (runs, ids, horários e a
documentação da Azure) em
[MEDICOES-CAVAS-MINERACAO.md](/docs/historico/planos/MEDICOES-CAVAS-MINERACAO.md).
**Segunda leitura em 13/10 — os runs 6 e 7 de 12/10 também não fecharam:**
ambos morreram em 10–18 s com `dpkg was interrupted` (rc100), o apt morto no
meio do reboot de limpeza deixou o dpkg com pacote pendente; e o `vigiar` lia
o heartbeat **antigo** (`head -n1` na listagem ordenada pelo carimbo do
nome), então o `abortado-rc100` existia no Blob e ninguém leu. Os dois
consertos saíram em 13/10 (`dpkg --configure -a` antes do `apt-get update`;
`tail -n1` + warning imediato quando o heartbeat diz `abortado`). A mesma
medição responde o crédito: **US$ 100 AzureForStudents, de 04/10/2026 a
04/10/2027**, com **R$ 43,37 cobrados entre 04/10 e 13/10** — a VM somou
R$ 12,69 (disco + IP, ≈ R$ 1,27/dia enquanto existir) e o processamento
mediu **zero**; o consumo maior é o portal no Container Apps.
Próxima rodada segue a validação que o dono aprovou em 12/10 (limite=10,
~1 h de VM) — ⏳ **disparar só com o dono**, porque o run liga a VM.

### Bloco C — ação externa do dev

| # | Tarefa | Nota |
|---|---|---|
| C1 | Redirect da raiz no Cloudflare (A2) | ✅ medido 04/10 — 301 no ar |
| C2 | Anotar o número do protocolo da LAI do INCRA em `docs/06-fontes/LAI-PROTOCOLOS.json` | Resposta de 17/12 registrada como insatisfatória; falta o número do Fala.BR e avaliar recurso (art. 15) |
| C3 | Informar `AJRI_COOKIE` (fases 2 e 3 do PDFs da AJRI) | valor expira |
| C4 | ~~Abrir conta no Gitee e espelhar o código~~ | ✅ feito no GitLab (29/09), `OPERACAO.md` § 2 |
| C5 | Aceitar convite do GitBook | espelho de docs |
| C6 | Criar conta New Relic e definir `NEW_RELIC_LICENSE_KEY` no Guara (runtime, **sem** `-b`) | habilita o APM; sem a chave o portal sobe normal e sem rastreio — ver [PLANO-STUDENT-PACK](/docs/historico/planos/PLANO-STUDENT-PACK-2026-10.md) |

### Bloco D — destrava com a Fase 4

- Fase 5 do chatbot (persistência do índice): ⛔ cancelada (decisão do dev,
  30/09) — o Guara não tem pgvector e o Qdrant não cabe no plano. O RAG roda
  em memória (397 pedaços) e basta — ver
  [PLANO-RAG-COMPLETO.md](/docs/historico/planos/PLANO-RAG-COMPLETO.md).
- Coleta nova volta ao Postger (hoje vai para D1 por causa do storage).
- Índice de busca pode voltar a crescer sem estourar o teto da Neon.

**Nota — Camber (GitHub Student Pack): tarefa pesada pública fora daqui (proposta 04/10).**
Camber oferece **200 h CPU, 75 GB e 200 chamadas de LLM/mês**. Candidato:
reprocessar cavas/ETL e classificar base grande em lote. ⚠️ AGENTS §5.8: é
**nuvem de terceiro** — só **dado público**; nunca dado pessoal nem segredo.
**Passo 1 (medir o tempo local antes de migrar):** para o candidato principal
(a geração 2 m do v6), o número já existe — **~5,2 recortes/min** no `home-pc`,
**limitado pela rede (~8 Mbps)**, não pela CPU (0,35 de 16 núcleos). Leitura:
no caso das cavas o gargalo é **banda**, então Camber só ganha se a rede de lá
for maior; CPU sozinha não resolve. Próximo: escolher a tarefa candidata e medir
o tempo local dela.
**Decisão 05/10 (revisada):** plano **Student do Camber** (GitHub Honor Roll):
**40 h CPU, 5 h GPU, 50 GB de Stash e 1 GPU NVIDIA L4 (24 GB VRAM)**. Papel:
**gerar recortes 8 m no CPU (não gasta GPU) _e_ rodar os embeddings/classificação
no GPU (com parcimônia)**. Ordem dos estados: **MG → PA → GO → BA → AM**. O
checkpoint treinado v5 sobe por Stash/Blob. Com 24 GB de VRAM o treino fino cabe
folgado — medir se vale migrar do `home-pc`. Passo 1: lote de 100 (recortes +
embeddings) e medir tempo e banda.

Planos ativos (3): [ambiental e dados](../planos/PLANO-INTEGRADO-AMBIENTAL-E-DADOS.md),
[produto e interface](../planos/PLANO-INTEGRADO-PRODUTO-E-INTERFACE.md) e
[operação e agentes](../planos/PLANO-INTEGRADO-OPERACAO-E-AGENTES.md).
O resto dos planos foi arquivado em [`historico/planos/`](../historico/planos/).

## Bloqueios

| Bloqueio | Quem desbloqueia |
|---|---|
| **⛔ `Home-PC` OFFLINE** (medido 17/12: `.tech` e `backup.controlepopular.com.br` respondem 530; Tailscale `100.91.10.1` não responde) | ligar a máquina; confira antes com `tailscale status` |
| **⛔ Integração de PR do CodeScene não ligada** — os arquivos estão no repo, o painel é que não está ligado | clique do dono em codescene.io → projeto 85760 |
| **🚧 Deploy do Guara é manual** — push não publica; `imagem-guara.yml` e restart de serviço só com ordem do dono | pedido explícito do dono |
| **Checkout principal com dado de outra sessão não commitado** (medido 17/12: 3 JSONs de dado e `.tmp-pdf/` fora dos commits desta sessão; `main` sincronizada) | sessão responsável commitar com pathspec explícito (§ 5.5) |
| **🚧 Maritaca (Sabiazinho-4) sem créditos ativos** (medido 17/12: `you need have active credits to use MariTalk via API`) | dono recarregar os créditos ou seguir com o DeepSeek; a cascata já cai para o DeepSeek |
| **🚧 Secret `GUARA_API_KEY` do GitHub inválido/revogado** (medido 17/12: `guara-deploy.yml` falhou em `Authentication failed`) | dono atualizar o secret no GitHub; o deploy de 17/12 foi feito pela CLI local autenticada |
| ~~Deploy falhando por contexto de build (442 MB > teto 256)~~ | ✅ imagem de 17/12 construída e publicada no Guara; heap do Node em 896 MB |
| Neon em 94% storage | ⏳ app já no Heroku (08/10) — sobra **cancelar a conta Neon**, ação do dono |
| HTML pré-renderizado sem dado no build | deploy novo com env de build (A1) |
| Raiz do domínio com 403 | ✅ redirect 301 medido no ar (04/10) |
| `guara security findings` quebrado | usar `guara services vulnerabilities` |
| PDFs da AJRI parados | `AJRI_COOKIE` (dev) |
| `AI_API_KEY` nunca vai para o repo | fica em `.env.local`, fora do Git |
| `escuta-telegram-correcao.mts` sumiu | ✅ medido 09/10: **o arquivo não existe** — a nota antiga de "no disco sem track" está errada; a correção está no commit `b9a84e7f` |

## Dívida técnica registrada

- **Duas compactações não se unificam** (decisão de 16/08, medida):
  `lib/comunicabr/arquivo.ts` (aninhado, 99 MiB → 2,16 MB) e
  `lib/estatico/compactar.ts` (tabela plana, 7,9 MB → 2,4 MB).
- **`apps/web/public/` pesa 52,3 MB.** Nada acima do aviso de 20 MiB;
  o maior é `sigmine-interesse.geojson.gz` (6,06 MB).
- **Auditoria dos 25.729 links** pendente
  ([CLASSIFICACAO-COMPLETUDE.md](/docs/historico/planos/CLASSIFICACAO-COMPLETUDE.md)).
- **Soft-404: rota inexistente devolve HTTP 200.** Medido 05/10: corpo
  ~106,7 KB, título genérico "Portal Independente de Fiscalização Cidadã".
  Status sozinho NÃO detecta 404; a string "Página não encontrada" aparece
  até em página real (chunk inline). Detector validado: título genérico +
  tamanho, conferido contra páginas reais. 14 dos 43 links do menu do bot
  estavam quebrados (12 hard + 3 soft).
- **Comentários do `apps/web/package.json` sobre Turbopack estavam
  desatualizados** (medido 05/10): Drizzle 626 KiB → 73 KB gzip, e o
  type-check RODA no `next build --turbopack` (Next 16.3.5,
  "Finished TypeScript in 97s"). `build` trocado para `--turbopack`
  (B7). O `cf:build` do OpenNext dispara o mesmo script e **herda a
  flag** — rodar um `cf:build` de fumaça e conferir o bundle do Worker
  contra os 3 MiB antes de depender do fallback Cloudflare.
- **Extensão universitária só cobre a UFVJM.** São 168 projetos em andamento
  no SIEXC; BA, RJ, RS e SP seguem com `PROJETOS_*` vazio. Cada instituição
  usa plataforma própria (PROEX/PEC), sem cadastro nacional único.
- **Cinco verbetes da mística sem país único** ("Internacional": OIT, Acordo
  de Paris, Guerra do Paraguai, criação da Internacional e um discurso de
  1793). Não é lacuna de coleta: o fato não pertence a um país só.
- **Globo: dois nomes do raio sem polígono.** O shapefile do IBGE renomeou
  "Marobá dos Teixeira" para "Maroba dos Teixeiras" e "Porto Coris Praia"
  para "Porto Coris"; falta a tabela de apelidos para religar os polígonos.

## Entregas recentes

**18/12/2026 — Pós-Graduação & Pesquisa: CAPES e expansão acadêmica Brasil/América Latina no hub `/educacao`:**

- **Acervo revisado e integrado:** 4.683 programas de pós-graduação
  CAPES/Sucupira (2026) e 228.192 registros de pesquisa (197.647), extensão
  (20.426), grupos de estudo e pesquisa (8.282) e ligas acadêmicas (1.837),
  em 24 países e 59 fontes. Arquivos compactados em
  `apps/web/data/academico/*.json.gz` (~10 MB no total) por
  `scripts/importar-academico-antigravity.py`.
- **Revisão do dado:** 0 CPFs reais na varredura mod-11 (códigos CAPES com
  sufixo `P` excluídos pela fronteira); 331 status desalinhados de Extensão
  viraram `Não informado na fonte`; 40 códigos externos repetidos em 84 linhas
  de categorias diferentes (não são duplicatas); 38 títulos+instituição
  repetidos em 76 linhas mantidos. Nenhuma linha apagada.
- **Portal:** tópico **Pós-Graduação & Pesquisa** no hub `/educacao`
  (`?topico=pos`) com cartões medidos, gráficos SVG, busca paginada no
  servidor via `/api/academico` e CSV do filtro com BOM UTF-8; ponte em
  `/universidades`; entrada no índice de busca e dicas do menu; textos do hub
  atualizados. Rota dinâmica `route.din.ts` lê os `.json.gz` do disco (fora do
  bundle do cliente, AGENTS §5.1) e o standalone copia `data/academico/**`.
- **Testes:** `lib/educacao/academico.test.ts` (13 testes; CAPES + ligas +
  CSV/BOM + filtros/ordenação). Documento:
  [FONTES-ACADEMICO-BR-LATAM.md](../06-fontes/FONTES-ACADEMICO-BR-LATAM.md).
- **Pendência registrada no pipeline Antigravity:** conectores usam UA de
  navegador e não leem `robots.txt`/termos — alinhar à COLETA-ETICA antes de
  nova coleta. O scanner de dado pessoal foi estendido para `.json.gz` e
  varreu os 5 arquivos novos (614 arquivos no total; nenhum CPF real).

**18/12/2026 — Tema Manguebeat (nono tema) no portal, no globo e no design system:**

- Tema `manguebeat` no seletor (`ThemeSwitcher`, `ConviteTema`, `layout.tsx`
  e comandos do Seu Nonô), com tokens em `globals.css`, contraste medido
  contra a surface (texto 14,84:1; texto-soft 9,33:1; primária 4,98:1; foco
  11,16:1) e variante `data-cvd="on"`.
- Globo Terras 3D e vista 2D ganham a paleta calibrada do tema e a variante
  CVD; `tema.test.mjs` audita contraste nos 9 temas.
- Design system público (`controle-popular-design`) sincronizado: `temas.css`,
  `temas.json`, galeria, README e docs.
- Ícones SVG do pacote não foram usados (rejeitados pelo dono); o seletor usa
  emoji 🦀 e swatches como os demais temas.
- Skill `/temas` no repositório documenta estado, receita e armadilhas.

**17/12/2026 — Seu Nonô: resposta genérica corrigida e chips regenerados (aguarda deploy):**

- Diagnóstico em produção (logs do Guara): a busca gastava 8 s tentando
  vetorizar o acervo inteiro (`indexarAcervo`, 121 lotes) porque
  `acervo-embeddings.json` (`nomic-embed-text`, 5.760 peças) não batia com a
  chave remota (`BAAI/bge-m3`) nem com as 5.771 peças atuais. A geração
  recebia só ~6 s, o DeepSeek estourava e o endpoint devolvia "Não consegui
  gerar o texto agora".
- O índice documental de 44 MB (`trechos.json`, ~21,5 mil trechos) aquecia
  60 s após o 1º pedido, levava o pod de 1,5 GiB a ~1,3 GiB e o container
  reiniciava (OOM, `restarts 1`). Ficou desligado por padrão;
  `CHATBOT_DOCUMENTOS=1` religa onde há folga de memória.
- `rag.ts`: vetores pré-calculados aceitam cobertura parcial (peça nova =
  léxico); nunca vetoriza o acervo dentro do request; a geração recebe prazo
  absoluto e a 1ª resposta não se perde se a re-tentativa de citação falhar.
- `geracao.ts`: cada provedor respeita a fatia que sobrou do prazo; a
  Maritaca sem créditos falha rápido e o DeepSeek ainda tem tempo.
- `PERGUNTAS_HOME` (`lib/seu-nono/perguntas-ia.ts`): 8 chips cobrindo os
  eixos atuais (painel, Rio Doce, Justiça, Cidades, barragens, lítio,
  Congresso, LAI), todos conferidos no modo lexical com score >= 0,69.
- Testes: `lib/assistente/embeddings` 83 passando (7 de rede pulados sem
  chave), `tsc`, `eslint` e CI verdes (CodeScene e Guara CI).
- Publicado no Guara em 17/12: imagem de 13:59 UTC (`811a7404`) e restart
  pela CLI local; `guara-deploy.yml` falhou no secret `GUARA_API_KEY` inválido.
  Depois de reciclagens com `evicted_storage`, pod estável desde 14:17 UTC
  (0 restarts, ~448 MiB); home com os 8 chips novos e `/api/chatbot` 200.
- GLM free em 1º com `ZAI_API_KEY` (copiada sem exibição); ele respondeu
  HTTP 429 (sobrecarga) e o fallback foi ao DeepSeek, como desenhado.
- `responderComRag` refatorado (`75ca8a36`) para o CodeScene do CI; a
  biblioteca de desastres recuperou 935 micro-resumos e o agregador passou a
  chamar o script (`6af02a13`).

**17/12/2026 — Site no Guara, vigia do site real e fontes rápidas:**

- `.com.br` no Guara (`web-img-b1fb5b`, `meu-projeto-f177`), imagem reconstruída
  com heap 896 MB; `/api/saude` responde 200 e o pod novo subiu sem restarts.
- Vigia do site real (`.github/workflows/vigia-site.yml`, 15 em 15 min) sonda
  `.com.br`, `/api/saude`, apex, Worker e `.tech`; alerta no Telegram na
  transição e repete de hora em hora enquanto crítico.
- `/status` e a cópia do GitHub Pages medem Guara, home-pc (`.tech`) e Worker;
  o Azure saiu da lista.
- LAI do INCRA: resposta registrada como insatisfatória em
  `docs/06-fontes/LAI-PROTOCOLOS.json`; o prazo prorrogado venceu em 28/08 e
  falta anotar o número do protocolo no Fala.BR e avaliar recurso (art. 15).
- Coletas de 17/12: IBAMA, SIGBM, notícias dos desastres e biblioteca de
  desastres atualizados; o vigia de coletores caiu de 11 atrasadas para
  **7 atrasadas e 8 sem carimbo**.

**02/11/2026 — Contraste da lista nativa de `<select>` nos temas escuros:**

- A janela aberta do `<select>` é pintada pelo navegador: fundo branco do
  sistema com o texto herdado do tema. No filtro "Tag" das barragens isso
  virava cinza-claro sobre branco (dono, 02/11/2026).
- `globals.css`: `select option` fixa fundo e cor nos tokens (`--cp-surface`,
  `--cp-text`) — vale em todos os temas — e `color-scheme` acompanha o tema
  (`light` só no claro; os demais são escuros).
- `TabelaFeam`: o `<select>` de Tag saiu de `bg-transparent` para
  `bg-surface text-text`.

**02/11/2026 — Bolha da transcrição abre e fecha só no próprio ícone:**

- O painel usava `group-hover:block`/`group-focus-within:block` crus. Essas
  variantes casam com **qualquer** ancestral `.group`, e o `PlayerRadio` — que
  envolve o widget — é um deles. Resultado: focar o botão do play (o que
  acontece ao clicar para tocar) deixava a bolha aberta, e ela parecia
  "sempre visível".
- Grupo virou nomeado: `group/transcricao` + `group-hover/transcricao` e
  `group-focus-within/transcricao`. Medido no navegador: foco no play → painel
  `none`; foco no ícone → `block`; ao sair → `none`.

**01/11/2026 — Eixo 1 é Direitos em Movimento e Eixo 2 é Terra e Territórios:**

- **Ordem canônica dos eixos** (dono, 01/11/2026): 1 = Direitos em Movimento,
  2 = Terra e Territórios, 3 = Estado e Economia, 4 = Central. O menu da
  navbar dizia o contrário ("EIXO 1: Terra"), enquanto o carrossel da home e
  `lib/eixos/` já numeravam Direitos como 1.
- `menu-portal.ts`: seções reordenadas com `badge` e dica "Porta do Eixo N"
  ajustados; a ordem do array é a ordem da tela.
- Carrossel da home abre no **Eixo 1** (antes abria centralizado no 2).
- `/indice`: cartões editoriais e abas de filtro na ordem nova.
- `data/top-100-paginas.json`: 36 páginas passaram de "Eixo 1: Terra" para
  "Eixo 2: Terra" e 18 de "Eixo 2: Direitos" para "Eixo 1: Direitos".
  Medido na página: filtro Direitos = 18 páginas, Terra = 36.
- Títulos de `/direitos-em-movimento` (Eixo 1) e `/terra-e-territorios`
  (Eixo 2) trocados no `<title>`.

**01/11/2026 — Controles do carrossel de eixos e eixo da pilha flutuante:**

- **Carrossel de eixos (`CarrosselEixos`).** A pílula de controles encostava
  no anel laranja do cartão: o cartão ampliado (scale 1.08) passava 15 px do
  palco. O palco cresceu (340/370 px) e a pílula ficou 25 px abaixo do cartão,
  no eixo exato do cartão central. Os três marcadores agora ocupam
  esquerda/centro/direita com vão largo (48 px no celular, 72 px daí para
  cima) e assento de largura fixa — trocar de eixo não move os vizinhos.
  Botão de pausa pequeno à direita, fora do fluxo (`absolute left-full`), para
  não empurrar a pílula do centro nem estourar a linha no texto A+.
- **Rotação automática.** Passar o mouse no carrossel pausa a troca de 6 s;
  clicar em seta/marcador solta a pausa e zera o relógio (antes a troca podia
  cair logo depois do clique); o botão de pausa é independente do hover.
- **Pilha flutuante (rádio, pata, Seu Nonô).** O alinhamento dos três centros
  era coincidência de contas (`left-5`+24, `1.375rem`+22, `left-4`+28 = 44).
  Agora existe `--cp-pilha-centro: 2.75rem` em `globals.css` e cada container
  calcula o próprio `left`, então os três centros coincidem em qualquer
  tamanho de texto. `useArrastavel` descarta deslocamento horizontal de até
  16 px ao ler o `localStorage` — resíduo de esbarro não desalinha a coluna
  no próximo carregamento. O ícone da transcrição passou a ficar no mesmo
  eixo.

**01/11/2026 — Bolha da transcrição vira ícone e a dica do índice chega em 1 s:**

- **Transcrição ao vivo (`TranscricaoRadio`).** Com a transcrição desligada, a
  barra de ~387 px que tapava o texto no canto inferior esquerdo virou um
  ícone de lápis com papel de 40 px. O painel atual ("Transcrição ao vivo" +
  Ligar) abre no hover, no foco por teclado ou no toque, em `absolute` acima
  do ícone — abrir não empurra o botão do play. Ligada a transcrição, o painel
  fica aberto. O hover do ícone não abre mais o índice de estações junto
  (`stopPropagation`).
- **Dica no hover (`DicaHover`).** O atraso do mouse parado caiu de 2 s para
  1 s; o teclado continua em 600 ms. Era o "demora demais" do índice da navbar.

**31/10/2026 — Memória com país, universidades com lista e RAG reindexado:**

- **Mística e Linha do Tempo com país.** Os 542 verbetes ganharam o campo
  `pais`, exibido como "Onde: lugar · país" na home, em `/memoria`, no
  calendário e na linha do tempo. Correções: Che Guevara (Argentina), Henfil
  e Encruzilhada Natalino (Brasil), Dia da Terra (Israel), Enriquillo
  (República Dominicana); Hong Kong entra como China e Porto Rico como
  Estados Unidos. União Soviética e Tchecoslováquia mantêm o nome da época.
  Cinco fatos sem país único ficam como "Internacional".
- **`/universidades` virou lista de verdade.** 168 projetos de extensão em
  andamento da UFVJM, lidos do SIEXC (antes eram 2), com coordenador, área,
  linha, abrangência e período. Entraram o cruzamento tema × estado, o
  recorte por local e por data, o filtro por ano e a paginação dos projetos.
  Total: **1.584 registros** (1.414 grupos + 170 projetos).
- **Contatos na própria página.** Lista de contatos institucionais com
  telefone, e-mail, site e Instagram; cada cartão cai no canal da instituição
  quando a fonte não publica contato do grupo.
- **RAG.** PDF da mística regerado com país (55 páginas) e índice reindexado:
  **2.243 documentos** e **2.471 trechos**, 229 da mística (228 com país),
  sem falha e sem PDF vazio.
- **Busca do Seu Nonô.** Fontes `macro:` (resumos curados) ganham bônus de
  0,12 quando cobrem a pergunta; o resumo do Acordo de Mariana volta ao top-1.
  Golden set 22/22 e suíte completa verde (296 arquivos + 201 do globo).
- **Operação.** 19 branches `cavas-*` já mergeadas foram removidas (28 → 9) e
  `origin/cp-hero-vivo` apagado depois de arquivado.

**29/10/2026 — Autos de infração da SEMAD no portal (busca e detalhe, 2024–2026):**

- **Página `/ambiental/autuacoes` virou busca:** filtros por município, ano,
  situação e faixa de valor; lista paginada no servidor e "Ver detalhes" com
  número do auto, data de lavratura, órgão, unidade, município, valor,
  situação e encerramento. Gráfico de barras de autos por ano.
- **Fonte:** `Autos_Infracao_Completa` do painel do Sisema (Power BI público),
  coletada com `--bruto` em 29/10/2026. **36.007 autos** em 2024–2026 e
  **R$ 1,90 bi** em multa lavrada. Sem nome, CPF/CNPJ nem RG (AGENTS §5.2).
  O valor do auto usa o MAIOR valor entre linhas duplicadas do mesmo auto
  (medido: 527 duplicados, 59 com 0,00 contra o valor real).
- **Dado versionado:** `apps/web/data/sisema-autos/recentes.json` (6,3 MB),
  lido no servidor; a rota `/api/autos/recentes` filtra e pagina (AGENTS §5.1).
- **Limite de fonte, não de código:** empresa/CNPJ, medidas (embargo,
  reflorestamento, suspensão) e o histórico 1992–2023 não estão nesta
  entidade. Eles vivem no CAP da SEMAD, que termina em 2023 (medido: só 186
  linhas em 2024–2026). Ficar para a próxima etapa, como fonte separada.
- **Coleta completa do CAP (853 cidades):** pendente. *(Atualizado 17/12/2026:
  o banco da esteira local voltou — `127.0.0.1:15432` agora é proxy para o
  Postgres do Guara `postgres-cb61f5`, via `scripts/start-proxy.ps1`; o
  Postgres local em `:5433` segue sem o banco do portal.)*

**18/10/2026 — LinkMender destravado: portão, camada aplicada e escada:**

- **Diagnóstico:** 6 PRs do LinkMender abertos (o maior com 2.467 correções)
  travados porque o revisor reprovava 403 e timeout como link morto. Detalhe
  e evidências em [PLANO-LINKMENDER-E-ESCADA-18-10.md](/docs/historico/planos/PLANO-LINKMENDER-E-ESCADA-18-10.md).
- **Portão tolerante:** 403→vivo, 500/timeout→inconclusivo, 404/"200 que
  mente"/DNS→morto, com tolerância de mortos `max(5, 10%)`; sondagem
  concorrente (8), ~15 min em vez de 2h+.
- **Camada aplicada:** `corrigirDado` ligada em `lib/server-only/json-etl.ts`
  (18 loaders, inclui o registry) e `lib/ambiental/estudos-dados.ts` — sem
  isso, mesclar o PR não mudava link nenhum.
- **Detetive afinado:** título obrigatório (sem título → fila humana),
  anti-atalho genérico, busca por chave única (processo/CNPJ/arquivo),
  órgão por domínio e nota de confiança.
- **Escada D0–D5:** núcleo em `lib/linkmender/escada.ts` (memória de reparos,
  variações de URL, tetos de LLM: ollama 20, maritaca 10, ling 10, visão 5).
  Adaptadores de rede (Playwright/visão) na próxima rodada. 85 testes verdes.

**18/10/2026 — licenciamento completo: 853 municípios medidos, bug do zero fechado:**

- **Banco (Heroku):** `ambiental_licenciamento` passou de 8.612 para **19.713
  linhas**, de 145 para **831 municípios** com licença (rodada completa,
  `95007a2c`). A coleta de 22/09 tinha parado no município 145 — era isso que
  zerava a maioria das cidades.
- **Alias de grafia:** a fonte publica "Brasópolis"; o catálogo do IBGE traz
  "Brazópolis" (`3108909`). O resolvedor não adivinha por desenho (similaridade
  0,5714 < 0,6); alias explícito em `etl/betim/etl/common.py` recuperou as
  9 licenças.
- **Verificação ao vivo (18/10):** Araçuaí 32, Uberlândia 646, Paracatu 308,
  Divinópolis 205, Minas Novas 39, Brazópolis 17 — páginas por município
  servindo dado. As **22 cidades sem dado** (Bandeira, Bugre, Campo Azul,
  Catuti...) devolvem 404 de propósito: a Semad não publica licença para elas
  (conferido na fonte em 18/10 — 22/22 dão zero no próprio WFS), e o índice
  marca "sem registro na fonte".
- **Conferência — `ref_municipios` tem 5.571 linhas (migration `0092`):** as
  5.571 cidades do IBGE nas 27 UF, com coluna `uf` `not null`. Até 17/11/2026
  eram 854 (`ref_municipios_mg`: 853 de MG + São Paulo/SP `3550308`,
  *grandfather* da `0057`). O recorte de MG da UI virou `uf = 'MG'` — o
  `like '31%'` anterior deixou de bastar quando a tabela ficou nacional.
- **EIA-RIMA regenerado (18/10):** 1.016 audiências, 2.439 linhas,
  **359 municípios**; status dos links medido — 740 abrem, **205 quebrados
  (404)**, resto instável/bloqueado/DNS. O gerador bruto→dataset foi
  reescrito e versionado (`etl/betim/scripts/gerar-ambiental-estudos.py`,
  com round-trip de 0 divergência). O Google Drive passou a responder 500
  ao HEAD no `uc?export=download`; a sonda correta é `file/d/<id>/view`.
  **Site só publica após deploy** (não disparado sem ordem do dono).
- **Outorgas IGAM:** limitação da fonte — a grade pública não expõe município,
  só regional (URGA); a UI declara isso.
- Detalhe e pendências: [PENDENCIAS-AMBIENTAL-18-10.md](/docs/historico/planos/PENDENCIAS-AMBIENTAL-18-10.md).

**05/10/2026 — servidor 2 publicado, piso consertado, links do bot e medição Turbopack:**

- **Servidor 2 (túnel) no build de 05/10:** worktree `pub-tunel` (origin/main),
  build 640/640 em 117 s, 621 rotas, `backup.controlepopular.com.br` serve
  05/10; a raiz do domínio agora é 301 → www (A2 ✅).
- **Banco local reparado:** 12 cidades ativas repostas (idênticas ao Neon),
  `DATABASE_URL` restaurada no `.env` da raiz, schema `terras` criado na
  Neon. Piso da rotina corrigido (A7).
- **Bot do Telegram:** 43 links mapeados contra o servidor local, 14
  quebrados corrigidos (A6), 38/38 e 30/30 verdes em `route.ts` e no
  espelho local. Publicação = próximo deploy.
- **Turbopack medido (B7):** Home PC ganha nos três eixos (tempo, pico de
  RAM, tamanho do `.next`) com as mesmas 621 rotas. Teste Linux/standalone
  (proxy do Guara) verde via podman: imagem `cp-turbo-test` e servidor
  servindo páginas reais.

**04/10/2026 — imagem sem `drizzle-orm` derrubou a leitura do banco; migration 0011 e caminho do servidor 2:**

- **Incidente medido:** o container no ar não levava o driver `drizzle-orm`.
  Toda página que lê do banco caía no vazio — log
  `Cannot find module 'drizzle-orm/node-postgres'` desde 14:40Z, com o
  `getDb()` falhando em cada request. `/ambiental/licenciamento` no ar com
  **0 das 8.612 linhas** da tabela `public.ambiental_licenciamento`.
- **Conserto quente (temporário):** `drizzle-orm@0.45.2` copiado à mão para
  dentro do container (`/app/apps/web/node_modules/drizzle-orm`). A página
  voltou a mostrar **8.612 licenças**; sem erro de banco no log. O pacote vive
  só no container — **some no próximo reinício** e volta o sintoma.
- **Conserto definitivo (no repo, commit `2b6dcd8a`):**
  `outputFileTracingIncludes` em `apps/web/next.config.ts` passou a incluir
  `../../node_modules/drizzle-orm/**/*` — o `@vercel/nft` não enxergava o
  `createRequire` de `apps/web/lib/db/client.ts`. Sobe no próximo deploy.
- **Migration `0011_vicio_legislativo.sql` aplicada no Guara:** criadas
  `congresso.vicios_legislativos` e `congresso.vicio_itens` (0 linhas — o ETL
  ainda não rodou). Os erros `banco:congresso ... falhou` pararam.
- **Banco conferido:** conecta em `controle_popular`, **134 tabelas**; nenhuma
  tabela do eixo betim vazia. `public.fila_coleta` existe com 0 linhas — a
  migration `0090` **está** aplicada (o texto de 03/10 dizia o contrário).
- **Bloqueio:** `guara deploy` devolve `Build minutes quota exceeded`. Enquanto
  a cota não libera, o caminho combinado é publicar o **servidor 2** (túnel do
  `home-pc`, peer Tailscale `100.91.10.1`) e manter o conserto quente de pé.

**03/10/2026 — rádio sobrevive à navegação, pet, arrasto, memória e fila Guara:**

- **Rádio persistente:** o `<audio>` do player morria a cada clique em `<a>`
  interno (reload de documento troca a página inteira). Causa medida com
  `scripts/verificar-radio-navegacao.py` (Playwright): o baseline morreu no
  salto `/direitos-em-movimento/ajuda` → `/ambiental` com "novo `<audio>`
  nasceu pausado". Correção: links de página convertidos para `NextLink` e um
  **`InterceptadorLinks`** global no layout raiz entrega ao router QUALQUER
  `<a>` interno — inclusive os de `href` dinâmico (navbar e rodapé) que o
  ESLint não vê. É o padrão do que permanece ativo: navbar, faixa, rodapé,
  Seu Nonô, companheiro e rádio sobrevivem à navegação.
- **Rastro do cursor** mais lento e visível (`SUAVE` 0,15/0,13, 36 px/letra,
  ocioso 1600 ms, fade 1,6 s, fonte 0,95 rem, brilho 9 px) — pedido do dono.
- **404** com a imagem do lobo-guará (reuso de
  `terra-e-territorios-ipe-lobo.jpg`) e o pet em estado `failed` por 6 s via
  evento `cp:companheiro-failed`.
- **Pet:** `PetIcone` usava no `background-size` a medida de UMA célula, e
  espremia a folha de 8×9 num ícone de ~20 px (borrão que parecia código);
  agora usa a folha inteira, como o `CompanheiroFlutuante`.
- **Arrasto dos flutuantes:** o `dragstart` nativo da `<img>` emitia
  `pointercancel` e travava o gesto no 1º pixel; o clamp media a pega em vez
  do container. `useArrastavel` cancela o arrasto nativo e acha a caixa por
  `data-arrastavel-caixa`; o rádio voltou a arrastar com posição lembrada.
- **`/memoria`:** fontes agregadas em 5 rótulos (MST, MAB, APIB, Aos que Virão,
  Wikipédia), complementos do Calendário Histórico da APIB
  (`apiboficial.org/historicoatl`) e visão **calendário** por data/mês
  ignorando o ano, na ordem da mística do dia.
- **Fila Guara (Fase 1):** tabela `fila_coleta` (migration `0090`), rota
  autenticada `POST /api/fila/semear` (falha fechada + allowlist de hosts),
  `cron-fila.yaml` (*/15) e puller Ollama local (`scripts/fila-coleta-puller.mts`).
  A migration **ainda não foi aplicada** no Guara; o `FILA_SEGREDO` precisa ser
  criado sem `-b`.
- **`/direitos-em-movimento/conselhos`:** removida a epígrafe poética a pedido
  do dono.

**02/10/2026 — deploy do Guara volta a subir (healthy) e cursor temático:**

- **Deploy `278e6430` healthy** depois de destravar três causas de build, todas
  de TEMPO (não de contexto): `dynamicParams` não-literal, agregações do copam
  sem `comBancoReserva` e `getCloudflareContext({ async: true })` subindo
  wrangler/workerd no SSG (teto de 60s por página). Detalhe em
  [PLANO-REDUCAO-BUILD.md](/docs/historico/planos/PLANO-REDUCAO-BUILD.md) e
  [OPERACAO.md](../05-operacao/OPERACAO.md).
- **Cursor segue a cor primária do tema:** `CursorTema.tsx` recoloriza o
  preenchimento dos `.cur` em runtime (canvas → data URI em variável CSS);
  contorno preto intacto. Commit `96625e37`.

**01/10/2026 — Postgres do Guara completo + contexto de build no teto:**

- **Banco:** as 48 tabelas que estavam em 0 no Guara foram populadas por
  replicação `pg_dump --data-only` do Postgres local → proxy Guara
  (destaques: `servidores` 139.599, `saude_internacoes_cid` 82.376,
  `cap_autos_infracao` 78.039, `licitacoes` restante, `socios`, `ibama_*`,
  `paraopeba_*`, `patrimonio_tombado_iepha`). Conferido: **0 tabelas em 0
  que tenham dado local**. `nota_transparencia` foi com mapeamento de colunas
  (`*_uf` local → `*_mg` Guara). Fonte da verdade dos coletores segue sendo o
  Postgres local; não mexi em `.env` nenhum (credenciais só em variável de
  processo).
- **Build:** contexto de build derrubado de **442,1 MB para 223,5 MB**
  (teto Guara 256 MB) — F1 (`.dockerignore`: docs, PDFs, etl fora de
  `dados/`) + F2 (JSON de licença sai do contexto; build lê amostras
  versionadas com total real preservado). F3 (compactação) dispensada.
  Detalhe e verificação: [PLANO-REDUCAO-BUILD.md](/docs/historico/planos/PLANO-REDUCAO-BUILD.md).
- **Tailscale:** já ativo no `home-pc` (100.91.10.1, online, tailnet
  `finweejur.github`) com `sshd` do Windows de pé — o desktop alcança este PC
  por SSH no IP do tailnet. O Guara tem serviço de catálogo Tailscale
  (v1.96.5, pede auth key) **não deployado**; o acesso ao Postgres segue pelo
  `guara proxy`, que funciona (token de sessão falha 1× a cada tanto — basta
  reconectar).

**01/10/2026 — Correção do BuildKit 12Gi, Aceleração de Build e Resiliência da Reserva:**

- **BuildKit 12Gi pod evicted (Guara Cloud):** corrigido com exclusão de pastas
  de dados brutos (`data/`, `acervo-documentos/`, `logs/`, `screenshots/`) no
  `.dockerignore` e remoção inline de `apps/web/.next/cache` e `/root/.npm` no mesmo
  comando `RUN` de compilação do `Dockerfile`.
- **Aceleração do build standalone:** `staticGenerationMaxConcurrency: 8` e
  `retryCount: 1` no alvo standalone em `next.config.ts` (mantendo 3 para o
  Cloudflare Workers), além de desativar source maps de produção do navegador
  (`productionBrowserSourceMaps: false`) e adicionar
  `NODE_OPTIONS="--max-old-space-size=2560"` para estabilidade de memória.
- **Blindagem da reserva de banco:** adicionado `comTimeout` defensivo em
  `apps/web/lib/db/reserva.ts` (10s Guara, 5s reservas). Evita travar o servidor
  ou gerar timeouts em cascata quando a Neon está inativa ou suspensa.
- **Resolução de GeoJSON no monorepo:** `resolverDirCamadas()` em
  `apps/web/lib/terras/camadas.ts` busca em cascata na raiz e em `apps/web/public/`,
  com captura graciosa em `lerGeoJSON` para nunca derrubar o build por camada ausente.

**30/09/2026 — Diretório de rádios (`/radio`) e player multi-estação:**

- Rota `/radio` com **44 estações** de **11 países**: 8 federais (EBC, Câmara,
  Senado), **21 universitárias** (UFVJM, UFOP, UFV, UFU, UFMG, UFES, UFG, UFAL,
  UFC, UFDPar, UFPB, UFPel, UFMS, UFSCar, UFCG, UFF, UFABC, UEL, UDESC, UFRJ,
  USP) e comunitárias/populares do Sul Global (Cuba, Argentina, Peru,
  Moçambique, Senegal, Gana, África do Sul, Nigéria, Palestina, Jamaica).
- Dado curado em `apps/web/lib/radio/estacoes.ts`; cada stream é HTTPS e foi
  conferido por requisição HTTP (áudio ou playlist), com o `site` oficial em
  cada linha. Fonte da coleta: `radio-browser.info` e `radio.garden`
  ([FONTES.md § Rádios](../06-fontes/FONTES.md)).
- Player persistente reescrito: multi-estação por evento (`cp:radio-tocar`),
  índice expansível no hover ao lado do Seu Nonô, logo + bandeira por estação.
  HLS das federais via `hls.js` sob demanda (nova dependência).
- Transcrição ao vivo **no navegador** (Whisper local, `transformers.js`) só
  nas federais de fala com CORS; bolha sobe sozinha, o leitor pausa e rola
  para trás. Sem API de IA. ⚠️ falta o teste de fumaça no navegador.
- Verificação: 15 testes novos em `lib/radio`; `tsc` limpo nos arquivos novos.

**30/09/2026 — RAG completo do Seu Nonô (cobertura das bases):**

- O acervo do RAG ganhou a camada **município** da memória (F3) e um
  inventário medido de **todas as bases versionadas** (274 arquivos,
  233,7 MB, 22 temas), mais o catálogo curado de bases com fonte oficial.
- `scripts/inventariar-bases-dados.mts` (novo) gera
  `data/bases-portal.json`; `acervo.ts` ganhou `deBases()` e
  `deBasesPortal()`.
- Correção de rota: o RAG é **em memória**, no alvo **Guara**; **não** usa
  pgvector/Neon. Plano corrigido em
  [PLANO-RAG-COMPLETO.md](/docs/historico/planos/PLANO-RAG-COMPLETO.md).
- **R4:** golden set em `lib/assistente/golden-set.ts` (22 casos) e correção
  da abstenção no modo lexical (peso IDF + palavras de pergunta nas
  stopwords + piso 0,45). Sem isso, "receita de bolo" casava orçamento.
- **R5:** cancelado (decisão do dev, 30/09) — o Guara não tem pgvector e o
  Qdrant não cabe no plano (`TIER_LIMIT_EXCEEDED`, 402). O índice em memória
  é o desenho final.
- **Busca × RAG:** a busca global (navbar e `/busca`) passou a cobrir a
  memória e as bases (hubs completados + indexador `gerar-indice-busca.mts`)
  e ganhou a ponte "Perguntar ao Seu Nonô".
- Verificação: suíte verde, `tsc --noEmit` limpo. Sem build nem deploy.

**30/09/2026** — F3 da memória: a camada município, com fonte local fechada.

- `apps/web/lib/memoria/municipios.ts`: **9 verbetes municipais** com fonte
  conferida na coleta — Betim (caminhada pelo Rio Paraopeba, Brasil de Fato,
  2022), Ipatinga (Massacre de Ipatinga, 1963, Arquivo Nacional), Araçuaí
  (Quilombo Baú, Comissão Pró-Índio/Palmares), Brumadinho (Memorial
  Brumadinho, 2019), Diamantina (Parque do Biribiri público), Itinga
  (resistência à mineração de lítio), Governador Valadares (atingidos do Rio
  Doce), Felisburgo (Massacre de Felisburgo, 2003) e Mariana (barragem de
  Fundão, 2015).
- `CAMADAS_MEMORIA.municipio` deixa de ser vazio; `UF_POR_MUNICIPIO` cresce
  com os códigos IBGE das cidades com verbete.
- Lacuna declarada para as demais cidades: sem fonte local fechada, o
  cartão desce para o estado, a região ou o país — nunca marco inventado.
- Verificação: 1.949 testes vitest + 168 do globo verdes; `tsc --noEmit`
  limpo.

**29/09/2026 (noite)** — Planos 2 a 5, com dados reais:

- **Plano 3 — Autorizações territoriais (TAUS/CDRU e afins):** base fabricada
  removida e trocada por **553 imóveis reais da União em MG** (SPU,
  Transparência Ativa). Rota `/ambiental/autorizacoes` reescrita; gerador
  `scripts/etl/territorio/gerar-destinacoes-uniao-mg.py`.
- **Plano 4 — PPP:** base fabricada removida e trocada por **20 contratos reais
  do Estado de MG** (Portal da Transparência MG / CKAN), separados em
  `instrumento_concessao`, `supervisao_verificacao` e `estruturacao_estudos`.
  Rota `/ambiental/ppp` criada (antes quebrada); gerador
  `scripts/etl/concessoes/gerar-ppp-mg.py`.
- **Plano 2 — Cidades de MG:** `/cidades/mg` com os 853 municípios do IBGE e os
  10 polos com **população exata do Censo 2022** (IBGE, agregado 4714), não
  mais estimativa digitada à mão.
- **Plano 5 — Fiscalização de dados:** `bots/fiscaliza-bases.mts` varre as bases
  JSON (399 arquivos, 173.119 registros), acusa CPF por mod-11, IBGE inválido,
  duplicata, URL de fonte ausente e lacuna; `--self-test` com 11 casos.
- **Verificação:** 1.872 testes vitest + 168 do globo verdes; `tsc --noEmit`
  limpo; 0 crítico na varredura de CPF. Incidente das bases fabricadas
  registrado em [FONTES.md § fontes dos Planos 2 a 4](../06-fontes/FONTES.md).

**25/09/2026** — coleta PNCP (madrugada e manhã, desktop):

- 16 cidades fechadas: AM (Manacapuru, Parintins, Tefé), PA (Abaetetuba,
  Altamira, Ananindeua, Cametã, Castanhal, Itaituba, Marabá, Paragominas,
  Redenção, Santarém, Tucuruí), AP (Santana), TO (Gurupi) —
  **47 completas, 89 na fila** (medido 25/09 11:26). Checkpoints
  402 contratos / 4.281 licitações, 1 parcial.
- Imperatriz/MA morreu no timeout (74/78 chaves) e passava como
  completa; modalidade 2026-9 marcada `parcial` no checkpoint local
  para refazer e cobrir 2026-10..13. Ananindeua teve o mesmo problema
  de madrugada (chaves removidas). Lock órfão `.fila-pncp.lock`
  removido e gitignorado.

**29/09/2026** — consolidado dos últimos 50 commits (`b69e2e68` → `b8bcb7e3`):

- **Segurança Cívica & Infraestrutura (`b8bcb7e3`):**
  - Implementado `vigia-dados-etl.mts` monitorando 397 bases e coletores.
  - Criado motor de fact-checking cívico padrão IFCN/Lupa (`bot-fact-checker-pr.mts`).
  - Blindagem estrita contra injeção de prompt direta e indireta no assistente.
  - Auditor de supply chain bloqueando serializações inseguras e formatos binários.
  - Espelho automatizado do repositório no GitLab (`ce7d2380`) e Hugging Face (`e49e616e`).
- **Expansão Multilateral & Internacional (`89b7bc7f`, `ef7e6d79`, `b5a9906e`):**
  - Hub multilateral `/internacional` com dados de ONU/PNUD (IDH, Gini, GII),
    UNESCO (educação), OMS (saúde), OMC/Comtrade (minérios) e terras indígenas.
  - Hubs temáticos `/eua` (SEC EDGAR, barragens NID/USACE, USAspending, BIA) e
    `/canada` (mineradoras TSX, emissões NPRI, caso Mount Polley vs Mariana, CORE).
  - Tradução dinâmica completa PT/EN/ES em botões, abas, tabelas e CSV.
  - Bot coletor autônomo (`bot-coletor-autonomo.mts`) com R2/S3 e avisos Telegram.
- **Laboratório de Dados, NotebookLM & Generative UI (`11d1ccf1`):**
  - Caderno aberto NotebookLM offline com citações em colchetes `[n]` e dossiês.
  - Três widgets Generative UI: Onboarding Cívico, Rastreabilidade Transnacional
    e Painel de Debug do Seu Nonô.
- **Assistente Seu Nonô & Grafo de Conhecimento (`97de5905`, `774245a3`, `ea39d4d9`, `81a019e4`):**
  - Escada determinística expandida para 100 páginas, blog e central de transparência.
  - Grafo da árvore de conhecimento estilo Obsidian com links de navegação cívica.
  - Tolerância fonética a erros de digitação e typewriter responsivo.
- **Terras, Cavas de Mineração & Visual (`b69e2e68` → `dc87165b`):**
  - Detecção de cavas de mineração por satélite com modelo VLM holdout 88 negativos.
  - Série temporal anual de MG no globo 3D e rota dedicada `/mineracao/cavas`.
  - 8 temas oficiais com contraste medido no globo 3D e vista 2D.
  - Ponteiro Korkhon 2.0 XS e auditoria mobile com overflow corrigido em 20 rotas.
- **Assembleias Legislativas & Biblioteca Acadêmica (`d955172a`, `f4e1ba6c`):**
  - Hub e páginas individuais das 27 assembleias estaduais do Brasil.
  - 39 novos artigos acadêmicos SciELO e UFMG catalogados no acervo.
- **Verificação:** 47/47 testes da suíte internacional e laboratório verdes,
  0 erros de TypeScript e 0 dados pessoais em 473 JSONs.

**24/09/2026** — `49f8db91` · `5c440d4f` · `7c67a3a0` · `cd60b79c`:

- Litígios climáticos: teses citam processo real e linkam painel.
- Expansão PNCP: fila, manifesto (203 cidades) e cobertura commitados;
  coleta em curso na desktop — 31 completas, 105 na fila (medido 24/09).
- 30 cidades grandes delegadas ao Gemini; 25 capitais são fila de outra
  IA. Checkpoints contratatos 300 ok / licitações 2.959 ok, 0 parciais.
- Globo 3D: plano de cavas de mineração medido no disco (`cd60b79c`).
- Documentação: 4 planos/handoffs superados movidos para
  [`historico/`](../historico/) (PLANO-FILA, PLANO-SESSAO-23-09,
  HANDOFF-22-09, HANDOFF-ONDA2).

**22/09/2026** — coleta no Postgres do Guara (detalhe:
[HANDOFF-22-09-COLETA-GUARA.md](/docs/historico/entregas/HANDOFF-22-09-COLETA-GUARA.md)):

- `convenios_federais` 167 linhas (R$ 298,6 mi, Betim); licenciamento
  8.612; `DATABASE_URL` Build=Yes confirmada no CLI.
- Scripts do proxy TCP commitados (`17304c84`): start/restart + teste de
  TTL; chave Guara removida do repositório; logs da raiz no gitignore.
- COPAM (479), contratos (11.471) e licitações (4.869) fechados às 21:30 —
  deploy do site pode ser a próxima ordem (A1).

**20/09/2026** — push `d6e739a6`–`594d6b66`:

- `/laboratorio` (F1–F7): dock flutuante, duas janelas dither, Seu Nonô
  lateral, 22 fontes no catálogo, sessão na URL, testes.
- Gráficos dither do amicro (MIT) adaptados, 6 tipos, sem dependência nova.
- `/judiciario/contatos`: HTML de 986 KB para 265 KB — estatística do
  agregado pré-computado e catálogo completo no bundle do cliente.
- `BotoesExportar` (CSV, copiar, imprimir) em 5 tabelas do portal.
- Dado órfão integrado: educação MG, ESG Vale, busca, Seu Nonô.
- `guara-shield-bot.mts`: Trivy → Telegram, dedup por histórico.
- drizzle-orm 0.45.2 (fecha HIGH de SQL injection).
- Telegram: mensagens longas via stdin — o `npx` corta argumento na
  quebra de linha; `$OutputEncoding = UTF8` antes do pipe.
- Branches: F1 unificado; worktrees `cp-blog`, `cp-exportar`, `cp-guara`,
  `cp-lab` removidos (backup dos pendentes no TEMP).

**19/09/2026** — commit `34983f01` e anteriores desta sessão:

- `DATABASE_URL` da Neon no Guara, runtime e build.
- `www.controlepopular.com.br` active no Guara (via CLI).
- Domínio da raiz não aceito no Guara → redirect no Cloudflare, pendente do dev.
- Scan Trivy: 3 CRITICAL / 28 HIGH / 22 MEDIUM (fila A3).
- TTS fala o microresumo do top-100 antes do conteúdo (`resumos-top100.ts`).
- Loader pequeno `DotsRing` no buscador e no overlay (o grande continua o Wave).
- 4 testes do assistente corrigidos (Uberlândia virou cidade atendida).

**Anteriores:** [`historico/`](../historico/).

## Rito de trabalho

1. Leia [PRODUTO.md](../01-produto/PRODUTO.md) e
   [DESENVOLVIMENTO.md](../03-desenvolvimento/DESENVOLVIMENTO.md).
2. Confira a [fila viva](#fila-viva) e os [bloqueios](#bloqueios).
3. Antes de comitar: suíte e `tsc --noEmit`.
4. Depois: rebase no `origin/main` e push do próprio trabalho.
5. Dúvida entre dois caminhos: medição antes. Anote no documento certo.

## Origem

O estado antigo (filas de 30/08, 31/08 e 08/09) saiu deste documento.
Foi consolidado na fila única acima; o detalhe mora em
[`historico/`](../historico/).
