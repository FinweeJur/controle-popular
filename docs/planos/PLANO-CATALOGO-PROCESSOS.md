# Plano — Catálogo aberto de processos (Brumadinho, Rio Doce e outros casos)

> **Tipo:** PLANO
> **Domínio:** paraopeba, riodoce (catálogo aberto de processos judiciais)
> **Última medição:** 2026-12-18
> **Leitura estimada:** longa (> 15 min)
> **Relacionados:** [HANDOFF](/scripts/processos/HANDOFF.md), [COLETA-ETICA.md](../06-fontes/COLETA-ETICA.md), [FONTES-RIO-DOCE.md](../06-fontes/FONTES-RIO-DOCE.md), [QUALIDADES-DA-INFORMACAO.md](../04-arquitetura/QUALIDADES-DA-INFORMACAO.md)
> **Palavras-chave:** processos, catalogo, brumadinho, rio-doce, ufmg, datajud, coleta-etica, captura-assistida

## Sumário

- [Contexto](#contexto)
- [Decisões tomadas com o dono (17/12/2026)](#decisões-tomadas-com-o-dono-17122026)
- [Arquitetura](#arquitetura)
- [Etapas](#etapas)
- [Arquivos críticos](#arquivos-críticos)
- [Verificação](#verificação)
- [Riscos e pendências](#riscos-e-pendências)

## Contexto

O pedido: ter uma cópia open source da página **Íntegra dos Processos** do Projeto
Brumadinho UFMG (`projetobrumadinho.ufmg.br/integra-dos-processos`) que se atualize
sozinha por tarefa agendada. A cópia deve valer para Brumadinho, Rio Doce e casos
futuros, alimentar o Controle Popular, o Vaire e o Foz Juris, ter coleta ética e
custo zero, rodando só nesta máquina e no home-pc.

**Medido hoje (17/12/2026), no navegador:**
- A página lista **47 processos**: 5 "principais", 28 "anexos" (chamadas) e 14 de
  "cumprimento do acordo". **Os 5 principais estão com "Exibição suspensa
  temporariamente"** e não têm link. Os outros 42 apontam para
  `/processos/<slug>`, e cada um lista PDFs fatiados de 100 em 100 páginas em
  `/sites/default/files/AAAA-MM/<cnj> - p. X-Y.pdf`. Os arquivos que vi são de 2022.
- O `robots.txt` é o padrão do Drupal e **permite** `/processos/` e
  `/sites/default/files/`. **O HTTPS agora responde**: o
  `FONTES-BRUMADINHO-UFMG.md` de 13/08 dizia que ele recusava conexão, e isso
  precisa ser corrigido.
- Um item de cumprimento traz **nome de pessoa física** no título
  ("EXECUÇÃO <nome>", processo 5091044-71.2021.8.13.0024) e no slug.

**O que já existe e será reaproveitado:**
- Controle Popular: a rota `/paraopeba/documentos` usa os metadados do Solr da
  Plataforma UFMG (`lib/paraopeba/documentos.ts`). A rota `/paraopeba/pericia`
  existe. A zona `/riodoce` existe, e `/riodoce/processos` é um esqueleto que
  consulta o DataJud ao vivo. Os 8 números CNJ do Rio Doce já foram medidos em
  `docs/06-fontes/FONTES-RIO-DOCE.md`. Existem também o extrator
  `scripts/probrumadinho-extrair-texto.py` (pdfplumber com máscara de CPF), o
  guarda `scripts/checar-dado-pessoal-em-dado.py` (que já cobre `apps/web/data`) e
  a regra de coleta ética em `docs/06-fontes/COLETA-ETICA.md`.
- Regra da casa, gravada em `lib/judiciario/datajud.ts`: **o resultado do DataJud
  nunca é gravado em disco** quando a publicação é pública (Termo de Uso,
  cláusulas 3.8 e 3.9).
- Vaire: `vaire/coletor.py` tem política por fonte (`sempre`, `vinculada`,
  `exigir`). O `AGENTS.md` dele **proíbe raspar PJe/eproc/e-SAJ e baixar anexos
  automaticamente**.
- Foz Juris: tem `processos/services/datajud.py` e o comando
  `sincronizar_datajud`. O campo `Processo.cliente` aceita nulo.
- `X:\DevCoder\ZCodeProject\brumadinho-acervo`: só o esqueleto de 24/07. **Não
  será usado.** A wiki aponta um caminho antigo para ele em `C:\Users\…`.

## Decisões tomadas com o dono (17/12/2026)

1. **Portais com login: captura assistida.** O humano entra e navega. Uma extensão
   só salva, com um clique, o documento que está aberto. Nenhum robô percorre área
   logada, e as regras do Vaire e da coleta ética continuam valendo.
2. **Publicação: catálogo com link.** O que vai a público é número, rótulo, grupo,
   intervalo de páginas, tamanho, hash, data em que foi visto, data da mudança e
   link para o PDF oficial. Os PDFs ficam só no disco do home-pc.
   **Item suspenso pela UFMG não é baixado**, mesmo que a URL seja conhecida.
3. **Casa: Controle Popular.** O coletor fica em `scripts/processos/`, o catálogo em
   `apps/web/data/processos/` e as páginas em `/paraopeba/processos` e
   `/riodoce/processos`. O Vaire e o Foz Juris leem o mesmo catálogo.
4. **Sem LLM no cron.** A coleta é Python determinístico no Agendador de Tarefas.
   LLM só em lote manual, com Ollama local ou jcode. O OpenCode com Maritaca S5
   (pago) fica fora da tarefa agendada.

## Arquitetura

```
home-pc (24x7)                                    desktop (GPU, Vaire, Foz Juris)
┌───────────────────────────────┐                 ┌─────────────────────────────────┐
│ Agendador → rodar_ciclo.py    │                 │ Chrome/Edge + extensão "Acervo" │
│  1 coletar_processos.py       │                 │  (humano logado salva o PDF)    │
│    UFMG (HTTP educado)        │                 │        ↓                        │
│    lista curada (Rio Doce)    │  ←── Syncthing ─│ Downloads\acervo-entrada\       │
│  2 receber_entrada.py         │                 │                                 │
│  3 guarda CPF/segredo         │  ─── Syncthing →│ ACERVO (só leitura)             │
│  4 commit no branch           │                 │  ├ Vaire: fonte catalogo_processos│
│     dados/processos + push    │                 │  └ Foz Juris: importar_catalogo │
│  5 aviso no Telegram          │                 │ Ollama: resumo em lote (manual) │
└───────────────────────────────┘                 └─────────────────────────────────┘
        ↓ (o dono faz o merge e publica)
controle-popular: /paraopeba/processos · /riodoce/processos (DataJud ao vivo, nada gravado)
```

**Custo zero:** Python e `requests`/`bs4` (já em uso), Agendador do Windows,
Syncthing (livre), extensão sem empacotar (sem loja), GitHub (já em uso), Ollama
local e o bot de Telegram que já existe. A publicação usa o deploy atual do site,
sem infraestrutura nova.

## Etapas

### Etapa 0 — Sincronizar e medir (1 sessão curta)
- `git fetch` nos três repos antes de tudo, porque o checkout envelhece. No
  Controle Popular, trabalhar num worktree em branch próprio: a `main` tem hoje 17
  arquivos modificados de outras sessões. Conferir qual das três cópias do Foz
  Juris está em dia antes de tocar nele.
- Rodar um `HEAD` (com o UA da casa e pausa de 2 s) em todos os PDFs dos 42 itens
  com link e somar o `Content-Length`. Isso dá o tamanho do primeiro download.
  Conferir o espaço livre no home-pc. Se o acervo for para o `X:`, olhar também o
  `C:`, porque o X: é um VHD que mora no C:.
- Testar no DataJud (índice `api_publica_tjmg`) cada número de Brumadinho e
  registrar quais estão indexados.
- Atualizar `FONTES-BRUMADINHO-UFMG.md` (HTTPS voltou, 47 itens, 5 suspensos) e
  criar uma entrada no `FONTES.md`.

### Etapa 1 — Registro de casos e coletor (Controle Popular)
- `apps/web/data/processos/casos.json` é o registro. Cada caso tem `id`, `nome`,
  `zona` e a lista de fontes, cada fonte com `tipo`, `url`, `medido_em` e
  `licenca_nota`. Os dois primeiros casos:
  - `brumadinho`: fonte `ufmg_drupal`.
  - `rio-doce`: fonte `lista_curada`, com os 8 números de `FONTES-RIO-DOCE.md` e a
    citação de onde cada um saiu.
- `scripts/processos/coletar_processos.py --caso <id> [--simular] [--baixar]`, com
  um adaptador por tipo de fonte em `scripts/processos/fontes/`:
  - **`ufmg_drupal.py`** lê a página de índice e separa os grupos pelo título da
    seção. Detecta "Exibição suspensa" e marca `status: suspenso`. Valida o dígito
    verificador CNJ (mód. 97; reusar o validador que já existe no repo). Para cada
    item com link, lê a subpágina e faz `HEAD` nos PDFs (tamanho, `Last-Modified`,
    `ETag`). Usa GET condicional no índice.
  - **`lista_curada.py`** só normaliza e valida a lista que está no registro.
- Ética, escrita no cabeçalho do coletor: UA `finweejur/github artur colito`, pausa
  de 1,5 a 2 s por host, `robots.txt` lido no início, checkpoint para retomar, nunca
  na CI, e **nunca baixar item suspenso**. Item que volta a ser exibido vira
  `reexibido` e espera revisão humana antes de qualquer download.
- **Minimização (LGPD):** a função `rotulo_publico()` troca o título que nomeia
  pessoa física por "Execução individual (nome omitido)". Nesse item, o catálogo
  público linka só os PDFs (cuja URL tem apenas o número CNJ), não a subpágina com
  o nome no slug. Nomes de organizações ficam.
- **Saídas públicas:**
  - `apps/web/data/processos/<caso>.json`, com o agregado `COBERTURA_PROCESSOS`
    exportado à parte (regra §5.1: a página importa o agregado, não o array inteiro).
  - `apps/web/data/processos/mudancas.jsonl`, um registro por evento: `novo`,
    `alterado`, `removido`, `suspenso` ou `reexibido`.
- **Com `--baixar`, só no home-pc:** baixa só o que é novo ou mudou para
  `%ACERVO_DIR%\<caso>\<cnj>\` e calcula o sha256. Extrai o texto com a lógica de
  `probrumadinho-extrair-texto.py` (CPF mascarado antes de qualquer IA). Grava o
  índice privado em `%ACERVO_DIR%\indice.sqlite`. Antes de baixar, aborta se o
  espaço livre estiver abaixo do mínimo.
- **Testes** (pytest, com o HTML de hoje salvo como fixture): o parser acha os 47
  itens com 5 suspensos, a regra de nome omitido, o cálculo de diferença (rodar de
  novo dá zero mudanças, e um PDF a mais vira `alterado`) e a recusa de baixar item
  suspenso.

### Etapa 2 — Páginas públicas (Controle Popular)
- `lib/processos/catalogo.ts` com os tipos, o carregamento e um teste ao lado.
- `app/components/processos/TabelaProcessos.tsx`, reaproveitando `TabelaEstatica`
  e `BotoesExportar` (CSV com BOM). Agrupa como a UFMG. Mostra um selo "exibição
  suspensa pela fonte", "visto em / mudou em", link oficial ↗ e o botão
  "movimentação ao vivo", que usa a rota `/api/datajud` existente (nada gravado).
- `app/paraopeba/processos/page.tsx` é nova, com o crédito "Fonte: Projeto
  Brumadinho UFMG — Íntegra dos Processos" e a data em que foi visto.
- `app/riodoce/processos/page.tsx`: preencher o esqueleto com `rio-doce.json`.
- Fazer os registros obrigatórios de subrota: `lib/busca/paginas-portal.ts`,
  `lib/seo/contexto-pagina.ts`, `SeuNonoData.ts` e
  `scripts/gerar-rotas-sitemap.mts`. Depois, regerar o índice de busca.
- Incluir `apps/web/data/processos/*.json` na allowlist de
  `docs/planos/PLANO-ESPELHO-PUBLICO-V1.md`, para que a parte aberta saia também
  no espelho v1.

### Etapa 3 — Captura assistida (portais com login)
- **Extensão MV3** em `scripts/processos/extensao-acervo/`. Fica de fora do espelho
  público, como todo o `scripts/**`.
  - Permissões: só `activeTab` e `downloads`.
  - O popup sugere o caso e o número CNJ, extraído por regex da URL ou do título.
    Ao clicar, salva o PDF aberto em `Downloads\acervo-entrada\<caso>\<cnj>\`.
  - Não navega, não clica, não lê outras abas, não faz requisição própria e não
    toca em CAPTCHA.
  - Carregada "sem empacotar" no Chrome/Edge do desktop.
- `scripts/processos/receber_entrada.py` roda só no home-pc, que é o único que
  escreve no acervo. Valida o dígito verificador, deduplica por sha256 e move para
  `%ACERVO_DIR%\<caso>\<cnj>\capturado\`. Extrai o texto com CPF mascarado e grava
  `origem: captura-assistida`. **Documento de área logada nunca entra no catálogo
  público.**
- **Syncthing:** a pasta `acervo-entrada` vai do desktop para o home-pc, e a pasta
  `ACERVO` vai do home-pc para o desktop, onde fica só para leitura.
- Escrever a regra nos dois `AGENTS.md` (Controle Popular, em `COLETA-ETICA.md`, e
  Vaire): "área logada de tribunal: o agente não navega, só o humano; o agente
  pode, no máximo, abrir a página inicial da consulta".

### Etapa 4 — Agendamento no home-pc e publicação pelo git
- `scripts/processos/rodar_ciclo.py`, nesta ordem:
  1. `git pull --ff-only` num clone dedicado, no branch `dados/processos`;
  2. coletor com `--baixar` para cada caso do registro;
  3. receptor da entrada;
  4. `checar-dado-pessoal-em-dado.py` e varredura de segredo. **Se achar algo, não
     faz commit nem push e avisa**;
  5. commit usando `-F <arquivo>` (nunca `-m` com crase) e push **só do branch**,
     sem `main` e sem deploy;
  6. aviso no Telegram com o resumo do `mudancas.jsonl`. O token fica em variável
     de ambiente, nunca no repo.
- Venv próprio criado com o Python do sistema, porque o `python` do shell é o venv
  do Hermes.
- Agendador: Python com caminho absoluto, `-u`, log em arquivo e "executar assim
  que possível após início perdido".
  - `ColetaProcessos-Semanal`: domingo às 03:30, o ciclo completo.
  - `ReceberEntrada-Hora`: de hora em hora, só o receptor.
- O dono faz o merge de `dados/processos` e publica como hoje
  (`azure-mirror.yml`), conforme a regra "publicar só com pedido do dono".
- OpenCode: comando `.opencode/command/coleta-processos.md` que roda
  `--simular` e mostra o diff, preso ao modelo `ollama/qwen2.5:7b-instruct-q4_K_M`
  (custo zero, inferência local).

### Etapa 5 — Vaire (branch próprio, `master` intacto)
- Nova fonte `coletar_catalogo_processos` em `vaire/coletor.py`. Ela lê
  `mudancas.jsonl` e o índice do `ACERVO` sincronizado, por caminho definido em
  `config.yaml`. Entra em `POLITICA_FONTE` como `"catalogo_processos": "vinculada"`.
  Só entra o que bater com a nova chave `processos_vinculados` do caso. O fato
  carrega o caminho local do PDF e do texto extraído, para o agente jurídico ler.
- Preencher `processos_vinculados` de `processo-adpf1314-nae-stf-paraopeba`. Os
  números são escolha do dono, porque a ADPF é do STF e a ligação com os processos
  do TJMG é temática.
- Testes em `tests/`, um por comportamento: leitura, política, deduplicação por
  `(processo, hash)` e caso sem vínculo descartado.
- Atualizar a seção Rastreador do `AGENTS.md` do Vaire: incluir a fonte nova e a
  via de captura assistida, e manter a proibição de raspar portais.

### Etapa 6 — Foz Juris
- Novo comando `processos/management/commands/importar_catalogo_processos.py
  --arquivo <json> --caso <id> [--simular]`. Faz upsert por `numero_cnj` com
  `cliente=None` e `natureza=judicial`, e grava o tribunal a partir do segmento do
  número.
- Migração com um campo `origem_catalogo` (`CharField`, pode ficar em branco), para
  que esses processos possam ser filtrados e fiquem fora de cobrança e de telas de
  cliente.
- O `sincronizar_datajud` existente cuida das movimentações.
- **Conferir antes de ligar:** o Termo de Uso do DataJud exige uso não comercial
  (cláusulas 3.3 e 3.8, conforme a conformidade do Vaire), e o Foz Juris é um
  produto pago. Isso já vale para o uso atual dele. Decisão do dono.

### Etapa 7 — Receita para novos casos
1. Fase 0 do caso: medir as fontes e ler os termos e o `robots.txt`. Registrar tudo
   em `docs/06-fontes/FONTES-<CASO>.md`.
2. Uma entrada em `casos.json`. Escrever um adaptador novo só se o tipo de fonte for
   inédito.
3. Uma página em `app/<zona>/processos` usando `TabelaProcessos`.
4. Os números entram nos `processos_vinculados` do Vaire, se houver caso lá.

### Etapa 8 — Wiki (vault)
- Criar a subguia `Projetos/Controle Popular — Catálogo de Processos.md`.
- Em `Brumadinho Acervo.md`: corrigir o caminho, marcar o projeto como
  "substituído pelo catálogo" e registrar a contradição sobre o HTTPS.
- Atualizar `Wiki/index.md` (o Brumadinho Acervo hoje é página órfã) e fazer append
  em `Wiki/log.md`.

## Arquivos críticos
- **Controle Popular:**
  - novos: `scripts/processos/{coletar_processos,receber_entrada,rodar_ciclo}.py`,
    `scripts/processos/fontes/*.py`, `scripts/processos/extensao-acervo/`,
    `apps/web/data/processos/{casos.json,brumadinho.json,rio-doce.json,mudancas.jsonl}`,
    `apps/web/lib/processos/catalogo.ts`,
    `apps/web/app/components/processos/TabelaProcessos.tsx` e
    `apps/web/app/paraopeba/processos/page.tsx`;
  - editados: `apps/web/app/riodoce/processos/page.tsx`, os registros de rota,
    `docs/06-fontes/COLETA-ETICA.md` e `docs/planos/PLANO-ESPELHO-PUBLICO-V1.md`.
- **Vaire:** `vaire/coletor.py`, `config.yaml` do caso, `tests/`, `AGENTS.md`.
- **Foz Juris:** `processos/models.py` (com a migração) e o comando novo.

## Verificação
1. `python -I -m pytest scripts/processos` passa.
2. `coletar_processos.py --caso brumadinho --simular` contra a UFMG real dá 47
   itens, 5 suspensos e 42 com PDFs. A segunda rodada dá **0 mudanças**.
   o teste `test_catalogo_gravado_nao_contem_o_nome` passa (fixture com nome fictício).
3. `checar-dado-pessoal-em-dado.py` limpo. No `apps/web`: `npm run test:lib --
   --changed`, `sem-cpf-no-repo.test.ts`, `tsc` e `eslint` verdes.
4. Preview de `/paraopeba/processos` e `/riodoce/processos` em 390 px e no desktop:
   agrupamento, selo de suspenso, CSV, link oficial e "movimentação ao vivo"
   respondendo. Conferir na aba de rede que nada é gravado.
5. Extensão: capturar um PDF público da UFMG para `acervo-entrada`; o receptor
   ingere. Capturar o mesmo de novo não duplica.
6. home-pc: `schtasks /run /tn ColetaProcessos-Semanal` gera log, branch empurrado
   e mensagem no Telegram. Uma rodada com CPF falso numa fixture **não** empurra.
7. Vaire: `pytest tests/` e o pipeline com `--simular` mostram fatos do catálogo só
   no caso vinculado.
8. Foz Juris: `manage.py importar_catalogo_processos --simular`, depois para valer
   no banco de dev, `manage.py test processos` e `sincronizar_datajud` em um
   processo.

## Riscos e pendências
- O home-pc já ficou offline por semanas (ESTADO, 08/10). O ciclo recupera a rodada
  perdida, e o desktop pode rodar o mesmo script à mão.
- O tamanho do primeiro download só é conhecido na Etapa 0. Os 5 processos
  principais (os maiores) estão suspensos e ficam fora.
- O texto e os PDFs do site da UFMG têm "Todos Direitos Reservados". Por isso, o
  público recebe só metadados com link. O acervo de PDFs fica privado.
- Termo de Uso do DataJud × Foz Juris pago: decisão do dono (Etapa 6).
- O Vaire mantém as tarefas do Agendador desligadas até o filtro ser validado. A
  fonte nova não muda isso.
