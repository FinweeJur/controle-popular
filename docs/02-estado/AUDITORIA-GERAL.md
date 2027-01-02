# Auditoria geral do portal

> **Tipo:** RELATÓRIO
> **Domínio:** operação (monitoramento do portal)
> **Última medição:** 2027-01-02
> **Leitura estimada:** curta (até 5 min)
> **Relacionados:** [AGENTS.md](/AGENTS.md), [ESTADO.md](ESTADO.md)
> **Palavras-chave:** auditoria, monitoramento, rotas, dados versionados, seo, componentes, portal

## Sumário

- [Rotas](#rotas)
- [Dados versionados](#dados-versionados)
- [SEO](#seo)
- [Componentes (title/description)](#componentes-titledescription)
- [Historico de resumos](#historico-de-resumos)

Fase 7 - Monitoramento. Rotina: scripts/monitoramento/verificar-geral.py.

<!-- ULTIMA RODADA -->

| 02/01/2027 13:42 BRT |

## Rotas
| Rota | Status | HTTP |
|---|---|---|
| / | OK | 200 |
| /cidades | OK | 200 |
| /ambiental | OK | 200 |
| /paraopeba | OK | 200 |
| /judiciario | OK | 200 |
| /congresso | OK | 200 |
| /editais | OK | 200 |
| /estudos-rurais | OK | 200 |
| /funcaosocialterra | OK | 200 |
| /busca | OK | 200 |
| /imprensa | OK | 200 |
| /noticias | OK | 200 |
| /documentacao | OK | 200 |
| /termos | OK | 200 |
| /status | OK | 200 |
| /eleicoes/2026/locais-votacao-alterados | OK | 200 |

## Dados versionados
| Dado | Status |
|---|---|
| data/acervo-baseline.json | OK |
| data/acervo-delta.json | OK |
| data/acervo-embeddings.json | OK |
| data/acordos-reparacao-mg.json | OK |
| data/ana-outorgas.json | OK |
| data/aneel-cfurh-pa.json | OK |
| data/anm-cfem.json | OK |
| data/apm-listas-populacao.json | OK |
| data/apm-sesmarias-indice.json | OK |
| data/apm-terras-publicas-indice.json | OK |
| data/assembleias-estaduais.json | OK |
| data/assistente-acervo.json | OK |
| data/avaliacao-rag-gabarito.json | OK |
| data/avaliacao-rag-resultado.json | OK |
| data/barragens-sigbm.json | OK |
| data/bases-clima-risco.json | OK |
| data/bases-portal.json | OK |
| data/biblioteca-desastres-unificada.json | OK |
| data/biblioteca-evidencias-cientificas.json | OK |
| data/biblioteca-teses-atingidos.json | OK |
| data/biblioteca-unificada.json | OK |
| data/cambio-dia.json | OK |
| data/canais-informacao-lai.json | OK |
| data/car-mg.json | OK |
| data/catalogo-bases-dados.json | OK |
| data/catalogo-frentes.json | OK |
| data/cavas-calibracao-manifesto.json | OK |
| data/cavas-estados-mg.json | OK |
| data/cavas-evidencias-mg.json | OK |
| data/cavas-serie-mineracao-mg.json | OK |
| data/cetesb-sp-licencas.json | OK |
| data/cidades-dados-completos.json | OK |
| data/cidades-estrategicas.json | OK |
| data/cnes-estabelecimentos-3106705.json | OK |
| data/cnes-mg.json | OK |
| data/cnj-inspecoes-defensoria.json | OK |
| data/comunicabr-31.json | OK |
| data/comunidades-tradicionais-mineracao-mg.json | OK |
| data/concursos-publicos.json | OK |
| data/congresso-ceap-mg.json | OK |
| data/congresso-ceap-nacional.json | OK |
| data/congresso-mg.json | OK |
| data/conselhos-direitos.json | OK |
| data/contratos-pncp-consolidado.json | OK |
| data/cvm-vale.json | OK |
| data/decisoes-cge-lai.json | OK |
| data/destinacoes-uniao-mg.json | OK |
| data/diario-atos-municipios.json | OK |
| data/dnit-rodovias.json | OK |
| data/documentos-espelho-r2.json | OK |
| data/documentos-rag-embeddings.json | OK |
| data/documentos-rag-fontes.json | OK |
| data/dou-mineracao.json | OK |
| data/dpu-comite-tematico.json | OK |
| data/ecossistema-ambiental-nacional.json | OK |
| data/edicoes.json | OK |
| data/editais-consolidado.json | OK |
| data/educacao-ibge-mg.json | OK |
| data/educacao-inep-mg.json | OK |
| data/educacao-periodicos.json | OK |
| data/ementas-completas.json | OK |
| data/empresas-documentos.json | OK |
| data/esg-update.json | OK |
| data/evidencias-cientificas-brumadinho.json | OK |
| data/evidencias-cientificas-rio-doce-costeiro.json | OK |
| data/expansao-fontes-mg.json | OK |
| data/expansao-mg.json | OK |
| data/fepam-rs-licencas.json | OK |
| data/fontes-27-estados.json | OK |
| data/funai-terras-indigenas.json | OK |
| data/iat-pr-licencas.json | OK |
| data/ibama-autos-infracao.json | OK |
| data/ibama-licencas.json | OK |
| data/ibama-mg.json | OK |
| data/ibram-df-licencas.json | OK |
| data/iema-es-licencas.json | OK |
| data/igam-outorgas.json | OK |
| data/ima-sc-licencas.json | OK |
| data/imasul-ms-licencas.json | OK |
| data/incra-assentamentos.json | OK |
| data/indicadores-regionais.json | OK |
| data/inea-rj-estudos.json | OK |
| data/inema-ba-licencas.json | OK |
| data/instituicoes-todas-esferas.json | OK |
| data/inteiro-teor.json | OK |
| data/inventario-subfrentes.json | OK |
| data/iphan-bens-tombados.json | OK |
| data/judiciario-contatos-stats.json | OK |
| data/judiciario-designacoes.json | OK |
| data/judiciario-instituicoes-detalhe.json | OK |
| data/judiciario-remuneracoes.json | OK |
| data/judiciario-unidades-contatos.json | OK |
| data/juma-acoes-climaticas.json | OK |
| data/jurisprudencia-buscador-resumo.json | OK |
| data/jurisprudencia-casos.json | OK |
| data/jurisprudencia-resumo.json | OK |
| data/link-correcoes.json | OK |
| data/mab-publicacoes.json | OK |
| data/matriz-tramitacao-27-assembleias.json | OK |
| data/mpf-grandes-casos.json | OK |
| data/mpmg-coerdoce.json | OK |
| data/mpmg-nucard.json | OK |
| data/mppa-pa-tacs.json | OK |
| data/municipios-ac.compact.json | OK |
| data/municipios-ac.json | OK |
| data/municipios-al.compact.json | OK |
| data/municipios-al.json | OK |
| data/municipios-am.compact.json | OK |
| data/municipios-am.json | OK |
| data/municipios-ap.compact.json | OK |
| data/municipios-ap.json | OK |
| data/municipios-ba.compact.json | OK |
| data/municipios-ba.json | OK |
| data/municipios-brasil.compact.json | OK |
| data/municipios-brasil.json | OK |
| data/municipios-ce.compact.json | OK |
| data/municipios-ce.json | OK |
| data/municipios-centroides.json | OK |
| data/municipios-df.compact.json | OK |
| data/municipios-df.json | OK |
| data/municipios-es.compact.json | OK |
| data/municipios-es.json | OK |
| data/municipios-go.compact.json | OK |
| data/municipios-go.json | OK |
| data/municipios-ma.compact.json | OK |
| data/municipios-ma.json | OK |
| data/municipios-mg.compact.json | OK |
| data/municipios-mg.json | OK |
| data/municipios-ms.compact.json | OK |
| data/municipios-ms.json | OK |
| data/municipios-mt.compact.json | OK |
| data/municipios-mt.json | OK |
| data/municipios-pa.compact.json | OK |
| data/municipios-pa.json | OK |
| data/municipios-pb.compact.json | OK |
| data/municipios-pb.json | OK |
| data/municipios-pe.compact.json | OK |
| data/municipios-pe.json | OK |
| data/municipios-pi.compact.json | OK |
| data/municipios-pi.json | OK |
| data/municipios-pr.compact.json | OK |
| data/municipios-pr.json | OK |
| data/municipios-rj.compact.json | OK |
| data/municipios-rj.json | OK |
| data/municipios-rn.compact.json | OK |
| data/municipios-rn.json | OK |
| data/municipios-ro.compact.json | OK |
| data/municipios-ro.json | OK |
| data/municipios-rr.compact.json | OK |
| data/municipios-rr.json | OK |
| data/municipios-rs.compact.json | OK |
| data/municipios-rs.json | OK |
| data/municipios-sc.compact.json | OK |
| data/municipios-sc.json | OK |
| data/municipios-se.compact.json | OK |
| data/municipios-se.json | OK |
| data/municipios-sp.compact.json | OK |
| data/municipios-sp.json | OK |
| data/municipios-to.compact.json | OK |
| data/municipios-to.json | OK |
| data/noticias-desastres.json | OK |
| data/noticias-paraopeba.json | OK |
| data/noticias-portal.json | OK |
| data/noticias-tribunais.json | OK |
| data/noticias-vale.json | OK |
| data/novidades.json | OK |
| data/orgaos-capacidade-ambiental.json | OK |
| data/patrimonio-tombado-iepha.json | OK |
| data/pedido-build.json | OK |
| data/periodicos-sumario.json | OK |
| data/pib-municipal-3103405.json | OK |
| data/pib-municipal-3106200.json | OK |
| data/pib-municipal-3106705.json | OK |
| data/pib-municipal-3121605.json | OK |
| data/pib-municipal-3134004.json | OK |
| data/pib-municipal-3205309.json | OK |
| data/pib-municipal-3550308.json | OK |
| data/pib-municipal-4106902.json | OK |
| data/pib-municipal-4314902.json | OK |
| data/pncp-manifesto-25-capitais.json | OK |
| data/polos-interior-ibge.json | OK |
| data/ppp-mg.json | OK |
| data/rag-normas.json | OK |
| data/rag-tjes.json | OK |
| data/relatorios-direitos-humanos.json | OK |
| data/rouanet-mg-incentivadores.json | OK |
| data/rouanet-mg-projetos.json | OK |
| data/sedam-ro-licencas.json | OK |
| data/sema-ma-licencas.json | OK |
| data/sema-mt-licencas.json | OK |
| data/semace-ce.json | OK |
| data/semad-go-licencas.json | OK |
| data/semar-pi-licencas.json | OK |
| data/semas-pa-empreendimentos.json | OK |
| data/semas-pa-estudos.json | OK |
| data/semas-pa-licencas.json | OK |
| data/series-economicas-bcb.json | OK |
| data/sgml-cotacoes.json | OK |
| data/sigma-lithium-scraped.json | OK |
| data/sigmine-nacional.json | OK |
| data/sinesp-vde-2026.json | OK |
| data/sisema-autos-infracao.json | OK |
| data/socios-vale.json | OK |
| data/tarifa-social-por-uf.json | OK |
| data/telefonia-municipios-mg.json | OK |
| data/textos-sociais.json | OK |
| data/top-100-paginas.json | OK |
| data/trechos-rotas.json | OK |
| data/vale-sigma-lithium.json | OK |
| data/vale3-cotacoes.json | OK |
| data/vales-jequitinhonha.json | OK |
| data/vales-mucuri.json | OK |
| data/vereadores-betim.json | OK |

## SEO
| Item SEO | Status | Detalhe |
|---|---|---|
| robots.txt | OK | declara Sitemap |
| sitemap.xml | OK | xml serve |

## Componentes (title/description)
| Componente | Rota | Status | Detalhe |
|---|---|---|---|
| title+description | / | OK | |
| title+description | /cidades | OK | |
| title+description | /ambiental | OK | |
| title+description | /paraopeba | OK | |
| title+description | /judiciario | OK | |
| title+description | /congresso | OK | |

Resumo: 16 rotas; 213 dados; SEO e componentes conferidos. Criticos: 0. Avisos: 0.

Regra: CRITICO bloqueia merge (rotas fora do ar, JSON corrompido, robots/sitemap quebrado, pagina sem title). AVISO nao bloqueia.

## Historico de resumos

- 02/01/2027 13:42 BRT - 0 criticos; 0 avisos.
- 01/01/2027 14:49 BRT - 0 criticos; 0 avisos.
- 31/12/2026 14:36 BRT - 0 criticos; 0 avisos.
- 29/12/2026 14:37 BRT - 0 criticos; 0 avisos.
- 28/12/2026 17:27 BRT - 0 criticos; 0 avisos.
- 27/12/2026 13:44 BRT - 0 criticos; 0 avisos.
- 26/12/2026 12:57 BRT - 0 criticos; 0 avisos.
- 25/12/2026 13:56 BRT - 0 criticos; 0 avisos.
- 24/12/2026 13:55 BRT - 0 criticos; 0 avisos.
- 23/12/2026 13:56 BRT - 0 criticos; 0 avisos.
- 22/12/2026 14:18 BRT - 0 criticos; 0 avisos.
- 20/12/2026 12:29 BRT - 0 criticos; 0 avisos.
- 19/12/2026 12:16 BRT - 0 criticos; 0 avisos.
- 18/12/2026 12:59 BRT - 0 criticos; 0 avisos.
- 17/12/2026 13:09 BRT - 0 criticos; 0 avisos.
- 09/12/2026 21:26 BRT - 0 criticos; 0 avisos.
- 08/12/2026 18:38 BRT - 0 criticos; 0 avisos.
- 07/12/2026 20:27 BRT - 0 criticos; 0 avisos.
- 05/12/2026 15:30 BRT - 0 criticos; 0 avisos.
- 04/12/2026 15:32 BRT - 0 criticos; 0 avisos.
- 03/12/2026 09:08 BRT - 0 criticos; 0 avisos.
- 02/12/2026 04:23 BRT - 0 criticos; 0 avisos.
- 27/11/2026 16:14 BRT - 0 criticos; 0 avisos.
- 26/11/2026 16:20 BRT - 0 criticos; 0 avisos.
- 25/11/2026 16:39 BRT - 0 criticos; 0 avisos.
- 24/11/2026 17:25 BRT - 0 criticos; 0 avisos.
- 23/11/2026 18:48 BRT - 0 criticos; 0 avisos.
- 22/11/2026 14:28 BRT - 0 criticos; 0 avisos.
- 21/11/2026 14:00 BRT - 0 criticos; 0 avisos.
- 20/11/2026 15:07 BRT - 0 criticos; 0 avisos.
- 19/11/2026 15:44 BRT - 0 criticos; 0 avisos.
- 18/11/2026 15:29 BRT - 0 criticos; 0 avisos.
- 17/11/2026 15:52 BRT - 0 criticos; 0 avisos.
- 16/11/2026 16:56 BRT - 0 criticos; 0 avisos.
- 15/11/2026 13:41 BRT - 0 criticos; 0 avisos.
- 14/11/2026 13:13 BRT - 0 criticos; 0 avisos.
- 13/11/2026 14:25 BRT - 0 criticos; 0 avisos.
- 11/11/2026 14:33 BRT - 0 criticos; 0 avisos.
- 10/11/2026 14:22 BRT - 0 criticos; 0 avisos.
- 09/11/2026 17:16 BRT - 0 criticos; 0 avisos.
- 08/11/2026 13:26 BRT - 0 criticos; 0 avisos.
- 07/11/2026 12:58 BRT - 0 criticos; 0 avisos.
- 06/11/2026 14:00 BRT - 0 criticos; 0 avisos.
- 05/11/2026 14:44 BRT - 0 criticos; 0 avisos.
- 04/11/2026 14:38 BRT - 0 criticos; 0 avisos.
- 03/11/2026 14:26 BRT - 0 criticos; 0 avisos.
- 02/11/2026 16:53 BRT - 0 criticos; 0 avisos.
- 01/11/2026 13:30 BRT - 0 criticos; 0 avisos.
- 31/10/2026 12:32 BRT - 0 criticos; 0 avisos.
- 30/10/2026 13:22 BRT - 0 criticos; 0 avisos.
- 29/10/2026 13:30 BRT - 0 criticos; 0 avisos.
- 28/10/2026 13:21 BRT - 0 criticos; 0 avisos.
- 27/10/2026 12:36 BRT - 0 criticos; 0 avisos.
- 26/10/2026 13:22 BRT - 0 criticos; 0 avisos.
- 25/10/2026 11:00 BRT - 0 criticos; 0 avisos.
- 24/10/2026 10:43 BRT - 0 criticos; 0 avisos.
- 23/10/2026 11:32 BRT - 0 criticos; 0 avisos.
- 22/10/2026 11:44 BRT - 0 criticos; 0 avisos.
- 21/10/2026 11:45 BRT - 0 criticos; 0 avisos.
- 20/10/2026 11:33 BRT - 0 criticos; 0 avisos.
- 19/10/2026 13:25 BRT - 0 criticos; 0 avisos.
