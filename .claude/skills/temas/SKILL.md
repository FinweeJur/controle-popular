---
name: temas
description: Estado, receita e armadilhas dos temas visuais do Controle Popular. Use quando o dono pedir "/temas", "adicionar tema", "novo tema", "mudar o tema", "corrigir tema", "seletor de temas", "tema do globo", "paleta do portal" ou quando chegar pacote de identidade visual para integrar ao portal e ao design system público.
---

# Temas — Controle Popular

Tudo o que o portal já tem de tema visual, onde cada peça mora e a receita
para acrescentar ou mexer sem quebrar contraste, seletor, globo nem o repo
público de design. Medido em **18/12/2026** (tema Manguebeat).

Regras duras de commit, worktree, dado pessoal e deploy continuam no
[AGENTS.md](/AGENTS.md); aqui é só o domínio de temas.

## 1. O que já existe no portal (9 temas)

| id (`data-theme`) | Nome no seletor | Emoji | Swatch 1 (`cor`) | Swatch 2 (`cor2`) | Descrição | Tipo |
|---|---|---|---|---|---|---|
| `pequi` | Pequi | 🌰 | `#f2701d` (`--cp-primary`) | `#0d0b08` (`--cp-bg`) | Laranja & preto | escuro (padrão) |
| `cerrado` | Cerrado | 🌾 | `#c97b5a` (`--cp-primary`) | `#ffc300` (`--cp-secondary`) | Terracota & ipê | escuro |
| `mata-atlantica` | Mata Atlântica | 🌿 | `#3a6b35` (`--cp-primary`) | `#ffd700` (`--cp-accent`) | Verde-serra & dourado | escuro |
| `caatinga` | Caatinga | 🌵 | `#d97724` (`--cp-primary`) | `#eab308` (`--cp-secondary`) | Âmbar & sol do sertão | escuro |
| `pantanal` | Pantanal | 💧 | `#0284c7` (`--cp-primary`) | `#f59e0b` (`--cp-secondary`) | Azul-águas & tuiuiú | escuro |
| `manguebeat` | Manguebeat | 🦀 | `#ee5b3b` (`--cp-primary`) | `#3bc9a7` (`--cp-accent`) | Vermelho-caranguejo & maré | escuro (novo 18/12/2026) |
| `light` | Claro | ☀️ | `#12467b` (`--cp-primary`) | `#f7f8fa` (`--cp-bg`) | Azul & branco | claro |
| `dark` | Escuro | 🌙 | `#4a90d9` (`--cp-primary`) | `#0b1220` (`--cp-bg`) | Azul-noite & grafite | escuro |
| `high-contrast` | Alto contraste | ◐ | `#000000` | `#ffffff` | Preto & branco puro | claro AAA (7:1) |

> ⚠️ `apps/web/lib/temas/temas.ts` **não é** tema visual: é o catálogo de
> assuntos que o leitor "segue" (cidades, congresso…). Não mexa nele para
> adicionar cor.

## 2. Onde cada tema mora (checklist completo)

### Portal (`apps/web`)

| Arquivo | O que fazer |
|---|---|
| `app/globals.css` | Bloco `[data-theme="<id>"]` com todos os tokens `--cp-*` (nunca inventar token). Tema escuro entra também no grupo `[data-theme="dark"], [data-theme="pequi"], … { --cp-serie-1..4 }`, senão herda a série clara do `:root`. Tema escuro entra na lista de `body::after` (grão de papel). Variante `[data-theme="<id>"][data-cvd="on"]` é obrigatória (o bloco global `[data-cvd="on"]` troca accent/alert). |
| `app/[municipio]/components/ThemeSwitcher.tsx` | `THEMES`: `value`, `label`, `emoji`, `cor`, `cor2`, `desc`. Ordem dos biomas fica antes de Claro/Escuro/Alto contraste. |
| `app/components/ConviteTema.tsx` | `TEMAS_EXTRAS` (lista do convite de tema). |
| `app/layout.tsx` | `ThemeProvider themes={[...]}` precisa listar o id, senão o next-themes descarta a escolha. |
| `app/components/SeuNono.tsx` | `comandosAcessibilidade`: comando de voz/texto ("tema <id>", sinônimos), `label`, `setTheme`, emoji. |
| `lib/tema/temas.test.ts` | `TOKENS`: par de tokens que os dois swatches do seletor devem reproduzir. O teste cobra igualdade literal com o CSS. |
| `lib/judiciario/instituicoes-estados.test.ts` | Conta os temas (`expect(valores.length).toBe(9)`) e lista cada id. |
| `lib/cursores.test.ts` | Lê sozinho os blocos `[data-theme]` do `globals.css` e mede contraste do cursor contra `--cp-bg`/`--cp-surface` de cada tema. Só cuidado com o comentário "nove temas". |

### Globo Terras 3D / vista 2D (`apps/web/public/terras/globo`)

Tem paleta própria derivada do tema, e o teste **audita contraste de verdade**
(sem palpite).

