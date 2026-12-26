# Fontes de dados — catálogo operacional por fonte

> **Tipo:** FONTE
> **Domínio:** global
> **Última medição:** 2026-12-25 (SISRE — Sistema de Reuniões do SISEMA, Portal Ecosistemas: 3.253 reuniões e 40.827 documentos referenciados; coletor `scripts/coletar-sisre-reunioes.py`). Base anterior — 2026-10-04, DOU federal; antes 2026-09-30, Fase B do mapeamento de mineração
> **Leitura estimada:** longa (> 15 min)
> **Relacionados:** [COLETA-ETICA.md](COLETA-ETICA.md), [OPERACAO.md](../05-operacao/OPERACAO.md), [AGENTS.md](/AGENTS.md), [ESTADO.md](../02-estado/ESTADO.md), [PLANO-GLOBO-CAVAS-MINERACAO.md](/docs/historico/planos/PLANO-GLOBO-CAVAS-MINERACAO.md)
> **Palavras-chave:** fontes, coleta, CNJ, DataJud, PNCP, IBAMA, LAI, dado pessoal, Rouanet, SIGMINE, GTAC, SIRENEJud, R2, geneexus, dados-abertos-betim, mapbiomas, monitor-mineracao, wfs, cbers, sentinel-2, planetary-computer, esri, cavas, mineração, SISRE, reuniões, conselhos, SISEMA

## Sumário

