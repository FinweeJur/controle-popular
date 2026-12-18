# Fontes acadêmicas — pós-graduação CAPES e expansão Brasil/América Latina

> **Tipo:** FONTE
> **Domínio:** educação, pesquisa e extensão
> **Última medição:** 2026-12-18
> **Leitura estimada:** média (10–15 min)
> **Relacionados:** [FONTES.md](FONTES.md), [COLETA-ETICA.md](COLETA-ETICA.md), [ESTADO.md](../02-estado/ESTADO.md), [QUALIDADES-DA-INFORMACAO.md](../04-arquitetura/QUALIDADES-DA-INFORMACAO.md), [PADRAO-PAGINA-WIKI.md](../03-desenvolvimento/PADRAO-PAGINA-WIKI.md)
> **Palavras-chave:** capes, sucupira, pos-graduacao, stricto sensu, mestrado, doutorado, pesquisa, extensao, grupos de estudo, ligas academicas, america latina, ckan, clacso, antigravity, dados abertos, lgpd

## Sumário

- [Propósito](#propósito)
- [O que entrou no portal](#o-que-entrou-no-portal)
- [Fase 1 — CAPES/Sucupira (4.683 programas)](#fase-1--capessucupira-4683-programas)
- [Fase 2 — Expansão Brasil e América Latina (228.192 registros)](#fase-2--expansão-brasil-e-américa-latina-228192-registros)
- [Revisão do dado (achados e limites)](#revisão-do-dado-achados-e-limites)
- [Privacidade e LGPD](#privacidade-e-lgpd)
- [Coleta ética — pontos de atenção no pipeline Antigravity](#coleta-ética--pontos-de-atenção-no-pipeline-antigravity)
- [Como regenerar e verificar](#como-regenerar-e-verificar)

## Propósito

Registrar a origem, o recorte, as contagens medidas e os limites dos dados
acadêmicos que vieram do pipeline **Antigravity** (`X:\DevCoder\Antigravity\`)
e foram revisados e integrados ao hub `/educacao` em 18/12/2026, no tópico
**Pós-Graduação & Pesquisa**.

O portal já mantinha, em `/universidades` e no próprio `/educacao`, um acervo
curado de grupos CNPq e projetos de extensão (1.414 grupos + 170 projetos).
Os novos arquivos ampliam esse acervo para **4.683 programas de pós-graduação**
e **228.192 registros** de pesquisa, extensão, grupos de estudo e ligas
acadêmicas no Brasil e na América Latina.

## O que entrou no portal

| Peça | Caminho | Papel |
|---|---|---|
| Gerador | `scripts/importar-academico-antigravity.py` | Lê os CSVs originais, revisa, compacta e grava os arquivos abaixo |
| Panorama | `apps/web/data/academico/panorama.json` | Resumo, facetas e contagens de qualidade (12 KB) |
| CAPES compacto | `apps/web/data/academico/pos-capes.json.gz` | 4.683 programas em colunas + gzip (222 KB) |
| Catálogo (4 arquivos) | `apps/web/data/academico/catalogo-*.json.gz` | 228.192 registros em colunas + gzip (~10 MB) |
| Loader/filtro/CSV | `apps/web/lib/educacao/academico.ts` + `academico-tipos.ts` | Leitura no servidor, filtro sem acento, ordenação, paginação e CSV |
| Rota | `apps/web/app/api/academico/route.din.ts` | Busca paginada (20 itens) e exportação CSV do filtro |
| Tela | `apps/web/app/educacao/componentes/TopicoPosGraduacaoPesquisa.tsx` | Tópico no hub `/educacao?topico=pos`, com cartões, gráficos e busca |

O carregamento é **sob demanda por conjunto**: só o arquivo da categoria pedida
é descomprimido, e o arquivo grande nunca entra no bundle do cliente (AGENTS
§5.1). A rota é dinâmica (`route.din.ts`); no alvo exportado estático, os
cartões e gráficos do panorama continuam aparecendo e a busca avisa que não
está disponível naquele espelho.

## Fase 1 — CAPES/Sucupira (4.683 programas)

- **Arquivo original:** `X:\DevCoder\Antigravity\output\pos_graduacoes_brasil_capes.csv` (4.683 linhas, 20 colunas).
- **Fonte:** CAPES / Plataforma Sucupira — `https://sucupira.capes.gov.br/` (ano de referência 2026 no arquivo).
- **Medido:**
  - 4.683 programas em 479 instituições (sigla IES) e 330 municípios;
  - 4.478 (95,6%) com e-mail, 4.669 (99,7%) com telefone, 4.683 com site;
  - distribuição regional: Sudeste 1.966; Nordeste 988; Sul 963; Centro-Oeste 422; Norte 344;
  - grandes áreas: Multidisciplinar 856; Ciências da Saúde 718; Ciências Humanas 703; Ciências Sociais Aplicadas 659; Engenharias 427; Ciências Agrárias 425; Exatas e da Terra 354; Biológicas 304; Linguística, Letras e Artes 237;
  - conceito CAPES: 4 (1.836), 5 (1.240), 3 (593), 6 (487), 7 (338), A (189);
  - 4.683 códigos de programa únicos; 205 sem e-mail; 7 e-mails enriquecidos pelo site oficial.

## Fase 2 — Expansão Brasil e América Latina (228.192 registros)

- **Arquivos originais:** `X:\DevCoder\Antigravity\output\expansao\` (mestre + 4 recortes por categoria + `source_reports.json`).
- **Contagem preservada:** 228.192 linhas, sendo:

| Categoria | Registros | Com e-mail | Com telefone | Com links | Com redes |
|---|---:|---:|---:|---:|---:|
| Pesquisa | 197.647 | 176.811 | 176.331 | 186.022 | 5.913 |
| Extensão | 20.426 | 14.707 | 16.331 | 20.410 | 5.190 |
| Grupos de estudo e pesquisa | 8.282 | 964 | 765 | 2.100 | 638 |
| Ligas acadêmicas | 1.837 | 657 | 513 | 1.837 | 828 |
| **Total** | **228.192** | **193.139** | **193.940** | **210.369** | **12.569** |

- **Cobertura:** 24 países (Brasil 209.451; Chile 10.310; Colômbia 6.951; Peru 536; Argentina 348; México 222; demais 374), 3.803 instituições com nome preenchido, 59 fontes distintas.
- **Fontes principais:** CAPES Sucupira Projetos 2024 (192.803), ANID/Chile (10.172), MinCiencias/Colômbia (6.159 + 496 + 135), portais CKAN de universidades e institutos federais (UFRN, UFC, UFOP, UFS, UFMS, UFPA, UFPB, IFPR, IFSUDESTEMG, IFRN, UFPel, UFG, UNILA, UNIPAMPA, UFSM, IFSul etc.), CLACSO (Centros Membros), ABLAC, ABNc, SBN/SBOT, DCFMUSP, DCC UNIFESP, PROEC UNIFAL-MG, PROEX UFS, ROR/OpenAlex e outros conectores.
- **Amostra do `source_reports.json`:** o status de download de cada conector CKAN está registrado no próprio arquivo (inclui fontes `no_active_records`, `no_target_datasets` e `blocked_bot_challenge` — ex.: UFV bloqueou bot challenge em 3 recursos e contribuiu com 0 registros).

## Revisão do dado (achados e limites)

A revisão rodou antes da compactação, com varredura mod-11 de CPF, validação de
e-mail, contagens de vazios e checagem de duplicidade. O resultado completo
fica em `qualidade` no `panorama.json` e aparece na tela.

| Achado | Medida | Decisão |
|---|---|---|
| CPF de pessoa real | **0** na varredura mod-11 com fronteira alfanumérica | Nada removido. Códigos CAPES de 11 dígitos (ex.: `11001011075P1`) passam no mod-11 por coincidência, mas são código institucional com sufixo `P` |
| `status` desalinhado em Extensão | **331 linhas** com texto de descrição no lugar da situação | Normalizado para `Não informado na fonte`; contagem exposta no panorama |
| `codigo_externo` repetido | 40 códigos em 84 linhas de **categorias diferentes** | Não é duplicata: o CKAN usa o código do recurso/arquivo, não do projeto. Nenhuma linha foi excluída |
| Título + instituição repetidos | 38 grupos em 76 linhas, com responsáveis ou códigos diferentes | Mantidos; o portal não escolhe um registro "certo" sem prova |
| E-mails | 193.139 registros com e-mail de formato válido no mestre | `NAO_ENCONTRADO` virou campo vazio; formato validado por regex |
| Campos vazios no mestre | 19.498 sem responsável; 175 sem universidade; 35.053 sem e-mail; 3.198 sem ano de referência | Publicados como lacuna da fonte, sem preenchimento por suposição |
| Linhas | 228.192 linhas preservadas | `linhasPreservadas: true` no panorama |

Limites declarados que a tela repete:
- o acervo geográfico da expansão é desigual: 91,8% é Brasil; Chile e Colômbia
  são os únicos países latino-americanos com volume relevante;
- o campo `status` é heterogêneo entre conectores (há situações específicas de
  CKAN e da CAPES, como "TEMPO DE CADASTRO EXPIRADO" ou "APROVADO SEM RECURSOS");
- a expansão não é um censo: representa o que os conectores públicos
  devolveram na rodada de 2024–2026; bases que bloqueiam bot (ex.: UFV) ficam
  de fora do retrato.

## Privacidade e LGPD

- **O que é publicado:** nome do coordenador/responsável, e-mail e telefone
  declarados nas fontes oficiais (CAPES/Sucupira, páginas de universidades e
  portais CKAN). O portal já publicava líderes e contatos institucionais no
  índice de universidades.
- **Base legal:** dados públicos oficiais (LGPD, art. 7º, §3º — dados tornados
  públicos pelo titular ou por obrigação legal de transparência). O portal não
  cruza a base com CPF, RG ou endereço pessoal e não publica documento de
  pessoa física.
- **E-mails em provedores pessoais:** existem ~12 mil ocorrências de domínios
  como `gmail.com` e `hotmail.com` entre os contatos herdados dos PPGs. São os
  canais declarados pelas próprias instituições à CAPES; a tela identifica a
  origem (`Herdado do PPG na CAPES`). Se o dono decidir restringir a exibição a
  domínios institucionais, a mudança é uma linha no `academico.ts` e precisa de
  decisão registrada.
- **Sem CPF:** a varredura mod-11 não achou CPF real; os dados passam pelo
  scanner de dado versionado (`scripts/checar-dado-pessoal-em-dado.py`). Em
  18/12/2026 o scanner foi estendido para abrir também `.json.gz` (antes só
  lia `*.json`) e varreu os arquivos de `data/academico/`: 614 arquivos de dado,
  nenhum CPF de pessoa real encontrado.

## Coleta ética — pontos de atenção no pipeline Antigravity

O dado já estava coletado no disco; esta integração **não refez coleta**.
Mesmo assim, a revisão do código-fonte em `X:\DevCoder\Antigravity\src\`
encontrou pontos que precisam de correção antes de nova rodada, conforme
[COLETA-ETICA.md](COLETA-ETICA.md):

1. **User-Agent divergente da regra do dono.** `email_enricher.py` usa UA de
   navegador (`Mozilla/5.0 ... Chrome/126 ...`); os conectores CKAN usam
   `Mozilla/5.0 (compatible; AcademicExpansionPipeline/1.0)`. A regra do
   projeto pede UA honesto `finweejur/github artur colito` (nunca UA falso de
   navegador, nunca UA vazio).
2. **`robots.txt` e termos de uso não apareceram no código dos conectores**
   (busca por `robots`/`Crawl-delay`/`terms` só encontra `/terms` como path de
   API). Antes de retomar coleta, ler `robots.txt`, termos e licença de cada
   host e registrar a decisão no cabeçalho do coletor.
3. **Ritmo:** o código usa semáforos concorrentes; conferir `Crawl-delay` por
   host e manter 1–2 s entre requisições.
4. **Enriquecimento por e-mail** pode visitar sites institucionais e
   `gmail.com` (não deve haver scraping de provedor pessoal); revisar a lista
   antes de rodar de novo.

Nada disso invalida o dado público já integrado — mas fica registrado como
pendência para a próxima rodada do pipeline.

## Como regenerar e verificar

```powershell
cd X:\DevCoder\controle-popular
python scripts/importar-academico-antigravity.py --origem X:\DevCoder\Antigravity\output --gerado-em 2026-12-18
```

Saída esperada (medida em 18/12/2026):

```text
Linhas mapeamento: 228192; CAPES: 4683
CPF mod-11 (falsos positivos esperados em codigo CAPES): 0 {}
Status substituidos por 'Não informado na fonte': 331
panorama.json: 11.6 KB
pos-capes.json.gz: 221.6 KB (4683 linhas)
catalogo-pesquisa.json.gz: 8858.1 KB (197647 linhas)
catalogo-extensao.json.gz: 898.9 KB (20426 linhas)
catalogo-grupos.json.gz: 312.6 KB (8282 linhas)
catalogo-ligas.json.gz: 97.8 KB (1837 linhas)
```

Verificações rápidas:

```powershell
cd apps\web
npx vitest run lib/educacao/academico.test.ts
npx tsc --noEmit
```

Rota de consulta (dev): `/api/academico?conjunto=capes&q=educacao&uf=MG`.

## Origem / Histórico

- **18/12/2026 — integração do acervo Antigravity:** revisão dos CSVs,
  compactação em `.json.gz`, rota `/api/academico`, tópico
  **Pós-Graduação & Pesquisa** no hub `/educacao`, ponte em `/universidades` e
  entrada no índice de busca do portal.
