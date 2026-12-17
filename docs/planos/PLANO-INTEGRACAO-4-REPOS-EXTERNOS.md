# Plano — integração de quatro repositórios externos ao Controle Popular

> **Tipo:** PLANO
> **Domínio:** global (dados de referência, validadores, captura de evidência e controle social de gastos)
> **Última medição:** 2026-12-17
> **Leitura estimada:** longa (> 15 min)
> **Relacionados:** [AGENTS.md](/AGENTS.md), [REGRA-EDITORIAL.md](../01-produto/REGRA-EDITORIAL.md), [QUALIDADES-DA-INFORMACAO.md](../04-arquitetura/QUALIDADES-DA-INFORMACAO.md), [ARQUITETURA.md](../04-arquitetura/ARQUITETURA.md), [COLETA-ETICA.md](../06-fontes/COLETA-ETICA.md), [FONTES.md](../06-fontes/FONTES.md), [REGRAS-DURAS.md](../03-desenvolvimento/REGRAS-DURAS.md), [VERIFICACAO-E-ENTREGA.md](../03-desenvolvimento/VERIFICACAO-E-ENTREGA.md), [ESTADO.md](../02-estado/ESTADO.md), [PLANO-AMBIENTAL-27-UF.md](PLANO-AMBIENTAL-27-UF.md)
> **Palavras-chave:** integracao, repositorios-externos, municipios, ibge, siafi, ddd, fuso, brazilian-utils, brutils, cpf, cnpj, cep, processo-cnj, salva-site, captura-de-evidencia, pdf, ocr, serenata-de-amor, ceap, rosie, indicio, licenca-mit, seguranca, privacidade

## Sumário

