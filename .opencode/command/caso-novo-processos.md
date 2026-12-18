---
description: Montar o catálogo aberto de processos de um caso novo (Rio Doce, Mariana e outros), seguindo a skill catalogo-processos. Não publica nada.
---

Use a skill `catalogo-processos` para o caso abaixo. Antes de editar, leia
`scripts/processos/HANDOFF.md`, a Etapa 7 de `docs/planos/PLANO-CATALOGO-PROCESSOS.md`
e `docs/06-fontes/COLETA-ETICA.md`.

Regras que não se negociam:

- faça a Fase 0 (medir e cruzar todas as fontes públicas) antes de escrever código,
  e registre em `docs/06-fontes/FONTES-<CASO>.md`;
- não faça commit, push nem deploy sem pedido explícito do dono;
- não navegue em área logada de tribunal e não baixe item com "exibição suspensa";
- não escreva nome de pessoa física nem CPF em arquivo público ou na resposta;
- rode Python só com `$env:LOCALAPPDATA\Programs\Python\Python312\python.exe`, nunca
  o `python` do shell (venv do Hermes);
- ao terminar, resuma: fontes medidas, itens e suspensos por fonte, lacunas, e o que
  o dono precisa decidir.

Caso: $ARGUMENTS