| Arquivo | O que fazer |
|---|---|
| `css/tokens/colors.css` | Bloco `[data-theme="<id>"]` com os ~26 tokens do globo (`--scene-void`, `--globe-glow`, `--color-void/base/surface-1/surface-2`, `--color-hairline*`, `--glass-*`, `--scrim-imagery`, `--text-1/2/3`, `--text-on-accent`, `--accent*`, `--caution*`, `--danger*`, `--focus-ring`). Bloco `[data-theme="<id>"][data-cvd="on"]` com acento/alerta seguros. Atualizar o comentário do topo (nº de temas e lista). |
| `js/ui/tema.js` | `TEMAS_GLOBO` (id, label, rotulo, emoji, cor, desc) e comentários "9 temas". |
| `index.html` e `detalhe.html` | Mapa anti-flash `var V = { pequi: 1, …, <id>: 1 }`. |
| `js/ui/tema.test.mjs` | Lista `esperados` dos ids; títulos "9 temas"/"8 temas padrão". |
| `css/hud.css`, `js/main.js`, `js/ui/statusbar.js` | Comentários que citam "8 temas". |

Pisos cobrados por `tema.test.mjs` em **todos** os temas, normal e CVD:

- `--text-1`, `--text-2`, `--text-3`, `--accent-text`, `--caution`, `--danger`
  ≥ 4,5:1 contra `--color-base`, `--color-surface-1` e `--color-surface-2`
  (≥ 7:1 no `high-contrast`);
- `--text-on-accent` sobre `--accent` ≥ 4,5:1;
- `--color-surface-2` sobre `--caution` (selo) ≥ 4,5:1;
- `--focus-ring` sobre `--color-base` e `--color-surface-1` ≥ 3:1;
- os seis textos acima, em `--glass-fill`, `--glass-fill-strong` e
  `--scrim-imagery`, compostos sobre os 6 chãos reais do mapa: espaço
  `#04060a`, oceano `#386890`, OSM `#f2efe9`, floresta `#4a7a3a`, asfalto
  `#6b6b6b`, areia `#cbb187` ≥ 4,5:1.

