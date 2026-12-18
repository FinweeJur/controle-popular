---
description: Conferir o catálogo aberto de processos (simulação + diff), sem publicar nada.
model: ollama/qwen2.5:7b-instruct-q4_K_M
---

Rode, a partir da raiz do repo, com o Python do sistema (nunca o `python` do
venv do hermes-agent):

```
C:\Users\teste\AppData\Local\Programs\Python\Python312\python.exe -u scripts/processos/coletar_processos.py --todos --simular
```

Depois mostre `git diff --stat -- apps/web/data/processos` e resuma em
português: quantos processos por caso, quantos suspensos e quais eventos
(novo, alterado, removido, suspenso, reexibido) a simulação apontou.

Regras que não se negociam (ver `docs/06-fontes/COLETA-ETICA.md`):

- não rode sem `--simular`; o ciclo real é a tarefa `ColetaProcessos-Semanal`
  do home-pc (`scripts/processos/rodar_ciclo.py`);
- não faça commit, push nem deploy;
- não abra nem navegue portal de tribunal com login, e não baixe item com
  "exibição suspensa";
- não escreva nome de pessoa física nem CPF na resposta;
- evento `reexibido` pede revisão humana: avise, não libere.