- [Propósito](#propósito)
- [Resumo executivo](#resumo-executivo)
- [O que já existe no portal](#o-que-já-existe-no-portal)
- [V1 — a proposta inicial](#v1--a-proposta-inicial)
- [Revisão crítica, repositório por repositório](#revisão-crítica-repositório-por-repositório)
- [V2 — versão final ajustada](#v2--versão-final-ajustada)
- [Fases de execução](#fases-de-execução)
- [Contratos de dados](#contratos-de-dados)
- [Segurança, privacidade e licenças](#segurança-privacidade-e-licenças)
- [Riscos e armadilhas](#riscos-e-armadilhas)
- [Decisões do dono](#decisões-do-dono)
- [Origem / Histórico](#origem--histórico)

## Propósito

Responder ao pedido de integrar quatro repositórios ao Controle Popular —
`kelvins/Municipios-Brasileiros`, `brazilian-utils/python`,
`ricarossetto/salva-site` e `okfn-brasil/serenata-de-amor` — com um plano
que **revê criticamente a proposta ingênua** e entrega uma **versão final
ajustada** ao que o portal já tem, às suas regras e ao risco de cada
dependência.

**Custo do plano: zero.** Os quatro projetos são MIT e públicos; o
processamento é local. Não há API paga, modelo pago nem GPU.

⚠️ Este documento **não autoriza coleta em produção, nem deploy**. Aprova o
desenho e a ordem. A execução começa pela Fase 0 — medir termos, `robots.txt`,
documentação pública e licença antes de qualquer requisição.

## Resumo executivo

A V1 ("importar os quatro repositórios") não passa na revisão: metade do que
eles oferecem já existe aqui, a outra metade traz riscos desnecessários.
A V2 troca "importar repositório" por **absorver a capacidade certa, no lugar
certo**.

| Repositório | O que é (medido em 17/12/2026) | Veredito | Entrega no CP |
|---|---|---|---|
| `kelvins/Municipios-Brasileiros` | CSV/JSON/SQL, 5.571 linhas, MIT; 1.298 estrelas; último push 10/12/2025 | ✅ **adotar parcialmente** | dados complementares (SIAFI, DDD, fuso, capital) num JSON compacto gerado por script próprio; IBGE segue canônico; nada de baixar em runtime |
| `brazilian-utils/python` (`brutils`) | biblioteca Python v2.5.0, MIT; 541 estrelas; último commit da `main` 30/10/2026 | ✅ **adotar parcialmente** | só validadores offline: CEP, telefone/DDD e processo jurídico em Python pinado, e porta TS de CEP/processo para o navegador; geradores e ViaCEP proibidos |
| `ricarossetto/salva-site` | extensão Chrome MV3 v0.3.2, MIT; 0 estrelas; criada em 24/11/2026, 3 commits | ⛔ **não incorporar como dependência** | absorver os requisitos numa captura própria com Playwright (PDF pesquisável + PNG + HTML + hash); extensão só em piloto isolado se o dono pedir |
| `okfn-brasil/serenata-de-amor` | Rosie/Jarbas em Django+Elm, MIT; 4.638 estrelas; último push 31/01/2024 | 🔄 **adotar o método, não o código** | regras determinísticas reescritas no ETL do Congresso, CEAP linha a linha, ressalva editorial e revisão humana antes de citar nome |

## O que já existe no portal

Medição de 17/12/2026 no checkout canônico. Ela é a régua da revisão
crítica: sem isto, "integrar" vira duplicar.

| Capacidade | Onde já mora | O que foi medido | O que falta |
|---|---|---|---|
| Base municipal | `apps/web/data/municipios-brasil.json` | 5.571 cidades, IDs únicos, campos `id`, `nome`, `microrregiao`, `mesorregiao`, `regiao_imediata`, `regiao_intermediaria`, `uf` | SIAFI, DDD, fuso, `capital`, latitude/longitude |
| Centróides | `apps/web/data/municipios-centroides.json` | 16.713 chaves (código IBGE, prefixo de 6 dígitos e slug) → `[lat, lon]` | não confundir com coordenada de sede/centroide oficial |
| Tabela de referência | `apps/web/lib/db/schema.ts` (`ref_municipios`) | `id_ibge`, `nome`, `uf`; migration `0092_ref_municipios_nacional.sql`; 5.571 linhas em 27 UF | campos complementares não entram no banco por enquanto |
| Validadores | `apps/web/lib/utilitarios/documentos.ts` e `lib/utilitarios/documentos.test.ts` | CPF, CNPJ e código IBGE de 7 dígitos, offline; testes com valores sintéticos/públicos | CEP, processo CNJ, telefone/DDD, natureza jurídica |
| Guarda de CPF | `apps/web/lib/sem-cpf-no-repo.test.ts` e `scripts/checar-dado-pessoal.py` | varredura mod-11 em código e docs; lista `SINTETICOS` | continua obrigatória em qualquer coisa nova |
| Validador Python | `scripts/bots/core/validador_mod11.py` | CPF mod-11 e anonimização de texto | documento CNPJ/CEP/processo |
| Captura de página | `scripts/agent-tools/escada-pagina.py` | Playwright headless, D3/D4 (busca no site e print PNG) | página inteira pesquisável, rolagem interna, estado de formulário, manifesto com hash |
| PDF no portal | `pdf-lib` em `apps/web/package.json`; `lib/congresso/oficio/render.ts`, `lib/denuncia/render-binario.ts`, `lib/judiciario/oficio/render.ts` | ofícios e documentos de denúncia gerados offline | captura de página de terceiro como prova |
| OCR | `scripts/bot-ocr-cpf-scanner.mts` | chama o binário `tesseract` instalado na máquina | OCR embutido no navegador |
| CEAP nacional | `apps/web/data/congresso-ceap-nacional.json` e `lib/congresso/ceap-nacional-dados.ts` | 2,45 MB; `geradoEm` 01/09/2026; fonte "Câmara dos Deputados / Brasil.IO (gastos-deputados)"; 1.445 parlamentares; 3.697.147 lançamentos analisados; totais por parlamentar, UF e tipo; `topFornecedores` com `cnpjCpfMascarado`; `ressalvaEditorial` | lançamentos linha a linha, indicadores de checagem, metodologia de sinais |
| Página da CEAP | `apps/web/app/congresso/cota-parlamentar/page.tsx` | tabela interativa; já mostra a ressalva de que CEAP é reembolso legal | seção de metodologia/sinais |

**Consequência direta:** o `Municipio-Brasileiros` não traz uma base nova —
os 5.571 IDs são exatamente os mesmos do JSON atual do portal (0 diferenças
nos dois sentidos, medido em 17/12/2026). O `brutils` não substitui os
validadores TypeScript, porque é Python. O `salva-site` não é um componente
do Next.js. O `serenata` não fala com o formato agregado da CEAP que o portal
publica hoje.

## V1 — a proposta inicial

A leitura literal do pedido produziria esta versão:

1. **Municípios:** baixar o CSV/JSON do `Municipios-Brasileiros` e usá-lo como
   base municipal nova, talvez consultando o GitHub no build.
2. **brazilian-utils:** adicionar `brutils` ao `requirements.txt` e usar as
   funções prontas — inclusive `generate_*` em testes e
   `get_address_from_cep` no atendimento.
3. **salva-site:** embutir ou indicar a extensão como "botão de salvar prova"
   do portal, ou dependência do time de coleta.
4. **serenata-de-amor:** portar Rosie/Jarbas (ou rodar o container) e exibir
   "gastos suspeitos" sobre a CEAP nacional já carregada.

Parece integração, mas cada item tem um defeito de origem. A revisão abaixo
mostra qual.

## Revisão crítica, repositório por repositório

### 1. `kelvins/Municipios-Brasileiros` — dado complementar, não base nova

**Medido em 17/12/2026.** Licença MIT; 1.298 estrelas, 640 forks; último
push em 10/12/2025. O repositório tem só `csv/` (estados e municípios),
`json/`, `sql/` e `scripts/validate_files.py`. O README diz "5.570
registros", mas `csv/municipios.csv` tem **5.571 linhas de dados** (5.572 com
cabeçalho) — o mesmo total do portal. Colunas: `codigo_ibge`, `nome`,
`latitude`, `longitude`, `capital`, `codigo_uf`, `siafi_id`, `ddd`,
`fuso_horario`. O histórico recente é de correções pontuais de nome e
inclusão de município via PR (por exemplo, "São Caetano" e "Boa Esperança do
Norte"); não há rotina automatizada de atualização contra o IBGE.

**O que ajuda de verdade.** SIAFI (código de 4 dígitos, com zero à esquerda —
"0139" para Rio Branco — precisa ser guardado como texto), DDD, fuso IANA,
sinal de capital e coordenadas. São campos que o portal não tem em
`municipios-brasil.json` nem em `ref_municipios`.

**O que não se sustenta na V1.**

- **Substituir a base atual:** além de duplicar 5.571 IDs, o portal já tem
  microrregião, mesorregião, região imediata/intermediária e 16.713 aliases de
  centróide. Trocar a base quebraria busca, globo e rotas por cidade.
- **Baixar no build ou em runtime:** cria dependência de terceiro e drift
  silencioso; o repositório é uma foto de 10/12/2025, não a fonte oficial.
  O próprio IBGE já é a fonte canônica de nome, UF e região.
- **Confiar no nome/UF:** o projeto já corrigiu erros de grafia por PR; nome
  de município é chave de busca do leitor. IBGE manda; Kelvins só complementa.
- **Contagem pelo README:** README e CSV discordam (5.570 × 5.571). A régua é
  a chave, validada por código IBGE de 7 dígitos (mod-10).
- **Licença:** MIT exige atribuição, não é domínio público.

**Decisão final.** Script próprio, commit do Kelvins fixado, gera um JSON
compacto de complemento com proveniência e teste contra o IBGE/código
mod-10. Não copiar o SQL nem o CSV para o repositório do portal.

### 2. `brazilian-utils/python` (`brutils`) — validadores, nunca geradores nem rede

**Medido em 17/12/2026.** Licença MIT; 541 estrelas, 129 forks; versão 2.5.0
no `pyproject.toml`; Python `^3.10`; dependências de runtime `holidays`,
`num2words` e `coverage`. Último commit da `main` em 30/10/2026. Cobre CPF,
CNPJ, CEP, telefone, e-mail, data, CNH, placa, PIS, processo jurídico,
RENAVAM, título eleitoral, IBGE, feriados, moeda, natureza jurídica e
passaporte.

Três pontos medidos no código-fonte pesam na decisão:

- `brutils/cep.py` tem `get_address_from_cep`, que faz `urlopen` no ViaCEP —
  **manda o CEP digitado para um terceiro**.
- O pacote expõe geradores (`generate_*`) de CPF, CNPJ, CNH, PIS, placa etc.
  Documento gerado é válido por mod-11 e pode acionar a guarda de CPF do
  repo ou, pior, virar dado falso em seed/teste/demonstração.
- O validador de processo jurídico lê uma tabela JSON de tribunais/foros a
  cada chamada, e a tabela de natureza jurídica é uma cópia da regra da
  Receita Federal — útil, mas é dado que envelhece.

**O que o portal já cobre.** CPF, CNPJ e IBGE em TypeScript puro e offline
(`lib/utilitarios/documentos.ts`), CPF mod-11 em Python
(`scripts/bots/core/validador_mod11.py`) e duas guardas contra vazamento de
CPF. Não faz sentido reimportar CPF/CNPJ só para ter outra implementação.

**O que ajuda de verdade.** CEP só de formato (sem rede), número único de
processo CNJ com dígito verificador e coerência de tribunal/segmento na versão
da biblioteca, telefone/DDD (combinado com o DDD municipal do item 1),
natureza jurídica (código `409-0` etc.) e, se necessário, PIS/RENAVAM/CNH
para conferência de qualidade em ETL. Nada disso precisa de rede.

**O que não se sustenta na V1.**

- **Levar `brutils` para o app web:** é Python; o navegador precisa de função
  pura em TS. O `/tecnologia` promete verificação **offline** — chamar ViaCEP
  quebraria a promessa e enviaria dado do leitor a terceiro.
- **Usar `generate_*`:** documento sintético só existe para teste controlado e
  documentado na lista `SINTETICOS`; gerador aberto no código de produção é
  risco de fraude e falso positivo na varredura.
- **Dependência inteira sem pin:** traz `holidays`/`num2words`/`coverage`
  para quem só quer conferir CEP; versão futura pode mudar tabela ou
  comportamento. Se depender, que seja **pinada e encapsulada**.
- **Validação de processo como verdade:** formato/segmento não prova que o
  processo existe; o testemunho da tela precisa dizer isso, como já faz o
  verificador de CPF/CNPJ.

**Decisão final.** Usar `brutils==2.5.0` **somente** em scripts Python de
ETL, atrás de um invólucro com lista branca de funções, proibindo geradores e
funções de rede. No navegador, portar só CEP e processo CNJ para um módulo TS
offline e testado, e estender o verificador do `/tecnologia` sem rede.

### 3. `ricarossetto/salva-site` — o requisito é bom, o fornecedor é cedo demais

**Medido em 17/12/2026.** Licença MIT; 0 estrelas, 0 forks; criado e
desenvolvido em 24/11/2026 (3 commits, versão 0.3.2); extensão Chrome/Edge/
Brave Manifest V3. Permissões: `activeTab`, `downloads`, `offscreen`,
`scripting`, `storage`, `webNavigation` e `optional_host_permissions` para
`https://*/*` e `http://*/*`. Captura página inteira, painéis com rolagem
interna, `<embed>`/`<iframe>` e campos preenchidos; monta PDF pesquisável com
`pdf-lib`, fonte Noto Sans e OCR local com `tesseract.js` em WASM; mascara
`input type=password` e exclui do texto; PDF fica em IndexedDB por 24 horas.
O `content.js` tem cerca de 34 KB.

**O que ajuda de verdade.** A lista de requisitos: rolagem interna,
formulário preenchido, frame incorporado, camada de texto pesquisável, OCR
opcional, mascaramento de senha, tudo local. O portal hoje só tem print PNG
simples no LinkMender e PDFs gerados por `pdf-lib` para ofícios/denúncias —
não tem captura de página de terceiro com cadeia de custódia.

**O que não se sustenta na V1.**

- **"Integrar ao portal" como componente:** extensão de navegador não roda no
  servidor nem vira rota Next.js; exigiria distribuição por loja ou sideload,
  suporte por navegador e treinamento de leitor. Não é dependência do produto.
- **Risco de cadeia de suprimentos:** três semanas de vida, um autor, zero
  estrelas, permissão opcional para qualquer `http`/`https` e injeção de
  content script. Para uma equipe que abre portais judiciais, LAI e de
  pessoa física, instalar isso sem auditoria é trocar conveniência por
  exposição.
- **Dado pessoal no PDF:** o recurso de preservar formulário preenchido é
  exatamente o que captura CPF, saúde e dados de processo. Regras 5.2 e 5.8:
  dado pessoal não vaza para repo, chat ou upload automático. Se um dia for
  usado, precisa de filtro e aviso, não de upload para R2.
- **Já temos as peças:** Playwright (`escada-pagina.py`), `pdf-lib` e
  Tesseract local estão no repo. O caminho mais curto é um script próprio com
  User-Agent honesto e manifesto de hash — cadeia de custódia que a extensão
  não assina.

**Decisão final.** Não incorporar a extensão como dependência nem oferecê-la
ao leitor. Absorver os requisitos num script próprio de captura de evidência.
Se o dono quiser, um piloto de 1 dia com a release 0.3.2 fixada e SHA-256, em
perfil isolado, só em página pública, sem senha nem formulário sensível —
decisão registrada antes de qualquer adoção.

### 4. `okfn-brasil/serenata-de-amor` — método valioso, código parado

**Medido em 17/12/2026.** Licença MIT; 4.638 estrelas, 653 forks; não
arquivado; 68 issues abertas; último push em 31/01/2024 (atualização de
README); o próprio README diz que Rosie/Jarbas recebem menos atualizações e
aponta o Querido Diário como projeto ativo. Stack Django + Elm + Celery +
bot do Twitter, com 413 itens na árvore. Os classificadores da Rosie são
pequenos e legíveis:

- **Empresas irregulares:** `situation` em BAIXADA/NULA/SUSPENSA/INAPTA e
  `situation_date` anterior à data da despesa.
- **Despesa eleitoral:** `legal_entity` igual a
  `409-0 - CANDIDATO A CARGO POLITICO ELETIVO`.
- **Limite de subcota mensal:** limites fixos de 2013–2017 codificados na
  classe — desatualizados hoje.
- **Preço de refeição fora do padrão:** `KMeans(n_clusters=3)` sem
  `random_state`, limiar média + 4σ (ou média + 3σ para empresa conhecida).
- **Velocidade viajada:** `geopy.distance.vincenty` (removido em `geopy`
  novo) e polinômio de grau 3 sobre despesas × distância.
- **CPF/CNPJ inválido** no núcleo (`core`).

**O que o portal já tem.** CEAP nacional **agregada** por parlamentar, UF,
tipo de despesa e top fornecedores mascarados, com ressalva editorial de que
reembolso legal não presume irregularidade. Não há despesa linha a linha,
situação cadastral da empresa na data nem texto/URL de recibo.

**O que não se sustenta na V1.**

- **Importar Django/Elm/Jarbas/Celery/bot:** é outro produto, outra stack e
  outro banco, parado desde 2024. O portal já tem front, banco e rotina.
- **"Gastos suspeitos" automáticos:** a regra editorial manda: "o número vem
  do dado; o modelo, se houver, só embrulha"; junção é ponto de partida para
  investigar, não achado. Exibir nome de parlamentar como suspeito por um
  KMeans sem semente ou por limite de 2017 é dano reputacional e risco
  jurídico, com falso positivo provável.
- **Dado pessoal:** lançamento linha a linha de CEAP traz documento de
  fornecedor pessoa física. CPF bruto nunca entra no repo; o portal já
  mascara (`cnpjCpfMascarado`) e precisa manter.
- **Reprodutibilidade:** `KMeans` sem `random_state`, dependências antigas e
  `vincenty` removido tornam a saída de hoje diferente da de amanhã. Indício
  publicado precisa de regra versionada, base com hash e teste.
- **Fonte:** antes de coletar linha a linha é preciso medir os dados abertos
  da Câmara, termos, `robots.txt` e documentação pública; a planilha antiga
  do Serenata não é fonte.

**Decisão final.** Adotar o **método**, não o código: reescrever as regras
pequenas em Python no ETL do Congresso, com regras determinísticas primeiro,
estatísticas depois, tudo versionado, com ressalva e revisão humana antes de
citar parlamentar. Atribuição MIT nos módulos derivados.

## V2 — versão final ajustada

| Repositório | Decisão | Entra | Onde mora | Não entra / proibição | Licença |
|---|---|---|---|---|---|
| `Municipios-Brasileiros` | adotar parcialmente | `siafi_id` (texto, 4 dígitos), `ddd`, `fuso_horario`, `capital`, coordenada só se validada | `scripts/etl/municipios/gerar-complemento-municipal.py`, `apps/web/data/municipios-complemento.json`, `apps/web/lib/municipios/complemento.ts` + teste | nome/UF/região do Kelvins como canônico; substituir base; baixar no build/runtime; copiar SQL/CSV bruto | MIT: atribuição no cabeçalho e nos metadados do JSON |
| `brazilian-utils/python` | adotar parcialmente | CEP offline, processo CNJ, natureza jurídica, DDD/telefone; função pura em TS para CEP e CNJ | `requirements.txt` (pin `brutils==2.5.0`), `scripts/lib/validadores_br.py` + teste, `apps/web/lib/utilitarios/validadores-br.ts` + teste, extensão de `TipoDocumento` em `documentos.ts` e no `/tecnologia` | `generate_*`, `get_address_from_cep`/ViaCEP, duplicar CPF/CNPJ no navegador, rodar biblioteca Python no bundle web | MIT: manter aviso de licença |
| `salva-site` | não incorporar; absorver requisitos | captura própria: PDF pesquisável da página inteira, PNG, HTML renderizado e `manifest.json` com SHA-256 | `scripts/agent-tools/capturar-evidencia.py` + teste/ajuda | extensão como dependência, serviço ou requisito do leitor; permissão ampla de host; salvar formulário sensível; upload automático | ideias sob MIT; se copiar trecho, citar autoria e licença |
| `serenata-de-amor` | adotar método | ETL linha a linha da CEAP, regras determinísticas e estatísticas versionadas, indicadores com ressalva e página de metodologia | `scripts/etl/congresso/coletar-ceap-lancamentos.py`, `scripts/etl/congresso/indicadores_ceap.py`, `apps/web/data/congresso-ceap-indicadores.json`, seção em `apps/web/app/congresso/cota-parlamentar/` | Django, Elm, Jarbas, Celery, bot do Twitter, código Rosie como dependência; "suspeito" automático; CPF bruto; limiar de 2017 | MIT: atribuição nos módulos derivados |

**O que mudou da V1 para a V2.**

1. De "quatro dependências importadas" para **duas entradas de dado/código e
   duas de método/requisito**.
2. Uma fonte canônica por campo: **IBGE** para município; **Câmara/Receita**
   para CEAP e situação cadastral; Kelvins e Serenata só complementam ou
   inspiram.
3. Dependência mínima e **pinada**, sem nada novo no bundle do app web, e
   validador sempre **offline**.
4. Evidência com **cadeia de custódia** (hash + metadados) em script próprio,
   sem extensão de terceiro não auditada.
5. CEAP sai de "suspeitos" para **sinais explicáveis**, com regra versionada,
   base com hash, ressalva visível e revisão humana antes de nome.

## Fases de execução

Ordem por custo/benefício e risco baixo primeiro. Total estimado: **5 a 9 dias
de trabalho**, custo zero. Nenhuma fase autoriza deploy.

### Fase 0 — Medição e trava de fonte (0,5 dia)

- Fixar o commit do Kelvins e o SHA-256 do CSV usado; registrar no cabeçalho
  do gerador e nos metadados do JSON.
- Medir dados abertos da Câmara para CEAP linha a linha (endpoint, termos,
  `robots.txt`, documentação, licença, periodicidade) e a situação cadastral
  de CNPJ da Receita Federal. Se a fonte proibir coleta automatizada, a Fase 4
  para ali e o plano volta ao dono.
- Se houver piloto do `salva-site`: registrar tag 0.3.2, SHA-256 do zip,
  perfil de navegador isolado e página pública de teste.
- Levar as decisões do dono (seção própria) para registro.

**Aceite:** nenhuma requisição de produção; nota curta no cabeçalho do
primeiro script de cada frente com fonte, data, licença e limites lidos.

### Fase 1 — Complemento municipal (0,5 a 1 dia)

- Criar `scripts/etl/municipios/gerar-complemento-municipal.py`: lê o CSV
  fixado (ou cache local), valida código IBGE mod-10, confere a interseção
  com `apps/web/data/municipios-brasil.json`, grava
  `apps/web/data/municipios-complemento.json` em formato compacto e com
  metadados de fonte/commit/licença.
- Criar `apps/web/lib/municipios/complemento.ts` (leitura tipada, busca por
  código, fallback nulo) e teste ao lado.
- Usar primeiro onde o campo já falta: DDD na normalização de telefone, fuso
  em data do diário oficial, SIAFI em cruzamento federal, `capital` em filtro.
- Não tocar em `municipios-brasil.json` nem em `municipios-centroides.json`.

**Aceite:**

- 5.571 códigos, todos aprovados por `validarCodigoIBGE`; 27 UF; nenhum DDD,
  fuso ou SIAFI vazio; todos os fusos aceitos por `Intl.DateTimeFormat`.
- Amostras: Belo Horizonte (`DDD 31`, `SIAFI 4123`, `America/Sao_Paulo`,
  capital), Betim (`DDD 31`, `SIAFI 4133`), Rio Branco (`America/Rio_Branco`),
  Fernando de Noronha (`America/Noronha`), São Paulo (`DDD 11`, `SIAFI 7107`).
- `npx vitest run lib/municipios` e `npx tsc --noEmit` verdes.
- `SIAFI` com zero à esquerda preservado como texto.

### Fase 2 — Validadores offline (0,5 a 1 dia)

- Adicionar `brutils==2.5.0` ao `requirements.txt`, com comentário dizendo
  que é só para ETL Python e que geradores/ViaCEP são proibidos.
- Criar `scripts/lib/validadores_br.py` com lista branca
  (`validar_cep`, `formatar_cep`, `validar_processo_cnj`,
  `consultar_natureza_juridica`), sem expor `generate_*` nem
  `get_address_from_cep`. Teste garante que o invólucro não importa essas
  funções e que nenhuma chamada sai para a rede.
- Criar `apps/web/lib/utilitarios/validadores-br.ts` com CEP (8 dígitos,
  formatar, sem consulta) e número único de processo CNJ (20 dígitos, dígito
  verificador e coerência de segmento/tribunal), tudo offline, com teste
  sintético documentado.
- Estender `apps/web/lib/utilitarios/documentos.ts` e a ferramenta do
  `/tecnologia` para aceitar CEP e processo, mantendo CPF/CNPJ/IBGE como
  estão. O texto da tela continua: valida o formato, não prova existência.

**Aceite:**

- `npx vitest run lib/utilitarios` e `npx tsc --noEmit` verdes.
- Nenhum `generate_` nem `urlopen`/ViaCEP no caminho novo; nenhuma
  requisição de rede no teste.
- `npx vitest run lib/sem-cpf-no-repo.test.ts` e
  `python scripts/checar-dado-pessoal.py` verdes; números de teste sintéticos
  na lista permitida e justificados no cabeçalho.

### Fase 3 — Captura de evidência (1 a 2 dias)

- Criar `scripts/agent-tools/capturar-evidencia.py`, no molde do
  `escada-pagina.py`: Chromium headless do Playwright, uma URL por chamada,
  timeout curto, User-Agent honesto (`finweejur/github artur colito` ou o UA
  já usado pelo LinkMender, registrado).
- MVP: `page.pdf()` (PDF pesquisável com texto real), print PNG de página
  inteira, HTML renderizado e `manifest.json` com URL original/final,
  data/hora UTC, UA, status HTTP, título, versão do script e SHA-256 de cada
  arquivo.
- Regras: não preencher formulário, não clicar em login, não passar de
  CAPTCHA, não capturar área autenticada, respeitar termos e `robots.txt` do
  alvo; guardar localmente (nunca enviar sozinho para R2).
- Fase 3B, só se houver demanda: expandir painéis com rolagem interna por
  injeção de CSS/JS antes do PDF e capturar frames autorizados; OCR via
  Tesseract local só para imagem sem texto.
- O piloto `salva-site` (se aprovado) é trilha separada: release fixada,
  perfil isolado, página pública; o resultado vira nota comparativa — não
  entra em `package.json` nem em CI.

**Aceite:**

- Execução numa página pública de teste gera a pasta com os quatro arquivos,
  e o hash do `manifest.json` confere com o arquivo em disco.
- PDF tem texto extraível (busca por uma palavra conhecida da página).
- Script roda só por chamada manual; fora de CI; não há dependência nova no
  `apps/web/package.json`.

### Fase 4 — CEAP: sinais explicáveis (3 a 5 dias)

- **4a. ETL linha a linha.** Após a medição da Fase 0, criar
  `scripts/etl/congresso/coletar-ceap-lancamentos.py`: dado bruto fica fora
  do repo (pasta ignorada/temporária), com checkpoint, ritmo de 1–2 s por
  host e UA honesto. Normalizar em chave estável de despesa; mascarar
  documento de pessoa física; registrar data e hash da base.
- **4b. Regras determinísticas primeiro.** Módulo
  `scripts/etl/congresso/indicadores_ceap.py` com registro versionado de
  regras, cada uma com `id`, `nome`, `descricao`, `baseLegal` (norma e
  vigência), `fonte`, `limiar`/parâmetro, `dataVigencia`:
  - `documento_invalido` — CNPJ/CPF que não passa no verificador; saída
    mascarada.
  - `natureza_eleitoral` — natureza jurídica 409-0.
  - `empresa_irregular_na_data` — situação BAIXADA/NULA/SUSPENSA/INAPTA com
    data anterior à despesa, usando foto datada da Receita.
  - `limite_subcota_mensal` — limites **atuais** da Câmara por subcota e
    vigência, não os números de 2013–2017 do Rosie.
- **4c. Regras estatísticas depois, com reprodutibilidade.** Se os dados
  tiverem coordenada: `preco_refeicao_fora_padrao` (estatística robusta ou
  semente fixa; documentar limiar) e `velocidade_viajada_anomala` (distância
  geodésica, não `vincenty`). Rotular como "indício estatístico", nunca como
  irregularidade.
- **4d. Saída e tela.** Gerar
  `apps/web/data/congresso-ceap-indicadores.json` com metadados, ressalva,
  regras e agregados (por regra, UF, partido e tipo de despesa). Em
  `apps/web/app/congresso/cota-parlamentar/`, nova seção "Sinais para
  checagem" com a ressalva colada ao número, link para metodologia e fonte.
  Primeira publicação **só com agregados**; nome de parlamentar só depois de
  revisão humana de amostra e ordem do dono, com direito de resposta.
- **4e. Fonte do texto.** Registrar cada regra derivada da Rosie com
  atribuição MIT no cabeçalho do módulo.

**Aceite:**

- Somas de controle reconciliam com a CEAP nacional publicada (diferença
  explicada por período/fonte); totais por regra ≥ 0; nenhum CPF bruto no
  JSON nem em log.
- Teste de unidade para cada regra com casos sintéticos (um positivo, um
  negativo, um limítrofe); versão da regra e hash da base no JSON.
- `python scripts/checar-dado-pessoal.py` e a varredura de dado
  (`scripts/checar-dado-pessoal-em-dado.py`) verdes antes do commit.
- `npx tsc --noEmit`, `npx vitest run` do que mudou e
  `python scripts/validar-documentacao.py` verdes.

## Contratos de dados

### `apps/web/data/municipios-complemento.json`

```json
{
  "fonte": "https://github.com/kelvins/Municipios-Brasileiros",
  "licenca": "MIT",
  "commit": "<sha-da-main-fixado>",
  "sha256Csv": "<hash>",
  "geradoEm": "2026-12-17",
  "campos": ["siafi", "ddd", "fuso", "capital"],
  "itens": {
    "3106200": ["4123", 31, "America/Sao_Paulo", true]
  }
}
```

Regra: `siafi` é string de 4 dígitos; `fuso` é IANA; `capital` é booleano;
chaves são códigos IBGE de 7 dígitos. Nome e UF não entram.

### `apps/web/data/congresso-ceap-indicadores.json`

```json
{
  "geradoEm": "2026-12-17T00:00:00Z",
  "fonte": "Câmara dos Deputados — dados abertos da CEAP",
  "hashBase": "<sha256-do-arquivo-normalizado>",
  "versaoRegras": "2026.1",
  "ressalvaEditorial": "Indício é ponto de partida para checagem; não é conclusão de irregularidade. Despesas da CEAP são reembolsos legais fiscalizados pela Câmara.",
  "regras": [
    {
      "id": "documento_invalido",
      "tipo": "deterministico",
      "descricao": "Fornecedor com CNPJ/CPF que não passa no dígito verificador.",
      "baseLegal": "...",
      "fonte": "...",
      "limiar": null
    }
  ],
  "agregado": {
    "porRegra": {},
    "porUf": {},
    "porPartido": {},
    "porTipoDespesa": {}
  },
  "porParlamentar": null
}
```

`porParlamentar` só deixa de ser nulo depois do portão humano; até lá, o
portal mostra método e contagem agregada.

## Segurança, privacidade e licenças

- **Cadeia de suprimentos:** versão/commit/hash pinados; `brutils==2.5.0`;
  nenhum download em build/runtime; nenhuma extensão de terceiro no fluxo de
  produção. Licenças MIT preservadas em cabeçalho, metadados e, se houver
  cópia de trecho, no aviso completo.
- **Privacidade:** validador nunca sai para a rede; proibido ViaCEP e
  `urlopen`; proibido `generate_*` em produção; CPF bruto não entra em JSON,
  log, teste ou doc; captura de formulário sensível não é feita; evidência
  fica local até decisão explícita.
- **Editorial:** seguir [REGRA-EDITORIAL.md](../01-produto/REGRA-EDITORIAL.md) —
  o número vem do dado, o modelo só embrulha; ressalva colada ao número,
  lacuna declarada, junção não é achado.
- **Coleta ética:** termos de uso, `robots.txt`, documentação pública e
  licença lidos antes de acessar; UA honesto; 1–2 s por host; checkpoint;
  sem burlar login, CAPTCHA, paywall ou rate limit. Ver
  [COLETA-ETICA.md](../06-fontes/COLETA-ETICA.md).
- **Custo:** tudo local e público; nenhum modelo pago; nenhuma API cobrada
  por token sem autorização prévia (regra 5.17).
- **Publicação:** commit e push salvam o trabalho; deploy só com ordem do
  dono (regra 5.7.1).

## Riscos e armadilhas

| Risco | Onde aparece | Mitigação na V2 |
|---|---|---|
| Kelvins divergir do IBGE ou ter grafia errada | nome de cidade na busca | IBGE canônico; Kelvins só completa; nome nunca vem dele |
| Perda de zero à esquerda no SIAFI | "0139" virando 139 | guardar como texto; teste com Rio Branco |
| `brutils` envelhecer tabela ou mudar API | processo CNJ, natureza jurídica | versão pinada; wrapper; teste; data no metadado; não prometer existência |
| Numeração sintética acionar guarda de CPF | testes e docs | valores da lista `SINTETICOS`, justificados; rodar guarda antes do commit |
| Extensão de terceiro capturar sessão/dado | equipe, portais sensíveis | não incorporar; script próprio; piloto isolado opcional |
| Indício de CEAP virar acusação | página do Congresso | regra versionada, hash, ressalva, agregado primeiro, revisão humana |
| Fonte da Câmara/Receita proibir ou mudar | ETL da Fase 4 | Fase 0 mede termos/`robots.txt`; se proibir, para e volta ao dono |
| Peso do JSON novo no build | bundle/data | JSON compacto; leitura só no servidor onde precisar; sem baixar em runtime |
| Trabalho alheio no checkout principal | commit | worktree próprio e `git commit --only` por caminho |

## Decisões do dono

1. **Fases 1 e 2** (complemento municipal e validadores offline): aprovar?
   *Recomendação: sim — baixo risco, ganho imediato.*
2. **Fase 3** (captura própria de evidência): aprovar o script próprio? Quer
   também o piloto isolado do `salva-site` 0.3.2? *Recomendação: script
   próprio sim; piloto não, salvo demanda de campo.*
3. **Fase 4** (CEAP): publicar primeiro **só agregados + metodologia**?
   Nomes de parlamentares só após revisão humana? *Recomendação: agregado
   primeiro; nome só com revisão e direito de resposta.*
4. **Dependência `brutils`:** aceitar `brutils==2.5.0` no `requirements.txt`
   atrás do invólucro? *Recomendação: sim, pinado; alternativa é copiar as
   funções puras com atribuição, mais manutenção.*
5. **Execução:** autorizar o início das fases aprovadas? O plano não autoriza
   coleta em produção nem deploy.

## Origem / Histórico

- **17/12/2026 — plano criado.** Pedido do dono: integrar
  `kelvins/Municipios-Brasileiros`, `brazilian-utils/python`,
  `ricarossetto/salva-site` e `okfn-brasil/serenata-de-amor` ao Controle
  Popular, com revisão crítica e versão final ajustada.
- Medições feitas no mesmo dia por API/arquivos públicos do GitHub e pelos
  arquivos do checkout canônico: contagem de 5.571 IDs iguais entre o JSON
  do portal e o CSV do Kelvins; 16.713 chaves de centróides; conteúdo do
  `congresso-ceap-nacional.json` (1.445 parlamentares, 3.697.147 lançamentos
  analisados, 2,45 MB, `geradoEm` 01/09/2026); versão 2.5.0 do `brutils`;
  3 commits e 0 estrelas do `salva-site`; último push de 31/01/2024 do
  `serenata-de-amor`.
- V1 registrada como proposta ingênua; V2 é a versão final ajustada após a
  revisão crítica. Mudança de código/dado nenhuma nesta entrega — só este
  plano e o link no índice.