O pior caso costuma ser **vidro 0.88 sobre OSM claro (#f2efe9)**: calibre
`--text-3` e `--danger` contra ele. Use alfa 0,88/0,94 como os demais temas.
Antes de editar, rode um script local com a fórmula de luminância relativa
WCAG para achar os valores; depois o teste confirma.

### Design system público (`X:\DevCoder\controle-popular-design`)

Regra do `DESIGN-SYSTEM.md`: mudou tema no portal? **Atualize o repo público
na mesma tarefa** (são a mesma promessa).

| Arquivo | O que fazer |
|---|---|
| `temas/temas.css` | Bloco do tema (sem `--cp-serie-*`, o arquivo não tem essa família) e variante `[data-cvd="on"]`. **O arquivo é LF**: ferramenta que grave CRLF transforma o diff inteiro (~976 linhas). Conferir `git diff --stat` depois (o esperado é ~54 linhas). |
| `temas/temas.json` | Entrada com `id`, `nome`, `emoji`, `cor`, `cor2`, `descricao`. **Este é CRLF** no repo (não converter para LF: o diff vira 140 linhas). |
| `exemplos/index.html` | Lista `TEMAS` (espelhada do JSON), texto do prompt do agente, comentário "tokens dos 9 temas" e cache-busting `?v=` do `temas.css` (bump da data). |
| `README.md` | Contagem e lista dos temas na tabela "O que tem aqui". |
| `docs/TEMAS.md` | "Nove temas", linha na tabela (com contraste medido), lista de "Conteúdo de bioma". |
| `docs/PROMPT-AGENTE.md` | Lista de temas no bloco de prompt. |

### Docs do portal

- `docs/04-arquitetura/DESIGN-SYSTEM.md` cita "os 9 temas" no repositório
  público. Se mexer em `docs/`, rode `python scripts/validar-documentacao.py`.

## 3. Regras que não se negociam

1. **O nome é o que o dono fala.** Em 18/12/2026 o dono pediu "tema
   manguebeat" e corrigiu: "não mangue". Id, label, seletor, globo e
   `temas.json` usam `manguebeat` — não encurtar nem traduzir por conta.
   Na dúvida sobre nome/id, perguntar antes de espalhar.
2. **Contraste é medido, não estimado.** Texto ≥ 4,5:1 (≥ 7 no alto
   contraste), foco ≥ 3:1, rampa ordinal testada em CVD. Número sem medição
   não entra em comentário nem em doc.
3. **Só tokens `--cp-*`** nos componentes; HEX só dentro do bloco do tema.
   Não inventar variável nova.
4. **Tema escuro**: `[data-theme]:not([data-theme="light"])` já dá
   `color-scheme: dark`. Precisa entrar em três listas do `globals.css`:
   grupo `--cp-serie-*`, `body::after` e bloco CVD próprio.
5. **CVD**: o `[data-cvd="on"]` global troca acento/alerta; cada tema
   sobrescreve com o par medido no seu tema.
6. **Ícones e artes — o que o dono rejeitou:** não usar os SVG de linha do
   pacote Mangue (caranguejo, urubu, peixe, parabólica, maré, logo-marca).
   O seletor usa emoji nativo + dois swatches, como os outros temas. Se for
   usar arte nova, seguir o estilo das **aquarelas** já existentes
   (`apps/web/public/images/eixos/*.jpg`), geradas pelo Qwen no PC do dono —
   não desenhar ícone vetorial de traço.
7. **Sync com o repo público** é parte da entrega, não extra.
8. Deploy continua sendo só com ordem do dono (push não publica).

## 4. Receita para adicionar tema (ordem de execução)

1. Ler o pacote/tema recebido. Confirmar com o dono o **nome/id** e o
   **que aproveitar** (ex.: paleta sim, ícones não).
2. Criar worktree próprio a partir de `origin/main`
   (`.claude/worktrees/<nome> -b <nome>`), fazer as junções de
   `node_modules` e reservar porta livre em `.claude/launch.json`
   (validar `node -e` de portas duplicadas).
3. Medir a paleta com a fórmula WCAG (contraste e CVD) e derivar a paleta do
   globo. Fixar os valores.
4. Editar o portal na ordem: `globals.css` → `ThemeSwitcher.tsx` →
   `ConviteTema.tsx` → `layout.tsx` → `SeuNono.tsx` → testes
   (`temas.test.ts`, `instituicoes-estados.test.ts`).
5. Editar o globo: `colors.css` → `tema.js` → `index.html`/`detalhe.html` →
   `tema.test.mjs` → comentários.
6. Editar o design system público e docs.
7. Rodar as verificações (abaixo). Corrigir e reexecutar até verde.
8. Commit por pathspec explícito, mensagem em arquivo (sem acento), trailer
   modelo + plataforma; `git fetch && git rebase origin/main`;
   `git push origin HEAD:main`. No repo público, commit e push próprios.

## 5. Verificação (medida em 18/12/2026)

```powershell
# Portal: testes rápidos do domínio
cd apps/web
npx vitest run lib/tema lib/cursores.test.ts lib/judiciario/instituicoes-estados.test.ts

# Globo (201 testes, inclui auditoria de contraste de todos os temas)
node scripts/testar-globo.mjs          # ou: npm run test:globo

# Tipos — sem o heap maior o tsc desta máquina estoura memória
$env:NODE_OPTIONS="--max-old-space-size=4096"; npx tsc --noEmit

# ESLint v9 lê a config de apps/web: rodar de dentro de apps/web
npx eslint "app/[municipio]/components/ThemeSwitcher.tsx" ... # só o diff

# Suíte completa antes do push (demora ~4 min)
npm test

# Docs (se mexeu em docs/)
python scripts/validar-documentacao.py      # da raiz do repo
```

Smoke útil no design system público: `node -e "const t=require('./temas/temas.json'); console.log(t.length, t.map(x=>x.id))"`
e `git diff --stat` (temas.css não pode aparecer com centenas de linhas).

## 6. Armadilhas aprendidas (18/12/2026)

- **Nome**: o pacote veio como `mangue.css`/`[data-theme="mangue"]`, mas o
  dono corrigiu para **Manguebeat** (`manguebeat`). Renomear id, label e
  seletores em todos os arquivos — inclusive `colors.css`, `tema.js`,
  `index.html`/`detalhe.html`, `temas.json` e `temas.test.mjs`.
- **Ícones do pacote rejeitados** pelo dono ("não gostei dos ícones feitos
  mas gostei do restante"). Não levar SVG/logo para o portal; tema tem
  emoji 🦀 e swatches.
- **Line endings do repo público**: `temas/temas.css` é LF (CRLF vira diff
  de 976 linhas); `temas/temas.json` é CRLF (LF vira diff de ~140 linhas).
  Conferir `git diff --stat` depois de editar os dois.
- **`npm test` sob carga**: `lib/assistente/embeddings/degradacao.test.ts`
  tem limite de 3 s de relógio e pode falhar quando a máquina está ocupada
  (medido 4,96 s). Reexecutar o arquivo isolado para confirmar que é flake,
  não regressão do tema.
- **`npx tsc --noEmit`** estoura heap (`JavaScript heap out of memory`) sem
  `NODE_OPTIONS="--max-old-space-size=4096"`.
- **ESLint**: `npx eslint` na raiz do repo falha ("couldn't find
  eslint.config"); rodar de `apps/web`.
- **Globo**: `--text-3` e `--danger` precisam passar no pior caso
  (vidro 0.88 + OSM claro); `--globe-glow` não é auditado, pode usar o
  acento/primária do tema.
- **`data-theme` vira atributo de `<html>`** e o next-themes só aceita o que
  estiver em `themes={[...]}`; esquecer o `layout.tsx` faz o tema existir no
  CSS e nunca ser selecionável de fato.
- **Commit**: nunca `-m`; arquivo de mensagem, sem acento, pathspec
  explícito (`git commit --only <caminho> -F <arquivo>`), `--force` nunca.
