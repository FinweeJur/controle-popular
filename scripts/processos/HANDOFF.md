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
| 0 Medir | ⚠️ parcial — volume dos PDFs sai da 1ª rodada `--simular` com HEAD; DataJud: **chave pública do CNJ mudou** (401 com a de `lib/judiciario/datajud.ts`; a atual está em datajud-wiki.cnj.jus.br/api-publica/acesso) | — |
| 1 Coletor + testes | ✅ 24 testes verdes | `scripts/processos/` |
| 2 Páginas públicas | ⏳ | `app/paraopeba/processos`, `app/riodoce/processos` |
| 3 Captura assistida | ⏳ | extensão + `receber_entrada.py` |
| 4 Ciclo agendado home-pc | ⏳ | `rodar_ciclo.py` + schtasks |
| 5 Vaire | ⏳ | `X:\DevCoder\Vaire`, branch próprio |
| 6 Foz Juris | ⏳ | `X:\DevCoder\foz-juris` (conferir qual das 3 cópias está em dia) |
| 7 Receita casos novos | ⏳ | doc |
| 8 Wiki | ⏳ | vault Obsidian |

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
Etapa 2: `lib/processos/catalogo.ts` (+ teste), `app/components/processos/TabelaProcessos.tsx`, `app/paraopeba/processos/page.tsx`, preencher `app/riodoce/processos/page.tsx`; atualizar a chave do DataJud em `lib/judiciario/datajud.ts`; registros de subrota (busca, SEO, sitemap, Seu Nonô).
