# Levantamento: páginas públicas com processos do caso Rio Doce (Fundão/Mariana)

Data da medição: 2026-12-17. Só leitura: páginas abertas por WebFetch/WebSearch, sem login, sem formulário, sem download em massa.
Validação de DV: algoritmo CNJ (Módulo 97), feita com node sobre cada número.

## Fontes

| # | URL | Quem publica | O que lista | Formato | Robots/termos | Adaptador que caberia |
|---|---|---|---|---|---|---|
| 1 | https://www.mpf.mp.br/atuacao/como-e-a-atuacao-do-mpf/casos-de-destaque/caso-samarco/atuacao-do-mpf/atuacao-na-1a-instancia/acoes | MPF (Caso Samarco) | 5 ações de 1ª instância: 1 ACP Colatina/ES, 1 ACP 12ª VF/MG (sem número), 1 ACP Linhares/ES (sem número), ação penal Ponte Nova (sem número), ACP Barra Longa (sem número). Só 1 número CNJ, extraído do nome do PDF. PDFs de íntegra e decisões. "Publicado em" 25/02/2026 | HTML + PDF | robots.txt do MPF lê-se como geral (só bloqueia /search, /login, /++api++ etc.); páginas não declaram restrição de uso | `lista_curada` (poucos itens, com número a confirmar) |
| 2 | https://www.mpf.mp.br/atuacao/como-e-a-atuacao-do-mpf/casos-de-destaque/caso-samarco/atuacao-do-mpf/atuacao-na-2a-instancia/civel | MPF | Recursos de 2ª instância e decisões de 1ª objeto de recurso (TRF-1, STJ). 1 número CNJ no texto (1042844-16.2019.4.01.0000); 1 número no nome do PDF (1000260-43.2020.4.01.3800); demais sem número. "Publicado em" 10/02/2026 | HTML + PDF | igual à fonte 1 | `lista_curada` |
| 3 | https://www.mpf.mp.br/grandes-casos/caso-samarco/documentos/ (índice de documentos e recursos, PDFs) | MPF | Dezenas de PDFs (agravos, apelações, decisões). Número CNJ só aparece no nome do arquivo, quando aparece | PDF | igual à fonte 1 | não recomendado para adaptador: o número sai do nome do arquivo, sem metadado |
| 4 | https://portal.trf6.jus.br/ (notícias sobre o caso Mariana, ex.: /?p=5214, /?p=86094, /?p=108677) | TRF6 | Notícias sobre a 12ª VF/Cejusc e homologações (318 mil sentenças homologadas). Nenhuma lista de processos; nenhum número CNJ nas páginas lidas | HTML | robots.txt do TRF6: `Disallow:` vazio (tudo permitido), sitemap em /sitemap_index.xml | nenhum (só contexto) |
| 5 | https://www.cnj.jus.br/sentencas-contemplam-trabalhadores-atingidos-pelo-desastre-de-mariana/ | CNJ | Notícia. Sem número de processo | HTML | não verificado | nenhum |
| 6 | https://www.gov.br/ibama/pt-br/acesso-a-informacao/institucional/cif/arquivos/decisoes/2022/ (decisões da CIF com 12ª VF) | IBAMA/CIF | Deliberações e decisões da 12ª VF por eixo. Uma decisão (eixo 09, 31/03/2022) não foi legível: PDF comprimido, sem texto extraível pelo WebFetch | PDF | não lido | `lista_curada` se houver número legível; não validado |
| 7 | https://www.mpf.mp.br/mg/sala-de-imprensa/docs/2022/caso-samarco/decisao-id-1283567860-eixo-07.pdf | MPF/MG | Decisão do eixo 7 | PDF | URL devolveu 404 na leitura; número 1000415-46.2020.4.01.3800 veio de snippet de busca, não de leitura | não usar até reabrir |

Sem lista consolidada de processos do caso Rio Doce em nenhuma das fontes lidas. Nenhuma página de TRF6, MPF, CNJ ou Justiça Federal lista os processos com número CNJ em tabela. Afirmação negativa limitada ao que foi aberto nesta medição.

## Números CNJ encontrados (DV validado)

Confirmados como válidos pelo algoritmo, e NÃO estão nos 8 atuais de casos.json:

| Número | DV | Onde aparece | Situação |
|---|---|---|---|
| 1042844-16.2019.4.01.0000 | ok | Fonte 2, texto (TRF-1, efeito suspensivo sobre AFE) | Lido na página |
| 1013613-24.2018.4.01.3800 | ok | Fonte 2, texto (sentença AFE, 12ª VF) | Lido na página |
| 1000260-43.2020.4.01.3800 | ok | Fonte 2, nome do PDF (GAISMA/ARSH, eixo 2) | Só no nome do arquivo |
| 0132641-52.2015.4.02.5005 | ok | Fonte 1, nome do PDF (ACP Colatina/ES) | Só no nome do arquivo |
| 1000462-20.2020.4.01.3800 | ok | Snippet de busca (eixo 9, abastecimento de água) | Não lido na página |
| 1000415-46.2020.4.01.3800 | ok | Snippet de busca (eixo 7) | Não lido na página |

Já nos 8 atuais (DV ok): 0395595-67.2015.8.13.0105, 1024354-89.2019.4.01.3800, 1016756-84.2019.4.01.3800, 0060017-58.2015.4.01.3800, 6025194-97.2024.4.06.3800, 1011729-52.2021.4.01.3800, 1040611-58.2020.4.01.3800, 0002725-15.2016.4.01.3822.

Excluído: 1063985-69.2021.4.01.3800 aparece em PDF do MPF, mas é do caso Brumadinho (não Rio Doce).

## Recomendação

1. Fonte 1 (MPF, ações de 1ª instância) é a melhor base pública: tem rótulo, juízo, data e PDF. Falta número CNJ na maioria dos itens. Adaptador `lista_curada`, com os números a confirmar no DataJud antes de entrar.
2. Fonte 2 (MPF, 2ª instância): tem 2 números CNJ no texto ou no nome do arquivo. Adaptador `lista_curada`. Vale para o acréscimo de 1042844-16.2019.4.01.0000 e 1013613-24.2018.4.01.3800 após consulta ao DataJud (TRF1).
3. Não vale adaptador de HTML/JSON agora: não há listagem estruturada em nenhum portal lido. Antes de qualquer coleta em escala, reabrir a fonte 7 e a CIF (fonte 6), e conferir o robots dos PDFs do MPF.

Pendências: número 1000462-20.2020.4.01.3800 e 1000415-46.2020.4.01.3800 precisam de confirmação na página ou no DataJud antes de entrar em casos.json. Nenhum nome de pessoa física ou CPF foi incluído.

## ⟲ Conferência no DataJud (17/12/2026)
Entraram em `casos.json`: 1013613-24.2018.4.01.3800, 1000260-43.2020.4.01.3800, 1000462-20.2020.4.01.3800, 1000415-46.2020.4.01.3800.
Pendente: 1042844-16.2019.4.01.0000 (HTTP 429). Fora: 0132641-52.2015.4.02.5005 (não indexado no trf2). Detalhe em `docs/06-fontes/FONTES-RIO-DOCE.md`.