- [Propósito](#propósito)
- [Como ler este catálogo](#como-ler-este-catálogo)
- [Regras gerais de coleta](#regras-gerais-de-coleta)
- [Fontes, por área](#fontes-por-área)
- [Rádios](#rádios)
- [Documentos de fonte por frente (FONTES-\*.md)](#documentos-por-frente)
- [Decisões registradas](#decisões-registradas)

## Propósito

Este documento consolida o levantamento, a classificação e o estado
operacional de cada fonte do portal — com as decisões de coleta e as
armadilhas **medidas** em cada uma. Cada seção diz: endereço, o que dá,
o que mente e como coletar sem mentir.

## Como ler este catálogo

- **Cada seção é fonte por fonte**, com medição datada. Números aqui são
  pisos, não eternidades — remeça antes de decidir com eles.
- Os cinco documentos de escopo por frente vão no repositório:
  ver [`FONTES-*.md`](#documentos-por-frente) abaixo.
- Corredor rápido para agentes: [regras gerais](#regras-gerais-de-coleta)
  primeiro; depois a seção da sua fonte.
- Antes de acessar um host novo, leia o checklist de
  [COLETA-ETICA.md](COLETA-ETICA.md) — UA honesto, termos de uso,
  `robots.txt` e `/docs`.

## Regras gerais de coleta

| Regra | Prática |
|---|---|
| Pausa entre requisições | 1–2 s por host; 1,5 s na FGV; 4 s em sondas de link |
| User-Agent honesto | Identifica o projeto. Exceções medidas: SIGMINE/ANM, CONAMA e planalto.gov.br só respondem a UA de navegador (403 ou conexão derrubada sem ele); Guaicuy devolve 406 ao urllib padrão |
| Checkpoint | Coleta vazia não sobrescreve arquivo bom; 429/503 param a coleta; **validar conteúdo, nunca só o status HTTP** (302→200 de bloqueio eleitoral, `[]` com 200, esqueleto com nome nulo) |
| Fora da CI | Nada agendado para fonte que muda 1×/mês; o radar roda antes do build; coletores manuais com retomada |
| robots.txt | Respeitar, com decisão registrada (FGV veda o host inteiro — ver [seção Pró-Brumadinho/FGV](#pró-brumadinho-governo-de-mg-e-auditoria-fgv)) |
| Dado pessoal | Varredura mod-11 antes do commit + régua de triagem para dado ingerido + redação na origem para campos de 11 dígitos; **máscara da fonte não é prova de proteção** (ver [Rouanet](#lei-rouanet--salic--e-os-três-jeitos-que-a-api-mente)). CPF real já vazou na ementa oficial e em campo de nome; o hook é o que pegou |

## Fontes, por área

Tabela de navegação — âncora direta para cada catálogo:

| Área | Fonte(s) | Âncora |
|---|---|---|
| Litígio e jurisprudência | CACOL, DataJud, JUMA | [§](#cnj-e-juma--litígio-e-jurisprudência-nacional) |
| Paraopeba — ATIs | AEDAS, Guaicuy, ADAI, NACAB | [§](#biblioteca-das-atis-do-paraopeba) |
| Brumadinho — auditoria | AJRI/AECOM | [§](#auditoria-ajri-brumadinho) |
| Catálogo de processos (Brumadinho + Rio Doce) | UFMG "Íntegra dos Processos" (47) + Plataforma UFMG `/proceedings` (41) = 55 processos, 5 suspensos, 236 PDFs; + 8 CNJ curados (Rio Doce) | [PLANO-CATALOGO-PROCESSOS](../planos/PLANO-CATALOGO-PROCESSOS.md) · `scripts/processos/` |
| Desastres unificados | Mariana + Brumadinho | [§](#crimes-socioambientais--biblioteca-unificada-mariana-e-brumadinho) |
| Plataforma Rio Doce | DataJud, SEMAD WFS, Renova, CKAN MG | [`FONTES-RIO-DOCE.md`](FONTES-RIO-DOCE.md) |
| Rouanet / SALIC | API MinC | [§](#lei-rouanet--salic--e-os-três-jeitos-que-a-api-mente) |
| Território e mineração | FUNAI, SIGMINE, SIGBM, FEAM, INCRA | [§](#território-e-mineração) |
| Fluxo financeiro | PNCP, SICOM, CFEM, QSA, Repasse | [§](#fluxo-financeiro--dinheiro-ligado-ao-mapa) |
| Betim — licitações e contratos | Portal dados abertos, GeneXus sginovo | [§](#betim--licitações-e-contratos-municipais) |
| Clima e risco | AdaptaBrasil, INMET, BATER | [§](#clima-e-risco--adaptabrasil-e-inmet) |
| Legislação | MMA, CNDH, URN LexML | [§](#legislação-federal-e-urn-lexml) |
| ComunicaBR | Página do governo | [§](#comunicabr--coleta-de-mg) |
| LAI | Fala.BR, e-SICs | [§](#lai--portais-e-protocolos) |
| Decisões LAI MG | CGE-MG | [§](#decisões-de-recurso-de-lai-da-cge-mg--o-único-corpus-de-lai-de-mg-pesquisável) |
| Diário oficial | SIGPub, CMS por município | [§](#diário-oficial--mapeamento-sigpub-sem-coleta) |
| Rede de proteção | MG, comarcas | [§](#rede-de-proteção-de-mg) |
| Radar de notícias | MAB, Agência Brasil, Google, ATIs | [§](#radar-de-notícias-do-paraopeba) |
| CKAN MG | `dados.mg.gov.br` | [§](#dados-abertos-de-mg-dadosmggovbr--ckan-que-funciona-com-três-armadilhas) |
| Transferegov | ex-SICONV | [§](#transferegov-ex-siconv--o-federal-publica-o-que-o-estadual-não-publica) |
| GTAC | TACs ambientais de MG | [§](#gtac--o-cadastro-de-tacs-ambientais-de-mg-e-o-403-que-engana) |
| Lacunas normativas | Microsistema | [§](#microsistema-de-lacunas--cobertura-declarada) |
| Power BI Sisema | 4 painéis-filhos, 87 abas | [§](#painel-sisema-power-bi-público--um-menu-que-esconde-4-painéis-e-87-abas) |
| Barragens MPMG | descaracterização | [§](#barragens-mpmgmpbr--45-barragens-em-descaracterização-uma-por-post) |
| MPMG buscarTac | **morto** (B7) | [§](#mpmg--transparenciampmgmpbrbuscartac-está-morto-b7) |
| DataJud B8 | consulta ao vivo | [§](#datajud-do-cnj-b8--consulta-ao-vivo-nunca-coleta) |
| SIRENEJud | recorte coletável | [§](#sirenejud-cnjcnmp--o-recorte-ambiental-do-datajud-que-pode-ser-coletado) |
| Correicional CNJ | 330 relatórios | [§](#biblioteca-de-inspeções-da-corregedoria-nacional-cnj--330-relatórios-onde-a-sondagem-viu-nada) |
| CNIEP | Geopresídios | [§](#cniep--geopresídios-cnj--inspeção-judicial-em-presídio-e-a-separação-que-inverte-a-manchete) |
| Defensoria MG | DPMG | [§](#defensoria-pública-de-mg--quatro-fontes-e-o-denominador-que-nenhuma-delas-publica-sozinha) |
| Justiça em Números | CNJ | [§](#justiça-em-números-cnj--e-a-lacuna-que-era-nossa-não-do-cnj) |
| STF | transparência | [§](#stf--a-transparência-que-eu-disse-não-existir-e-existe-em-78-seções) |
| TRT-3 | atas de correição | [§](#atas-de-correição-do-trt-3-corregedoria-geral-da-justiça-do-trabalho--tst) |
| Google Drive | EIA/RIMA | [§](#google-drive-como-repositório-de-documento-público--as-quatro-armadilhas) |
| Anatel | Mosaico / SMP | [§](#anatel--sistema-mosaico--telefonia-móvel-smp) |
| TSE | planos de governo | [§](#tse-divulga-cand--planos-de-governo-dos-eleitos) |
| Cloudflare R2 | espelho de documentos | [§](#cloudflare-r2--espelhamento-perene-de-documentos-oficiais) |
| Condicionantes (piloto) | COPAM/SEMAD Irapé + Setúbal | [§](#condicionantes--piloto-irapé-e-setubal--descoberta-2309--downloads) |
| Cavas de mineração (Fase 1) | Monitor MapBiomas (WFS), SIGMINE, CBERS, Sentinel-2, Esri | [§](#cavas-de-mineração--monitor-mapbiomas-sigmine-e-imagens-de-satélite-fase-1-2509) |
| Mineração ilegal (Fase B) | IBAMA embargos, ICMBio, FEAM, ANM/DOU, IDE-MG, FUNAI, INCRA | [§](#embargos-do-ibama-georreferenciados-feam-e-ide-mg--fase-b-3009) |
| Reuniões dos conselhos do SISEMA | SISRE (Portal Ecosistemas): CBHs, UCs, CA/IEF, CERH e COPAM | [§](#sisre--sistema-de-reuniões-do-sisema-portal-ecossistemas-25122026) |

## CNJ e JUMA — litígio e jurisprudência nacional

| Fonte | O que dá | Estado |
|---|---|---|
| CACOL (painel CNJ) | Power BI "publish to web", visual puro, sem export; filtros por UF/município do órgão julgador e CNPJ da parte | Não raspável; a fonte real é o DataJud |
| DataJud (API pública) | `POST /api_publica_tjmg/_search` com APIKey do wiki oficial (copiar do HTML bruto — resumo por IA corrompeu a chave); devolve `codigoMunicipioIBGE` do órgão julgador; **não devolve nome/CNPJ de parte** (LGPD; `_mapping` dá 403); paginar com `search_after` (teto 10.000 do `from`) | Medido: TJMG 69.983 ACP, 3.528 AP, 1.322 MSC, 962 ACC; ~6.011 ACP com assunto "ambiental". **Licença bloqueia publicação: cláusulas 3.8/3.9 vedam distribuir derivado sem ciência ao CNJ — decidir entre notificar o CNJ ou consulta ao vivo (recomendado)** |
| JUMA (PUC-Rio) | 187 casos já no HTML de um GET (rodapé declara 381 — contagens não reconciliadas; usar 187); 6 casos de MG; único campo geográfico = UF; sem caso Brumadinho dedicado | Sem licença declarada → direitos reservados: linkar e pedir permissão formal antes de reproduzir resumos; encaixe como recurso novo em `/ambiental`, não nos precedentes |
| Pangea/BNP (CNJ) | Precedentes qualificados com **questão**, **tese**, **situação**, decisões de admissão/mérito, processos afetados e suspensão. 11 espécies: RG, REsp Rep., IRDR, IAC, PUIL, OJ, SUM, CT, SIRDR. Manual público; atualiza 2x/mês | **Acesso técnico pedido em 31/10/2026** por e-mail à Gerência Executiva da PDPJ (`gerenciaexecutivapdpj@cnj.jus.br`) e protocolo no Fala.BR. Medido: sem `robots.txt`; `GET /api/v1/precedentes` dá 405 e `POST` sem contrato dá 500 — contrato da API **não é público**. Não raspar até resposta. Pedido em `PEDIDO-API-BNP.md` |

## Biblioteca das ATIs do Paraopeba

597 publicações (26/03/2020–23/06/2026), só metadado e link — nenhum arquivo, nenhum resumo (nenhuma fonte declara licença; Lei 9.610/98 → linkar, não copiar). AEDAS 435 via REST (`projeto=3` + `299`; **435+231=666 não existe** — a união deduplicada é 435); Guaicuy 162 fora da REST (sitemaps por tipo + tarja de localidade; a vitrine mostra 9; o link "Ver todas" usa filtro `_sft_` de plugin inativo e devolve o arquivo inteiro). ADAI: 0 documentos da bacia (medido); NACAB sem biblioteca. Triagem: 0/597 barrados (zero estrutural, acervo sem texto). Notícias das ATIs (1.100+) ficam para o radar, não acervo. (medição em 16/08 — remeça antes de decidir com ele)

## Auditoria AJRI (Brumadinho)

Portal Rails autenticado por cookie Devise (sem API; 401/403 = renove o cookie). Acervo: 467 documentos (391 Relatórios + 76 Notas Técnicas), 28/02/2019–31/07/2026, autor AECOM, 7 instrumentos jurídicos, 27 facetas de tema reduzidas a 25 (duas duplicatas sujas — normalizar por slug). Rate mínimo 2 s; PDF gerado sob demanda com marca-d'água (timeout 180). **A marca-d'água contém nome e CPF do solicitante: não publicar os 467 PDFs** — publicar catálogo + link é compatível com os Termos; espelho integral só em acesso restrito a pesquisadores.

## Crimes socioambientais — biblioteca unificada (Mariana e Brumadinho)

Biblioteca única de documentos dos dois rompimentos, em `/ambiental/crimes-socioambientais`. **Metadado + link, nunca o arquivo** (Lei 9.610/98) — mesma regra das ATIs. `desastre` é campo obrigatório do item; os dois casos nunca se misturam sem rótulo (regra da insinuação).

- **Agregador:** `scripts/agregar-biblioteca-desastres.mts` funde o acervo das ATIs do Paraopeba (`apps/web/public/data/biblioteca-ati.json`, 645 itens, `desastre: brumadinho`) com os arquivos por fonte em `etl/betim/dados/desastres/*.json` e grava `apps/web/public/data/biblioteca-desastres.json` + `COBERTURA_BIBLIOTECA_DESASTRES`. A triagem de dado pessoal roda aqui (`triagem.ts::ehItemBloqueado`), uma cópia só da regra.
- **ATIs de Mariana (AEDAS Rio Doce):** `scripts/coletar-biblioteca-ati-mariana.py` — 118 itens (01/09/2026) dos programas do Rio Doce (Aimorés, Barra Longa, Conselheiro Pena, Médio Rio Doce, Resplendor-Itueta, Vale do Aço) via wp-json, dedup por id (o mesmo documento pertence a vários projetos). Ficam de fora: Itatiaiuçu e Veredas Sol e Lares (vínculo com a bacia não confirmado).
- **CBH-Doce — Comitê da Bacia do Rio Doce:** `scripts/coletar-biblioteca-cbh-doce.py` — 157 itens (01/09/2026, deliberações e moções normativas via página pública WP).
- **Fundo Brasil de Direitos Humanos:** `scripts/coletar-biblioteca-fundo-brasil.py` — 16 itens (01/09/2026) do programa "Programa Rio Doce" e editais de defesa de direitos humanos na bacia (ultimo edital 2025: 20 organizacoes, R$ 50.000 cada, total R$ 1.000.000,00). Coleta por paginas publicas do WordPress (cards `<a class="group bg-light">` com <h3>, <time> e <div class="text-black text-sm">).
- **Pendentes de sondagem:** CIF (cif.org.br inacessível na sondagem de 01/09), MPF, �rg�os de MG (SEMAD/IGAM/FEAM) e ES (IEMA tem seção "Desastre do Rio Doce" + "Biblioteca On-Line"), e as ATIs de Mariana sem REST pública confirmada (Cáritas, CTA, programa Doce da ADAI).

### Mapa amplo de fontes (pesquisa 01/09/2026)

Inventário dos repositórios documentais dos dois casos, com o que foi **medido** nesta máquina de dev (muitos exigem sondagem de navegador do dev ou rodada no home-pc — ver ESTADO.md "Rede bloqueada").

**Mariana (Rio Doce, 2015):**

| Fonte | Endereço | Acesso medido em 01/09/2026 |
|---|---|---|
| CIF — Comitê Interfederativo | cif.org.br | ⛔ transporte falha daqui (re-sondar no home-pc) |
| Fundação Renova | renovabr.com | ⛔ transporte falha daqui |
| ATIs: AEDAS Rio Doce | aedasmg.org (projetos Doce) | ✅ coletado (118 itens) — REST `wp/v2/documento?projeto=` |
| ATI: ADAI (programa Doce) | adaibrasil.org.br | ⛔ sem REST pública do programa confirmada |
| ATI: Cáritas | caritasbrasileira.org | ⛔ repositório a sondar |
| ATI: CTA — Centro de Tecnologia Alternativa | cta.org.br | ⛔ transporte falha daqui |
| IEMA-ES — Biblioteca | servicos.iema.es.gov.br/biblioteca/ | 🟡 Sophia (ASP.NET legado, frames/sessão) — sondagem de navegador |
| IEMA-ES — seção "Desastre do Rio Doce" | iema.es.gov.br (menu) | 🟡 URL exata a sondar |
| CBH-Doce — Comitê da Bacia do Rio Doce | cbhdoce.org.br | ✅ coletado (157 itens, deliberações e moções) |
| Fundo Brasil de Direitos Humanos | fundobrasil.org.br | ✅ coletado (16 itens — Programa Rio Doce e editais) |
| MPF — caso Samarco/Fundão | mpf.mp.br | 🟡 a localizar a biblioteca do caso |
| Governo de MG — empenhos do Acordo | já em `/ambiental/mariana` | ✅ (532 empenhos) |

**Brumadinho (Paraopeba, 2019):**

| Fonte | Endereço | Acesso medido |
|---|---|---|
| ATIs Paraopeba (AEDAS/Guaicuy/NACAB) | — | ✅ coletado (645 itens) |
| Pró-Brumadinho (Acordo Judicial, Governo MG) | — | ✅ coletado (129, no remoto) |
| Auditoria AJRI/AECOM | — | ✅ (467) |
| Perícia UFMG | — | ✅ (445) |
| MPMG — 45 barragens em descaracterização | — | ✅ |
| Acordo Rio Paraopeba (execução FGV) | — | ✅ |
| MPF — caso Brumadinho | mpf.mp.br | 🟡 a localizar |

## Lei Rouanet / SALIC — e os três jeitos que a API mente

API pública sem chave; medido: 7.206 projetos UF=MG (7.141 com `valor_aprovado` > 0; soma R$ 8,6 bi aprovado / R$ 1,9 bi captado), 333 municípios, 20.784 incentivadores domiciliados (2.263 PJ + 18.521 PF), chave de junção `cgccpf` (2.261 válidos). 29 projetos trazem outro valor no próprio campo UF — contar a divergência, nunca refiltrar.

| Mentira | Comportamento medido |
|---|---|
| Filtro inexistente devolve o catálogo inteiro | `?parametro_inexistente=1` → 200 com 113.548, igual a sem filtro. O próprio portal do MinC cai: `_links.incentivadores` usa `incentivador_id=<PRONAC>`, filtro não reconhecido → os 113.548 do Brasil com cara de "os deste projeto". Abortar quando total com/sem filtro bater |
| `sort` é ignorado em silêncio | 5 variações de sort → mesmas linhas na mesma ordem (200 nas 5). **Nunca publique "o maior incentivador é X"** sem varrer a lista e ordenar localmente; um ranking falso já foi passado ao dev assim |
| Código IBGE errado devolve esqueleto com `nome_ibge: null` | Mesma família de 200 mentiroso, medida no ComunicaBR: IBGE de 7 dígitos → 200 com esqueleto vazio e `nome_ibge: null`; validar `nome_ibge`, não o status |

Armadilha `total_doado`: é o total **no Brasil** do incentivador; `_links.doacoes` responde 404 em 9/9 — a trilha incentivador→projeto não existe hoje. Publicar `total_doado` de um domiciliado em BH como "dinheiro que entrou em MG" **inventa um número que parece certo** — a coluna sai rotulada "(Brasil)". Dado pessoal: a máscara cobre só `cgccpf`; 215 CPFs válidos vieram por extenso em campos de nome (210 proponentes + 5 incentivadores) — o hook pegou; redigir toda sequência de 11 dígitos em todo campo de texto. Arquivos compactados (esqueleto + dicionários + linhas; 69,1% menor) — ler sempre via `expandir()`, nunca por posição.

## Território e mineração

| Camada | Fonte | Números medidos |
|---|---|---|
| Terras indígenas | WFS FUNAI (EPSG:4674) | 16 polígonos em MG (15 TIs; Xacriabá em 2 fases); 2 na bacia do Paraopeba (Katurama, São Joaquim de Bicas; Caxixé, Pompéu, em fase *Delimitada*). **Paginar por UF — GetFeature sem filtro dá 403 do nginx**; mostrar todas as fases (direito originário, CF 231; Convenção 169); filtro por fase é decisão do usuário |
| Processos minerários | SIGMINE/ANM, zip diário (exige UA de navegador) | 54.916 polígonos em MG; só 7.083 (12,9%) autorizam extrair, 3.184 (5,8%) são Concessão de Lavra. Publicar como "minas em operação" (7.083) + "interesse minerário" separadas; nunca somar nem chamar o conjunto de empreendimentos; CFEM não localiza mina |
| Barragens de mineração | SIGBM/ANM, dump CSV aberto (dadosabertos.anm.gov.br, CC-BY, atualização diária) | 909 barragens no Brasil, 320 em MG (59 municípios) em 30/08/2026; 124 colunas, cp1252, sem API de consulta. Coletor `etl.apis.sigbm_anm` → `apps/web/data/barragens-sigbm.json`. Vocabulário: `Nível de Alerta` ≠ `Emergência Nivel 1..3`; situação Ativa/Inativa/Em Construção/Em Descaracterização. Não reconcilia com FEAM (249) nem WFS IDE (259) — cadastros sem identificador comum |
| CFEM — repasse por município | CFEM/CFEM_Distribuicao.csv, dump CSV aberto (dadosabertos.anm.gov.br, CC-BY, atualização diária) | 2.239.128 linhas, 317 MB, série 2007–2026, medido 18/11/2026: 4.026 municípios com repasse, R$ 45,67 bi a municípios e R$ 2,59 bi a estados (sem linha de União no arquivo). PA: 100 municípios, R$ 17,79 bi somados. Coletor `scripts/coletar-anm-cfem.py` → `apps/web/data/anm-cfem.json`, agregado por município/ano. cp1252, vírgula decimal, chave `CodigoEnte` (IBGE de 7 dígitos) — filtrar por código, nunca por nome. Repasse ≠ arrecadação ≠ aplicação; valor nominal |
| ZAS | FEAM/IDE-Sisema (geoserver já usado) | ZAS real (156) + mancha de inundação (156); a ZAS é trecho do **vale à jusante** (Res. ANM 95/2022; piso 10 km ou 30 min de onda), não círculo — o círculo de 8 km superestima até 127× e erra a direção. 8 km é outra coisa (raio de TI, Portaria Interministerial 60/2015): não fundir. 103 barragens sem mancha → "sem mancha ≠ sem risco"; 24 ZAS na bacia; `status_pae` na etiqueta; PAE textual só via LAI |
| Quilombolas | INCRA WFS (22 feições MG, só GML, eixo lat,lon; "vedado uso comercial") + Palmares (lista CC-BY desatualizada 05/07/2022, não usada) | 13/14 feições antigas casaram por geometria; 13 territórios INCRA fora das camadas atuais (decisão pendente p/ Pimentel); sobreposições reais com lavra de granito: maior no Baú, Araçuaí (551,3 ha, GRANSENA) |
| PCTs não indígenas/quilombolas | **Não existe base com poligonal** | Lacuna declarada; o mapa deve dizer que não os representa |

(medição em 16/08 — remeça antes de decidir com ele)

## Pró-Brumadinho (Governo de MG) e auditoria FGV

**Portal de MG**: Drupal sem API; 209 arquivos (156 PDF + 28 ZIP + 25 XLSX; 20/20 amostrados respondem); busca de documentos responde 403 ao público (só dá para listar varrendo páginas); notícias em **bloqueio eleitoral** desde 25/06 (302→200 — validar conteúdo ou o cabeçalho `X-Drupal-Periodo-Eleitoral-Redirect`); obrigações da Vale: previsto R$ 11,48 bi × arrecadado R$ 16,38 bi (31/07/2026) — **arrecadado maior não é sobra, é correção monetária**; link oficial para a FGV (`projetos-convertidos.html`) está morto (404).

**FGV (Projeto Rio Paraopeba)**: SPA cujos dados são 4 JSONs de caminho fixo; ampliado de Betim para a bacia: 26 municípios, 450 linhas, 234 projetos; acordo corrigido R$ 5,48 bi — **é só Anexos I.3/I.4 (14,6% do acordo de R$ 37,6 bi); "executado" é desembolso, não obra pronta**; avanço físico deduplicado (12× menor) não ingerido. Armadilhas travadas por teste: célula mesclada de município (88% sem chave), rodapés/notas disfarçados de município, "Todos os Municípios de MG" não é município, número ora JS ora string com espaço rígido, BOM UTF-8. **`robots.txt` do www18.fgv.br é `Disallow: /`** — decisão registrada: duas requisições de caminho fixo (as mesmas do navegador), manual e nunca em CI, UA honesto, 1,5 s de pausa, canal aberto (`projetorioparaopeba@fgv.br`) antes de aumentar a frequência. (medição em 16/08 — remeça antes de decidir com ele)

## Betim — licitações e contratos municipais

Medido 22/09/2026. PNCP (`pncp.gov.br`) fora; Compras.gov.br tem **0** linhas
para CNPJ `18715391000196` (todas as modalidades, anos testados). As duas
fontes que funcionam são municipais:

| Fonte | Endereço | O que dá | Armadilhas |
|---|---|---|---|
| Portal dados abertos | `betim.mg.gov.br/portal/dados-abertos/{licitacoes,chamamento-publico}/<ano>` | JSON `{"dados":[...]}`, 2019–2026 → **2.398** `licitacoes` (`fonte=betim_dados_abertos`) | mesmo item re-listado em anos de URL diferentes (chave **sem** o ano da URL); `valorEstimado` quase sempre vazio; HTML entities no texto; `contratos/<ano>` só tem 1 teste — **não usar** |
| GeneXus prefeitura | `sginovo.betim.mg.gov.br/appares/servlet/wmcontratotransparencia` | CSV inteiro (~5.386 contratos) → `contratos` (`fonte=betim_geneexus`) | Oracle GlassFish cai (HTTP 500) — retry; página nasce filtrada em `2026` (clear `W0006EREFRESH` + `ANOINI=""`); export = POST evento `W0006E'CSV'.` (cp1252, `;`); `?gxajaxEvt` → 403; `PROXIMO` trava pós-clear; assinatura `dd/mm/aa` |
| TCE-MG SICOM (cache) | ZIPs em `.tce-cache` | +**2.471** licitações + 5.430 contratos (`tce_mg_sicom`) | JWT de ~1 h; não escala para 854 |

ETLs: `etl/apis/betim_dados_abertos.py`, `etl/apis/betim_geneexus.py`
(`--csv` offline), `etl/apis/tce_licitacoes.py`. Migration `0088` abre
`licitacoes.fonte`/`chave_fonte`.

## Fluxo financeiro — dinheiro ligado ao mapa

`ambiental_licenciamento`: 19.713 linhas (medido 18/10/2026 no Heroku, rodada completa `95007a2c`), 75,2% com `cnpj_raiz` (14.831 linhas), 10.941 raízes, 831/853 municípios. Raiz de 8 dígitos é decisão de privacidade — não distingue matriz/filial. ℹ️ `ref_municipios_mg` tem 854 linhas de propósito: 853 de MG + São Paulo/SP (`3550308`), *grandfather* da migration `0057` para as 28 barragens SNISB da cidade (FK `on delete cascade`); a UI corta com `like '31%'` — não remover.

| Fonte | Estado |
|---|---|
| PNCP | Contratos por `codigoMunicipioIbge` + filtro `esferaId=M` (só `cnpjOrgao` subconta); 12.991 contratos em 5 municípios; cruzamento com ambiental: 16 raízes/299 linhas — teto da coleta, não da fonte |
| TCE-MG SICOM | JWT de ~1 h nascido de captcha humano — cobre cidades em cache, não escala para 854 |
| Portal da Transparência | Convênios já devolvem `cnpjFormatado` — **o coletor descarta o campo; correção pendente**; CPF de convenente vem mascarado pela própria fonte |
| CFEM (ANM) | Sem CNPJ (só razão social); atraso ~2 meses; não somar entre municípios (a guia aparece inteira em cada um); relatório de distribuição ao município vazio — arrecadada ≠ recebida |
| QSA (Base dos Dados) | Só para CNPJ que ganhou contrato; CPF de sócio mascarado (6/11 dígitos) — "sócio em comum" é sinal, não prova; nunca tentar completar CPF |
| Repasse Brumadinho | **853/853 municípios**, R$ 1,65 bi (Lei 23.830/2021; 853 + 142 + 219 linhas; somas fecham ao centavo; 1.214/1.214 casaram — 5 grafias oficiais divergentes em `APELIDOS`); malha por prefixo de 6 dígitos, sem colisão. **Ressalva: receber repasse não significa ser atingido** — o dado é estadual e pertence à página do município, não à tela da bacia |

## Clima e risco — AdaptaBrasil e INMET

**AdaptaBrasil**: 853 municípios × 8 indicadores = 6.824 linhas (índice 0–1, **não é gente**). BH pontua 0,00 nos dois índices de manchete (vulnerabilidade zera o produto) enquanto o BATER mede 389.218 pessoas em risco — **índice de manchete nunca aparece sozinho**: vem com as 3 componentes e o link da metodologia. Licença CC-BY-SA com citação obrigatória (campos NOT NULL). Armadilhas: 403 sem UA; ano errado → `[]` com 200 (abortar); cenário no nó do setor; `unique nulls not distinct`. **Migration e carga pendentes** — coletor testado, banco de produção não recebeu as linhas (Neon em cota 402 até 01/09). **INMET avisos ativos**: 9 avisos, 4 sobre MG (15/08); `municipios`/`geocodes` são string, não lista; `hoje`/`futuro` se sobrepõem; fuso de data/hora separado (decisão pendente); domínio público; coletor pronto, tabela futura. **BATER**: 1.377.577 pessoas expostas em MG — não coletado (geometria atrás de Cloudflare; caminho é navegador manual ou pedido ao IBGE).

## Legislação federal e URN LexML

**MMA (CKAN)**: 8.570 normas federais (1937–2025), CC-BY, 8.345 com `link_pdf` (97,4%) — CNDH 370/370 (100%). O CSV não se lê com split ingênuo (CRLF termina registro; ancorar por vocabulário fechado de `ÁREA MMA`/`STATUS`; 280 registros sujos resolvidos; Resolução Conama: 511 por campo, não 536 do grep). 1.501 revogadas (`situacao`); grafo de revogação não construído. **CNDH**: 248 recomendações (GraphQL no Decidim, WAF exige curl_cffi) + 122 resoluções; CC BY-ND — ementa copiada literal, nunca resumida; `id_fonte` = URL (numeração reinicia por gestão). Um CPF real veio dentro de uma ementa oficial (pego por teste mod-11, limpo na origem; **histórico do git ainda contém o commit `e510f4e` — limpeza é decisão do dev**). **URN LexML**: só Lei/Decreto/Decreto-Lei/MP federais com data+número = 651 de 15.318 (4,2%); 16/17 resolveram (94,1% — ~6% de link morto conhecido); HTTP 200 não prova nada (SPA ecoa a URN; o sinal é `legislationIdentifier`); SRU do LexML atrás de bot-check — não usar; URN derivada a cada render, sem coluna.

## ComunicaBR — coleta de MG

853/853 municípios, 174.012 itens, 67.566 com valor (39%); 106.446 vazios (61%) — e "vazio" tem duas espécies: lacuna da fonte (4 categorias zeradas em todos; `governo-digital` 853/853) e `valorBruto: 0` sem `valor` = campo não publicado (**nunca mostrar "R$ 0,00"** onde o governo disse "não se aplica"). Estrutura idêntica entre municípios: 1 esqueleto + 366 rótulos em 2,26 MB — **nunca percorrer `itens` sem `expandirArquivo()`**. 21 ministérios como fonte declarada — citar. Telas: índice de MG + ficha por município. Armadilhas da API: IBGE de 6 dígitos (7 → esqueleto com `nome_ibge: null`); valor em `subIndicadores[].items[].valor`; filtro real é `&tema=` (`&categoria=` ignorado). Outras 26 UFs pendentes (10,5 min por UF). (medição em 16/08 — remeça antes de decidir com ele)

## LAI — portais e protocolos

Canal federal = Fala.BR (todo órgão gov.br encaminha para lá); prazo padrão 20+10 dias. **O protocolo do Fala.BR é registrado em [`docs/06-fontes/LAI-PROTOCOLOS.json`](LAI-PROTOCOLOS.json)** — quem abre pedido anota órgão, data, prazo, protocolo e situação. O pedido ao INCRA foi enviado em 29/07/2026, o prazo prorrogado venceu em 28/08/2026 e o órgão respondeu; em 17/12/2026 a resposta foi registrada como insatisfatória, restando anotar o número do protocolo no Fala.BR e avaliar recurso (art. 15 da Lei 12.527/2011). O documento do pedido está no repositório irmão `terras-devolutas` (`docs/PEDIDO-LAI-INCRA.md`), não neste. Municípios: Betim (Decreto 43.201, 20+10), BH (e-SIC próprio; Câmara = ouvidoria), SP (e-SIC; portal de transparência atrás de captcha), Araçuaí e Itinga (e-SIC próprios), Diamantina (portaltransp; Câmara inacessível a bot). Estadual: e-SIC central CGE-MG (**exige login gov.br — interação humana**); Semad/Feam/Igam não têm e-SIC próprio (redirecionam); TCE-MG 20 dias + 5 para recurso; ALMG sem e-SIC dedicado. Não verificado: Câmara de Betim (404), DPMG, SPU, Câmara de Araçuaí.

## Decisões de recurso de LAI da CGE-MG — o único corpus de LAI de MG pesquisável

`acessoainformacao.mg.gov.br/sistema/site/busca_decisao.aspx`, **sem login e sem captcha**. Sondado em 21/08/2026.

**Contexto que decide o resto:** MG **não** publica os pedidos de LAI nem as respostas. Não há busca de pedidos respondidos, não há download em massa (o link chamado "Download de Dados" leva a *Informações Classificadas e Desclassificadas*, outra coisa) e não há como enumerar — sem índice, sem id público, sem paginação. O federal publica pedidos e respostas em CSV; MG publica só estatística agregada. **Este corpus de decisões é o que existe**, e por isso vale mapeá-lo.

**Como se conversa com ele:** ASP.NET WebForms — POST com `__VIEWSTATE`/`__EVENTVALIDATION` colhidos de um GET anterior; sem eles o servidor rejeita. Filtros: `ddlYear` (2020–2026), `ddlOrgao` (90 órgãos) e `ddlTipoDecisao` (6 tipos). Prefixo dos campos: `ctl00$ctl00$ConteudoGeral$ConteudoPrincipalSemAjax$`.

⚠️ **Zero resultado NÃO traz "Total de resultados: 0"** — a página troca a frase inteira por *"Nenhum resultado encontrado para a pesquisa."* Quem só procura o total lê a ausência como falha de parsing e inventa um erro que não existe — ou pula o caso e nunca registra o zero, que aqui é informação.

**O tamanho do corpus, medido (2020–2026): 753 decisões.**

| ano | total | Desprovimento | Não conhecimento | Perda de objeto | Perda parcial | Provimento | Prov. parcial |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2020 | 51 | 14 | 23 | 10 | 4 | 0 | 0 |
| 2021 | 60 | 21 | 28 | 7 | 3 | 1 | 0 |
| 2022 | 86 | 17 | 21 | 4 | 0 | 0 | 0 |
| 2023 | 204 | 30 | 59 | 5 | 0 | 3 | 2 |
| 2024 | 156 | 16 | 50 | 11 | 0 | 1 | 1 |
| 2025 | 143 | 14 | 56 | 7 | 2 | 3 | 0 |
| 2026 | 53 | 14 | 28 | 1 | 5 | 3 | 2 |

**Duas leituras que mudam o que dá para prometer com esta fonte:**

1. **Provimento é raro: 16 em sete anos** (2020 e 2022 tiveram nenhum). A ideia de "filtrar por Provimento e obter o mapa das negativas indevidas" — que chegou a ser escrita no plano de expansão — **não se sustenta no volume**: são 16 casos, não um veio. Valem como casos exemplares, nunca como base estatística. O que domina é *Não conhecimento* (265) e *Desprovimento* (126): o recurso não é apreciado, ou o cidadão perde.
2. **Em 2022–2025 a soma dos tipos não fecha com o total do ano** (2023: 99 de 204; 2024: 79 de 156; 2025: 82 de 143), enquanto 2020, 2021 e 2026 fecham exatamente. Ou parte das decisões não tem tipo preenchido, ou existe tipo fora do dropdown. **Não investigado** — mas ninguém deve somar por tipo e publicar como total do ano sem resolver isso antes.

**Status:** sondagem feita, coletor **não** escrito. O corpus é pequeno e enumerável; o custo está em percorrer os anos mantendo o viewstate a cada requisição.

## Diário oficial — mapeamento SIGPub (sem coleta)

Mapeamento feito, coleta bloqueada até o corte de LGPD (nomeação/exoneração, CPF). Só **Diamantina** usa SIGPub/AMM-MG (diariomunicipal.com.br/amm-mg; uma edição estadual por dia útil; busca por `entidadeUsuaria` — Prefeitura = 905, Câmara = 21672; sem filtro de tipo de ato; URLs por hash opaco; **mecanismo confirmado em 16/08**: GET + CSRF de sessão + datas obrigatórias em `dd/mm/yyyy` + paginação por mês, pois range longo devolve vazio). **Araçuaí e Itinga têm diário próprio** (CMS da prefeitura; Itinga = "Simple System", endpoint JSON atrás de JS não mapeado; `fontes.diario_oficial` de Itinga não preenchido). Betim (dados abertos JSON), BH (DOM-Web) e SP (DOC/PubNet) em fases posteriores. Engenharia adiantada: migration `0077_atos_diario.sql` + classificador `apps/web/lib/diario/classificarAto.ts` (calibrado contra 75 títulos reais). Pendente: inspeção de rede do diário de Itinga (fase de coletor por-prefeitura).

## Rede de proteção de MG

30 itens curados (3 LAI estadual + 5 federal + 22 rede), todos por organização, verificados em 13/08/2026. Defensoria em 109–110 comarcas (unidade de Araçuaí cobre Itinga; Diamantina inaugurada nov/2024); MPMG com CAOs temáticos (denúncia pela Ouvidoria 127); delegacias especializadas de BH no mesmo prédio (Barro Preto); CRAS/CREAS/Conselho Tutelar são por município — o material ensina a achar, não lista endereços; clínicas gratuitas DAJ-UFMG e SAJ-PUC Minas. Não verificado (não usar como definitivo): NAJUP, núcleo da RENAP em MG, comissão de DH da OAB-MG (403), comissões de câmaras municipais.

## Radar de notícias do Paraopeba

Coleta diária de título/veículo/data/link — nunca o corpo (reportagem é obra de terceiro). Fontes: MAB + Agência Brasil + Google Notícias + **os feeds das 3 ATIs** (AEDAS, ADAI e Guaicuy — entregues em 16/08); **TJMG e MPMG ficaram fora: RSS respondem 404** (lacuna na tela). Armadilhas travadas: filtro exige termo de **lugar** (tema deixa entrar outro estado); Google devolve link do agregador (usar o nome do veículo do `<source>`); data em RFC 822; coleta vazia não sobrescreve. Regra de triagem **"Nota de pesar: \<nome\>"** (obituário público do Guaicuy) implementada na régua (`temNotaDePesar`, redigido na origem — nome de vítima é dado pessoal). 14 itens na janela de 45 dias (15/08). Roda antes do build; `gerado_em` sempre visível na tela. (medição em 16/08 — remeça antes de decidir com ele)

## Dados abertos de MG (`dados.mg.gov.br`) — CKAN que funciona, com três armadilhas

Medido em 21/08/2026. É CKAN de verdade (`/api/3/action/…`), 94 conjuntos, 18 órgãos, e a Controladoria-Geral publica **convênios de saída com atualização diária**. Coletores: `scripts/coletar-convenios-ambientais-mg.mts` (recorte dos 4 órgãos ambientais) e `scripts/coletar-tac-projetos.mts` (TACs, de captura de painel).

1. **403 sem User-Agent de navegador.** `curl` puro leva 403; com UA de navegador, 200. Não é rate limit, é bloqueio de cliente não-navegador — e silencioso o bastante para parecer indisponibilidade.
2. **O DataStore responde `success: true` com `total: 0`.** Está habilitado e vazio. Quem usar `datastore_search` conclui que o conjunto não tem dado. O caminho é baixar os CSV.GZ dos `resources`.
3. **`ft_convenio_metaetapa.csv.gz` vem VAZIO — só o cabeçalho, HTTP 200.** Medido em 21/08/2026: **87 bytes comprimidos, 75 descomprimidos, 1 linha** (`id_convenio;id_tipo_atendimento;ds_descricao;ds_unidade_medida;quantidade`). O controle que fecha o argumento: no **mesmo** conjunto, no mesmo minuto e pelo mesmo método, o recurso irmão de convênios devolveu 8,4 MB e **784.802 linhas** — a publicação funciona, o que não vem é o conteúdo desta tabela. É o arquivo que carregaria meta e etapa por convênio: sem ele dá para dizer quanto custou e quanto tempo levou, **não** se o convênio entregou o que prometeu. Pedido de LAI à CGE-MG **já redigido** (`Projetos/Controle Popular — Pedido LAI CGE-MG (metas de convênio).md`, no vault), aguardando protocolo.

**A armadilha de nome de campo, que é a pior:** `dt_vigencia_inicial` **não é data de início**. Em 90.045 dos 90.254 registros ela é igual a `dt_vigencia_final` — as duas guardam a data-limite originalmente pactuada, e o prazo que vale hoje é `dt_vigencia_atual`. Quem ler "inicial" como começo calcula duração zero para 99,8% dos convênios, e zero passa por plausível. Prorrogação = `dt_vigencia_atual − dt_vigencia_final`.

Número que saiu disso: **47,7% dos 870 convênios ambientais foram prorrogados, contra 27,6% dos 90.254 do Estado inteiro** — mesma base, mesmo cálculo. Mediana de 365 dias; a maior, 5.171.

**Fora do CKAN:** o meio ambiente de MG quase não publica ali — nenhuma das 18 organizações é SEMAD/FEAM/IEF/IGAM (os convênios acima aparecem porque a CGE publica os de TODOS os órgãos). O ambiental vive nos sistemas do SISEMA. E a **SEDESE tem 1 conjunto só** (transferência de renda, 2020-21): tratar como dimensão, não como fonte.

## Autorizações territoriais, PPP e população — as fontes dos Planos 2 a 4 (29/09/2026)

Três fontes entraram com os Planos 2–4. Nenhuma é coletada por rede a cada
rodada: os arquivos-fonte já estão versionados no repo e os geradores são
`scripts/etl/territorio/gerar-destinacoes-uniao-mg.py` e
`scripts/etl/concessoes/gerar-ppp-mg.py`.

- **SPU — Painel de Transparência Ativa, aba *Imóveis da União*, filtro UF=MG.**
  `https://qlik-publico.paineis.gov.br/extensions/transparencia-ativa/transparencia-ativa.html`.
  Export CSV de 29/07/2026 (4.336 linhas em MG); o recorte geocodificado (553
  imóveis) já vira a camada
  `apps/web/public/terras/globo/dados/camadas/spu-imoveis-uniao.geojson`.
  Alimenta `/ambiental/autorizacoes` (regime/destinação de cada imóvel).
  **O que a fonte NÃO tem:** o termo individual de TAUS/CDRU. O cadastro é do
  imóvel, não do ato — por isso a página fala "destinação", não "TAUS". A fonte
  traz um typo real (`Em Processso de Destinação`), mantido como veio.
- **Portal da Transparência de MG — base de contratos** (CKAN
  `dados.mg.gov.br`; arquivo `etl/betim/dados/ckan-mg-fiscais-contrato.json`,
  16.922 contratos). Alimenta `/ambiental/ppp`. **A armadilha:** buscar
  "concessão" no texto devolve 71 contratos e a maioria NÃO é PPP — cantina de
  universidade, comodato de glicosímetro, consultoria de estruturação,
  treinamento. O gerador separa `instrumento_concessao` (a concessão em si),
  `supervisao_verificacao` e `estruturacao_estudos`, e a página avisa que
  contrato de apoio não é a PPP. 20 contratos reais no recorte de 29/09/2026.
- **IBGE, Censo 2022 (agregado 4714, variável 93)** — população residente dos
  10 polos de MG:
  `https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022/variaveis/93`.
  Números exatos (BH 2.315.560; Betim 411.846; Diamantina 47.702) lidos em
  29/09/2026 e guardados em `apps/web/lib/cidades/mg-polos.ts` com a fonte.

**Armadilha do PNCP que vale anotar:** a busca pública
`https://pncp.gov.br/api/search/?q=…&tipos_documento=contrato&uf=MG` devolve
**HTTP 200 e o Brasil inteiro** — o parâmetro `uf` é ignorado em silêncio
(medido 29/09/2026). Mesma família da armadilha de `/contratacoes/publicacao`
em [ARMADILHAS.md](/ARMADILHAS.md): API que responde 200 e mente. Filtro de UF só
vale se feito no cliente, pelo campo `uf` de cada registro.

**Registro do incidente que originou tudo:** a primeira versão dos Planos 3 e 4
publicou **bases fabricadas** (número de contrato, CNPJ e valor inventados à
mão). Foram substituídas por estas fontes reais em 29/09/2026. Nenhum dado
nestas duas páginas é digitado à mão: vem do arquivo versionado, e o gerador é
reproduzível.

## Transferegov (ex-SICONV) — o federal publica o que o estadual não publica

Medido em 21/08/2026. Coletor: `scripts/coletar-convenios-federais-mg.mts`. CSV puro, **sem chave e sem login**, em `https://repositorio.dados.gov.br/seges/detru/`. Recorte de MG: 29.475 convênios da União com proponente mineiro, R$ 27,98 bi, 49,2% desembolsado.

**Por que importa:** a base federal traz `DIA_FIM_VIGENC_ORIGINAL_CONV` e `VALOR_GLOBAL_ORIGINAL_CONV` ao lado dos atuais, mais `QTD_PRORROGA` — prazo e valor originais, e um contador de prorrogações. É o que a base estadual não deixa medir (o arquivo de meta/etapa dela vem vazio).

Quatro armadilhas:

1. **O `siconv.zip` completo tem 3,34 GB.** Os arquivos individuais ficam no mesmo diretório; baixar o pacote inteiro para pegar três tabelas é desperdício.
2. **`siconv_meta.csv.zip` e `siconv_etapa.csv.zip` dão 404.** Os nomes reais são `siconv_meta_crono_fisico.csv.zip` (103 MB) e `siconv_etapa_crono_fisico.csv.zip` (183 MB) — a documentação lista os CONCEITOS ("Meta", "Etapa"), não os nomes dos arquivos.
3. **Os CSV são UTF-8, e ler como latin-1 quebra duas coisas de uma vez.** Além dos acentos, o BOM `EF BB BF` vira três caracteres colados no nome da PRIMEIRA coluna, então `ID_PROPOSTA` fica indefinido e o join devolve **1 proposta de MG em vez de 98.949** — sem lançar erro, com número pequeno e plausível.
4. **`VALOR_GLOBAL_ORIGINAL_CONV` só está preenchido em 37,7% dos registros.** Somar o atual de todos contra o original de alguns dá crescimento de **3,3×** — falso. No mesmo subconjunto, o crescimento real é **+39,6%**. Publicar o percentual sem o denominador é o erro.

Mais: **4.884 dos 29.475 convênios não trazem ano válido** e ficam fora de qualquer série temporal — a diferença precisa ter nome, senão a soma da série bate menos que o total e parece que registros sumiram.

**Limite de string do V8:** `siconv_proposta.csv` tem ~700 MB descompactado, e `readFileSync(…, "utf8")` estoura com `ERR_STRING_TOO_LONG` (teto de ~512 MB) — mesma armadilha dos CSV do TSE. O coletor lê em fluxo, guardando o estado de aspas entre os pedaços.

**Descompactar:** usar `Expand-Archive` do PowerShell. O `tar` que responde neste ambiente é o do Git Bash, que **recusa zip e ainda assim sai com código 0** — falha silenciosa.

## GTAC — o cadastro de TACs ambientais de MG (e o 403 que engana)

Medido em 21/08/2026. Coletor: `scripts/coletar-tac-gtac-mg.mts`. API em `https://ecosistemas.meioambiente.mg.gov.br/gtac/api/tacs` — 2.002 termos, 392 municípios, 10 unidades regionais, assinaturas de 2002 a 2026.

**O 403 engana.** A API responde `Forbidden - Consulte a DGTI sobre esta autorização`, o que sugere que é preciso autorização da diretoria de TI. **Não é**: é checagem de origem. Com `Referer: …/gtac/acessoExterno` e `Origin: …meioambiente.mg.gov.br`, a mesma rota devolve 200 com o cadastro inteiro. Ler a mensagem ao pé da letra faz desistir de dado que é público.

**O `page` é ignorado.** `?page=1` e `?page=2` devolvem os mesmos 2.002 registros (conferido comparando conjuntos de `id`). Paginar em laço baixaria o mesmo conteúdo N vezes e concluiria "N × 2.002 TACs". O coletor confere isso e aborta se a API passar a paginar de verdade.

Existe um `POST /resolveocaptcha` no mesmo domínio, mas ele guarda outro fluxo — a consulta não passa por captcha.

**Dado pessoal — atenção.** A API expõe `cpf_usuario` e `nome_usuario` (o servidor que cadastrou) em **todos** os 2.002 registros, e `cpf_cnpj` com **CPF de pessoa física em 355 deles**. O coletor redige na origem: sai CPF, saem os campos do servidor, ficam os 1.647 CNPJ e o nome do empreendimento (que é parte de acordo público). A quantidade redigida é publicada, não escondida.

Dois achados do cadastro: **72 dos 150 termos marcados "Vigente" têm data de vencimento anterior à coleta** — a base discordando de si mesma (pode ser aditivo não lançado; não é prova de descumprimento). E **1.119 dos 2.002 não têm data de vencimento**, o que os deixa fora de qualquer conta de prazo — incluí-los em denominador de percentual seria mentir. Há ainda 1 registro com vencimento anterior à assinatura (id 23895), com as datas trocadas na fonte.

## SEMAS-PA — audiências públicas, EIA e RIMA do Pará (API do portal da transparência)

Medido em 17/11/2026. Coletor: `scripts/coletar-semas-pa-estudos.py` →
`apps/web/data/semas-pa-estudos.json`. Sondagem completa em
`docs/historico/descobertas/ambiental-PA-eia-rima.md`.

**A SEMAS-PA não tem página de audiências por ano** (`www.semas.pa.gov.br`
devolve a home na busca interna, sitemap 404, e "audi" não aparece em Editais,
Serviços nem Sistemas). O acervo está na API da SPA do Portal da Transparência
Ambiental: `GET https://portaldatransparencia.semas.pa.gov.br/portal-da-transparencia-api/api/v1/documentos?id_tipo_arquivo={id}&page={n}`
(status 200 sem cookie, token ou CAPTCHA; `x-ratelimit-limit: 60`), e o PDF em
`.../documentos/download/{id}`.

📊 **175 documentos**, e o universo inteiro do endpoint é 5.128 documentos
(257 páginas) — este coletor pega só os três tipos de estudo ambiental:

| tipo | documentos | PDF na fonte | anos |
|---|---:|---:|---|
| Audiência pública (ata, dentro de "Relatórios") | 25 | 127,5 MB | 2019–2026 |
| RIMA — Relatório de Impactos Ambientais | 78 | ~2,0 GiB | 2008–2026 |
| EIA — Estudos de Impacto Ambiental | 72 | ~2,2 GiB | 2006–2026 |

⚠️ **Não existe tipo "Audiências Públicas"**: a audiência vem como **ata**
dentro do tipo genérico "Relatórios", identificada pelo campo `data_audiencia`
(presente em 25/25). E ⚠️ **`id_tipo_arquivo` é número interno** (3, 5, 6 em
17/11/2026) e pode ser renumerado: o coletor confere o **nome** do tipo em cada
item, procura o id certo em 1..120 se houver renumeração e aborta se não achar —
nunca grava dado de outro tipo.

**O que a fonte não tem:** `numero_processo` (0/25 nas audiências) e
`numero_licenca`. O vínculo audiência ↔ EIA/RIMA só sai por CNPJ + município +
tipologia, então o coletor **não** cria esse vínculo. Cada linha traz município,
empreendimento, CNPJ, tipologia, atividade, data e URL direta do PDF; os ~4,5 GiB
de EIA+RIMA **não** são baixados (só 1 amostra por tipo, conferida por magic
`%PDF-`).

**Dado pessoal:** `cpf_cnpj` de 14 dígitos (CNPJ) é preservado; run de 11 dígitos
válido por mod-11 vira `null` + `doc_redigido: 1` (1 documento nesta rodada).
Varredor `scripts/checar-dado-pessoal-em-dado.py --extra` passa limpo.

**Ressalva editorial:** audiência publicada **não** é licença concedida, e
EIA/RIMA publicado não é aprovação — a ata só registra que houve audiência.
Consulta oficial: `https://portaldatransparencia.semas.pa.gov.br/#/visao-publica`.

## SEMACE-CE — licenciamento e fiscalização ambiental do Ceará (API aberta, sem CAPTCHA)

Medido em 18/11/2026. Coletor: `scripts/coletar-semace-ce.py` →
`apps/web/data/semace-ce.json` (resumo, 188 KB) + `scripts/.cache/semace-ce/completo.json`
(acervo, 54 MB, fora do git). Sondagem completa em
`docs/historico/descobertas/ambiental-PE-CE-licenciamento.md`.

**A SEMACE publica o acervo em API REST, não em página.** O portal
`https://servicos.semace.ce.gov.br/consultaProcesso` é uma casca React; o dado
está em `SemaceMobileWS/webService/` (caminho revelado pelo `bundle.js`):

| rota | método | acervo medido |
|---|---|---:|
| `consultaProcesso/processos` | POST | **205.820 processos** de licenciamento (e o declarado bate) |
| `fiscalizacao/findProcessosFiscalizacao` | POST | declara **17.974** e serve **22.026**; o JSON publica **21.955** |
| `consultaProcesso/infofilters` | GET | 184 municípios, 402 atividades, 125 tipos de licença |
| `consultaProcesso/downloadListArquivo` | POST | XLS de 16 colunas (export do mesmo acervo) |

Rodada de 18/11/2026: **205.820 processos** em **724 valores distintos** de
`cidade` e **21.955 autos** de fiscalização em 218 municípios, com **R$ 283,5
milhões** somados em 14.256 autos com valor lançado.

📦 **Duas saídas, e nenhuma finge ser completa.** O acervo linha a linha
(~54 MB) fica em `scripts/.cache/semace-ce/completo.json`, fora do git. O
arquivo versionado é **resumo de 188 KB**: cabeçalho com os totais, as
contagens (`resumo_por_situacao`, `resumo_por_ano`, `resumo_por_municipio`,
`resumo_por_tipo`, `resumo_por_julgamento`, valor total autuado) e uma
**amostra rotulada de 300 linhas por bloco** ("primeiras 300 de 205.820"),
com `linhas_completas_em` dizendo onde está o resto. `--resumo` remonta esse
arquivo a partir do cache **sem rede**.

Sem login, sem CAPTCHA e sem `robots.txt` (`servicos.semace.ce.gov.br/robots.txt`
→ 404; o portal `www.semace.ce.gov.br` responde 404 e hoje nem fecha o TLS).
Não achei termo de uso que proíba acesso automatizado; ainda assim o coletor
usa UA honesto, 2 s entre requisições e lotes de 1.000.

⚠️ **Três armadilhas de protocolo, todas medidas.** `Content-Type` tem de ser
`text/plain` (com `application/json` o servidor devolve **415**); o `filter` não
aceita objeto vazio nem parcial (`{"filter":{}}` → **500**), então vai o objeto
de 19 chaves que o app monta (`digital: "ambos"`, `unidadesConservacoes: ""`),
e na fiscalização `cidadeId` tem de ser **null** — lista vazia dá 500.

⚠️ **A paginação engana e é o erro caro.** `pagina` **não** é o índice do lote:
o servidor multiplica por **10** (o limite padrão do app), não pelo `limit`
enviado. Com `limit: 1000`, `pagina: 1` devolveu 990 dos 1.000 registros de
`pagina: 0`; só `pagina: 100` começa no registro 1.000. Paginar de 1 em 1
baixa 206 mil linhas e entrega **3.050 registros distintos** — a primeira
rodada deste coletor fez exatamente isso e o dedupe por `processoId` pegou.
O coletor anda `pagina = lote × 100`; a ordenação do servidor não é 100%
estável, então o JSON publica `divergencia_fonte` e `duplicados_removidos`
em vez de fingir que bateu.

⚠️ **`totalRegistro` é piso, não tamanho do acervo.** A fiscalização declara
17.974 e continua devolvendo autos em offset 21.000 (a última página, com 26
registros, fica em 22.026); o licenciamento declara 205.820 e ainda tem 6
registros no offset 205.820. A varredura vai **até a primeira página vazia**,
com teto de segurança. Confiar no declarado teria perdido 4.052 autos.

⚠️ **`processoId` não identifica auto.** Vem vazio em **1.333 dos 17.974** e se
repete quando um processo tem mais de uma autuação: deduplicar por ele
colapsou 3.690 linhas na primeira rodada. A chave do auto é
`numeroDocumento`.

⚠️ **`municipio` não é o local do empreendimento.** O campo `cidade` é o
endereço do interessado/autuado — por isso "S/N" aparece 19.733 vezes e "São
Paulo" 4.718. Os 724 valores distintos de `cidade` não são os 184 municípios do
CE. Publicar ranking municipal sem dizer isso seria mentir.

⚠️ **`statusJulgamento` é código, não texto.** Vem de 0 a 31 e o significado
está no switch `statusJulgamento` do `bundle.js` — que o coletor copiou para
`STATUS_JULGAMENTO`. Sem isso o leitor veria "16" no lugar de "Período de
Recurso". Na rodada: 15.217 autos em "Aguardando Envio do Auto de Infração",
2.740 em "Período de Recurso" e 1.052 com "Decisão de 1ª Instância Concluída".

⚠️ **O XLS não é o caminho.** `downloadListArquivo` aceita só `{filter, limit}`
e o app manda `limit: totalRegistro` — o acervo inteiro numa requisição só, que
é exatamente o pedido que estoura o gateway (5.000 já deu **504** uma vez). A
rota JSON gêmea aceita `pagina` (0-based) e traz mais campos. `fiscalizacao/downloadListArquivo`
está 500/504 desde a sondagem.

⚠️ **A fonte cai inteira, e o coletor sabe disso.** Em 18/11/2026, das 16h40 às
21h15, TODA chamada ao `SemaceMobileWS` devolveu `504 Gateway Time-out` em 30 s
— inclusive `infofilters`, que é lookup estático — enquanto o HTML do portal
seguia em 200. Não é payload: é backend (o próprio app no navegador tomou 504).
Por isso o checkpoint é por lote e há disjuntor: **3 falhas seguidas param a
rota naquela rodada** (insistir nos 200 lotes restantes seria 1h40 martelando
servidor quebrado) e os lotes que faltam ficam registrados. Re-rodar retoma de
onde parou; lote em cache nunca é rebaixado.

⚠️ **Filtro por município não funciona** (`cidadeId: [1122]` → 500;
`cidade: "Abaiara"` → 0 registro). O recorte municipal é feito do nosso lado,
pelo campo `cidade`; o de-para com código IBGE está em `infofilters`.

**Dado pessoal.** As duas rotas devolvem `cpfCnpj`, `interessado` (licenciamento)
e `cliente` (fiscalização) em texto claro. O coletor não grava CPF: run de 11
dígitos vira `null` + `doc_redigido: 1`, só CNPJ de 14 dígitos é mantido, e os
campos de nome de pessoa física **nem entram na linha**. Rodada de 18/11/2026:
**7.756 linhas redigidas** nos autos, 14.177 CNPJs preservados, zero redação no
licenciamento. O varredor pegou 2 números de auto que são 11 dígitos (ano +
sequencial) e passam no mod-11 — esses também saem como `null`, porque a régua
do repositório não distingue CPF deles. Antes de publicar, o JSON passa por
`scripts/checar-dado-pessoal-em-dado.py --extra apps/web/data/semace-ce.json` —
`apps/web/data` já está em `DIRETORIOS_DADO`, então o pré-push também varre.

**Ressalva editorial:** processo em análise ou com licença emitida **não** é
licença em vigor; auto de fiscalização **não** é condenação — cabe defesa e o
julgamento pode arquivar. O JSON publica os números da fonte sem juízo nosso.

## INEA-RJ — EIA/RIMA por ano e audiências públicas do Rio (HTML, uma página por ano)

Medido em 18/11/2026. Coletor: `scripts/coletar-inea-rj-estudos.py` →
`apps/web/data/inea-rj-estudos.json`. Sondagem de partida no plano
[PLANO-AMBIENTAL-27-UF.md](../planos/PLANO-AMBIENTAL-27-UF.md), seção
"RJ — sondado ao vivo em 17/11/2026".

**O INEA não tem API nem busca para estudo ambiental.** A lista é HTML
institucional: `GET https://www.inea.rj.gov.br/eia-rima-AAAA/` (uma página por
ano) e `https://www.inea.rj.gov.br/audiencias-publicas/` (lista única, sem
paginação). `robots.txt` veda só `/wp-admin/` — `Disallow: /wp-admin/`,
`Allow: /wp-admin/admin-ajax.php` (lido 18/11/2026). O SELCA
(`portallicenciamento.inea.rj.gov.br`), que teria o processo, é login de
requerente com reCAPTCHA: fora de alcance.

📊 **136 documentos**: 130 das 19 páginas-ano (2007–2025) + 6 de audiências.

| tipo | documentos | o que é |
|---|---:|---|
| `eia` | 14 | estudo de impacto ambiental declarado no título ou no nome do arquivo |
| `rima` | 12 | relatório de impacto ambiental |
| `eia_rima` | 14 | volume único ou "EIA/RIMA" no título |
| `outro` | 90 | arquivo da lista cujo nome não diz EIA nem RIMA (o acervo antigo é `.7z` sem rótulo) |
| `audiencia` | 6 | edital ou ata da página de audiências |

Formatos: **85 `.7z`**, 35 `.pdf`, 8 `.zip`, 2 `.rar` e 6 no Google Drive.
Nada disso é baixado (centenas de MB por estudo): a linha traz a URL direta e
só 1 amostra por formato é conferida pelo magic number (`%PDF-`, `PK`,
`Rar!`, `7z¼¯'`, e a página `/view` do Drive).

⚠️ **Quatro armadilhas medidas, todas silenciosas:**

1. **2026 responde 404** (a página-mãe foi atualizada em 04/2024 e o ano
   corrente ficou sem página). O coletor para no primeiro 404 e não pede 2027
   em diante; quando a página de 2026 aparecer, ela entra sozinha.
2. **2022 existe e a página-mãe NÃO linka.** Quem seguisse só os links da mãe
   perderia 5 documentos. Por isso o laço vai de 2007 até o maior ano linkado,
   e não apenas nos anos linkados.
3. **2021 inteiro está no Google Drive** (`/file/d/<id>/view`), com href sem
   extensão — o filtro por `.pdf` zerava o ano. Dos 6 links do Drive
   conferidos, **2 respondem 404**: link morto da fonte, a mesma praga medida
   em MG (27% dos EIA/RIMA não abrem).
4. **href com espaço cru** (`...E_07_203.110_2005 Itaipava ...7z`): o navegador
   codifica, o `urllib` recusa. O coletor grava a URL com `%20`/`%C3%A9` e o
   resto igual.

E uma exceção de ética registrada no cabeçalho do módulo: **403 num arquivo
isolado** (um `.rar` de 2011, Apache "You don't have permission") não aborta a
rodada, porque o mesmo host seguiu servindo o resto no mesmo minuto — vira
dado (`erro: HTTP 403`). 429 e 403 na **página** param tudo.

**Município não é publicado.** Sai do título + do parágrafo de descrição, com o
dicionário das 92 cidades do RJ (o mesmo de
`supabase/betim/migrations/0092_ref_municipios_nacional.sql`): (1) "município
de X"; (2) "X/RJ"; (3) o único nome de município do texto. **79 identificados,
57 `null`** (31 cidades). `municipio_base` diz de qual regra saiu. Casos que
ficam `null` de propósito: "entre os municípios de Macaé e Casimiro de Abreu"
(dois), "Rio de Janeiro" sozinho (cidade e estado, exige padrão explícito) e
nome coloquial fora do dicionário ("Búzios" em vez de "Armação dos Búzios").
Ambíguo vira `null`, nunca chute.

**Dado pessoal:** nenhum CPF entra — todo campo de texto passa pelo varredor
mod-11 do repo (CPF válido vira `[CPF redigido]`); o esperado aqui é nome de
empreendimento. Varredor `--extra` passa limpo.

**Ressalva editorial:** EIA/RIMA publicado **não** é licença aprovada, e
edital/ata de audiência **não** é licença concedida — a fonte publica o estudo
apresentado e o registro de que houve audiência. O INEA não publica número de
licença nesta lista, e vínculo audiência ↔ estudo não é publicado. Consulta
oficial: `https://www.inea.rj.gov.br/publicacoes/consulta-eia-rima/`.

## MPPA-PA — TAC do Conselho Superior (uma tabela HTML por ano)

Medido em 17/11/2026. Coletor: `scripts/coletar-mppa-pa-tacs.py` →
`apps/web/data/mppa-pa-tacs.json`. Sondagem completa em
`docs/historico/descobertas/ambiental-PA-mppa-tac.md`.

O acervo de TAC do Ministério Público do Estado do Pará é **tabela por ano**,
publicada por força da Resolução nº 002/2018 do Conselho Superior:
`https://www2.mppa.mp.br/areas/institucional/conselho/tacs-de-{ano}.htm`
(2013–2026, páginas de 94.177 B a 159.666 B). ⚠️ **2019 só existe no host
`www` e sem o `-de`**: `https://www.mppa.mp.br/areas/institucional/conselho/tacs-2019.htm`
— no `www2` esse ano dá 404.

📊 **422 TAC** de 14 páginas-ano, depois de remover 29 linhas duplicadas (a
fonte publica 26 cópias do mesmo termo na página de 2018, e às vezes o mesmo TAC
duas vezes, uma com link e outra "SIGILOSO"). **105 (25%)** têm promotoria de
Meio Ambiente/Ambiental no nome do órgão — recorte por texto, não por campo.

| ano | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| TAC | 1 | 11 | 2 | 5 | 7 | 45 | 90 | 21 | 20 | 33 | 25 | 93 | 39 | 30 |

**O que a fonte não tem:** filtro por município, paginação, export e API (o
iframe `simpacervo/explorer.jsf` devolve 404 e só planta cookie de sessão). A
tabela tem 4 colunas — Procedimento, Data, Órgão de execução, Partes — e é o
**nome da promotoria** o único lugar onde aparece município. Não há tema, valor,
status de cumprimento nem data de publicação. `robots.txt` dos dois hosts: 404,
nada bloqueado; sem login e sem CAPTCHA.

Cada linha traz procedimento (quatro padrões de numeração na mesma coluna),
data, órgão de execução, `ambiental`, `sigiloso` (33 linhas marcadas
"SIGILOSO" na fonte, sem link), `aditivo`/retificação (82), e as URLs de
íntegra (372) e extrato (373). Os PDFs **não** são baixados (íntegra medida em
1.843.177 B, extrato em 71.068 B); ⚠️ o caminho do PDF é `../../../data/files/…`
e resolve para a **raiz do host**, não para `/areas/…` — concatenar errado dá
404 de 790 B.

**Checkpoint:** cada página-ano validada fica em `scripts/.cache/mppa-pa/` e a
rodada retoma de onde parou; página em cache não se baixa de novo.

**Dado pessoal:** a coluna "Partes" traz **nome de pessoa física** junto do CNPJ
da empresa (medido: "… LTDA (Maurício Paracampos Junior)") — ela é **descartada
inteira**, e a saída não tem nome de parte nem CNPJ. CPF nunca é gravado:
0 linha redigida nesta rodada, e run de 12–13 dígitos (protocolo do MPPA, ex.
"SIMP n.º 004837-040/2018") **não** é tratado como CPF. Varredor
`scripts/checar-dado-pessoal-em-dado.py --extra` passa limpo.

**Ressalva editorial:** TAC firmado não é sentença nem confissão: o compromisso
vale entre as partes e pode ter sido cumprido, aditado ou extinto, e o MPPA não
publica esse status. Consulta oficial: `https://www.mppa.mp.br/tacs.htm`.

## SEMAS-PA — portal Sydle (`consulta-geral`, `consulta-mapa`, `atos-autorizativos`): API fechada, fora de alcance

Sondado em 17/11/2026, 21 `GET` sem navegador, UA `finweejur/github artur colito`.
Sondagem completa em `docs/historico/descobertas/ambiental-PA-sydia-api.md`.

`portal-servicos-sistemas.semas.pa.gov.br` é SPA **Sydle ONE 8.38.10**. A API
interna é `/api/1/www/{pacote}/{Classe}/{metodo}` — a forma foi lida no JS
(`ui-api/chunk-TLCMRSG7.js`), não chutada. **Toda rota de dado exige
autenticação:** sem token, `401 {"error":"authentication_error"}` (32 B); com o
Bearer que o HTML entrega a qualquer visitante, `401 invalid_token` — o token
embutido está vencido e a SPA o renova por caminho de login. Renovação não foi
automatizada (regra: não contornar autenticação). robots.txt publica **dois
blocos contraditórios** para `User-agent: *` (`Allow: /` no topo, `Disallow: /`
no fim).

**Não há coletor e não há número a publicar** — zero registro acessível, então
também não há contagem, campo, filtro por município nem paginação medidos.
Escrever coletor aqui geraria JSON vazio com cara de sucesso. Para o Pará
seguem valendo só duas portas: SIMLAM Público (empreendimentos com município e
CNPJ) e a API do Portal da Transparência Ambiental (audiências, EIA e RIMA).

## FUNAI — terras indígenas do país inteiro pelo WFS (camada `tis_poligonais_portarias`)

Medido em 18/11/2026. Coletor: `scripts/coletar-funai-terras-indigenas.py`,
saída em `apps/web/data/funai-terras-indigenas.json`.

- **URL:** `https://geoserver.funai.gov.br/geoserver/Funai/ows` — WFS 1.0.0,
  camada `Funai:tis_poligonais_portarias`, publicada pela FUNAI na página
  `/atuacao/terras-indigenas/geoprocessamento-e-mapas`. `robots.txt` do host:
  **404** (sem declaração) em 18/11/2026 → liberado por padrão, UA honesto.
- **1 requisição nacional** com `propertyname` (sem `the_geom`): **241.925 B,
  667 TIs, 125.421.723,4 ha**. GeoJSON com polígono passaria de 100 MB — o
  atributo é o que se publica; o desenho já vive em
  `apps/web/public/terras/globo/dados/camadas/terras-indigenas.geojson`.
- **Duas armadilhas de 403, medidas no mesmo host:** `resultType=hits` devolve
  **403** do nginx, e `GetFeature` **sem `maxFeatures`** também devolve 403
  (mesma URL, único parâmetro diferente: com `maxFeatures=2000` responde 200).
  Consequência: não existe contagem declarada pelo servidor, e o CSV vem
  inteiro numa resposta só.
- **Campos:** `fase_ti` (Regularizada 494 · Declarada 73 · Delimitada 47 ·
  Encaminhada RI 28 · Homologada 17 · Em Estudo 8 no país), `data_*`/`tit_*`
  por fase, `cr`, `undadm_sigla` (Coordenação Regional), `municipio_nome` e
  `uf_sigla` **concatenados** (`"AM,PA"`, `"... e ..."`).
- **A camada não tem `data_atualizacao`** — esse campo é da irmã
  `tis_poligonais`. Quem ler a sondagem de 17/11/2026 e procurar o campo aqui
  vai receber `ServiceException` com status 200.
- **19 TIs dividem UF.** A área delas não é atribuída a UF nenhuma (a fonte não
  diz a proporção): ficam em `ti_compartilhadas`, e
  `soma_por_uf_ha + area_ti_compartilhada_ha == total_ha`. Assim o Pará dá
  exatamente **51 TIs / 19.064.417,8 ha**, igual ao medido com
  `CQL_FILTER=uf_sigla='PA'`.
- **`undadm_codigo` (11 dígitos internos) não é publicado:** não é CPF, mas 11
  dígitos crus disparam o varredor de CPF do repositório, e a sigla da CR
  identifica a mesma unidade.

## DNIT — malha rodoviária federal por estado (GeoServer WFS, camada `vw_snv_rod`)

Medido em 18/11/2026. Coletor: `scripts/coletar-dnit-rodovias.py`,
saída em `apps/web/data/dnit-rodovias.json` (961 KB).

- **URL:** `https://servicos.dnit.gov.br/dnitgeo/geoserver/ows` — WFS aberto,
  sem chave, 73 camadas; é o mesmo serviço por trás do VGeo em
  `https://servicos.dnit.gov.br/vgeo/`. `robots.txt` do host: **404** (sem
  declaração) → liberado por padrão, UA honesto `finweejur/github artur colito`.
- **A camada é HISTÓRICO.** `numberMatched` diz **343.892** no país, mas isso é
  linha de versão do SNV (`Versao_SNV`, `dt_ini`), não trecho: o trecho
  `307BAC0020` do Acre ocupa 45 linhas, e os 3.111 registros do AC são **87
  trechos**. O coletor fica com a versão mais recente de cada `Codigo_SNV`:
  **8.655 trechos, 27 UFs, 169 rodovias, 129.035,5 km de eixo** (144.745,3 km
  somando a extensão trecho a trecho).
- **`startIndex` exige `sortBy=id_snv`.** A camada é *view* sem chave: paginar
  sem ordenação devolve `IOException: Cannot do natural order without a primary
  key` — XML com status **200** (WFS 1.0.0) ou **400** (2.0.0). Com
  `sortBy=id_snv` a paginação é estável (MG: 5 páginas, 43.615 linhas).
- **Sem geometria.** 3 feições com `MultiLineString` medem 138.376 B; a malha
  inteira passaria de 10 GB. O arquivo traz atributos (rodovia, km inicial/final,
  UF, superfície, administração, extensão, versão) e **sem** bbox — bbox exige a
  geometria que não cabe.
- **A camada não tem município.** `Local_Inicio`/`Local_Fim` são pontos de
  referência ("ENTR PA-370", "URUARÁ"), não município.
- **Trecho se sobrepõe a trecho** da mesma rodovia: PA/BR-163 soma 2.540,9 km
  sobre 2.000,0 km de eixo; MG/BR-040, 960,8 km sobre 831,2 km. Por isso o
  arquivo publica `km` (soma declarada) e `km_eixo` (união), e nenhum dos dois é
  a extensão oficial da rodovia.
- **Superfície (`Superficie_Federal`) vem nula** em parte dos trechos, e o texto
  de `Administracao` muda entre versões ("Adm Estadual" → "Estadual"). Nulo não
  significa "sem pavimento".

## INCRA — projetos de assentamento do país inteiro (CSV do SIPRA)

Medido em 18/11/2026. Coletor: `scripts/coletar-incra-assentamentos.py`,
saída em `apps/web/data/incra-assentamentos.json`.

- **URL:** `https://www.gov.br/incra/pt-br/assuntos/reforma-agraria/assentamentosgeral.csv/@@download/file`
  (**1.412.756 B**, relatório gerado em **06/03/2026**, fonte SIPRA declarada
  dentro do arquivo). `robots.txt` de `www.gov.br`: 200, só `/search` e
  `/login` fora. Se o link mudar, a página
  `/assuntos/reforma-agraria/assentamentos-relacao-de-projetos` é a origem.
- **9.964 projetos, 140.912.141,2 ha.** Uma requisição, latin-1, `;`,
  cabeçalho na linha 9, agrupado por Superintendência Regional.
- **O arquivo NÃO tem campo de UF**, e o prefixo do código é da SR, não do
  estado (`MB` = Sul do Pará, `SM`/`AT` = Santarém, `MF` = Médio São Francisco).
  A UF sai do número da SR, com o município sede desempatando SE/BA, DF/GO/MG e
  Médio São Francisco. **Consequência medida: o Pará tem 1.196 projetos /
  26.187.344,4 ha**, não os 494 da sondagem de 17/11/2026 — aquela contagem
  olhou só os prefixos `PA` e `AT` e perdeu `MB` e `SM`.
- **Duas áreas impossíveis digitadas na fonte** (RTRQ Ribeirão Grande/SP com
  34.709.055 ha e PA Serra do Rio Real/SE com 11.385.205 ha) vão como vieram,
  listadas em `area_suspeita`: inflam a soma de SP e SE.
- **Não coletar:** a "relação de beneficiários assentados" da mesma página tem
  nome, CPF e lote de pessoa física — fora do escopo por regra (AGENTS § 5.2).

## Microsistema de lacunas — cobertura declarada

Acervo semente: 30 instrumentos + 15 precedentes (barragens/atingidos). Dos 7 temas propostos, só direitos humanos nasce pronto; indígena nasce com conteúdo mas sem a Convenção 169 como instrumento próprio e sem jurisprudência de demarcação; **serras, rios, flora/fauna, quilombola e povos tradicionais nasceriam vazios** — cada um exige norma central (Código Florestal arts. 4º I/IX-X, Lei 5.197/67, Lei 9.605/98, SNUC, Decreto 4.887/2003, Decreto 6.040/2007). A carga federal fechou a lacuna normativa (todas conferidas no banco: 5.197/67, 9.605/98, 9.985/00, 12.651/12, 11.428/06, 6.938/81, Conama 237). Contagem de vazios declarada, não maquiada: 29,1% das federais do MMA e 6,5% do CNDH com tema; 68% sem nenhuma tag; precedentes que faltam: Awas Tingni, Yakye Axa, Saramaka, Sarayaku, Tema 1.031 do STF, Súmula 613 do STJ, Convenção Americana como instrumento autônomo.

## Painel Sisema (Power BI público) — um MENU que esconde 4 painéis e 87 abas

Sondado em 2026-08-21. O link que circula como "Painel de Termos de Compromisso de Barragens de Mineração" (`app.powerbi.com/view?r=eyJrIjoiOThhNzgyMTQt…`, resourceKey `98a78214-4e97-4394-b382-48779609fba2`) **não tem dado nenhum**: é um menu com duas abas, `MENU PAINEL` e `EQUIPE`. Quem abre e não acha número conclui que o painel é vazio — e ele não é.

**O dado está em 4 relatórios-filhos**, cujos links só aparecem dentro do JSON de `modelsAndExploration` do menu. Juntos são **87 abas**:

| resourceKey | modelId | abas | o que traz |
|---|---:|---:|---|
| `6f0dee31-708d-42fd-ad2d-9a70e2f49dbc` | 5910103 | 30 | **AUTOS DE INFRAÇÃO**, **GESTÃO DE BARRAGENS**, **CLASSIFICAÇÃO DE BARRAGENS**, **BARRAGENS EM EMERGÊNCIA**, DENÚNCIAS, FISCALIZAÇÃO, HISTÓRICO DE FISCALIZAÇÕES, UCs estaduais, saneamento |
| `e0057134-0e75-4e3d-9679-824d662eccc7` | 5910139 | 23 | CAR, ÁREAS A RECOMPOR, **TERMOS DE COMPROMISSO PRA**, ICMS ecológico, IDAM, recursos hídricos (PERH, IPA, ISG) |
| `a279135b-2ca1-4f52-ab06-cb9842bbb3de` | 6768507 | 19 | PMI, METAS REGIONAIS, INTERVENÇÃO AMBIENTAL e LICENCIAMENTO, **por ano, de 2022 a 2026** |
| `6db83fcd-58ec-4439-9e9e-dd83e9ba0b9a` | 5910129 | 15 | educação ambiental, Programa Água Doce, portfólio de projetos do Sisema, fauna doméstica |

**Como se chega neles:** `GET https://wabi-brazil-south-b-primary-api.analysis.windows.net/public/reports/{resourceKey}/modelsAndExploration?preferReadOnlySession=true` com o header `X-PowerBI-ResourceKey: {resourceKey}`. Sem login. Os links dos filhos saem por regex de `app.powerbi.com/view?r=` sobre esse JSON, e o `r=` é base64 de `{"k": resourceKey, "t": tenant}`.

⚠️ **A resposta vem gzipada e o `Content-Type` diz JSON.** Sem `curl --compressed`, o parse morre em `invalid start byte 0x8b` — que parece corrupção e é só compressão.

⚠️ **`schema.entities` vem VAZIO neste endpoint** (o do menu devolveu `entidades: 0`). O modelo existe (`modelId` está lá); a lista de colunas se descobre por `conceptualschema`, entidade a entidade — mesma armadilha já registrada no painel de TACs, onde contar propriedade do relatório inteiro em vez de por entidade produziu `CouldNotResolveSemanticQueryDefinition`.

**O decodificador do DSR já existe e serve aqui:** `etl/betim/etl/apis/_powerbi_dsr.py` (mesmo tenant `924f9847-242e-4a9a-8913-9e43649b9eaa` do painel de TACs).

**Status:** menu e filhos mapeados. **A aba AUTOS DE INFRAÇÃO já tem coletor**
(`etl.apis.sisema_autos_infracao`, 30/09/2026 — 583.644 autos e o agregado
versionado; ver a seção "Autos de infração do Sisema" acima). As demais abas de
maior valor público seguem sem extração, na ordem: BARRAGENS EM EMERGÊNCIA,
GESTÃO DE BARRAGENS, TERMOS DE COMPROMISSO PRA.

## barragens.mpmg.mp.br — 45 barragens em descaracterização, uma por post

Coletado em 2026-08-21 (`scripts/coletar-barragens-mpmg.mts`). O site do projeto "Desativando Bombas-relógio" (MPMG/Caoma) é um WordPress, e a leitura fácil seria tratá-lo como clipping. **Não é: cada um dos 45 posts é uma barragem**, com empreendedor, município, volume de rejeito, previsão de descaracterização e andamento.

Via: `wp-json/wp/v2/posts?per_page=100` — REST aberta, 200, os 45 de uma vez (`x-wp-total: 45`). Raspar o HTML seria escolher a via frágil: o tema é Elementor e troca de classe a cada atualização.

Cobertura medida: empreendedor 45/45 · previsão 45/45 · andamento 44/45 · volume 38/45 · município reconhecido 40/45.

⚠️ **A coluna de volume mistura três grafias**: `812,9 mil m³`, `12,137 milhões de m³` e `1,800 milhão de m³` (singular, 4 registros). Ler as três como a mesma unidade erra por 1.000× — e 12 vira uma barragem *menor* que 813, o que passa por plausível. Na regex, `mil` casa o prefixo de `milhão`: o singular e o plural têm de vir ANTES na alternância.

⚠️ **Município não se extrai por forma, se reconhece por dicionário.** O texto é `<Nome da barragem> <Município>/<UF>` e as duas partes são capitalizadas igual. Regex gulosa produziu "Baixo João Pereira Congonhas" e "MAC Nova Lima" — municípios que não existem e que passariam batido num join por nome. A extração confronta com os municípios reais do cadastro GTAC; 5 não casam (Igarapé, Araxá, Fortaleza de Minas, Nazareno) porque faltam no dicionário, não na fonte, e ficam com `municipio: null` e `municipioBruto` preservado.

## MPMG — `transparencia.mpmg.mp.br/buscarTac` está morto (B7)

Medido em 2026-08-21: `buscarTac?idTac=N` responde **HTTP 200 com 0 byte** para todo id testado (1, 50, 500), com e sem `Referer` do próprio domínio. Não é bloqueio nem 404: é resposta vazia com status de sucesso — a mesma família de armadilha do `ft_convenio_metaetapa`. O visualizador de TAC do MPMG **não serve mais documento por essa rota**, e o B7 (OCR dos TACs do MPMG) não tem por onde começar enquanto não houver rota de listagem. Nota histórica em `docs/_historico/betim-ambiental-pecma-research.md:49` já registrava que nunca se achou o endpoint de busca — agora nem o de visualização responde.

## DataJud do CNJ (B8) — CONSULTA AO VIVO, nunca coleta

Implementado em 21/08/2026: `apps/web/lib/judiciario/datajud.ts` (tipo + parser + cliente) e `apps/web/app/api/datajud/route.din.ts` (a rota). Este é o desfecho da ressalva já registrada na linha do DataJud, acima ("decidir entre notificar o CNJ ou consulta ao vivo (recomendado)") — a linha antiga não muda porque os números medidos lá (TJMG 69.983 ACP, ~6.011 com assunto ambiental) continuam válidos e não foram remedidos aqui.

**Por que "ao vivo" e não coletor.** As cláusulas 3.8/3.9 do Termo de Uso da API Pública vedam distribuir derivado do acervo sem dar ciência ao CNJ. Um arquivo em `etl/betim/dados/datajud-tjmg.json` seria exatamente isso — um derivado republicado. O desenho aqui é o oposto: cada requisição à rota consulta o Elasticsearch do CNJ na hora, devolve o resultado e não escreve nada em disco em nenhum ponto do caminho. Há um cache, mas só em memória (`Map` no módulo, TTL de 30 s, teto de 50 entradas, morre com o isolate do Worker) — existe para não repetir a mesma consulta em rajada (ex.: efeito duplo do StrictMode em dev), não para persistir. A resposta da rota carrega `avisoLegal` dizendo isso com todas as letras, para qualquer tela que a consuma repetir o aviso.

**A chave.** Copiada em 21/08/2026 do **HTML bruto** de `https://datajud-wiki.cnj.jus.br/api-publica/acesso` via `curl` — não por resumo de IA, por causa do incidente já registrado neste projeto de um resumo corromper esta mesma chave. Ela é pública (o próprio CNJ a publica em texto claro, para qualquer requisitante); o valor vigente em 21/08/2026 mora só em `CHAVE_PUBLICA_PADRAO`, em `lib/judiciario/datajud.ts` — não repetido aqui de propósito, porque `scripts/checar-dado-pessoal.py` tem uma regra dedicada a barrar exatamente `Authorization: APIKey <valor>` em `.md` (o comentário da própria regra registra que um agente já cometeu esse erro com esta mesma chave, num `.md`, e a varredura da época passou verde por não ter ainda o padrão). A wiki avisa que o CNJ "poderá alterá-la a qualquer momento"; o código aceita sobrescrita por `DATAJUD_API_KEY` sem precisar mudar uma linha quando isso acontecer.

**A consulta.** `POST https://api-publica.datajud.cnj.jus.br/api_publica_tjmg/_search`, corpo em Query DSL do Elasticsearch, no formato dos exemplos oficiais da wiki (`/api-publica/exemplos/exemplo1`, `exemplo2`, `exemplo3`, sondados em 21/08/2026): `numeroProcesso` por `match` exato OU combinação de `classe.codigo`/`assuntos.codigo`/`orgaoJulgador.codigo`/`orgaoJulgador.codigoMunicipioIBGE` em `bool.must`; `sort` por `@timestamp` sempre presente (é pré-requisito do `search_after`); paginação por `search_after`, nunca por `from` (teto de 10.000 já registrado). A rota **exige pelo menos um critério** — sem nenhum, a consulta viraria `match_all` sobre um índice de ~70 mil processos, e um teto de página **próprio** (20, bem abaixo do teto de 10.000 da API) fecha a mesma porta do outro lado: o desenho técnico reforça o limite jurídico, ele não depende só da boa vontade de quem chama a rota depois.

**`assuntos` não tem formato estável entre tribunais — outra "API que mente".** Medido nos próprios exemplos da wiki: o TRF1 (`exemplo1`) devolve `assuntos` como array **plano** de `{codigo,nome}`; o TJDFT (`exemplo2`) devolve array de **arrays** (`[[{...}],[{...}]]`), um grupo por classificação. `achatarAssuntos` em `datajud.ts` resolve os dois formatos recursivamente — sem isso, metade dos tribunais (ou, pior, parte dos processos do próprio TJMG, já que o formato pode variar por vara/sistema de origem) sairia com assunto vazio ou `[object Object]` em silêncio.

**Dado pessoal.** A API não devolve nome nem CNPJ/CPF de parte (LGPD; a introspecção `_mapping` responde 403 — já registrado). Mesmo assim `sanitizarProcesso` varre todo campo de texto do processo por CPF válido por mod-11 antes de a rota devolver ao cliente — rede de segurança, não expectativa: é a mesma lição de "guarda que olha lista de campo suspeito falha" que já custou dois vazamentos reais neste repositório (ementa do IBAMA, nomes da Rouanet).

**Status:** rota e lib prontas, com teste do parser sobre fixture escrita à mão (formato dos exemplos oficiais da wiki, nunca acervo real). Nenhuma tela do portal consome esta rota ainda — falta a página que a chama do lado do cliente.

## SIRENEJud (CNJ/CNMP) — o recorte ambiental do DataJud que PODE ser coletado

Medido em 2026-08-30. Coletor: `etl/betim/etl/apis/sirenejud_cnj.py`.

O SIRENEJud (Painel Interativo Nacional de Dados Ambiental e Interinstitucional, Res. Conjunta CNJ/CNMP 8/2021) é o recorte ambiental e georreferenciado da mesma base-mãe do DataJud — mas com regime jurídico oposto: o CNJ publica o **arquivo em massa** para download direto em S3 público (`prd.s3.cnj.jus.br/sirenejud/`), sem chave e sem termo que vede derivado. É a resposta para a porta que as cláusulas 3.8/3.9 do DataJud fecham: em vez de consulta ao vivo, aqui se baixa, agrega e publica.

**O arquivo.** `vw_sirenejud.parquet` (273 MB, ~1,46 milhão de processos ambientais, granularidade por processo com `cod_ibge` do município do órgão julgador, tribunal, grau, classe/assunto TPU, datas e tempo de tramitação). Há também CSV zstd (486 MB) e shapefiles das camadas ambientais do painel (77 MB, fase 2). Cobertura: STJ + 27 TJs + TRF1–TRF6 — **sem** Justiça do Trabalho, Eleitoral e Militar.

**As quatro armadilhas medidas:**
1. **Atualização irregular** — o arquivo público estava datado de **07/07/2025** (Last-Modified do HEAD) quando medido em 30/08/2026; a ABJ já documentou o download quebrado em 2022. A data do arquivo viaja no JSON e na tela.
2. **Datas-sentinela** — `2400-01-01` é nulo, e há anos de ajuizamento absurdos (1904): contaminam série e média se não forem tratados (o coletor conta em `anos_anomalos` e exclui das séries).
3. **Dado pessoal no arquivo** — colunas de partes (polo ativo/passivo) existem no parquet; o coletor **nem lê** essas colunas, e os agregados publicados trazem só contagens e tempos.
4. **Município ≠ local do dano** — o `cod_ibge` é do órgão julgador; o local do dano só é registrado obrigatoriamente desde 2021 (Portaria Conjunta CNJ/CNMP 5/2021). A camada do globo e as páginas dizem isso com todas as letras.

**Onde aparece:** `/ambiental/judiciario` (MG, município a município), `/judiciario/sirenejud` (Brasil por UF e tribunal), camada `processos-ambientais-cnj` no globo 3D, e os datasets `sirenejud-mg`/`sirenejud-brasil` da API pública (`/api`).

## Biblioteca de inspeções da Corregedoria Nacional (CNJ) — 330 relatórios onde a sondagem viu "nada"

Medido em 2026-08-22. Coletor: `etl/betim/etl/apis/cnj_inspecoes.py`.

**A lição vem antes do endpoint: medir a página que fala do assunto não mede a fonte.** A sondagem de transparência da Justiça reprovou a frente correicional inteira depois de bater nas páginas institucionais do CNJ sobre inspeções e correições — 270 KB e 275 KB de HTML linkando **regimento interno e organograma**, zero achado consultável. O veredito estava certo sobre aquelas páginas e errado sobre o CNJ: o acervo mora na **biblioteca de documentos do WordPress** (plugin WPFD), a uma rota de distância, sem login e sem captcha.

**A rota.** `GET https://www.cnj.jus.br/wp-admin/admin-ajax.php?juwpfisadmin=false&action=wpfd&task=files.getFiles&view=files&id=<categoriaId>` — devolve **JSON puro**, uma categoria por órgão. Medido: **33 categorias de órgão, 330 relatórios em PDF, ~1,7 GB, série de 2008 a 2026**. TJMG é `id=2664`, com 13 relatórios (2012→2026, 65,6 MB).

**⚠️ Os ids NÃO são contíguos, e isso quase produziu um erro silencioso.** A primeira varredura cobriu 2630–2700, encontrou o bloco alfabético dos TJs em 2650–2678 e pareceu completa. **Não era:** o TJ de Roraima mora sozinho no **2796**, a 118 ids do bloco. Publicar "27 tribunais" faltando um não teria dado sinal nenhum. A faixa varrida hoje é 2400–2950 (551 ids) e fica **gravada no próprio dado**, porque contagem sem faixa mente por omissão — a contagem é piso, não total.

**⚠️ Não há rota de listagem de categorias.** `task=categories.getCategories` responde **HTTP 500** ("Há um erro crítico no seu site"), `task=category.getCategories` responde `{"category":false}`, e `task=files.search` / `&search=` respondem `{"files":[]}` para qualquer termo — filtro que não existe, aceito e ignorado. O universo só se descobre varrendo id.

**⚠️ O `token` da URL de download ROTACIONA.** A URL que um humano copia do navegador traz `&token=56ae71a6…&preview=1`; a mesma consulta à API, minutos depois, devolve `&token=89a9bcdb…`. Guardar essa URL é guardar link que morre. O campo **`linkdownload` do próprio JSON é permalink sem token** — `https://www.cnj.jus.br/download/<catId>/<slug-do-orgao>/<fileId>/<slug-do-arquivo>` — conferido byte a byte contra a URL com token: mesmo arquivo, 14.970.417 bytes. **Só o `linkdownload` entra no dado.**

**⚠️ O CNJ publica CPF de pessoa física dentro do relatório.** No TJMG 2026, **6 ocorrências válidas por mod-11**, de particulares — nome completo ao lado do CPF, em atos de cartório (compradores e vendedores de um lote; um delegatário com pendências fiscais), na seção de serventias extrajudiciais. Não é hipótese nem falso positivo: passam no dígito verificador. **Decisão do projeto (22/08/2026): não publicar e não comunicar ao órgão** — fica só a salvaguarda técnica, e ela é tripla: redação na origem por mod-11 **sobre o texto** (nunca por rótulo de campo, que mente), **o PDF original não é espelhado**, e o que se publica é resumo próprio com link para a origem.

**⚠️ A capa contradiz a publicação.** O cabeçalho PJe do relatório do TJMG 2026 diz **"Segredo de justiça? SIM"**, e mesmo assim o CNJ serve o arquivo aberto na própria biblioteca. É contradição do órgão, não nossa — e é mais um motivo para publicar extrato com link, nunca cópia.

**O que o relatório do TJMG 2026 entrega.** 1.388 páginas, **2,9 milhões de caracteres de texto extraível** (não é digitalizado). Processo CNJ `0000675-79.2026.2.00.0000`, Portaria nº 3 de 02/02/2026, assinado em 08/07/2026. **241 seções** de "Achados e Determinações"/"Recomendações" lidas contra **247 que o sumário lista** (97,6%); **140 com conteúdo**, 101 dizendo que não há. Granularidade que ninguém publica: **36 gabinetes de desembargador nomeados**, **76 varas**, mais seção inteira sobre unidades prisionais.

**⚠️ Só o relatório de 2026 usa "Achados e Determinações".** Medido nos 13 do TJMG: os demais anos marcam `DETERMINAÇÃO`/`RECOMENDAÇÃO` sem seção nomeada, e **`Relatorio_Inspecao_Sistema_Judiciais_Processuais_TJMG_2017.pdf` tem ZERO caractere** — é digitalizado, e sem OCR não há o que extrair. Um extrator escrito só contra 2026 devolveria vazio nos outros anos **sem erro nenhum**.

**A trava obrigatória, e o erro que ela pegou.** No corpo, o cabeçalho de unidade **quebra em várias linhas** — às vezes uma palavra por linha (`4.6. / GABINETE / DO / DESEMBARGADOR / DELVAN / BARCELOS JUNIOR`). Casar título por linha falha em silêncio e a seção **herda a unidade anterior — atribuindo o achado ao desembargador errado** (medido: as seções 4.6.x saíam com o nome da desembargadora do 4.5). A correção é ancorar no **sumário do próprio documento** e **parar** se o corpo render menos de 90% das seções que o sumário lista. É a mesma tática que pegou o pareamento errado no relatório do JUSTA — todo PDF de layout precisa de um segundo olhar vindo do próprio documento.

**⚠️ E "Não há." tem variantes.** `Não há achados dignos de registro que decorram da análise dos processos inspecionados.` e `Não há, no sentir da Equipe de Inspeção, recomendações a serem feitas…`. Casar só a forma literal contava 63 seções vazias; casando as variantes são **101**. A diferença não é cosmética: publicar "178 seções com achado" quando a maioria diz que não achou nada é deturpar o documento.

**Fora do acervo, por competência:** não há inspeção da Corregedoria Nacional sobre **STJ, TST nem STF** — a varredura de 551 ids não achou categoria para nenhum deles, e o Regulamento Geral da Corregedoria Nacional descreve inspeção sobre órgãos jurisdicionais de **primeiro ou segundo grau**. **TRT-3 (MG) também não está lá**: quem correiciona TRT é a Corregedoria-Geral da Justiça do Trabalho, órgão do TST, e o produto chama-se **ata de correição**, publicada no TST/CSJT e na biblioteca digital DSpace do próprio TRT-3. Só quatro TRTs (7ª, 11ª, 13ª e 14ª) aparecem na biblioteca do CNJ, com um arquivo cada.

## CNIEP / Geopresídios (CNJ) — inspeção judicial em presídio, e a separação que inverte a manchete

Medido em 2026-08-22. `https://cniep.cnj.jus.br/api/geopresidios/{estabelecimentos,inspecoes,mapa}` — **JSON puro, sem login, sem token, sem captcha**, corpo inteiro numa requisição (2,49 MB / 20,49 MB / 2,78 MB). Brasil: 2.365 estabelecimentos e 20.298 inspeções; **MG: 285 estabelecimentos e 2.253 inspeções registradas**, das quais **2.252 já realizadas** (1 tem data futura — agendada, não realizada), com tema pelos cinco eixos da Res. CNJ 593/2024.

⚠️ **O PERÍODO NÃO É DE 12 MESES, e a primeira versão deste registro errou nisso.** As inspeções realizadas vão de **07/01/2025 a 20/08/2026** — cerca de **19,5 meses**. Dizer "12 meses" faz a cobertura parecer mais intensa do que é e, pior, faz "sem inspeção em 12 meses" soar mais grave do que o dado sustenta. Quem pegou foi um agente que se recusou a escrever o número que eu tinha passado, porque contradizia o próprio módulo de dado.

⚠️ **API não documentada.** O host foi descoberto por engenharia reversa: `geopresidios.cnj.jus.br/config.js` contém `window.__API_BASE__`. Pode mudar sem aviso — bater nela alguns dias seguidos antes de virar coletor de produção.

⚠️ **O conteúdo da inspeção NÃO é público por esta via.** `/relatorio-inspecao/{id}` e `/respostas-formulario/{id}` respondem **404**. Publica-se **que** houve inspeção e **sobre qual tema**, nunca o achado — e a tela tem de dizer isso, senão o leitor conclui que não houve achado.

🚨 **A separação por ramo é o achado, e sem ela o número acusa quem não deve.** No bolo, **56 de 285 (20%)** não receberam inspeção nenhuma no período — sugere descaso generalizado. Separando por quem responde: **Justiça comum (TJMG) 217 unidades, 4 sem inspeção (2%)**; **Justiça Militar de MG 50 unidades, 34 sem (68%)**; **Superior Tribunal Militar 18 unidades, 18 sem (100%)**. A Justiça comum inspeciona quase tudo — a maioria das unidades com 11 inspeções no período — e o buraco inteiro está na Justiça Militar. **Publicar os 20% sem separar seria acusar exatamente quem está inspecionando.**

⚠️ **E unidade militar prisional não é presídio:** é cela em batalhão, muitas vezes vazia. Comparar com penitenciária em número de inspeções é comparar coisas diferentes.

⚠️ Detalhes de cobertura medidos: **165 dos 2.365 estabelecimentos nacionais não têm coordenada publicada** na rota `mapa`; e há **1 inspeção com data futura** no acervo — agendada, não realizada. Recortar por data de corte, senão o portal diz que a unidade foi visitada antes de a visita acontecer.

## Defensoria Pública de MG — quatro fontes, e o denominador que nenhuma delas publica sozinha

Medido em 2026-08-22. **A DPMG publica onde ela está; nunca publica onde ela não está.** O denominador vem de fora.

| Fonte | Medido |
|---|---|
| `defensoria.mg.def.br/wp-json/api-unidades/search?s=` | 11.481 bytes, **129 unidades** (128 comarcas mineiras + a sede em Brasília), uma chamada |
| `defensoria.mg.def.br/localizacao/service/localizacao/municipio/{uuid}` | 81.758 bytes, **854 municípios**, 297 com `codigoComarcaTjMg` |
| Pesquisa Nacional da Defensoria 2025 (XLSX) | 2.659.449 bytes — **298 comarcas em MG: 120 SIM, 176 NÃO, 2 PARCIALMENTE**, com nome e população |
| IPEA 2013 (ZIP, 315.063 bytes) | **295 comarcas, 105 com Defensoria** — fecha a série de 12 anos |

⚠️ **O segundo endpoint NÃO é API anunciada** — foi achado lendo o bundle JS do tema WordPress (`main-B2qpQCFJ.js`). E a URL antiga (`gerais.defensoria.mg.def.br`) hoje é um sistema de login, não o endpoint de dados. Copiar o dado para o nosso banco; nunca depender dele em runtime.

⚠️ **A planilha nacional só baixa com headers de navegador** — `curl` cru recebe **HTTP 406**.

⚠️ **O CSV do IPEA é CP850, não ISO-8859-1.** Decodificar como Latin-1 produz texto ilegível (`PopulaÆo`) **em silêncio**, sem erro nenhum.

⚠️ **AS FONTES DIVERGEM, E AS DUAS FICAM GRAVADAS:** 129 unidades físicas listadas hoje contra 120 comarcas declaradas atendidas. São recortes diferentes — unidade instalada × comarca atendida —, e escolher um e calar esconderia a diferença. **O ritmo é a segunda matéria: 105 comarcas em 2013 para 120 em 2025, quinze em doze anos.**

## Justiça em Números (CNJ) — e a lacuna que ERA nossa, não do CNJ

Medido em 2026-08-22. ZIP de 4.248.648 bytes, 3 CSVs em **ISO-8859-1** com separador `;`, arquivo principal de **1.596 linhas × 1.314 colunas**, série **2009–2025**, TJMG isolável em 17 linhas.

⚠️ **A URL do ZIP muda a cada publicação** (o nome traz a data). O coletor raspa a página `base-de-dados/` para achar o link vigente — link fixo quebra na próxima atualização, e quebra em silêncio.

🚨 **CORREÇÃO DE UMA AFIRMAÇÃO DESTE PROJETO.** Estava registrado aqui e no plano que *"tempo médio de tramitação por tribunal estadual não existe em dado aberto; só há `tptotst` para o TST"*. **Está errado.** A variável é **`tpbaixm`**, populada de **2015 a 2025** para o TJMG (**675,5 em 2025**; 771,3 em 2023; 721,1 em 2024).

**Por que a busca anterior falhou:** o dicionário rotula a coluna apenas como **"TpBaix - Média"** — sem a palavra "tempo", sem "tramitação". Busca textual por essas palavras não acha; só acha quem procura pelo padrão `Tp*` mais sufixo (`m`, `md`, `dp`, `p`). **A lição vale além desta fonte: ausência de resultado numa busca por palavra não é ausência do dado — é ausência da palavra que quem procurou escolheu.**

⚠️ **A unidade NÃO está declarada.** O dicionário não diz se é dia, mês ou outra coisa. 675,5 é compatível com dias corridos entre distribuição e baixa, mas isso é inferência — **não escrever "675 dias" como se fosse afirmação do CNJ**. E o mesmo prefixo `Tp` significa **"Total de Pessoal"** noutras variáveis do mesmo dicionário (`tpefet`, `tpaf`): casar por prefixo sem olhar o sufixo mistura duas famílias.

⚠️ Irmãs medidas: `tpbaixmd` (mediana) e `tpbaixdp` (desvio) existem no dicionário e vêm **`nd` em todos os 17 anos** do TJMG. Cobertura de `tpbaixm`: vazia de 2009 a 2014.

## STF — a transparência que eu disse não existir, e existe em 78 seções

Medido em 2026-08-22, **num navegador**. Registro escrito depois de este projeto errar **duas vezes** sobre a mesma fonte.

🚨 **AS DUAS AFIRMAÇÕES ERRADAS, e por que elas passaram.**

1. *"Não há correição sobre o STF."* — Meia verdade virada em conclusão. Não há inspeção **externa** (a Corregedoria Nacional não alcança tribunal superior), mas há **correição interna**: a **Comissão de Ética** (Res. STF 711/2020) apura desvio ético, PAD, PAR e sindicância, e **publica relatório anual**.
2. *"O que existe é auditoria de contrato e conta, nao de vara e fila."* — Falso pela metade: além da auditoria interna, há Ouvidoria em números, relatórios da Ouvidoria, rol de informações classificadas, autoridade de monitoramento da LAI, dados diários de despesa, e as **Ações de Correição**.

**Por que passou:** a primeira tentativa bateu no GraphQL do CMS e no `publicacao.asp`, tomou **HTTP 202 com corpo vazio** do WAF da AWS e concluiu que a fonte estava fechada. **A fonte não estava fechada — eu estava batendo na porta errada.** É a terceira vez no mesmo dia que "medir a página que fala do assunto" foi confundido com "medir a fonte".

### A rota certa: navegador para achar, curl para baixar

`https://portal.stf.jus.br/transparencia/` tem **78 seções** em accordions do Bootstrap (`.accordion-item`), colapsadas mas **presentes no DOM**.

⚠️ **As páginas `.asp` do portal respondem 200 com 62.711 bytes de casca — byte-idênticas entre páginas diferentes.** O conteúdo é montado por JS. Sem navegador, `curl` vê a casca e conclui que não há nada. Foi exatamente o que aconteceu.

⚠️ **Os PDFs baixam por `curl`, mas só com `-L`.** Sem seguir redirecionamento, o `http://` devolve **301 com 134 bytes de HTML** — e um coletor que só olha o status grava a página de redirecionamento com extensão `.pdf`.

### O que a seção "Ações de Correição" entrega

Relatórios anuais da Comissão de Ética, **2022 a 2025** (mais Planos de Trabalho 2021–2025). Coletor: `etl/betim/etl/apis/stf_transparencia.py`.

| Ano | Páginas | Averiguações preliminares | Instaurou PAD ético? |
|---|---|---|---|
| 2022 | 5 | 5 | **não** — declarado no texto |
| 2023 | 4 | 3 | **não** — declarado |
| 2024 | 4 | 1 | **não** — declarado |
| 2025 | 14 | 8 | o texto **não** traz a declaração |

**O achado:** em 2022, 2023 e 2024 o STF declara, com a mesma frase, que *"no exercício não houve instauração de processo administrativo para apuração de desvios éticos"*. Só houve averiguação preliminar, e as conclusões medidas foram **arquivamento** ou encaminhamento ao Diretor-Geral. Em **2025** a declaração não aparece, e o relatório dobra de tamanho: descreve apuração preliminar sobre **denúncia anônima recebida pela Ouvidoria/Fala.BR, apresentada por duas trabalhadoras terceirizadas** contra servidor gestor da unidade.

⚠️ **Isto NÃO substitui inspeção externa, e as duas não se somam.** O objeto aqui é **conduta de servidor**, não atividade jurisdicional: nenhum destes relatórios trata de fila, prazo ou processo parado. A afirmação que continua de pé é a mais estreita — *"não há inspeção externa sobre o STF"* —, e ela precisa vir com o objeto ao lado para não virar acusação vaga.

⚠️ **Número de processo administrativo não é dado pessoal, mas leva a um.** Quem consulta o SEI com `NNNNNN/AAAA` chega ao nome do servidor investigado. O campo fica no dado (é o que permite conferir) e a decisão de exibir em tela é editorial — mesmo tratamento dado à pauta do CNJ.

⚠️ **A URL do relatório de 2025 não segue o padrão dos outros** (`SEI_3311232_Relatorio-5.pdf` contra `Atividades-da-Comissao-de-Etica-AAAA.pdf`): adivinhar a URL do próximo ano a partir da anterior não funciona nesta fonte.

## Atas de correição do TRT-3 (Corregedoria-Geral da Justiça do Trabalho / TST)

Medido em 2026-08-22. **18 atas, de 1991 a 2024**, ~91 MB, todas com magic `%PDF-` conferido.

⚠️ **Quem correiciona TRT não é o CNJ** — é a CGJT, órgão do TST, e o produto chama-se **ata de correição**, não relatório de inspeção. Por isso procurar no CNJ, ou no site do próprio TRT-3, não acha nada.

⚠️ **Não há rota de enumeração.** O acervo saiu de raspagem de **19 páginas de gestão** de Ministro Corregedor-Geral (`tst.jus.br/web/corregedoria/correicoes-anteriores`, 158.823 bytes) — não 17, como se supunha: 3 links não têm slug amigável e só resolvem por id. É **piso, não total**.

⚠️ **Parser fixo quebra entre ciclos:** o layout muda por gestão (`table`/`span` aninhados em 2014–2018, `div class="grid-row"` no ciclo 2026). E a **região aparece numa célula separada do link do PDF** — parser que lê o texto da âncora pega o PDF errado **em silêncio** (o coletor detectou isso comparando duas rodadas de extração).

⚠️ **URL de PDF não é previsível:** muda prefixo (http/https, com/sem www), pasta numérica e token de assinatura Liferay, único por arquivo. **Deduplicar por data da correição, não por nome de arquivo** — a ata de 2021 existe em duas cópias (TST e DSpace do TRT-3) e contá-las como duas infla o acervo em 20%.

⚠️ **O DSpace do TRT-3 é armadilha por três vias:** guarda 1 das 18 atas e nem como item (a de 2021 é o bitstream `sequence=2` de um item chamado *"Informativo de Legislação n. 69"*); OAI-PMH e REST respondem **404 com a mesma página Cocoon de 67.151 bytes**; e a coleção chamada **"Atas"** (handle `11103/22543`), que tem RSS funcional e parece a via óbvia, guarda **atas de sessão de julgamento** — nome igual, conteúdo diferente.

**Duas gestões passaram sem correicionar o TRT-3** (Vantuil Abdala 2001-2002, Almir Pazzianoto 1996-1998), confirmado por ausência real na tabela do TST, não por falha de parser. Próxima correição: **05 a 09/10/2026**, edital publicado, ata ainda inexistente.

## Google Drive como repositório de documento público — as quatro armadilhas

Coleta dos EIA/RIMA das audiências do SISEMA, fechada em 2026-08-22: **2.438 arquivos, 19,55 GB**. O Estado não hospeda o estudo — publica um link para a nuvem do empreendedor, e a maioria é Google Drive. Quatro armadilhas custaram horas cada, e nenhuma se anuncia.

### 1. O id pode ser PASTA, e o Drive devolve 500

183 itens (11% do corpus) davam HTTP 500 e pareciam instabilidade. Não eram: o id era de **pasta**, e `uc?export=download` responde 500 quando o alvo não é arquivo. Os nomes denunciavam ("Anexos", "Desenhos", "RIMA", "PCA"), mas o coletor pedia a mesma rota para todos.

O mesmo id que dá 500 como arquivo devolve **200 e 465 KB** em `/drive/folders/<id>`. Retentar nunca ia resolver — o 500 aqui quer dizer "isto não é arquivo", não "tente de novo".

**Resultado do conserto: 920 PDFs recuperados** que estavam dados como perdidos.

O pareamento: a página traz `data-id="<id>"` (repetido ~3× por item) e, adiante, `aria-label="<nome> PDF …"`. Casa-se cada rótulo com o `data-id` mais próximo **antes** dele. Medido: 51 `data-id` e 17 rótulos → 17 pares corretos.

### 2. O id pode ser GOOGLE DOCS, e aí não se baixa — se EXPORTA

Depois de consertar a via de pasta, sobraram 52 itens com "listagem de pasta veio vazia". Não eram pastas vazias: **o id tinha 44 caracteres**, contra 33 de arquivo/pasta comum. Id de 44 é documento nativo do Google.

As quatro rotas, medidas no mesmo id:

| rota | resposta |
|---|---|
| `uc?export=download` | HTTP 500, 0 byte |
| `/drive/folders/<id>` | HTTP 404 |
| `/file/d/<id>/view` | 200, mas é HTML do visualizador |
| `docs.google.com/document/d/<id>/export?format=pdf` | **200, 1,4 MB, `application/pdf`** |

⚠️ **As três rotas erradas devolvem status DIFERENTES e nenhuma diz "use export".** Por isso a ordem de tentativa tem de estar escrita no código: arquivo → pasta → exportação. E validar o CORPO: o export responde 200 com HTML quando o documento é Sheets em vez de Docs.

### 3. Pasta que exige LOGIN responde 200, com 272 KB e sem nenhum arquivo

346 itens. A página vem completa, com "Fazer login" no meio do HTML e zero `data-id`. Sem conta, não há via anônima — e o export devolve 400, que **parece defeito nosso e não é**. Amostra de 8: 8 pediam login.

### 4. `subprocess.run` com `capture_output` trava, e o `timeout=` NÃO salva

O sintoma foi o pior possível: processo vivo, manifesto parado por horas, contador travado em 1.565/1.705 — parecia que a coleta tinha acabado.

`faulthandler` mostrou o laço preso em `_wait_for_tstate_lock`: com cano capturado, `subprocess.run` espera a thread leitora terminar, **e essa espera ignora o `timeout=`**. No Windows, curl que herda um cano aberto segura o processo pai indefinidamente.

**A correção é mandar a saída do curl para ARQUIVO** (sem thread, sem cano), e só então o `timeout=` volta a valer. Duas guardas, as duas necessárias: `-m` no curl e `timeout=` no Python.

### Ainda: 200 com corpo vazio não é "HTTP 200"

Registrar um 200-com-zero-byte como `"HTTP 200"` fazia o erro não casar com nenhuma via de recuperação, e o item rodava sem nunca fechar nem falhar de vez.

### O que sobra é lacuna da FONTE, não do coletor

Dos 1.705 itens do catálogo, os que nunca baixaram se explicam assim: **346 pastas com login**, **383 HTTP 500**, **100 links 404**. Amostra de 20 dos faltantes: **20 de 20 respondem 404** — o Estado publicou link para arquivo que não existe mais. É o mesmo achado dos 27% de EIA/RIMA que não abrem, medido de novo por outra via.

## Anatel — Sistema Mosaico / Telefonia Móvel (SMP)

Medido em 2026-09-08. Acervo oficial de licenciamento de estações transmissoras de radiocomunicação do Serviço Móvel Pessoal (SMP) da Anatel.

### Origem e extração dos dados

- **Fonte primária:** Agência Nacional de Telecomunicações (Anatel), Sistema Mosaico / Dados Abertos.
- **Rota de extração:** `https://sistemas.anatel.gov.br/se/public/view/b/export_licenciamento.php?uf=MG`.
- **Comportamento medido:** O catálogo CKAN em `sistemas.anatel.gov.br/anatel-dados-abertos` retornou `HTTP 423 Locked` e a API do `dados.gov.br` passou a exigir autenticação prévia via bearer token. A extração direta pelo endpoint público do Mosaico entrega o dump CSV completo de Minas Gerais sem fricção (arquivo ZIP de 20,1 MB).

### Volume e agregação espacial

- **Linhas brutas (MG):** 1.074.536 registros de radiofrequência e azimutes de antena.
- **Filtro de serviço:** 235.205 registros de estações ativas de SMP (Serviço Móvel Pessoal — código de serviço 010).
- **Torres físicas consolidadas:** 12.782 localizações de ERBs (Estações Rádio-Base) em MG após agrupamento por latitude/longitude (`TIM`: 4.344; `Vivo`: 4.299; `Claro`: 3.466; `Algar`: 633; `Outras`: 40).
- **Regiões prioritárias:** 3.104 torres localizadas nos 102 municípios prioritários (74 nos Vales do Jequitinhonha e Mucuri + 28 na Bacia do Paraopeba e RMBH).

### Camadas publicadas no Globo 3D

1. `torres-celular-prioritarias` (Pontos GeoJSON, 905 KB): ERBs das regiões prioritárias com atributos de operadoras e tecnologias (2G, 3G, 4G, 5G).
2. `torres-celular-mg` (Pontos GeoJSON, 3,63 MB): todas as 12.782 ERBs do estado de Minas Gerais.
3. `cobertura-telefonia-prioritarias` (Polígonos GeoJSON, 1,39 MB): manchas estimadas de sinal celular baseadas no raio efetivo de cobertura das estações ativas.
4. `cobertura-telefonia-mg` (Polígonos GeoJSON comprimidos, 0,88 MB `.geojson.gz`): cobertura de todo o estado de Minas Gerais, servida comprimida via Gzip level 9 e descompactada no cliente pelo navegador via `DecompressionStream('gzip')` (respeitando o teto de 25 MiB do Cloudflare Workers).

### Auditoria de privacidade e regras éticas

- **Varredura de CPF:** Passou por `scripts/checar-dado-pessoal-em-dado.py --extra` com 0 ocorrências de dados sensíveis ou pessoais.
- **Ressalva editorial:** As manchas de cobertura representam raios teóricos de alcance de sinal a partir da posição e tecnologia das estações rádio-base licenciadas na Anatel; topografia acidentada e áreas de sombra locais podem atenuar o sinal real em campo.

## TSE DivulgaCandContas — Planos de Governo dos Eleitos

Medido em 2026-09-17. Acervo oficial de propostas e programas de governo submetidos à Justiça Eleitoral por candidatos eleitos no pleito municipal de 2024.

### Origem e extração dos dados

- **Fonte primária:** Tribunal Superior Eleitoral (TSE) — DivulgaCandContas (`https://divulgacandcontas.tse.jus.br/divulga/rest/v1/`).
- **Coletor determinístico:** `scripts/baixar-planos-governo.mts`.
- **Escopo prioritário:** Prefeitos eleitos nos 853 municípios de Minas Gerais, cidades polo e municípios da Bacia do Rio Paraopeba.
- **Catálogo de metadados:** `apps/web/data/gestao/planos-governo-eleitos.json` (armazena código TSE, município, código IBGE, partido, coligação, URL oficial, hash SHA-256 e status do espelho).
- **Armazenamento físico:** `documentos-site/planos-governo/{ano}/{ibge}-{slug}.pdf`.

### Auditoria de privacidade e perenidade

- **Varredura fail-closed:** Documentos são auditados por `scripts/checar-dado-pessoal-em-dado.py` contra CPFs e dados pessoais sensíveis antes do arquivamento.
- **Espelho perene:** Os PDFs catalogados integram o pipeline de espelhamento imutável no Cloudflare R2 para prevenir links quebrados da Justiça Eleitoral em anos futuros.

## Cloudflare R2 — Espelhamento Perene de Documentos Oficiais

Medido em 2026-09-17. Mecanismo de arquivamento perene de atos oficiais, relatórios e documentos probatórios de interesse público citados pelo portal.

### Motivação e desenho técnico

- **Combate ao "Link Rot":** 27% dos links de estudos ambientais (EIA/RIMA) e atos municipais auditados anteriormente quebravam em 404 ao longo do tempo. O espelho garante preservação histórica para a sociedade civil e pesquisadores.
- **Bucket R2:** Bucket S3-compatível da Cloudflare (`controlepopular-fontes`), permitindo tráfego de saída gratuito e custos previsíveis sem onerar o limite de tamanho do repositório Git ou os Workers.
- **Pipeline de sincronização:** `scripts/sincronizar-documentos-r2.mts` lê todos os links de PDFs do portal, baixa o arquivo, calcula checksum SHA-256 e envia ao bucket com cabeçalho imutável.
- **Mapeamento de espelho:** `apps/web/data/documentos-espelho-r2.json` indexa o par `url_original` → `url_r2` com tamanho e hash.
- **Resolução dinâmica:** O helper `apps/web/lib/documentos/espelho.ts` resolve URLs em runtime (`resolverLinkDocumento`), usando o espelho R2 quando disponível e realizando fallback gracioso para a fonte original.
- **Guarda de segurança:** Extração textual e varredura fail-closed por mod-11 CPF obrigatória antes de qualquer envio ao bucket.

## Documentos por frente

Os cinco documentos de escopo por frente, no repositório. A lista completa de
fontes muda toda semana; o escopo, não — por isso esta página só aponta.

| Arquivo | Escopo |
|---|---|
| [`FONTES-BIBLIOTECA-ATI.md`](FONTES-BIBLIOTECA-ATI.md) | acervo das Assessorias Técnicas Independentes do Paraopeba |
| [`FONTES-BRUMADINHO-UFMG.md`](FONTES-BRUMADINHO-UFMG.md) | Plataforma Brumadinho da UFMG e o acervo do processo coletivo |
| [`FONTES-CNJ-JUMA.md`](FONTES-CNJ-JUMA.md) | CNJ (DataJud), litigância do JUMA, legislação ambiental do MMA |
| [`FONTES-FLUXO-FINANCEIRO.md`](FONTES-FLUXO-FINANCEIRO.md) | quem recebe dinheiro público, CFEM e quem controla quem |
| [`FONTES-TERRITORIO-E-MINERACAO.md`](FONTES-TERRITORIO-E-MINERACAO.md) | FUNAI, INCRA, CNUC, ANM/SIGMINE |
| [`FONTES-PRO-BRUMADINHO.md`](FONTES-PRO-BRUMADINHO.md) | a coleta dos 129 documentos do Pró-Brumadinho |
| [`FONTES-RIO-DOCE.md`](FONTES-RIO-DOCE.md) | Plataforma Rio Doce: DataJud, WFS da SEMAD, Fundação Renova e CKAN MG (Fase 0, 12/10/2026) |
| [`FONTES-ACADEMICO-BR-LATAM.md`](FONTES-ACADEMICO-BR-LATAM.md) | pós-graduação CAPES/Sucupira (4.683 programas) e expansão Brasil/América Latina (228.192 registros de pesquisa, extensão, grupos e ligas) |
| [`ENERGIA-CONTRATOS.md`](ENERGIA-CONTRATOS.md) | energia elétrica: SIGA/ANEEL, leilões, tarifas, PLD/CMO, PIS/COFINS e ICMS (fase 2, 18/11/2026) |
| [`PNTP-ATRICON.md`](PNTP-ATRICON.md) | PNTP/Atricon: índice de transparência por ente, recorte de MG 2022–2025 e resumo nacional (18/11/2026) |

## Condicionantes — piloto Irapé e Setúbal (descoberta 23/09 + downloads)

Sondado e **baixado** em 2026-09-23 para o [PLANO-CONDICIONANTES-AMBIENTAIS.md](/docs/historico/planos/PLANO-CONDICIONANTES-AMBIENTAIS.md).
Lote em disco temporário (`_lote-ambiental/condicionantes-piloto/`), fora do repo até a varredura de CPF no commit.
UA honesto, pausa 1,5 s/host, checkpoint. **CPF válido no lote: 0** (mod-11, medido 23/09).

### Downloads medidos (23/09)

| Arquivo | Bytes | Achado de conteúdo | Papel |
|---|---:|---|---|
| `irape-zucarelli-ecsb2007-47-condicionantes.pdf` | 258.929 | **47 cond. LP 10/12/1997**; TAC MPF; ACP; cassação de liminar | acadêmico (rodapé) + confirmação de contagem |
| `irape-gesta-relatorio-agua-2006.pdf` | 403.863 | qualidade da água a jusante, nov/2006 | acadêmico + evidência LO |
| `irape-gesta-relatorio-agua-2011.pdf` / `…acp-2011.pdf` | 4.042.148 | ACP `2006.38.13.012165-7`, perícia | acadêmico + evidência |
| `irape-cemig-cgti-termo-acordo-anexos.pdf` | 77.470 | **Anexos I–IV do Termo de Acordo 07/07/2002** (CEMIG/cgti) | resume cláusulas; não substitui o TAC integral |
| `irape-cemig-anuencia.pdf` | 127.451 | anuência CEMIG | oficial |
| `setubal-cap-ata-ief-2007-03-09.pdf` | 51.468 | confirma `PROC/COPAM 11492/2005/002/2006` + **Parecer IEF 0026/2006** | oficial |
| `siam-try-idNorma-45918.pdf` | 5.770.603 | **`Decreto 47.383/2018`** — zero ocorrências de Irapé/Setúbal (grep 23/09) | **descartado** como fonte do piloto |
| `lestingi-usp-2010-marcelalestingi.pdf` | 7.405.958 | dissertação USP 2010 (145 p., text layer OK); 47 cond. LP 10/12/1997; TAC 07/07/2002 com 167 cond. + Anexos I–IV | acadêmico (rodapé) + confirmação de contagem |
| 7× HTML ALMG/MAB/CEMIG/georef | — | 36 cond. Setúbal; sem LO ~13 anos; denúncias | oficial/midia |

**Lestingi USP 2010** (TAC/Termo de Acordo): baixado 23/09 de
`https://teses.usp.br/teses/disponiveis/86/86131/tde-04112010-135107/publico/marcelalestingi.pdf`
(7.405.958 bytes, 145 p., text layer; **0 CPF** mod-11). Texto extraído em
`lestingi-usp-2010-marcelalestingi.txt` (279.297 bytes). Confirma 47 cond.
LP (CBH/COPAM, parecer FEAM) e cita TAC 07/07/2002 com **167 cond.** +
Anexos I–IV — não substitui o TAC integral.

### Grade `consulta-licenca` — negativo medido do piloto (23/09)

A grade moderna do SIAM (`…/licenciamento/site/consulta-licenca`, 43.555 decisões,
20/pág.) **não hospeda as LPs do piloto**. Esgotada por município, processo,
modalidade e empreendimento, com UA honesta e pausa 1,5 s; evidência em
`_lote-ambiental/condicionantes-piloto/grid-*.html` (lote fora do repo).

| Consulta medida | Resultado |
|---|---|
| `LicencaSearch[ano]=1997` e `=2006` | 0 itens (página sem `summary`, sem `<tr data-key>`) |
| `processo_adm` `11492`, `11492/2005`, `11492/2005/002/2006`, `0011492`, `11468/2005` | 0 linhas |
| `empreendimento=Irape` / `Usina de Irape` | 20 linhas de "Pirapetinga" (falso positivo de substring); 0 de Irapé |
| `empreendimento=CEMIG` | 41 linhas todas modernas (PCH/CGH/Três Marias); 0 do piloto |
| `empreendimento=Ruralminas` / `Fundacao Rural` | 2 fichas de projetos (Araçuaí/Jaíba); 0 de Setúbal/Irapé |
| 6 municípios do piloto × modalidade LP/LOC/LAC2/all | nenhum `data-key` row cita Irapé, Setúbal, processo 11492/11468 ou DICAF (scan 0 hits) |

IDs do select inline (853 options, atributos após `name` quebram o pattern simples
— regex `name="LicencaSearch\[municipio_id\]"[^>]*>`): Berilo 77, Chapada do Norte 185,
Coronel Murta 223, Grão Mogol 324, Jenipapo de Minas 411, Virgem da Lapa 856
(`municipios-select.json` no lote).

**Armadilha da grade:** filtro com 0 itens devolve HTTP 200 *sem* `summary` e *sem*
`data-key` — não é o `Erro (#2)` de `view-externo` (500). Contar linhas no corpo,
nunca só o status. O `Erro (#2)` também aparece embutido em nome de município
(Desterro *de Entre R*) — falso positivo de grep.

Conclusão para a Fase 1: as LPs integrais (47 cond. Irapé / 36 cond. Setúbal) **não
estão nesta grade**. Próxima via: legado SIAM/COPAM 1997–2006, SEMAD/Liferay
`semad.mg.gov.br/documents/…`, pareceres IEF, pautas COPAM — não repetir a varredura
da grade moderna por estes alvos.

### Pendências da Fase 1 (texto integral para segmentar condicionante)

| Falta | Por quê |
|---|---|
| LP Irapé integral (47 cond. item a item) | processo SIAM/COPAM 1997 pré-SIAM moderno; grade `consulta-licenca` esgotada sem hit (23/09) |
| LP Setúbal integral (36 cond.) | PDF no SIAM/SEMAD não localizado; grade moderna sem o processo 11492 (23/09) |
| Parecer IEF 0026/2006 | citado na ata CAP; PDF próprio não achado na web |
| TAC/Termo de Acordo MPF integral (07/07/2002) | só resumo nos Anexos via CEMIG/cgti |
| Zucarelli 2006 dissertação UFMG | repositório UFMG; handle não achado ainda |

**Regra (decisão 6 do dev, 23/09):** dissertação/tese/artigo/relatório GESTA
**não** viram linha de `condicionantes` — vão no rodapé “Para saber mais”
da página da barragem. Condicionante estruturado só de licença, TAC, CAP, parecer.

### UHE Irapé (CEMIG) — rio Jequitinhonha, Grão Mogol/Berilo

| Marco | Medida | Fonte |
|---|---|---|
| LP | 10/12/1997, CBH/COPAM, **47 condicionantes** (reassentamento em destaque) | Zucarelli/GESTA, [ECSB 2007](http://www.ecsb2007.ufba.br/layout/padrao/azul/ecsb2007/arquivos_anteriores/st1_04.pdf) |
| LI | 26/4/2002, condicionada a TAC com o MPF (assinado 07/07/2002) | idem; CEMIG/cgti |
| LO | dez/2005, com obrigações do TAC ainda contestadas | Mapa de Conflitos Fiocruz |
| Evidência de descumprimento | FEAM 2002 recomendou indeferir a LI (“PCA absolutamente insuficiente”); Comissão dos Atingidos denunciou prazos do TAC | idem |
| Documentos acessíveis | Relatório GESTA-UFMG 2011 (ACP 2006.38.13.012165-7); pareceres SEMAD em `semad.mg.gov.br/documents/…` (padrão Liferay, PDF com camada de texto) | UFMG GESTA; SEMAD |
| Processo SIAM/COPAM da UHE | **ainda não localizado** (1997/2002 antecede SIAM moderno) — próximo passo: SIAM/legado + pautas COPAM | — |
| Já no repo | semente `UHE Irapé — CEMIG` em `scripts/coletar-ibama-mg.mts` → `apps/web/data/ibama-mg.json` | — |

Armadas para o piloto: PDFs antigos da LP/LI podem virar scan (Tesseract). TAC do MPF é **evidência documental** de cláusula e de denúncia — não prova de descumprimento por si só (AGENTS §7).

### Barragem de Setúbal — Jenipapo de Minas + Chapada do Norte (rio Setúbal → Araçuaí)

⚠️ **Correção ao pressuposto do dev:** o projeto nasceu CEMIG (hidrelétrica, 1989/1990, parada), mas a obra concluída em **2010 é da Ruralminas** (hoje sob COPASA/SEAPA) para **abastecimento e uso múltiplo**, não UHE em operação. Fonte: ALMG, MAB, Agência Minas.

| Marco | Medida | Fonte |
|---|---|---|
| Processo LI | `PROC/COPAM/Nº 11492/2005/002/2006`, Classe 5, válida até 09/03/2011, condicionada ao PCA + Parecer Técnico IEF nº 0026/2006 | ATA CAP 09/03/2007, IEF |
| Condicionantes da LP | **36 condicionantes** (2006) | [ALMG 14/06/2006](https://www.almg.gov.br/acompanhe/noticias/arquivos/2006/06/Not_590862.html) |
| LO | **inexistente há ~13 anos** (denúncia na audiência ALMG 22/05/2026) — status estrutural do piloto | [ALMG](https://www.almg.gov.br/comunicacao/noticias/arquivos/Impactos-socioambientais-da-Barragem-de-Setubal-pautam-audiencia-publica/), MAB |
| EIA/RIMA | Ruralminas/Funarbe, 2005, 136 p. | citado em Ambiente e Água (2017) |
| Responsável | 2010–2013 Ruralminas → SEAPA → COPASA (2025) | MAB 26/05/2026 |
| Ainda não localizado | PDFs da LP (36 cond.) e do parecer IEF 0026/2006 no SIAM/SEMAD | próximo passo |

Leitura para o status: sem LO, a página pode dizer `nao_informado`/`em_analise` com a lacuna pública declarada — não inventa descumprimento item a item.

### Fontes de apoio (ambos)

- Padrão de PDF com condicionantes e camada de texto: `semad.mg.gov.br/documents/…` e `sistemas.meioambiente.mg.gov.br/licenciamento/uploads/…` (pareceres CEMIG).
- Evidência estruturada (AGENTS §1): SNISB (`possui_pae`), FEAM DCE, CAP/IBAMA autos, GTAC — cruzar por código/id, nunca por nome.
- Espelho: R2 + varredura CPF antes do upload (`sincronizar-documentos-r2.mts` / `arquivar-fontes.mjs`).

## Cavas de mineração — Monitor MapBiomas, SIGMINE e imagens de satélite (Fase 1, 25/09)

Medido em 2026-09-25 para a **Fase 1** (terreno de calibração) do
[PLANO-GLOBO-CAVAS-MINERACAO.md](/docs/historico/planos/PLANO-GLOBO-CAVAS-MINERACAO.md).
Coletor de referência: `scripts/coletar-cavas-calibracao.py` (offline,
checkpoint retomável, cache fora do git). Esta seção guarda **endereço,
acesso medido e armadilha**; o pipeline está no plano.

### Monitor da Mineração do MapBiomas — GeoServer WFS público

- **Endereço:** `https://plataforma.geoserver.mapbiomas.org/geoserver/pto/wfs`
  (a plataforma pública do Monitor é `plataforma.monitormineracao.mapbiomas.org`).
- **O que dá:** poligonais dos processos minerários com a fase
  (`pto:processos_minerarios` — base ANM/SIGMINE), classe de mineração por
  ano (`pto:mining_age`) e os achados do próprio Monitor
  (`pto:mv_transbordamento_borda`, `pto:geoserver_filtrada`).
- **Como:** `GetFeature` com `outputFormat=application/json` (também aceita
  `shape-zip`), paginação por `startIndex` + `maxFeatures=2500`.
- **Licença/atribuição:** CC BY 4.0 — "MapBiomas - Monitor da Mineração,
  acessado em [data]"; geometria e fase, ANM/SIGMINE.

**Quatro armadilhas do WFS, medidas em 25/09:**

| Armadilha | O que medido |
|---|---|
| **`version=1.1.0` é obrigatório** | com `1.0.0` o `CQL_FILTER` falha e os campos com acento não casam — mesmo servidor, mesma consulta |
| **BBOX em ordem lat,lon** | no 1.1.0 o BBOX de MG é `-23.0,-51.1,-14.0,-39.8`; ordem lon,lat não devolve o recorte pedido |
| **Campo de geometria é `geom`** | não `the_geom`; o filtro é `fase IN (…) AND BBOX(geom,…)` |
| **Fase é texto com acento** | `CONCESSÃO DE LAVRA` e as demais só resolvem com a versão 1.1.0 acima |

**Contagens de MG, medidas em 25/09:**

| Medida | Valor (MG) |
|---|---:|
| Polígonos no BBOX de MG (`pto:processos_minerarios`) | **98.050** |
| CONCESSÃO DE LAVRA | 6.942 |
| LAVRA GARIMPEIRA | 375 |
| REGISTRO DE EXTRAÇÃO | 339 |
| **Soma das três fases extrativas** | **7.656** |
| AUTORIZAÇÃO DE PESQUISA | 45.371 |
| `guia_utilizacao` preenchido na fase Autorização de Pesquisa | **0** (601 em MG no total da coluna) |
| `cfem` | 14.347 |
| `mining_age` — total | 86.694 |
| `mining_age` com `dentro_sigmine=false` | 3.869 |
| `mining_age` com `dentro_sigmine=true` | 82.825 |

⚠️ **"Autorização de Pesquisa com Guia vigente" não é mensurável hoje.** Nas
45.371 autorizações de pesquisa de MG, `guia_utilizacao` vem nulo em todas —
**0 com guia** (a coluna tem 601 preenchidos no restante de MG). Quem montar
positivos com esse critério está publicando um número que a fonte não
entrega. É pendência medida, não suposição.

⚠️ **Três contagens de MG, três bases — não somar nem trocar uma pela
outra:** 98.050 polígonos no WFS do Monitor (25/09); 54.890 processos em
`sigmine-nacional.json` (M7, 16/09); 54.916 polígonos no zip diário do
SIGMINE ([seção Território e mineração](#território-e-mineração), 16/08).
Datas e recortes diferentes; nenhuma reconciliação foi feita.

⚠️ **E as fases também divergem:** o WFS do Monitor dá **6.942** polígonos
de CONCESSÃO DE LAVRA em MG (25/09) e **7.656** nas três fases extrativas,
enquanto a linha antiga desta seção (SIGMINE/ANM, 16/08) dá **3.184**
Concessão de Lavra e **7.083** "autorizam extrair", e a camada do globo
`sigmine-operacao.geojson` tem **7.090** poligonais (24/09). São três
caminhos para a mesma pergunta; **escolher um e calar os outros é o que
produz manchete errada**. Publicar o número da base que a tela linka, com a
data dessa base.

**`robots.txt` (decisão registrada, consultado em 25/09):**

- `plataforma.monitormineracao.mapbiomas.org/robots.txt` → `Disallow:` vazio (livre);
- `plataforma.geoserver.mapbiomas.org/robots.txt` → **HTTP 404**, sem
  declaração → acesso liberado por padrão. Decisão: UA honesta e pausa ≥ 2 s.

**Ressalva editorial:** positivo = "área autorizada para extrair na fase X em
<data>". Nada aqui prova atividade em curso — o manifesto é insumo de
calibração interno, não achado público (barra de publicação do plano).

### BDC / INPE — Brazilian Data Cube (STAC)

- **Endereço:** `https://data.inpe.br/bdc/stac/v1` — **sem login**.
- **Coleção usada:** `CB4A-WPM-L2-DN-1` (CBERS-4A, WPM, L2 DN).
- **Bandas:** RGB = `BAND3`/`BAND2`/`BAND1`; `BAND4` = NIR. Pixel **int16**.
- **Cena de referência (M8, medido 24/09):** `CBERS_4A_WPM_20260728_199_138_L4`
  (28/07/2026, MG); `BAND2` = 132.603.859 bytes (126,5 MiB) em 140 s;
  `BAND0` pancromática = 2,45 GB.
- **Cadência CBERS-4A WPM sobre MG (12 meses, medido 25/09):** 661 itens,
  125 datas distintas, passo médio 2,9 d, máximo 11 d.

**Armadilhas medidas:**

| Armadilha | O que medido |
|---|---|
| **`eo:cloud_cover` vem `null`** (medido 25/09) | não existe percentual de nuvem nesta coleção — a nuvem é heurística local, por recorte |
| **18 meses em MG = 1.000 cenas** | bateu o teto da API (1.000 itens) — **paginação por token pendente de confirmar**; o número é piso, não total |
| **`robots.txt`** | `User-agent: *` / `Disallow: /hiddenarea/` apenas → área coletada liberada; UA honesta `ControlePopular/1.0 (+controlepopular.com.br; transparencia)`; pausa 1–2 s |

### Microsoft Planetary Computer — STAC público (Fase 0, M1)

- **Endereço:** STAC do Microsoft Planetary Computer
  (`planetarycomputer.microsoft.com`) — **sem conta**, com **token SAS
  anônimo** por item.
- **Medido em 25/09 (M1 do plano):** cena Sentinel-2 L2A de MG
  `S2A_MSIL2A_20260924T131251_R138_T23KNU_20260924T205410`, thumbnail
  **HTTP 200** com 3.035.715 bytes.
- **Papel:** via sem conta para a série histórica do Sentinel-2 enquanto o
  Copernicus CDSE não abrir (login do dev não passou em 24/09). Ordem de
  tentativa registrada no plano: Planetary Computer → AWS Sentinel → conta
  Copernicus (dev).

### Sentinel-2 e Amazônia-1 — reservas medidas (25/09)

| Fonte | O que dá | Acesso medido | Data |
|---|---|---|---|
| **Sentinel-2 L2A** | série histórica 10 m desde 2015 (método A, Fase 3) | Planetary Computer, sem conta, token SAS anônimo (M1) | 25/09/2026 |
| **Amazônia-1 WFI** | reforço de cobertura, 64 m | coleção `AMZ1-WFI-L4-SR-1` no STAC do INPE, **sem login**; 357 cenas em 2 meses; thumbnail PNG 1.285.926 bytes (`AMAZONIA_1_WFI_20260919_036_021_L4`) | 25/09/2026 |

Reserva ≠ escolha: as duas ficam guardadas como fallback de cobertura —
a imagem fina de conferência do piloto é CBERS-4A WPM (BDC acima).
Atribuição Sentinel-2: *"Contains modified Copernicus Sentinel data [year]"*.

### Esri / ArcGIS — termos medidos (Fase 0, M6)

Transcrição da M6 do plano, medida em 25/09:

- **E204CW** (Master Agreement, fev/2024): *"Customer may not otherwise
  scrape, download, or store Data"*.
- **E300** (nov/2025): *"Programmatic use of session tokens (e.g., exporting
  volumes of basemap tiles) is not permitted"*.

**Decisão (como está no plano):** tile da Esri **só para exibição** no globo —
**cómputo de treino/busca só com Sentinel-2, CBERS-4A e Amazônia-1** (CC-BY).
Nunca baixar tiles Esri em massa, nunca exportar volume de basemap por token
de sessão.

### SIGMINE / ANM — base de positivos e de exclusão de negativos

- **`apps/web/data/sigmine-nacional.json` = 274.659 processos** (M7,
  coletado 16/09/2026), MG 54.890; colunas `proc, ano, fase, titular, subs,
  uso, uf, area_ha, ev`. Zip diário da ANM exige UA de navegador;
  `--scan-cpf` obrigatório antes de qualquer commit (AGENTS § 5.2).
- **Exclusão de negativos (medido 25/09):** fora dos **98.050** polígonos do
  BBOX de MG (WFS do Monitor) **e** fora das **3.869** feições de
  `mining_age` com `dentro_sigmine=false` em MG (82.825 estão dentro).
- O manifesto de calibração guarda **bbox, cena, data e hash** — sem titular,
  sem CPF ([PLANO-GLOBO-CAVAS-MINERACAO.md](/docs/historico/planos/PLANO-GLOBO-CAVAS-MINERACAO.md)).

### Cenas de Goiás (2ª UF) — medido 28/09/2026

- **Coletor:** `scripts/etl/cavas/coletar-cenas-go.py` (offline, cache fora do git).
- **BBOX de GO:** minlon=-53.0, minlat=-19.5, maxlon=-45.5, maxlat=-13.5.
- **Janela:** 18 meses (2025-03-28 a 2026-09-28).
- **Total real:** **643 cenas** (1 página, sem link `next` — não é piso da API).
- **Validação:** 643/643 com BAND1-3 preenchidas.
- **Formato:** idêntico ao `cenas-mg.json` (id, datetime, geom, bands).
- **Cache:** `scripts/.cache/cavas-calibracao/cenas-go.json`.

### Catálogo Sentinel-2 para a linha do tempo (Fase 3) — medido 28/09/2026

- **Coletor:** `scripts/etl/cavas/catalogo-sentinel.py` (offline, cache fora do git).
- **Fonte:** Planetary Computer STAC (`planetarycomputer.microsoft.com/api/stac/v1`),
  sem login, coleção `sentinel-2-l2a`.
- **Escopo:** MG e GO, anos 2015–2026 (1 arquivo por UF por ano).
- **Limite:** 200 cenas/ano (1 página) — amostra representativa, não total.
- **Total:** **4.736 cenas** (MG 2.400 + GO 2.336).
- **Campos por cena:** id, datetime, cloud_cover, bbox.
- **Cache:** `scripts/.cache/serie-sentinel/catalogo-{uf}-{ano}.json`.
- ** cloud_cover presente em 100% das cenas** (validado).

### Sentinel-2 — download de pixels bloqueado nesta máquina — medido 28/09/2026

- **O que se tentou:** recortes de 512 × 512 px do Sentinel-2 L2A para a
  Fase 3 do [plano de cavas](/docs/historico/planos/PLANO-GLOBO-CAVAS-MINERACAO.md)
  (método A: Δ de área de 10 m por cava).
- **Medido:** **~5 KB/s sustentados** no `home-pc`. O plano de GO/MG
  (≈ 4.000 GO, ≈ 2,8 MiB por cena) não fecha nem a longo prazo.
- **Causa, em três partes:**
  1. os TIFFs CBERS-4A WPM do BDC saem **DEFLATE com 1 linha por strip e
     sem overviews** → uma janela de 512 px vira **≈ 534 range requests**;
  2. `data.inpe.br` aplica throttle/429 em rajada;
  3. requisição pequena continua normal (16 B–93 KB em 0,5–25 s) — logo a
     falha é de **volume**, não de IP bloqueado.
- **O que continua funcionando:** catálogo STAC (só metadados) e o WFS do
  Monitor. Por isso a Fase 3 saiu com `mining_age` a **30 m** e não com a
  série de 10 m.
- **Retomar só depois de:** medir de novo; trocar o range request em strip
  por **COG com overviews** (`sentinel-cog` / AWS) e baixar a cena inteira
  de uma vez, não janela de pixels.
- **Enquanto isso, na tela:** o portal publica 30 m e **escreve a
  resolução e a data na ficha**. Nenhuma série de 10 m aparece antes de a
  coleta existir.

## Embargos do IBAMA (georreferenciados), FEAM e IDE-MG — Fase B (30/09)

Medido em 2026-09-30 para a **Fase B** do
[PLANO-MAPEAMENTO-MINERACAO-ILEGAL.md](/docs/historico/planos/PLANO-MAPEAMENTO-MINERACAO-ILEGAL.md).
Todas as consultas com UA honesta `ControlePopular/1.0 (+controlepopular.com.br;
transparencia)` e pausa ≥ 2 s; contagens via `returnCountOnly=true`
(só número, sem baixar dado).

### Embargos do IBAMA — ArcGIS REST (Pamgia), atualização diária

- **Endereço:**
  `https://pamgia.ibama.gov.br/server/rest/services/01_Publicacoes_Bases/adm_embargos_ibama_a/MapServer`
  — camada `0` = `base.adm_embargos_ibama_a`.
- **`robots.txt` → HTTP 404** (sem declaração → acesso liberado por
  padrão; decisão: UA honesta e pausa ≥ 2 s, como no WFS do Monitor).
- **O que dá:** embargo georreferenciado com geometria (`shape`, ponto em
  `num_longitude_tad`/`num_latitude_tad`), `dat_embargo`, `num_processo`,
  `municipio`, `uf`, `des_tad`, `des_infracao`, `qtd_area_embargada`,
  `operacao`, `ordem_fiscalizacao`. Descrição do serviço declara
  **atualização diária**.

**Contagens (30/09/2026):**

| Medida | Valor |
|---|---:|
| Embargos no Brasil | **91.702** |
| Embargos em MG | **4.692** |
| MG + termo de mineração (`MINERAC`, `GARIMP`, `EXTRACAO MINERAL`, `CAVA`, `REJEITO` em `des_tad`/`des_infracao`) | **78** |
| Brasil + mesmo filtro | **236** |

⚠️ **Campos de pessoa:** `nome_embargado` e `cpf_cnpj_embargado` existem
na camada. Nunca saem cru: a ficha publica processo, município, data e
descrição do ato; varredura de CPF antes de qualquer commit (AGENTS § 5.2).

⚠️ **Não somar com o acervo de texto.** `ibama-autos-infracao.json`
(17/09, 11.734 autos) dá 11 de MG com termo de mineração; esta camada de
**embargos** dá 78. São atos diferentes (termo de embargo × auto de
infração) em bases diferentes — duas contagens, duas perguntas.

### FEAM (órgão estadual de MG) — sem dado aberto bulk (medido 30/09)

- `feam.br/dados-abertos` → aponta para o portal estadual
  `dados.mg.gov.br`.
- CKAN de `dados.mg.gov.br` (`api/3/action/package_search`): "auto de
  infração" **0**, "embargo" **0**, "mineracao" **1** (dataset
  irrelevante, Acordo Judicial da Vale) → **FEAM não publica autos de
  infração nem embargos em dado aberto**.
- `feam.br/autos-de-infração` é portal Liferay com consulta por
  interface (busca e páginas HTML, sem download em massa medido). Coleta
  seria raspagem de app — decição com o dev antes de qualquer coisa.

### IDE-MG (Semad) — WFS com 1.421 camadas, nenhuma de embargo

- **Endereço:** `https://geoserver.meioambiente.mg.gov.br/IDE/ows`
  (`GetCapabilities` 1.1.0 → 939.130 bytes, **1.421 FeatureTypes**).
- **Camadas de mineração:** `IDE:ide_1706_mg_ocor_minerais_pto`,
  `IDE:ide_2401_mg_processos_minerarios_pol`,
  `IDE:ide_2401_mg_recursos_minerais_pol`,
  `IDE:ide_1706_mg_ocorrencias_minerais_pol`.
- **Fiscalização/FEAM:** `IDE:ide_2401_mg_org_fiscalizacao_controle_pol`
  (órgãos, não atos) e `IDE:ide_2105_mg_area_autoriz_interv_amb_feam_pol`
  (áreas autorizadas de intervenção — o inverso de embargo).
- **Nenhuma camada de embargo** no filtro `embargo|fiscaliz|miner|infra|auto`
  além dessas: a IDE-MG não expõe autos de embargo. Uso provável aqui:
  áreas autorizadas FEAM para o estado `em_operacao` estadual.

### ICMBio — autos e embargos em UC federais (item 2, fechado 30/09)

- **Página:** `www.gov.br/icmbio/pt-br/dados-icmbio/dados_geoespaciais/
  mapa-tematico-e-dados-geoestatisticos-das-unidades-de-conservacao-federais`
  (GET 200; `robots.txt` do `www.gov.br` não bloqueia o caminho do ICMBio).
- **Downloads diretos (mesma página):** `autos_infracao_icmbio.xlsx`
  (7.200.532 bytes) e `embargos_icmbio.xlsx` (2.572.637 bytes), mais as
  versões `_shp.zip` e `_kml.zip` de cada um.
- **WFS na INDE:**
  `https://geoservicos.inde.gov.br/geoserver/ICMBio/ows?service=wfs&version=1.1.0&request=GetFeature&typeName=ICMBio:autos_infracao_icmbio&resultType=hits`
  — camadas `ICMBio:autos_infracao_icmbio` e `ICMBio:embargos_icmbio`
  (mais `limiteucsfederais_a`).
- ⚠️ **`robots.txt` da INDE devolve `Crawl-delay: 30` para `User-agent: *`**
  (medido 30/09): pausa de **30 s** entre chamadas neste host, não os 2 s
  de sempre. Bloqueios específicos são só de bots de SEO.

**Contagem 30/09/2026 — dupla verificação, dois métodos iguais:**
WFS (`resultType=hits`, e `CQL_FILTER=uf='MG'`) **bateu exata** com a
contagem local do xlsx (openpyxl, linhas não vazias):

| Base | Brasil | MG | Faixa de anos |
|---|---:|---:|---|
| Autos de infração do ICMBio | 41.963 | **1.483** | 2008–2026 |
| Embargos do ICMBio | 14.719 | **854** | 2009–2026 |

- Campos úteis (autos): `uf`, `municipio`, `nome_uc`, `cnuc`,
  `numero_ai`, `data`, `ano`, `embargo`, `tipo_infra`, `processo`,
  `valor_mult`, `julgamento`. Embargos acrescentam `numero_emb` e `area`.
- ⚠️ **`autuado` e `cpf_cnpj` existem nas duas bases** — nunca publicar
  (AGENTS § 5.2); a ficha leva processo, UC, município e data.
- ⚠️ **Não somar com o IBAMA.** Embargos do IBAMA (91.702 no Brasil,
  4.692 em MG, seção acima) e do ICMBio (14.719 / 854) são órgãos
  diferentes, sistemas diferentes, duas perguntas — duas contagens.
- Armadilha: `Invoke-WebRequest -Method Head` nesta página devolve **403**
  (Akamai); GET normal responde 200 — meça por GET.

### ANM — portarias de suspensão de lavra (item 3 — destravado sem chave em 04/10)

- **`dadosabertos.anm.gov.br` é índice estático de IIS com 15 diretórios**
  (AMB, CFEM, DIPEM, PARTICIPA-ANM, PD, REPEM, SAD, SCM, SDA, SICOP,
  SIGBM, SIGMINE, SOPLE, TAH — todos varridos em 30/09):
  **nenhum diretório de atos ou portarias**. Os mais próximos são
  `SCM/Portaria_de_Lavra.csv` (outorga — o ato oposto) e
  `SIGMINE/BLOQUEIO.zip`.
- **`SIGMINE/metadados-sigmine.ods` varrido:** zero ocorrências de
  "suspensão"; o status publicado é só ativo/inativo (e a "situação"
  das entradas do catálogo é metadado do próprio catálogo).
- **Os atos existem e são públicos:** o DOU Seção 1 publica despachos da
  ANM com interdição/suspensão de lavra — exemplo medido: despacho de
  02/09/2026 da ANM/DIVFIS-MG com Termo de Interdição
  103/2026/ANM/DIVFIS-MG ([DOU](https://www.in.gov.br/web/dou/-/despacho-735414485)).
- **Contagem automatizada em 30/09: bloqueada — e o bloqueio estava medido:**

| Caminho | Resultado 30/09 |
|---|---|
| `api.in.gov.br/dou` (API oficial) | **403 sem chave** (`chave-api-dados-abertos` — cadastro humano) |
| `www.in.gov.br/busca/-/buscar/dou` | **403** com UA honesto e com UA de navegador |
| `www.in.gov.br/robots.txt` | **403** |
| `pesquisa.in.gov.br` (página antiga de PDF) | **200**, mas só `frameset` de PDF do dia — entrega página, não busca |

- **Revisão de 04/10/2026 — destravado sem chave.** O 403 de 30/09 estava no
  caminho ERRADO: `/busca/-/buscar/dou`. O correto é
  **`/consulta/-/buscar/dou`**, que responde **200 sem chave** e devolve o
  mesmo resultado do buscador oficial (`in.gov.br/consulta/`). O total real
  vem no HTML ("N resultado"); os 20 itens da página vêm no `<script id=
  "_br_com_seatecnologia_in_buscadou_BuscaDouPortlet_params">` (chave
  `jsonArray`); a paginação usa `id` + `displayDate` do último item da página
  anterior + `newPage`/`currentPage`. ⚠️ O `robots.txt` do host é
  **`Disallow: /`** (medido 04/10): a coleta é a pedido do dono, com
  **escopo reduzido** — poucos termos exatos, pausa de 2 s, UA honesto,
  fora da CI — na mesma régua do caso `www18.fgv.br`.
- **Coletor:** `scripts/coletar-dou.py` → `apps/web/data/dou-mineracao.json`.
  Busca por frase exata; medido na janela 04/09→04/10/2026, seções DO1+DO3:
  `título minerário` 206 · `lavra garimpeira` 66 · `concessão de lavra` 86 ·
  `direitos minerários` 11 · `suspensão de lavra` **0**. Resultado: **349
  atos únicos** (274 KB), **213** da Superintendência de Outorga de Títulos
  Minerários; varredura de CPF verde. **A lacuna fica visível:** "suspensão
  de lavra" não é o vocabulário da ANM — o ato aparece como *despacho* de
  interdição, não como a frase do plano.
- A `api.in.gov.br/dou` (dump em massa) **continua exigindo**
  `chave-api-dados-abertos` (cadastro humano); esta busca **não**. Raspagem
  de frameset PDF segue pesada e frágil — não usar.


### Autos de infração do Sisema (SEMAD, FEAM e IEF) — Power BI público (item 1, coletado 30/09)

**A FEAM não publica autos em dado aberto — mas o Estado publica, no painel do
Sisema.** Medido em 30/09/2026, nesta ordem:

- `dados.mg.gov.br` (CKAN): 0 para "auto de infração", 0 para "embargo".
- SIAM (consulta pública da FEAM/SEMAD/IEF,
  `https://transparencia.meioambiente.mg.gov.br/AI/index.php`): só aceita busca
  por **número+dígito+ano**, **CPF/CNPJ** ou **nome completo** — não tem
  listagem. Nenhuma dessas vias serve para acervo (e as duas últimas são dado
  pessoal). `robots.txt` do host: 404 (sem declaração).
- **Aba "AUTOS DE INFRAÇÃO" do Painel de Indicadores do Sisema** (Power BI
  público, sem login): a fonte real. Ver a seção
  [Painel Sisema](#painel-sisema-power-bi-público--um-menu-que-esconde-4-painéis-e-87-abas)
  para como se chega ao relatório-filho.

**Como coletar (implementado):** `etl/betim/etl/apis/sisema_autos_infracao.py`,
com o mesmo `querydata` + decodificador DSR do coletor de TACs. IDs: resourceKey
`6f0dee31-708d-42fd-ad2d-9a70e2f49dbc`, `modelId` 5910103, dataset
`ce3de06e-efa2-465e-aec2-aa792967c532`. Entidade **`Autos_Infracao_Completa`**.

⚠️ **Nunca usar `Autos_Infracao` (a entidade de 74 colunas):** ela traz
`Autuado`, `CPF`, `CNPJ` e `RG/Insc. Est.` — dado pessoal (AGENTS § 5.2). A
`Autos_Infracao_Completa` tem 12 colunas e nenhuma de titular; um guarda de
lista-branca no coletor impede que alguém acrescente coluna de pessoa.

⚠️ **Paginação obrigatória:** o servidor corta em **30.000 linhas por
resposta** mesmo pedindo mais (medido: janela de 50.000 devolveu exatamente
30.000). O total é quase 20× isso; a coleta pagina pelo `RestartTokens` do Power
BI e só para quando uma página volta menor que a janela.

⚠️ **Data em epoch ms × `datetime'...'` no RT:** o `DM0` traz a data em
milissegundos desde 1970 e o *restart token* a traz como
`datetime'2016-06-20T00:00:00'`. Antes de 30/09 isso fazia o verificador de RT
acusar divergência falsa e travar a coleta; o `_powerbi_dsr` agora normaliza os
dois (teste `test_rt_com_data_bate_com_epoch_do_dm0`).

**Coleta de 30/09/2026 (medida):**

| Medida | Valor |
|---|---:|
| Autos de infração | **583.644** |
| SEMAD · IEF | 351.630 · 232.013 |
| Municípios distintos | 1.606 |
| Anos | 1991–2027 |
| Sem data · data fora de faixa | 2.024 · 80 |

⚠️ **A fonte tem data inválida digitada à mão** (medido: um registro datado de
"2090"). O coletor não publica esse ano como fato: agrupa em
"(data fora de faixa)". Lacuna é informação (AGENTS § 7).

⚠️ **Volume:** o cru são 583.644 linhas. O repositório versiona só o
**agregado** (`apps/web/data/sisema-autos-infracao.json`, 176 KB): total por
órgão, situação, ano e município. O cru se refaz na máquina com
`--bruto` (local, não versionar) — teto de payload do portal, AGENTS § 5.1.

### Terras indígenas e quilombo — o que dá para ampliar hoje (item 4, 30/09)

**TI (FUNAI, mesma WFS de sempre):** MG tem **16 polígonos + 4 pontos =
20 feições** — a camada publicada no globo tem só os 16 polígonos.

| Camada | Brasil | MG |
|---|---:|---:|
| `Funai:tis_poligonais` | 663 (medido 16/08) | **16** |
| `Funai:tis_pontos` | não medido (403 sem filtro) | **4** |

Os 4 pontos de MG (medidos via `CQL_FILTER=uf_sigla='MG'`):
**Cinta Vermelha Jundiba** (Araçuaí), **Mukurin** (Campanário),
**Aranã Caboclo** e **Aranã Índio** (Araçuaí/Coronel Murta) — **todos
em fase "Em Estudo"**, justamente a fase que o alerta não pode ignorar
(direito originário, CF 231). Ampliar aqui não pede fonte nova: é a
mesma WFS, camada de pontos que ficou de fora. Armadilha reproduzida em
30/09: `GetFeature` nacional **sem filtro → 403 do nginx** (rate-limit,
não permissão); com `CQL_FILTER` responde 200.

**Quilombo (INCRA, Acervo Fundiário):** `tema=quilombolas_mg` hoje =
**23 feições** (22 em 13/08 — cresceu 1). A contagem **nacional não
medida**: `GetCapabilities` estourou timeout duas vezes (120 s) e
`tema=quilombolas` devolveu resposta vazia (0 bytes) — serviço lento,
como já registrado na seção histórico. A camada publicada tem 27
polígonos (mistura da ingestão antiga, pendência Pimentel) e a licença
"vedado uso comercial" segue valendo.


### Capitanias hereditárias — OpenHistoricalMap e mapa do IBGE (Fase B, 30/09)

Para o [PLANO-HISTORIA-CAMADAS-GLOBO-3D.md](/docs/historico/planos/PLANO-HISTORIA-CAMADAS-GLOBO-3D.md).

- **OpenHistoricalMap** — mapa histórico colaborativo, dados em **CC0** (domínio público).
  Endpoint Overpass: `https://overpass-api.openhistoricalmap.org/api/interpreter`. Tem as
  capitanias **relação a relação**, com `start_date`/`end_date`. Medido em 30/09/2026:
  **13 capitanias de 1534** (a de Pernambuco aparece como **Nova Lusitânia**, 1534-1700).
- ⚠️ **Não é fonte oficial** — é wiki comunitária: serve de ponto de partida, e a
  conferência contra o mapa oficial está registrada na camada.
- ⚠️ **Query por PowerShell mangla** (colchetes da expressão) → use `requests`/curl com
  arquivo; e o recorte por *bounding box* do Brasil trouxe o **Chile** junto (filtre por
  relação, não por caixa).
- **IBGE — Catálogo de Metadados:** *Evolução da Divisão Territorial do Brasil 1872-2010 —
  Mapa das Capitanias Hereditárias* (mapa de **Luís Teixeira, 1574**), ficha
  `cb6e6495-cd71-45d4-884f-904e6231858c`; no catálogo é **PDF/PNG**, não vetor. É a
  referência de conferência (modelo e contagem), sem georreferenciamento.
- **Resultado:** `apps/web/public/terras/globo/dados/camadas/hist-capitanias.geojson`
  (233 KB), registrada no globo no assunto `historia`, desligada de nascença.

### Terras e sesmarias de MG — Arquivo Público Mineiro (Fase D, 30/09)

Para o [PLANO-HISTORIA-CAMADAS-GLOBO-3D.md](/docs/historico/planos/PLANO-HISTORIA-CAMADAS-GLOBO-3D.md).

- **SIAAPM** (`siaapm.cultura.mg.gov.br`, Secretaria de Estado de Cultura e Turismo de MG),
  busca `modules/brtacervo/search.php` — `robots.txt` do host: **404** (sem declaração) →
  coleta com User-Agent honesto e **pausa de 2 s** entre páginas.
- ⚠️ **Sesmarias são SÉRIE, não item.** A busca por "sesmaria" devolve **1.726 registros de
  livro** (`SC-106 Registro de sesmarias`, 1753-1754, rolo de microfilme), **sem lugar**. O
  catálogo descreve o LIVRO; a freguesia de cada sesmaria está no índice digitalizado de
  dentro do livro. Coletor grava **índice**, nunca ponto inventado.
- **Terras Públicas** (`modules/terras_publicas`): **244 registros**; **14** nomeiam o
  município no título → camada `hist-terras-publicas.geojson` (ponto no centroide do IBGE,
  dispersão determinística), com período e link. Piso declarado.
- ⚠️ **Fim por página vazia, nunca pelo teto:** a primeira rodada parou no teto de 80 páginas
  e devolveu 1.600 como total; o teto subiu e o fim passou a ser provado (1.726).
- ⚠️ **`PowerShell` mangla a query** do Overpass do OHM (colchetes) — use `requests`.

### Patrimônio tombado e camadas rurais históricas (30/09)

Para a Fase H do [PLANO-HISTORIA-CAMADAS-GLOBO-3D.md](/docs/historico/planos/PLANO-HISTORIA-CAMADAS-GLOBO-3D.md)
(pedido do dev: mineração escravizada, fazendas e engenhos).

- **IEPHA-MG** — acervo já ingerido pelo portal em
  `apps/web/data/patrimonio-tombado-iepha.json`: **153 bens**, com `denominacao`,
  `municipio`, `distrito`, `categoria`, `classeSubclasse` e `atoLegal`. **13**
  são **conjuntos rurais** (fazendas históricas e uma usina) → camada
  `hist-fazendas-engenhos.geojson`. O acervo **não tem coordenada do bem** (só
  município e distrito) → ponto no centroide do município: **piso**.
- ⚠️ **Grafia divergente:** o IEPHA grafa "Santa Rita do Jacutinga"; o IBGE
  oficial é "Santa Rita de Jacutinga". O casamento exige dicionário documentado
  (está no gerador).
- ⚠️ **Engenho de cana não existe** neste acervo — a camada de engenhos precisa
  de outra fonte.
- **IPHAN — base de bens tombados (medido 30/09):** a página
  `/iphan/pt-br/patrimonio-cultural/patrimonio-material/bens-tombados` publica
  **planilhas oficiais**: `anexo-base-de-dados-tombamento-cgid.xlsx` (**2.542
  linhas**; cabeçalho em **duas linhas** — grupos `TRAMITAÇÃO`, `INFORMAÇÕES SOBRE
  O BEM`, `DADOS DO TOMBAMENTO` — e campos `UF`, `Município`, `Classificação`,
  `Nome atribuído`, `Processo "T"`, `Ano de abertura`…) e
  `anexo-base-de-dados-quilombos-cgid.xlsx`. ⚠️ O download exige o sufixo
  **`/@@download/file`**. (De passagem: a API `dados.gov.br/api/publico/conjuntos-dados`
  devolve **401** e `geoservicos.iphan.gov.br` **não resolve** — DNS.)
  ⚠️ **Armadilha medida (30/09):** o HTML do `www.gov.br/iphan` traz os links
  **escapados** (`\u002F` em vez de `/`) dentro do JSON embutido — no HTML cru
  **nenhum `href` aparece**. **Desescapando** (`\\u00XX` → caractere), a página dos
  **Boletins Administrativos** entrega **99 PDFs** (semanais) e 700 páginas
  internas. O `@@search` (ex.: `SearchableText=engenho`) é **JS-morto**: 0
  resultado no HTML. A via boa é `boletins-administrativos/<ano>`; o
  **Banco de Bens Culturais Procurados (BCP)** é app, não dado.
  ⚠️ **E a URL do PDF mente duas vezes:** pedir o `.pdf` direto devolve
  **HTML** (`text/html`, 706 KB — a página do arquivo). O binário está em
  **`<url-do-pdf>/@@download/file`** (`application/pdf`, 634.720 bytes medidos).
  **O PDF é digital** (camada de texto): 40 páginas e ~1.635 caracteres por
  página no BAE nº 2.050/2026 — **mineração por regex, sem OCR**.
- **IBGE — Brasil: 500 anos** — seções *negros* e *descoberta do ouro*: base
  documental da mineração escravizada (o dado por município, para geolocalizar,
  é o recenseamento de 1872 — **a medir**).

## SISRE — Sistema de Reuniões do SISEMA (Portal Ecosistemas, 25/12/2026)

**Fonte:** `https://ecosistemas.meioambiente.mg.gov.br/sisre-ui/conselhos-transparencia`
(Transparência → Sistema de Reuniões), API pública em
`https://ecosistemas.meioambiente.mg.gov.br/sisre-api/api/publico`. Medido em
25/12/2026: 3.253 reuniões e 40.827 documentos referenciados dos cinco
conselhos do SISEMA, **sem login**. Catálogo versionado em
`apps/web/data/ambiental/sisre-reunioes.json` (16,97 MB, uma reunião por
linha), coletor `scripts/coletar-sisre-reunioes.py`, teste offline
`scripts/coletar-sisre-reunioes_test.py`.

| Conselho (id) | Reuniões | Documentos | Datas medidas |
|---|---:|---:|---|
| CBHs (1) | 1.081 | 4.735 | 2006-11-27 a 2026-12-22 (sem reunião na lista pública em 2007–2019) |
| UCs (2) | 134 | 415 | 2022-05-02 a 2026-12-08 |
| CA/IEF (3) | **0** | 0 | o endpoint público devolve `data: []` e `meta.total: 0` |
| CERH (4) | 135 | 2.242 | 2016-06-21 a 2026-12-14 |
| COPAM (5) | 1.903 | 33.435 | 2004-03-25 a 2026-12-23 |
| **Total** | **3.253** | **40.827** | 3.227 reuniões têm ao menos um documento; 26 não têm |

- **Rota pública, sem token:** `/conselhos` exige token (`{"error": "Token não
  fornecido"}`) e não é usada. A via é `/publico/conselho/{id}/contexto` e
  `/publico/conselho/{id}/reunioes?page=1&per_page=9999` (a UI pede
  `per_page=9999`); o detalhe `/publico/conselho/{id}/reunioes/{rid}` é a única
  forma pública de obter os anexos. Download direto:
  `/publico/arquivo/{id_arquivo_reuniao}/download` (conferido 200,
  `application/pdf`, `Content-Disposition`). O portal não tem deep link por
  reunião: `links.pagina` abre a lista do conselho (`?conselho=<slug>`) e
  `links.api_detalhe` é o registro oficial da reunião na API.
- **Privacidade na origem:** a listagem e o detalhe públicos devolvem `cpf` e
  `usuario` (de quem cadastrou) e campos de auditoria. O coletor projeta por
  lista branca antes de gravar cache ou saída; `cpf`, `usuario`, `caminho`,
  `data_insercao`, `created_at`, `updated_at` e `deleted_at` nunca saem do
  processo. A saída ainda é validada por mod-11 e chave proibida antes de ser
  gravada.
- **Rótulos de documento:** `id_tipo_campo` é traduzido pelo mapa do bundle
  público `/sisre-ui` (CBHs 1–4, UCs 5–10, CA/IEF 11–20, CERH 21–30, COPAM
  31–40). Apareceram 26 combinações conselho × tipo; nenhuma ficou como
  "Tipo N".
- **Ritmo e limite:** `robots.txt` do host responde 404 (sem declaração) e não
  há termo de uso adicional; a coleta usa UA `finweejur/github artur colito`.
  O servidor (openresty) limita a **30 req/min** (`X-RateLimit-Limit: 30`,
  `X-RateLimit-Remaining`, `X-RateLimit-Reset` epoch e `Retry-After`); a
  primeira tentativa com pausa de 1 s tomou 429. O coletor usa pausa de **2 s**,
  respeita reset/`Retry-After` e retoma por cache local
  (`scripts/.cache/sisre-reunioes/`, ignorado pelo git); a varredura completa
  levou cerca de 2 h. 429/503 persistente param a coleta.
- **Saída:** metadados por reunião (título, data, data de postagem, horário,
  endereço, status, conselho, unidade/subunidade colegiada, municípios,
  `id_municipio`) e por documento (tipo, extensão, nome, descrição, município,
  `id_arquivo_reuniao` e URL de download). 724 municípios distintos aparecem
  em reunião ou documento; 802 reuniões têm município próprio. Extensões
  declaradas: 39.802 `pdf`, 505 `docx`, 234 `zip`, entre outras (a fonte tem
  extensões sujas, como `crdownload` e `2025`; preservadas como publicadas).
- **Lacunas declaradas:** CA/IEF não tem reunião pública (zero na API, medido
  em 25/12/2026); CBHs não lista 2007–2019. O coletor antigo
  `etl/betim/etl/apis/copam_reunioes.py` e a migration `0062_copam_reunioes.sql`
  não são afetados — esta coleta é um catálogo JSON separado, sem integração de
  banco ou UI nesta etapa.

## Decisões registradas

- **2026-12-25:** SISRE (Portal Ecosistemas) coletado nos cinco conselhos do
  SISEMA — 3.253 reuniões e 40.827 documentos referenciados, só metadados e
  links diretos (nenhum arquivo baixado). A API pública devolve `cpf`/`usuario`;
  projeção por lista branca e varredura mod-11 antes de gravar. Limite de
  30 req/min respeitado via `X-RateLimit`/`Retry-After` e pausa de 2 s;
  CA/IEF ficou em zero (lacuna da fonte, não do coletor).
- **2026-11-18:** FUNAI (`tis_poligonais_portarias`) e INCRA (CSV do SIPRA)
  coletados para o país inteiro, um coletor cada. FUNAI: 1 requisição nacional
  só com `propertyname` (sem `the_geom`), UA `finweejur/github artur colito`,
  `maxFeatures` obrigatório porque **sem ele o nginx devolve 403** (e
  `resultType=hits` também) — sem contagem declarada, a trava contra resposta
  truncada é comparar com o último arquivo publicado. TI que divide UF não é
  atribuída a estado nenhum (`ti_compartilhadas`), o que faz a soma por UF
  fechar com o total e o Pará bater com o medido à parte por `CQL_FILTER`.
  INCRA: a UF do projeto **não existe no arquivo** — sai do número da
  Superintendência Regional, não do prefixo do código (foi assim que a
  sondagem de 17/11 perdeu 702 projetos do Pará). `undadm_codigo` da FUNAI
  (11 dígitos internos) fica de fora para não disparar o varredor de CPF.

- **2026-09-30:** Capitanias hereditárias publicadas a partir do OpenHistoricalMap
  (CC0) — mapa colaborativo entra como ponto de partida, **conferido no modelo e
  na contagem** contra o mapa oficial do IBGE (Luís Teixeira, 1574). A camada
  nasce desligada e cada feição carrega `natureza: traçado histórico aproximado`.
- **2026-09-30:** Sesmarias do APM publicadas como **índice documental**, nunca
  como mapa: a fonte cataloga o LIVRO de registro, sem lugar. O que virou camada
  foi o fundo *Terras Públicas*, cujos títulos nomeiam o município (14 de 244).
- **2026-09-30:** Embargos do IBAMA (Pamgia, ArcGIS REST) consultados com
  `returnCountOnly=true`, UA honesta e pausa ≥ 2 s; `robots.txt` do host
  devolve 404 (sem declaração) → liberado por padrão. `nome_embargado` e
  `cpf_cnpj_embargado` nunca saem cru (AGENTS § 5.2). FEAM sem dado aberto
  bulk medido em `dados.mg.gov.br` — raspagem de portal Liferay só com
  decisão do dev.
- **2026-09-30:** ICMBio medido por dois métodos que bateram exatos (WFS
  INDE == contagem local do xlsx); INDE declara `Crawl-delay: 30` para
  `User-agent: *` → pausa ≥ 30 s naquele host. ANM não publica ato de
  suspensão em dado aberto; DOU automatizado exige chave de API da
  Imprensa Nacional (cadastro humano) — bloqueio registrado, não é dado
  inexistente. FUNAI: os 4 pontos de MG (TIs "Em Estudo") entram na
  ampliação da Fase B — mesma WFS, camada `tis_pontos`, sem fonte nova.
- **2026-09-25:** WFS do Monitor da Mineração (MapBiomas) consultado só com
  `version=1.1.0` — BBOX em ordem lat,lon, campo `geom`, filtro CQL por fase;
  `robots.txt` do host do GeoServer devolve 404 (sem declaração) → acesso
  liberado por padrão, com UA honesta e pausa ≥ 2 s. Cenas CBERS-4A via
  BDC/INPE com `robots.txt` que só veda `/hiddenarea/`. Termos da Esri
  (E204CW/E300): tile só para exibição humana; cómputo de treino e busca só
  com Sentinel-2, CBERS-4A e Amazônia-1 — nunca tiles Esri.
- **2026-09-17:** Implementado espelhamento perene de PDFs e atos oficiais no Cloudflare R2 com hash SHA-256 e checagem prévia fail-closed contra CPFs. Baixados e arquivados planos de governo de prefeitos eleitos de MG via API DivulgaCandContas do TSE.
- **2026-09-08:** Cobertura de telefonia móvel publicada em duas opções complementares (torres pontuais e manchas poligonais), priorizando Vales do Jequitinhonha/Mucuri e Bacia do Paraopeba antes do estado completo de Minas Gerais. Polígono estadual comprimido em gzip (`.geojson.gz`) para manter o asset bem abaixo do teto de 25 MiB da Cloudflare.



## Rádios

**Medido em 2026-10-03.** O diretório `/radio` publica estações de rádio com
transmissão direta. O dado mora em `apps/web/lib/radio/estacoes.ts` (versionado)
e a página é montada a partir dele. Recorte do dono: menos grande mídia
comercial, mais rádio pública federal, universitária, comunitária e do Sul
Global, com programação musical.

| Item | Registro |
|---|---|
| **Agregadores de partida** | `radio-browser.info` (API pública aberta) e `radio.garden` — sites de referência que conectam rádios do mundo |
| **Organização (regra do dono, 02/10/2026)** | Brasil aberto nas cinco regiões do país — nacionais e universitárias listadas por região, ordem padrão da tela; categorias: pública federal, universitária, comunitária e popular ("independente" deixou de ser rótulo) |
| **Abrangência** | **51 estações de 12 países** (medido 03/10/2026; eram 44/11 em 02/10); 21 universitárias brasileiras (UFVJM, UFOP, UFV, UFU, UFMG, UFES, UFG, UFAL, UFC, UFDPar, UFPB, UFPel, UFMS, UFSCar, UFCG, UFF, UFABC, UEL, UDESC, UFRJ, USP) |
| **Stream das universitárias** | próprio da emissora quando disponível (UFU, UFES, UFG, UFAL); nas demais, o relay do `radio.garden` (`/api/ara/content/listen/<id>/channel.mp3`), que exige `User-Agent` de navegador |
| **Fonte linkável** | o campo `site` de cada estação é a página oficial da emissora (AGENTS § 8.1) |
| **Verificação** | cada `stream` foi conferido por requisição HTTP direta (`curl -sL --range 0-2000`), respondendo áudio ou playlist; status 200 sozinho não basta (AGENTS § 6) |
| **Só HTTPS** | stream `http://` foi descartado: página HTTPS bloqueia áudio HTTP (conteúdo misto) |
| **Formatos** | `mp3`/`aac` tocam nativos; `hls` (`.m3u8`, as federais EBC/Câmara/Senado) exige `hls.js`, importado sob demanda |
| **Logo** | hotlink do ícone oficial, com monograma de reserva; a marca nunca é copiada para o repositório |
| **Bandeira do estado** | ao lado da do país no card brasileiro — PNG 40 px do Wikimedia Commons (`Special:FilePath`), 27 títulos conferidos pela API em 02/10/2026 |
| **Transcrição** | no navegador (Whisper local, `transformers.js`), em português forçado; exige CORS no stream — remedido em 29/10/2026 com `Origin` do portal: 46 das 52 estações liberam `Access-Control-Allow-Origin` (inclusive as universitárias via radio.garden); UFMG, USP, UFV, UFABC, FM La Tribu e Alhara não liberam. É transcrição de fala: música rende pouco |
| **Ampliação (03/10/2026)** | comunitárias da Venezuela (rede Fe y Alegría), rádio de joropo/llanera, comunitárias do Norte/Nordeste, reggae de São Luís (MA) e duas de Pernambuco: **Rádio Comunitária Aconchego** (Recife, livre/comunitária, `https://fm.radioaconchego.org`, conferida `audio/mpeg`) e **Rádio Clube de Pernambuco 99.1 FM** (Recife, música regional, conferida `audio/aacp`) |
| **Rádio Amnésia 89,5 (Olinda/PE)** | rádio livre do Ponto de Cultura Coco de Umbigada, ligada a Mãe Beth de Oxum; é FM terrestre e **não tem stream online verificável** (medido 03/10/2026: `radio-browser.info` não tem a estação; `radio.garden` lista 10 em Olinda e nenhuma é a Amnésia; a busca web não achou sinal). Por isso não entrou — nada de apontar para a "Rádio Amnésia" comercial de flashback, que é outra emissora |

Decisão de licença: o portal **aponta** para o stream e para o site oficial, não
redistribui o áudio nem hospeda a marca. A transcrição roda no aparelho do
leitor e é rotulada como gerada por máquina (AGENTS § 7).

## Origem

Este documento absorve os seguintes arquivos, com a classificação de destino:

- `FONTES-CNJ-JUMA.md` → ENTREGUE/absorvido (referência; DataJud e JUMA sem ingestão — decisões de licença pendentes)
- `FONTES-BIBLIOTECA-ATI.md` → ENTREGUE (coletor, dado, tela e testes no código)
- `FONTES-AUDITORIA-AJRI.md` → ENTREGUE (catálogo 467 + rota no código; espelho de PDF não feito, declarado)
- `FONTES-ROUANET-SALIC.md` → ENTREGUE (dados gravados; tela não feita, declarado)
- `FONTES-TERRITORIO-E-MINERACAO.md` → ENTREGUE/absorvido (referência e mapeamento)
- `FONTES-PRO-BRUMADINHO-E-FGV.md` → ENTREGUE (execução FGV 26 municípios + repasse 853 no código)
- `FONTES-FLUXO-FINANCEIRO.md` → ENTREGUE/absorvido (levantamento; correção do CNPJ de convênio pendente no código)
- `CLIMA-ADAPTABRASIL-E-INMET.md` → ENTREGUE/absorvido (coletor no código; migration 0074 não aplicada)
- `LEGISLACAO-FEDERAL-MMA-CNDH.md` → ENTREGUE (carga 8.940 + migration no código)
- `URN-LEXML-NORMAS-LEG-BR.md` → ENTREGUE (lib, testes e tela no código)
- `COMUNICABR-COLETA-MG.md` → ENTREGUE (arquivo 2,26 MB + telas no código)
- `LAI-PORTAIS.md` → ENTREGUE/absorvido (referência)
- `diario-oficial-sigpub-mapeamento.md` → ENTREGUE/absorvido (mapeamento D0; coleta bloqueada por LGPD)
- `REDE-PROTECAO-MG.md` → ENTREGUE/absorvido (referência)
- `MICROSSISTEMA-LACUNAS.md` → ENTREGUE/absorvido (pesquisa; lacuna normativa fechada pela carga federal)
- `RADAR-NOTICIAS-PARAOPEBA.md` → ENTREGUE (coletor, dado e tela no código)
- `PLANO-INGESTAO-PARAOPEBA.md` → ENTREGUE/parcial (INST_DATA em `atores.ts`, auxílio em `auxilio.ts` e acervo UFMG em `documentos.ts` existem; camada de contagem por município do Solr não localizada no código)
- `PLANO-ARQUIVO-DE-FONTES.md` → ENTREGUE/parcial (capturador com sha256/robots/CPF e tabela `arquivo_fontes` no código; upload R2 e selo na UI pendentes, declarados)