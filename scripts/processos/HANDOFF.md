# HANDOFF — Catálogo aberto de processos (Brumadinho, Rio Doce e outros)

> Plano aprovado em 17/12/2026: [`docs/planos/PLANO-CATALOGO-PROCESSOS.md`](../../docs/planos/PLANO-CATALOGO-PROCESSOS.md).
> Worktree: `X:\DevCoder\controle-popular\.claude\worktrees\catalogo-processos`, branch `catalogo-processos`,
> criado de `origin/main` (9c874757). **Sem push** até o dono pedir. Um commit por etapa.

## Decisões do dono (não reabrir sem motivo novo)
1. Portais com login: **captura assistida** (humano loga e navega; a extensão só salva o que está aberto). Robô nunca entra em área logada.
2. Público = **catálogo com link** (metadado + link oficial). PDFs só no acervo privado do home-pc. **Item suspenso pela fonte nunca é baixado.**
3. Casa = **Controle Popular**; Vaire e Foz Juris leem o mesmo catálogo.
4. **Sem LLM no cron** (Python determinístico; LLM só em lote manual com Ollama/jcode).

## Estado por etapa
| Etapa | Estado | Onde |
|---|---|---|
| 0 Medir | ✅ 1ª rodada real: 47 processos, 5 suspensos, 42 com PDFs, **229 PDFs, 1,18 GB** (só os não suspensos); 273 requisições. DataJud: chave antiga dava 401, **trocada** pela atual do CNJ | — |
| 1 Coletor + testes | ✅ commit 4b580395 | `scripts/processos/` |
| 2 Páginas públicas | ✅ commit desta etapa. `tsc` ok (precisa `NODE_OPTIONS=--max-old-space-size=12288`), eslint ok, 37 testes de lib, preview 390 px sem transbordo. Timeout da rota DataJud 10→45 s (o CNJ leva 8–39 s) | `app/paraopeba/processos`, `app/riodoce/processos`, `lib/processos/catalogo.ts` |
| 3 Captura assistida | ✅ commit 658592df (extensão não testada num navegador real ainda) | `scripts/processos/extensao-acervo/`, `receber_entrada.py` |
| 4 Ciclo agendado home-pc | ✅ código + guia (commit 658592df); **falta instalar no home-pc** (ver `AGENDAMENTO-HOME-PC.md`) | `rodar_ciclo.py` |
| 5 Vaire | ✅ branch `catalogo-processos` (commit 5fce43f) em `X:\DevCoder\Vaire`, 168 testes. Base = `master` LOCAL (10 commits sem push, que trazem `POLITICA_FONTE`). `ativo: false`; `processos_vinculados` vazio na ADPF 1314 — dono escolhe | `X:\DevCoder\Vaire\.claude\worktrees\catalogo-processos` |
| 6 Foz Juris | ✅ branch `catalogo-processos` (commit 8d0a1ed), 10 testes; migração 0008 `origem_catalogo`; não rodado contra banco real | `X:\DevCoder\foz-juris\.claude\worktrees\catalogo-processos` |
| 7 Receita casos novos | ⏳ | `docs/planos/PLANO-CATALOGO-PROCESSOS.md` §Etapa 7 já tem o passo a passo |
| 8 Wiki | ✅ commit b838c85 no vault (subguia + Brumadinho Acervo substituído) | vault Obsidian |

## Segunda fonte: Plataforma Brumadinho UFMG (17/12/2026, a pedido do dono)
- A UFMG publica os processos em DOIS sites com listas diferentes: Drupal `integra-dos-processos` (47) e Plataforma `/proceedings` (41). União = **55**; 8 só na Plataforma (Chamadas 06, 12, 16, 20, 23, 43, 54, 55), 14 de cumprimento só no Drupal.
- Adaptador `fontes/ufmg_plataforma.py`: lista em `GET /api/docs/process` (JSON), contagem de documentos por processo pela faceta `process_number` do Solr com `rows=0` (nenhum documento/resumo/autor vem), HEAD do PDF completo `/api/static/proceedings/full/<cnj>.pdf` **só** para os processos que o Drupal não tem (evita baixar os mesmos autos duas vezes).
- Mescla (`coletar_processos.mesclar`): primeira fonte manda no rótulo/grupo/página; arquivos somam; **suspenso em qualquer fonte vence** — os 5 principais seguem sem arquivo e sem contagem, embora a Plataforma exponha ~6,3 mil documentos deles.
- Chamada 55 (`5291022-58.2023.8.13.0024`): PDF completo dá 404 na Plataforma → entra sem arquivo.
- `robots.txt` da Plataforma devolve o HTML da SPA: lido como "sem regras", decisão escrita no cabeçalho do adaptador.
- Idempotência provada antes da fonte nova: 2ª rodada `--simular` = **0 eventos** nos dois casos.

## Pendências para o dono
- Push dos branches (`catalogo-processos` nos 3 repos) e merge; publicação segue o fluxo de sempre.
- Vaire: subir antes os 10 commits locais do `master`; escolher os números de `processos_vinculados` da ADPF 1314.
- Foz Juris: Termo de Uso do DataJud é não comercial e o Foz Juris é pago (vale já para o `sincronizar_datajud`); decidir se processos do catálogo saem das listas internas de staff.
- Índice de busca (`npm run indice:busca`) **não** foi regerado aqui: sem `DATABASE_URL` ele grava índice vazio. Regerar no build do home-pc.

## Como rodar
```powershell
$py='C:\Users\teste\AppData\Local\Programs\Python\Python312\python.exe'   # NUNCA o `python` do shell (venv do Hermes)
& $py -I -m pytest scripts/processos/tests -q -p no:cacheprovider
& $py scripts/processos/coletar_processos.py --caso brumadinho --simular            # ~9 min (HEAD de ~260 PDFs a 2 s)
& $py scripts/processos/coletar_processos.py --caso brumadinho --simular --sem-tamanho   # rápido, só parser
```

## Fatos medidos em 17/12/2026
- UFMG `integra-dos-processos`: 47 processos (5 principais **suspensos**, 28 anexos, 14 cumprimento); 42 com subpágina; HTTPS responde; robots permite `/processos/` e `/sites/default/files/`.
- Um rótulo traz nome de pessoa física (execução individual, `5091044-71.2021.8.13.0024`): omitido por heurística **e** por `omitir_nome` em `casos.json`. Fixture com nome trocado por "FULANA DE TAL DA SILVA".
- `etl/betim/dados/pericia-ufmg.json` já lista 262 PDFs da seção "processo" (coletor `etl/betim/etl/apis/pericia_ufmg.py`), sem estrutura por processo; nenhum dos 5 suspensos está nele.

## Próximo passo exato
Testar a extensão carregando-a sem empacotar no Edge com um PDF público da UFMG; depois instalar o ciclo no home-pc pelo `AGENDAMENTO-HOME-PC.md`.
