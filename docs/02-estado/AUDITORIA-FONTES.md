# AUDITORIA-FONTES — conferencia diaria dos links oficiais (TSE/TRE)

> **Tipo:** ESTADO
> **Domínio:** eleicoes-2026
> **Última medição:** 2026-10-19
> **Leitura estimada:** curta (1-5 min)
> **Relacionados:** [ESTADO.md](ESTADO.md), [FONTES.md](../06-fontes/FONTES.md), [PLANO-MONITORAMENTO-FONTES-19-10.yml](../planos/PLANO-MONITORAMENTO-FONTES-19-10.yml), [page.tsx](/apps/web/app/eleicoes/2026/locais-votacao-alterados/page.tsx)
> **Palavras-chave:** fontes, links, tse, tre, auditoria, monitoramento, 403, robots, ci

## Sumário

- [Propósito](#propósito)
- [Última conferência](#última-conferência)
- [Histórico de resumos](#histórico-de-resumos)

## Propósito

Registro objetivo da rotina `scripts/etl/eleicoes/verificar-fontes.py`.
Criterio: OK = 2xx/3xx; AVISO = 403/405/429/503 em host que bloqueia robot
(o portal so aponta o link); CRITICO = qualquer outro erro e bloqueia merge.

## Última conferência

19/10/2026 12:36 BRT — Total: 30 links. Criticos: 0. Avisos (403 robot esperado): 29.

| Link | Status | HTTP |
|---|---|---|
| tse-sig-eleicao | AVISO | 403 |
| tse-dados-abertos | OK | 200 |
| tse-eleicoes-2026 | AVISO | 403 |
| tre-* (27 UFs) | AVISO | 403 |

## Histórico de resumos

- 19/10/2026 12:36 BRT — 30 links, 0 criticos, 29 avisos. Primeira rodada apos correcao do dominio dos TREs (tre-<uf>.jus.br, o padrao tre-<uf>.tse.jus.br nao resolve DNS).
- 19/10/2026 12:42 BRT - 30 links; 0 criticos; 29 avisos.
- 20/10/2026 11:03 BRT - 30 links; 0 criticos; 29 avisos.
- 21/10/2026 11:18 BRT - 30 links; 0 criticos; 29 avisos.
- 22/10/2026 11:17 BRT - 30 links; 0 criticos; 29 avisos.
- 23/10/2026 11:01 BRT - 30 links; 0 criticos; 29 avisos.
- 24/10/2026 10:03 BRT - 30 links; 0 criticos; 29 avisos.
- 25/10/2026 10:31 BRT - 30 links; 0 criticos; 29 avisos.
- 26/10/2026 12:45 BRT - 30 links; 0 criticos; 29 avisos.
- 27/10/2026 12:05 BRT - 30 links; 0 criticos; 29 avisos.
- 28/10/2026 12:40 BRT - 30 links; 0 criticos; 29 avisos.
- 29/10/2026 12:48 BRT - 30 links; 0 criticos; 29 avisos.
- 30/10/2026 12:29 BRT - 30 links; 0 criticos; 29 avisos.
- 31/10/2026 11:57 BRT - 30 links; 0 criticos; 29 avisos.
- 01/11/2026 12:41 BRT - 30 links; 0 criticos; 29 avisos.
- 02/11/2026 16:03 BRT - 30 links; 0 criticos; 29 avisos.
- 03/11/2026 13:47 BRT - 30 links; 0 criticos; 29 avisos.
- 04/11/2026 13:46 BRT - 30 links; 0 criticos; 29 avisos.
- 05/11/2026 14:02 BRT - 30 links; 0 criticos; 29 avisos.
- 06/11/2026 13:33 BRT - 30 links; 0 criticos; 29 avisos.
- 07/11/2026 12:21 BRT - 30 links; 0 criticos; 29 avisos.
- 08/11/2026 12:43 BRT - 30 links; 0 criticos; 29 avisos.
- 09/11/2026 16:26 BRT - 30 links; 0 criticos; 29 avisos.
- 10/11/2026 13:44 BRT - 30 links; 0 criticos; 29 avisos.
- 11/11/2026 13:50 BRT - 30 links; 0 criticos; 29 avisos.
- 12/11/2026 14:18 BRT - 30 links; 0 criticos; 29 avisos.
- 13/11/2026 13:54 BRT - 30 links; 0 criticos; 29 avisos.
- 14/11/2026 12:29 BRT - 30 links; 0 criticos; 29 avisos.
- 15/11/2026 13:01 BRT - 30 links; 0 criticos; 29 avisos.
- 16/11/2026 16:11 BRT - 30 links; 0 criticos; 29 avisos.
- 17/11/2026 15:04 BRT - 30 links; 0 criticos; 29 avisos.
- 18/11/2026 14:44 BRT - 30 links; 0 criticos; 29 avisos.
- 19/11/2026 14:55 BRT - 30 links; 0 criticos; 29 avisos.
- 20/11/2026 14:28 BRT - 30 links; 0 criticos; 29 avisos.
- 21/11/2026 13:33 BRT - 30 links; 0 criticos; 29 avisos.
- 22/11/2026 13:50 BRT - 30 links; 0 criticos; 29 avisos.
- 24/11/2026 16:52 BRT - 30 links; 0 criticos; 29 avisos.
- 25/11/2026 15:56 BRT - 30 links; 0 criticos; 29 avisos.
- 26/11/2026 15:47 BRT - 30 links; 0 criticos; 29 avisos.
- 27/11/2026 15:39 BRT - 30 links; 0 criticos; 29 avisos.
- 28/11/2026 14:18 BRT - 30 links; 0 criticos; 29 avisos.
- 29/11/2026 14:23 BRT - 30 links; 0 criticos; 29 avisos.
- 30/11/2026 18:54 BRT - 30 links; 0 criticos; 29 avisos.
- 02/12/2026 03:28 BRT - 30 links; 0 criticos; 29 avisos.
- 03/12/2026 07:55 BRT - 30 links; 0 criticos; 29 avisos.
- 04/12/2026 14:40 BRT - 30 links; 0 criticos; 29 avisos.
- 05/12/2026 14:42 BRT - 30 links; 0 criticos; 29 avisos.
- 06/12/2026 14:37 BRT - 30 links; 0 criticos; 29 avisos.
- 07/12/2026 19:25 BRT - 30 links; 0 criticos; 29 avisos.
- 08/12/2026 18:05 BRT - 30 links; 0 criticos; 29 avisos.
- 09/12/2026 20:50 BRT - 30 links; 0 criticos; 29 avisos.
- 10/12/2026 23:16 BRT - 30 links; 0 criticos; 29 avisos.
- 11/12/2026 23:04 BRT - 30 links; 0 criticos; 29 avisos.
- 12/12/2026 21:50 BRT - 30 links; 0 criticos; 29 avisos.
- 13/12/2026 21:27 BRT - 30 links; 0 criticos; 29 avisos.
- 15/12/2026 03:00 BRT - 30 links; 0 criticos; 29 avisos.
- 16/12/2026 01:03 BRT - 30 links; 0 criticos; 29 avisos.
- 16/12/2026 16:14 BRT - 30 links; 0 criticos; 29 avisos.
- 17/12/2026 12:34 BRT - 30 links; 0 criticos; 29 avisos.
- 18/12/2026 12:33 BRT - 30 links; 0 criticos; 29 avisos.
- 19/12/2026 11:50 BRT - 30 links; 0 criticos; 29 avisos.
- 20/12/2026 12:00 BRT - 30 links; 0 criticos; 29 avisos.
- 21/12/2026 15:33 BRT - 30 links; 0 criticos; 29 avisos.
- 22/12/2026 13:27 BRT - 30 links; 0 criticos; 29 avisos.
- 23/12/2026 13:14 BRT - 30 links; 0 criticos; 29 avisos.
- 24/12/2026 13:04 BRT - 30 links; 0 criticos; 29 avisos.
- 25/12/2026 13:12 BRT - 30 links; 0 criticos; 29 avisos.
- 26/12/2026 12:29 BRT - 30 links; 0 criticos; 29 avisos.
- 27/12/2026 12:50 BRT - 30 links; 0 criticos; 29 avisos.
- 28/12/2026 16:41 BRT - 30 links; 0 criticos; 29 avisos.
- 29/12/2026 13:55 BRT - 30 links; 0 criticos; 29 avisos.
- 30/12/2026 13:46 BRT - 30 links; 0 criticos; 29 avisos.
- 31/12/2026 13:56 BRT - 30 links; 0 criticos; 29 avisos.
- 01/01/2027 14:03 BRT - 30 links; 0 criticos; 29 avisos.
- 02/01/2027 12:57 BRT - 30 links; 0 criticos; 29 avisos.
