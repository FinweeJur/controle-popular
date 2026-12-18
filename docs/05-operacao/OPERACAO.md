# OPERAÇÃO — coletar, construir e publicar o portal

> **Tipo:** OPERACAO
> **Domínio:** global
> **Última medição:** 2026-12-18 (site no Guara por imagem do GHCR, banco do catálogo em SP; `.tech` no túnel do `home-pc`)
> **Leitura estimada:** longa (> 15 min)
> **Relacionados:** [ARQUITETURA.md](../04-arquitetura/ARQUITETURA.md), [GATILHO-REMOTO.md](GATILHO-REMOTO.md), [AGENTS.md](/AGENTS.md)
> **Palavras-chave:** operacao, coleta, build, deploy, credenciais, rotina, home-pc, guara, docker, duplo deploy

## Sumário

- [Propósito](#propósito)
- [Quem publica, e de onde](#quem-publica-e-de-onde)
- [18/12/2026 — 503 por `evicted_storage` (cache ISR no disco)](#18122026--503-por-evicted_storage-cache-isr-enchendo-o-disco)
- [07/12/2026 — site no Guara por imagem; `.tech` no home-pc](#07122026--site-no-guara-por-imagem-tech-no-home-pc)
- [01/12/2026 — Azure fora, Guara novo e domínio no túnel](#01122026--azure-fora-guara-novo-e-domínio-no-túnel)
- [Deploy na Guara Cloud (PaaS Brasil)](#deploy-na-guara-cloud-paas-brasil)
- [Ciclo de coleta](#ciclo-de-coleta)
- [Coleta ambiental agendada](#coleta-ambiental-agendada)
- [Publicar — passo a passo](#publicar-passo-a-passo)
- [Credenciais](#credenciais)
- [Payload de legislação](#payload-de-legislação)
- [Incidentes que afetam a operação](#incidentes-que-afetam-a-operação)
- [Decisões registradas](#decisões-registradas)

## Propósito

Este arquivo é o procedimento de operação do portal: quem publica, como coletar, como publicar, onde vivem as credenciais e o que já quebrou.

## Quem publica, e de onde

| | |
|---|---|
| Publica | **Guara Cloud** (`www.controlepopular.com.br`) e **home-pc** pelo túnel (`www.controlepopular.tech`) |
| Servidor de produção | Container `web-img-b1fb5b` (imagem `ghcr.io/finweejur/controle-popular:latest`, 500m / 1,5 GiB) e `next start -p 3000` no home-pc (túnel `e0d8ef85-…`) |
| Domínio | `.com.br` → CNAME `web-img-b1fb5b-meu-projeto-f177.guaracloud.com` (**DNS only** no Cloudflare: o proxy esconde o CNAME e o Guara não valida); `.tech` → CNAME `e0d8ef85-e1c2-4958-b503-d7cc71556876.cfargotunnel.com` (proxied); os dois apex fazem 301 para o `www` |
| Worker Cloudflare | continua deployado como **fallback técnico** internacional |
| Guara Cloud | conta `colito2023` (FinweeJur, Starter pago), projeto `meu-projeto-f177`: `web-img-b1fb5b` (imagem) e `postgres-cb61f5` (catálogo). CLI 0.3.9 |
| Banco | **Postgres do Guara** `postgres-cb61f5:5432` (rede privada) no `.com.br`; **Heroku** `cluster-czrs8kj4isg7.us-east-1` no `.tech` e no build da imagem |
| D1 / Escritas | binding Worker nativo ou PostgreSQL direto via `lib/db/d1-compat.ts` |
| Tarefa do Windows | `Controle Popular - rotina diaria`, 06:00, `StartWhenAvailable`, teto 4 h |
| Log | `logs/rotina-<carimbo>-<pid>.log` — a última linha diz `publicado.` ou `ABORTADO:` |
| Conferir | `Get-ScheduledTaskInfo -TaskName 'Controle Popular - rotina diaria'` (resultado 0 = publicou) |

Nesta máquina de desenvolvimento **não dá para buildar nem medir `.cache`**: não há banco, e a medida de tamanho de rota acontece no build. Se a tarefa depender disso, diga em vez de estimar.

## 07/12/2026 — site no Guara por imagem; `.tech` no home-pc

**Por que imagem.** O builder do Guara (3 CPUs, teto de 2100 s) não fecha mais
o `next build`: medido em 07/12/2026, quatro deploys morreram no deadline,
inclusive com o banco em SP. O `npm ci` sozinho consome ~15 min (o builder não
reaproveita camada). A saída foi buildar no GitHub Actions (4 CPUs, 6 h) e
publicar a imagem pronta.

**Como publicar.** `.github/workflows/imagem-guara.yml` (`workflow_dispatch`)
builda o Dockerfile e empurra `ghcr.io/finweejur/controle-popular:latest`. O
`DATABASE_URL` entra como build arg (secret), porque o prebuild lê o Postgres.
Depois do push: `guara services restart --service web-img-b1fb5b` — a tag
`:latest` faz o cluster rebaixar a imagem.

Armadilhas medidas no mesmo dia:

- O workflow falha com `startup_failure` quando junta `cache-to: type=gha` e
  `permissions` no arquivo atual. O arquivo que funciona está no repo; não
  acrescente cache sem testar.
- Sem `permissions: packages: write` o push é recusado
  (`installation not allowed to Write organization package`).
- O `NODE_OPTIONS` do Dockerfile é **descartado em runtime** (nome reservado).
  O teto de heap precisa ir no `CMD`: `--max-old-space-size=384`. Com 192 o app
  morre em "JavaScript heap out of memory" (~210 MB).

**Banco.** Postgres 18 do catálogo (`postgres-cb61f5`, 5 GiB), restaurado de um
dump do Heroku (412 MB, formato directory) **tabela por tabela** — COPY grande
derruba o túnel do `guara proxy`, então `licitacoes` (347 MB) foi fatiada por
`ctid` em pedaços de 4 mil páginas. Conferido em 07/12: 77.955 licitações,
139.599 servidores, 19.713 licenças, 141 FKs, sequences ajustadas.

**Build da imagem ainda usa o Heroku.** O container de build do Guara fica fora
da rede privada do projeto ("Connection terminated due to connection timeout").
Para buildar contra o banco do Guara seria preciso `guara db public enable` com
o IP do builder — que é dinâmico e não está documentado — ou `--allow-any`
durante a janela de build. Enquanto o secret `DATABASE_URL` existir, os builds
funcionam.

**Domínio.** `www.controlepopular.com.br` estava preso na conta `arturcolito`.
Foi removido pelo painel (a CLI daquela conta estava bloqueada) e registrado no
serviço novo. O Guara levou **~20 min** para validar e emitir o certificado, e
**só valida com o CNAME visível** (DNS only): com proxy laranja o status fica
`pending_dns` e a borda devolve 403/404. Certificado: Google Trust Services WE1,
válido até 07/2027.

**`.tech` no home-pc.** O `config.yml` do túnel ganhou `controlepopular.tech` e
`www.controlepopular.tech` → `localhost:3000`. O `.tech` serve o build do
próprio home-pc (código de 01/12, banco Heroku) — é o ambiente antigo, mantido
como reserva.

**CLI 0.3.9.** `npm i -g @guaracloud/cli` libera `db public`, `db extensions`,
`scale --cpu/--memory/--replicas`, `services update/move/public`,
`dns zones/records`, `crons`, `traces` e `projects observatory`. A 0.3.0 só
tinha autoscaling em `scale`.

## 18/12/2026 — 503 por `evicted_storage` (cache ISR enchendo o disco)

**Sintoma.** Em 17/12 às 22:11 (horário de SP) o Guara parou `web-img-b1fb5b`;
`www.controlepopular.com.br` e `/api/saude` passaram a **503** por ~10 h.
`guara services list` mostrava `stopped` + `evicted_storage` (o 503 é a borda do
Guara, não a Cloudflare). Suspeita inicial de OOM foi descartada: a memória
estava em 1,5 GiB e o motivo era **disco efêmero**.

**Causa medida.** O serviço não tem volume persistente (`storage.enabled:
false`). As rotas `/congresso/proposicoes/[id]` e `/oficio` (5.500+ itens)
são renderizadas sob demanda e gravavam no cache ISR em `.next/server/app/`:
7 arquivos (~40 KB) por página. Em 15 min de tráfego normal o pod somou
**7,7 MB / 182 arquivos** (30 MB/h ≈ 720 MB/dia) sobre uma imagem de 1,3 GB.
Em ~10 dias o layer efêmero estourou e o kubelet expulsou o pod.

**Correção.** `apps/web/next.config.ts` → `experimental.isrFlushToDisk` passa
a `false` quando `standaloneBuild` (Docker/Guara). O cache ISR fica em memória
(`cacheMaxMemorySize` 50 MB) e os arquivos pré-renderizados do build continuam
servidos do disco; o Next só não grava mais páginas novas no layer. O Worker da
Cloudflare continua com o padrão (`true`). Imagem nova via `imagem-guara.yml` +
`guara services restart`.

**Voltar no ar sem build.** `guara services start --project meu-projeto-f177
--service web-img-b1fb5b`. A API de `services info/list` pode seguir dizendo
`stopped` (até com `evicted_storage` antigo) mesmo depois do pod novo estar
`Running 1/1`; `status` e `health_status` são campos separados e o
`desired_state: running` já basta. Valide por `guara services metrics`
(`Pods 1/1 ready`) e `curl` (200) antes de acreditar no status.

**Vigia com auto-start.** `.github/workflows/vigia-site.yml` agora confirma o
Guara por `services metrics` (`pods.ready`) em vez de confiar no `status` e,
se `www` e/ou `/api/saude` caírem sem pod pronto, dispara `services start`
(uma tentativa a cada 30 min; `VIGIA_AUTO_START: "0"` desliga). É recuperação,
não deploy — não builda imagem nem gasta cota de build. Em 18/12 o segredo
`GUARA_API_KEY` do Actions estava inválido (401 `INVALID_API_KEY`), então o
Vigia acusava `guara` crítico mesmo com o site 200; a chave foi renovada a
partir do CLI local. Se aparecer `cli saiu 2` com `INVALID_API_KEY`, renove o
segredo — o auto-start depende dele.

**Armadilha de DNS (1014).** O `www` do `.com.br` precisa ficar **DNS only**
(nuvem cinza) no Cloudflare: com proxy laranja o erro é 1014 (CNAME para outro
destino Cloudflare) e o Guara não valida o domínio. Se a borda devolver 403,
refaça o vínculo: `guara domains remove` + `guara domains add` e aguarde
`pending_dns` → `active` (~6 min).

**Pendências ligadas.** O log de `[banco:congresso]` falhou em massa
(`Failed query`, parâmetros gigantes) antes do restart; não reapareceu depois
— se voltar, verificar schema `congresso` no Postgres do Guara. `/tmp/perf-1.map`
(~3 MB) aparece após restart (diagnóstico da plataforma, não cresce sozinho).

## 01/12/2026 — Azure fora, Guara novo e domínio no túnel

**O que mudou.** Os créditos do Azure acabaram e o Container Apps parou: o
`www.controlepopular.com.br` passou a responder **522** (origem morta). O
`www.controlepopular.tech` já estava **503** (serviço antigo do Guara parado
desde outubro). Com o domínio fora, o `home-pc` voltou a servir o `.com.br`
pelo túnel — é o estado atual.

**Guara: conta de teste, não a paga.** O projeto `controle-popular` não existe
mais na conta `colito2023`; o deploy novo foi criado em `meu-projeto-f177` →
serviço `web-768801` (Dockerfile, `main`, `--no-auto-deploy`, 1 réplica,
**1 GiB**). Ele funciona (200 na home, no `/ambiental/licenciamento` com
19.713 licenças e no `/api/saude`), mas a conta está em **teste de 3 dias**.
A conta paga (`arturcolito@gmail.com`, Starter até 19/01/2027) responde
`This account cannot currently modify PaaS resources` e mantém o domínio preso
no serviço parado `controle-popular-web-0b4895`. Ticket aberto no suporte em
01/12/2026.

**Armadilha nova — `NODE_OPTIONS` é reservado.** A plataforma injeta
`NODE_OPTIONS=--perf-basic-prof-only-functions --interpreted-frames-native-stack`
e **descarta** o `ENV NODE_OPTIONS` do Dockerfile. O teto de heap de 192 MB não
vale no Guara: o app sobe até ~900 MB e o kernel mata o pod (`restarts`
subindo, `Pods 0/1 ready`, log sem erro). Medido em 01/12/2026: 256 MiB e
384 MiB falham; **1 GiB** estabiliza (282 MB em uso). Para voltar a 512 MiB, o
caminho é fixar o heap no `CMD` da imagem
(`node --max-old-space-size=… apps/web/server.js`) — variável de ambiente não
resolve, porque `NODE_OPTIONS` está na lista de nomes reservados.

**Build no home-pc sem a rotina.** `scripts/rotina-local.mts` exige o bash do
Git for Windows e a máquina **não tem git instalado** (aborta em
`acharBashDoGit`). Publicar à mão:

```powershell
# 1. liberar a pasta: o `next start` em execução trava `.next`
Get-NetTCPConnection -LocalPort 3000 -State Listen |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
# 2. guardar o build bom (rollback barato)
Rename-Item apps\web\.next apps\web\.next.bak
# 3. buildar e publicar
npm run build -w @cp/web
npx tsx scripts/agent-tools/publicar-tunel.mts
```

- Sem o passo 1 o build morre com `ENOTEMPTY: directory not empty` ao apagar
  `.next/server/...` (medido 01/12/2026).
- Se o build falhar: `Remove-Item apps\web\.next -Recurse -Force`,
  `Rename-Item apps\web\.next.bak apps\web\.next` e rode `publicar-tunel.mts`.
- Publicar pelo túnel derruba o site durante o build (~10 min). Fazer fora do
  horário de pico e conferir `curl -I https://www.controlepopular.com.br`.
- **Publicar por SSH mata o servidor:** o `next start` sobe como filho da
  sessão e morre quando o SSH fecha (log de 0 byte, 502 logo depois do smoke
  "200"). O build por SSH é seguro; para subir o servidor, rode
  `publicar-tunel.mts` numa sessão local ou destacado com
  `Invoke-CimMethod Win32_Process Create`.

## Deploy na Guara Cloud (PaaS Brasil)

A Guara Cloud é a PaaS soberana brasileira que hospeda o container Next.js em modo standalone, com cobrança em Reais e latência reduzida (datacenter em São Paulo, `br-gru`).

### 0. Cadência de deploy (política do dev, 19/09/2026)

O plano Starter paga build por minutos: um build do portal gasta
**~17 min** e o ciclo traz **250 min** (painel "Uso"). Regra do dev:

- **Deploy no Guara a cada ~5 dias, no máximo.** Empilhe commits;
  o último commit é o que vai. Auto-deploy desligado (19/09).
- **Dia a dia testa no servidor 2 e em localhost:**
  - o túnel do `home-pc` serve `next start -p 3000` do checkout da
    `main` (o `git pull` lá é a validação com dado real, sem gastar
    cota do Guara);
  - localhost nas sessões de trabalho (portas próprias por sessão,
    ver [DESENVOLVIMENTO.md](../03-desenvolvimento/DESENVOLVIMENTO.md)).
- Antes de subir o deploy da janela: suíte + `tsc --noEmit` verdes.
- Deploy só quando a mudança afeta a imagem: código novo, dado
  versionado novo, dependência, `Dockerfile`/`next.config`.
- Build no Guara fracassado também queima cota — por isso a suíte
  roda antes, nunca depois.
- Meta de cota: 250 min / 17 min ≈ **14 builds por ciclo**. Com a
  cadência de 5 dias sobra folga para emergência (rollback, hotfix)
  sem estourar.

### 0.1. Depois do deploy: esquentar e conferir (03/10/2026)

Deploy feito, o site serve devagar até as páginas serem pedidas de novo. Em
vez de engordar o build, aqueça o servidor depois — e use o mesmo passo como
smoke:

```bash
npm run aquecer                 # home + top-100 + rotas dos eixos
npm run aquecer -- --limite=5   # amostra rápida
```

- o `scripts/aquecer-pos-deploy.mts` aciona as páginas **uma a uma**, com
  pausa de ~1,3 s. Medido em 03/10/2026: varredura contínua reiniciou o
  container 3×; aquecer não pode derrubar;
- é também o **smoke pós-deploy**: sai com erro (`exit 1`) se alguma página
  não responder 200 — não declare o deploy pronto antes disso;
- o **vigia de páginas** (`scripts/agent-tools/vigia-paginas.mts`, encaixado
  no `scripts/vigia-servidor.mts`) repete essa varredura de tempos em tempos
  e avisa no Telegram quando alguma quebra. É o que evita o site passar horas
  fora em silêncio (incidente de 03/10/2026, ~5 h sem aviso).

### 1. Estrutura do Deploy
- **Dockerfile**: build multi-etapa em Node 22 Alpine, configurado para monorepo.
- **Standalone**: `apps/web/next.config.ts` ativa `output: 'standalone'` em builds Docker/Node.
- **Serviço Guara**: `controle-popular-web-0b4895` na região `br-gru`.

### 2. Automação e CI/CD
- O workflow `.github/workflows/guara-deploy.yml` roda em todo push e pull
  request para a `main`: testes de unidade (`vitest`) e auditoria de dados
  pessoais/CPF (`checar-dado-pessoal-em-dado.py`).
- **O deploy não roda em push** (política do §0): o job `deploy` só
  acontece em `workflow_dispatch` (botão "Run workflow" no Actions) ou via
  CLI manual (§3). Em 28/09 o job em push falhava com `No project
  specified` — o CLI 0.3.0 exige `--project controle-popular` e o runner
  não tem `guara link`; corrigido junto com o travamento do deploy em push.
- O workflow `mirror-gitlab.yml` espelha o repositório no GitLab
  (`gitlab.com/FinweeJur/controle-popular`, projeto 87027844) a cada push e
  todo domingo às 04:17 UTC, pelo mesmo `git push --mirror` de sempre: ele
  copia branches e tags e apaga do espelho o que saiu daqui. Usa o secret
  `GITLAB_TOKEN` (PAT com escopo `write_repository`, conferido em 29/09,
  **expira em 29/10/2026** — renovar antes, senão o espelho fica vermelho
  igual o Gitee ficava). O `mirror-gitee.yml` foi removido: o Gitee nunca
  teve os secrets criados e ficava falhando em todo push desde 28/09.
  - **Nesta máquina** (`home-pc`) o remote local já vem configurado e não
    usa token nenhum: `git remote add gitlab git@gitlab.com:FinweeJur/controle-popular.git`,
    autenticado por **deploy key** SSH com permissão de escrita (chave
    `~/.ssh/id_gitlab_cp`, registrada como chave do projeto). Para mandar o
    trabalho de uma sessão nova: `git push gitlab HEAD:main`.
- O workflow `mirror-hf.yml` espelha o HEAD no Hugging Face
  (`FinweeBR/controle-popular`) a cada push, pelo script
  `scripts/espelhar-hf.py`: só sobe o commitado, poda o que saiu do git
  e usa o secret `HF_TOKEN`. Os 30 arquivos versionados sob `.cache/`
  não sobem — o Hub proíbe caminho `.cache/` (limite da plataforma).

### 3. Deploy manual via Guara CLI
```bash
# Login na Guara CLI
guara login

# Status e logs do serviço
guara service status controle-popular-web-0b4895
guara logs controle-popular-web-0b4895 --tail 100

# Deploy manual a partir da branch atual
guara deploy --service controle-popular-web-0b4895
```

### Diagnosticar build que falha (aprendizado 02/10/2026)

`guara build-logs` tem **timeout de 30s no servidor**. Em build com muito log
(3 tentativas, ~30 min) a resposta estoura e o CLI devolve
`Could not reach GuaraCloud API` — que parece rede, mas é o teto de 30s do
servidor. Notas medidas:

- O `-d <id>` **curto** devolve `BAD_REQUEST`; use o **UUID completo**
  (`guara deployments list --json`).
- Para ler o log de verdade, chame o próprio cliente do CLI com timeout
  longo (script temporário; nunca imprime a chave). IDs do portal:
  projeto `bf90d097-7def-44f9-bff4-b610d209886d`, serviço web
  `6a817bb9-1485-4c4b-8248-bcd432839949`.
  `GET /api/v1/projects/<proj>/services/<svc>/deployments/<dep>/logs?limit=N&direction=backward`.
- `limit` pequeno (≤40) responde; grande estoura os 30s do servidor.
- O container de build do Guara tem **3 CPUs** → 3 workers no SSG.

O log de 02/10 mostrou o que derrubava o build, e cada um tem sua armadilha
no [ARMADILHAS.md](/ARMADILHAS.md):

- **Teto de 60s por página**: `/paraopeba/biblioteca` falhou nas 3 tentativas.
- Causa: `getCloudflareContext({ async: true })` no SSG subia wrangler/workerd.
- Correção: variante **sync** (lança na hora fora do Worker e cai no disco).
- Deploy `278e6430` subiu **healthy** depois da correção.

### Manter o site no ar (modo túnel)

O `next start` é o processo de produção. Se ele cair, o site fica fora.

```powershell
# Verificar se está rodando
Get-Process node | Where-Object { $_.CommandLine -match 'next start' }

# Iniciar oculto (o comando padrão do handoff)
Start-Process -FilePath "C:\DevCoder\controle-popular\apps\web\node_modules\.bin\next.cmd" `
  -ArgumentList "start","-p","3000" `
  -WorkingDirectory "C:\DevCoder\controle-popular\apps\web" `
  -WindowStyle Hidden

# Verificar túnel
& 'C:\DevCoder\tools\cloudflared.exe' --config 'C:\Users\Home\.cloudflared\config.yml' tunnel info controle-popular

# Reiniciar túnel (se mudar config.yml)
& 'C:\DevCoder\tools\cloudflared.exe' --config 'C:\Users\Home\.cloudflared\config.yml' tunnel service restart
```

### Domínios: Azure (principal) e Guara (secundário) — troca de 06/10/2026

O dono dividiu as casas: **`www.controlepopular.com.br` no Azure Container
Apps** e **`www.controlepopular.tech` no Guara Cloud**. Tudo por CLI:

```bash
# Azure: publicar (build da imagem no CI -> GHCR -> Container App, ~6 min)
gh workflow run azure-mirror.yml --ref main

# Azure: apenas o certificado do domínio (sem build, ~1 min)
gh workflow run azure-certificado.yml --ref main

# Trocar os CNAMEs entre as duas casas (pede confirmacao "TROCAR")
gh workflow run trocar-dominios.yml -f confirmar=TROCAR

# Guara: cadastrar um domínio custom (devolve o CNAME alvo)
guara domains add --domain www.controlepopular.tech \
  --project controle-popular --service controle-popular-web-0b4895 -y
```

Pontos que já custaram tempo:

- **CNAME fica COM proxy** (nuvem laranja): o certificado gerenciado do Azure
  já está vinculado (`SniEnabled`), então a Cloudflare fala com a origem em
  HTTPS. Confirme **SSL/TLS = Full (strict)**; em "Flexible" a origem do Azure
  recusa HTTP e o site devolve 502. O `TXT asuid.<host>` (validação) é sempre
  sem proxy.
- **Certificado antes do DNS.** A ordem que evita janela sem HTTPS é:
  `hostname add` → publicar o `TXT asuid` → `bind --certificate managed` com
  validação TXT (o site segue no ar no lado antigo) → só então trocar o CNAME.
  O valor do `TXT` sai daqui (não é segredo — é prova de posse do domínio):

  ```bash
  az containerapp show -g cp-app -n cp-web --query properties.customDomains -o json \
    | jq -r '.[] | "\(.name)  token=\(.validationToken)"'
  ```

  Se o `TXT` não puder ser publicado, o caminho é o CNAME apontando para o app
  e `--validation-method CNAME` — mas aí o site fica sem HTTPS até o
  certificado sair (erro 525 na Cloudflare).
- **Apex:** o Azure aceita, mas exige `A` para o IP estático do ambiente + `TXT
  asuid`; o Guara não aceita. Por isso as duas raízes vivem de redirect 301 no
  Cloudflare.
- **O token `CLOUDFLARE_API_TOKEN` do repo não faz `PATCH` de DNS** (erro 10405
  — esquema de autenticação). Troca de CNAME hoje é pelo painel, ou criando um
  token Zone→DNS→Edit.
- **`gh workflow run` roda o workflow do REF remoto**: editar o `.yml` local e
  disparar antes do `git push` usa a versão antiga, sem aviso.
- **Página dinâmica no Azure precisa de `DATABASE_URL` em runtime** (o
  `azure-mirror.yml` publica como segredo+env); sem ela, o que usa
  `unstable_noStore` responde vazio.

### Migrar domínio para Guara Cloud (controlepopular.com.br)

Quando o domínio customizado estiver configurado no Guara Cloud:

1. **No dashboard Guara Cloud:** Domain → Add Custom Domain → `controlepopular.com.br`
2. **No registrar do domínio:** criar CNAME apontando para o endpoint do Guara Cloud (ex: `controle-popular-web-0b4895-us-east-1.guaracloud.app`)
3. **No Cloudflare DNS:** remover o registro que aponta para Cloudflare Workers (se existir)
4. **Cloudflare Tunnel:** continuar ativo para `home-pc` como servidor 2 (pode usar subdomínio como `dev.controlepopular.com.br`)
5. **`next.config.ts`:** não muda — `basePath` e `assetPrefix` continuam vazios

**Ordem:** primeiro configurar no Guara Cloud, depois mudar o DNS, depois verificar com `dig controlepopular.com.br` e `curl -I https://controlepopular.com.br`.

Regras:
- **ATD (Bitdefender) desligado** durante operações longas (build, `next start`, deploy).
- **NUNCA** use `Set-Content`/`Get-Content` do PowerShell 5.1 em arquivos TS/TSX — corrompe UTF-8.
- Credenciais ficam em `.env.local`; token D1 é obrigatório para writes no modo túnel.

### Runbook — site fora do ar (502) [PLANO-RESILIENCIA-BOTS]

Mitigação genérica primeiro, causa depois (SRE Workbook cap. 9). Ordem:

1. **Espere 5 minutos.** O vigia (`ControlePopular_VigiaServidor_5min`, tarefa
   agendada) reinicia sozinho (cap de 3 reinícios/hora) e avisa o Telegram.
   Se o Telegram do vigia chegar com "🟢 restaurado", acabou — postmortem
   depois, não durante.
2. **Não voltou? Reinício manual:**
   `npx tsx scripts/agent-tools/publicar-tunel.mts` — mata o processo velho da
   porta 3000, sobe o `next start` e só sai com HTTP 200 local (90 s de
   tentativas). Ou o comando manual da seção acima.
3. **Não sobe?** O build provavelmente está torto: `npx tsx scripts/rotina-local.mts --so-build`
   reconstrói (as travas de contagem abortam antes de publicar site vazio).
   Log do servidor: `logs/next-start-*.log`.
4. **Cap de reinícios estourado (⛔ no Telegram)?** Bug de boot — o vigia
   para de reiniciar de propósito (SRE: vigia em loop é pior que servidor
   morto). Investigar o log antes de resetar `scripts/.vigia-reinicios.json`.
5. **Depois, postmortem**: `docs/incidentes/` (template lá), com **uma ação
   concreta** — que vira item da fila.

Referências: [postmortem 08/09](../incidentes/2026-09-08-next-start-morto.md),
[plano de resiliência](/docs/historico/planos/PLANO-RESILIENCIA-BOTS.md). O vigia também
denuncia o gatilho remoto morto (heartbeat `scripts/.heartbeat-gatilho`,
stale > 20 min).

## Ciclo de coleta

Coletores moram em `scripts/` e os ETL em `etl/`; a rotina os executa lendo os workflows `etl-*.yml`. As regras abaixo valem para todo coletor:

1. Pausa entre requisições (≥ 1 s onde a fonte exige), User-Agent que identifica o projeto honestamente (nunca UA de navegador falso), retomada por checkpoint e **fora da CI**.
2. Leia o `robots.txt` da fonte e **registre a decisão no cabeçalho do coletor** quando optar por seguir mesmo assim — há um caso no repositório (`www18.fgv.br` responde `Disallow: /`), feito a pedido do dev, com escopo reduzido e o raciocínio escrito.
3. Varra dado pessoal **antes de commitar** dado coletado: `apps/web/lib/sem-cpf-no-repo.test.ts` valida por mod-11 todo campo de texto em código/doc, e `scripts/checar-dado-pessoal-em-dado.py` varre o DADO ingerido — os diretórios em `DIRETORIOS_DADO`, no topo do script; ambos rodam no pre-push e na CI. Coletor novo que grava JSON a cada rodada entra em `DIRETORIOS_DADO` (nem o hook nem a CI passam `--extra` — essa flag só cobre um dump avulso de UMA rodada, rodado à mão). CPF em ementa oficial é redigido na própria ingestão.

O radar de notícias do Paraopeba roda **dentro** da rotina, antes do build — nunca existe coleta que não foi publicada. Regras medidas: guarda só título, veículo, data e link (nunca o corpo da matéria); coleta vazia não sobrescreve o arquivo bom; a data `gerado_em` aparece na tela; TJMG e MPMG ficaram de fora (RSS respondem 404 — medição em 16/08, remeça antes de decidir com ele).

## Coleta ambiental agendada

Instalada em 16/09/2026 na home-pc. O orquestrador é `scripts/rotina-ambiental.mts`; as fontes ficam registradas nele (não no schtasks). Pipeline por fonte: coletor python → piso de sanidade (contagem nova < 70% da rodada anterior descarta a rodada) → varredura de dado pessoal (hit descarta a rodada e alerta) → registro em `scripts/.cache/ambiental/rodada-<fonte>-latest.json`.

Cadências registradas por `scripts/instalar-agendamento-ambiental.ps1` (rodar uma vez como Administrador; tarefas `CP-ambiental-*`):

| Tarefa | Fonte (`--fonte`) | Cadência |
|---|---|---|
| `CP-ambiental-sigmine` | `sigmine` | semanal, dom 03h |
| `CP-ambiental-ibama-licen` | `ibama-licen` | semanal, qui 04h |
| `CP-ambiental-ibama-autos` | `ibama-autos` | mensal, dia 5 04h |
| `CP-ambiental-ana` | `ana` | mensal, dia 10 04h |

Coleta separada por `--fonte todas`; lock em `scripts/.cache/ambiental/.lock` (mais de 2 h é tratado como rodada morta). Falha isolada: uma fonte que falha não derruba as outras, e o Telegram (`scripts/.env`) recebe o alerta das falhas.

Coleta agendada **não publica**: o dado entra no site na próxima `rotina-local.mts --so-build` normal, com travas de piso e queda de páginas (ver "Publicar"). Não encadeie build no fim da coleta — publicar dado sem medir payload é a rota do incidente de 35,5 MiB.

## Publicar — passo a passo

### Rotina diária no home-pc (o caminho normal)

```bash
npx tsx scripts/rotina-local.mts --listar   # confira o que rodaria hoje, sem executar
npx tsx scripts/rotina-local.mts            # ETL → radar → build → travas → deploy
```

- `--sem-deploy` para antes de publicar; `--so-build` pula o ETL; `--so-etl` só coleta; `--dispatch` roda tudo ignorando a cadência; `--workflow`/`--job` limitam a rodada; `--forcar-deploy` atravessa o aviso de queda.
- A rotina **lê** os workflows em vez de repetir comandos. Os blocos `schedule:` **ficam** — são a fonte da cadência, apagá-los quebra a rotina em silêncio; um `if:` de formato desconhecido **aborta** em vez de pular.
- O bash é o do Git, resolvido a partir de onde o `git` está; `system32\bash.exe` (WSL) é recusado de propósito.
- Antes de tudo ela exige `DATABASE_URL` apontando para 127.0.0.1 em `etl/betim/.env` e `apps/web/.env.local` — nunca Neon (um build local com Neon já levou HTTP 402).
- Pré-requisitos da máquina: Postgres em 5432, venv em cada `etl/*`, Chromium do Playwright (`playwright install chromium`, sem `--with-deps`), `wrangler login` feito.

As travas que impedem publicar um site errado (o exit code do build não é o sinal de saúde — a contagem é):

| Trava | Valor | Significado |
|---|---:|---|
| Piso de páginas | < 1.000 aborta | 21 = build sem banco; 1.471 era o build correto (medição em 16/08 — remeça antes de decidir com ele) |
| Queda relativa | > 20% vs última aborta | pega tabela que esvaziou; `--forcar-deploy` atravessa o aviso |
| ETL inteiro no chão | 100% dos passos falham | é ambiente (bash, venv, credencial), não fonte — nada é construído |
| Asset grande | > 20 MiB avisa, > 25 MiB aborta | teto da Cloudflare; medido no build, antes de gastar o deploy |

### Build em outro PC (pedido pelo painel)

O pedido chega versionado em `apps/web/data/pedido-build.json`: quem pediu, por quê e o commit exato. Confira o `commitDoPedido` antes de buildar.

1. `git fetch` e `git checkout <commitDoPedido>` na máquina de build.
2. Restaure o dump no Postgres local (94 tabelas; sem pgvector, filtre as tabelas `embeddings` — nada no app as consulta). **Não confie no número da migration para saber o que falta — meça o estado do banco**: a numeração não é cronológica.
3. Crie `apps/web/.env.local` e `etl/betim/.env` com `localhost`, nunca Neon.
4. `npm ci` — nunca copie `node_modules` de uma máquina para outra.
5. `cd apps/web && npm run cf:deploy` — build + cache + publicação.

**O que nunca viaja entre máquinas:** `node_modules`, `.env*` com valor real, dumps, cookies de sessão de sites coletados, tokens. O `.env.example` versionado documenta as variáveis sem valores.

### GitHub Pages (legado)

Alvo alternativo, com gatilho **manual** e decisões em aberto — não é o caminho de publicação. O export estático fecha, mas mede 45.190 arquivos contra o teto de 20.000 (medição em 16/08 — remeça antes de decidir com ele): retomar o Pages exige resolver a emissão de payload RSC antes.

## Credenciais

| Onde | O quê |
|---|---|
| `apps/web/.env.local` | `DATABASE_URL` (localhost), `PAINEL_TOKEN` (painel de edição; fail-closed sem ele), `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_ID`, `CLOUDFLARE_D1_API_TOKEN` (modo túnel) |
| `etl/*/.env` | `DATABASE_URL` de cada ETL |
| ambiente do wrangler | `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`, ou `wrangler login` |
| `scripts/.env` | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` |
| `C:\Users\Home\.cloudflared\e0d8ef85-e1c2-4958-b503-d7cc71556876.json` | tunnel credentials |

Nunca commit: `.env.local`, `.env`, dumps, cookies, tokens, chaves. Regra imutável: na máquina de build, `DATABASE_URL` é 127.0.0.1, ponto — o egress da Neon (~0,4 GB por rodada num teto de 5 GB/mês) era queimado exatamente por essa leitura.

## Payload de legislação

O corpus de legislação ambiental tem 15.318 normas (8.570 MMA/Conama, 370 CNDH, 4.077 Siam, 2.232 Semad, 69 ALMG — medição em 16/08, remeça antes de decidir com ele). O vocabulário de esfera é `municipal | estadual | nacional | internacional` — **`federal` não existe**; a tela escreve "federais" como rótulo e conta por fonte.

O handoff: a rota entregava o corpus inteiro como props de componente de cliente — 35,5 MiB contra o teto de 25 MiB por asset, com o texto real em 4,7 MiB (inflação de 7,5×). O deploy travava no fim e o site **parava no tempo**: ETL passava, build passava, só a publicação morria. Conserto no ar desde 15/08: tupla em vez de objeto, dicionários para vocabulário fechado (`situacao` com 11 valores, `tipo` com 53, `orgao` com 174), prefixo de link em dicionário — 4,99 MiB de cache, 4,71 MiB de RSC, com teste de ida-e-volta por igualdade profunda (trocar posição de tupla grava campo errado sem erro de tipo).

O teto continua valendo: 25 MiB por asset, 3 MiB gzip de bundle, 20.000 arquivos. A resposta durável é o **índice estático fatiado**: fatias por grupo em `public/busca-indice/**`, geradas por `scripts/gerar-indice-busca.mts` e consumidas por `lib/busca/indice.ts` — resolve `sp/educacao` (21 MiB) junto. Regra: acima de ~2 mil linhas, coleção **nunca** vai como props de cliente — serve do índice fatiado ou pagina no servidor (`TabelaEstatica`).

## Incidentes que afetam a operação

| Incidente | Efeito | Tratamento |
|---|---|---|
| DNS de `api.cloudflare.com` irresolvível (01/09/2026) | deploy aborta no upload de assets (2.649/4.891); site pode ficar 502 se o `next start` não estiver de pé | conferir rede/DNS antes de reexecutar a rotina; manter `next start -p 3000` como origin do túnel (`config.yml` do `controle-popular`) |
| Asset 35,5 MiB (payload de coleção) | deploy trava no fim; site para no tempo | preflight de tamanho na rotina (aviso 20 MiB, teto 25 MiB) |
| API responde 200 e mente | filtro ignorado, esqueleto com `nome_ibge: null` | valide o conteúdo, nunca o status |
| Código IBGE 6 × 7 dígitos | 6 é o de 7 sem verificador (`3106705` = Betim; `3106200` = BH) | case por código, nunca por nome |
| Cor medida em HSL vs OKLCH | paleta é OKLCH; transição de fundo congela o contraste | injete `transition: none` e meça no espaço certo |

A lista completa (incluindo a regra editorial: o número vem do dado, o modelo só embrulha) está no AGENTS.md — leia antes de tocar no repositório.

## Origem

Este arquivo absorveu, em 16/08/2026:

- `docs/_historico/rotina-local.md` — **ENTREGUE** (→ `docs/_historico/`): rotina local, travas e armadilhas viraram as seções acima.
- `docs/_historico/build-em-outro-pc.md` — **ENTREGUE** (→ `docs/_historico/`): virou a seção "Build em outro PC".
- `docs/_historico/HANDOFF-PAYLOAD-LEGISLACAO.md` — **ENTREGUE** (→ `docs/_historico/`): virou a seção "Payload de legislação".
- `docs/_historico/RADAR-NOTICIAS-PARAOPEBA.md` — **ENTREGUE** (→ `docs/_historico/`): só o procedimento de coleta; a parte de fontes pertence ao doc de fontes.
- `docs/historico/planos/deploy-github-pages.md` — **ATIVO** (→ `docs/planos/`): alvo alternativo com decisões em aberto; não é procedimento diário.
