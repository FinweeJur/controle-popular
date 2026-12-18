# Agendamento no home-pc (custo zero)

Tudo roda com o Agendador do Windows, Python do sistema e git. Sem LLM.

## 1. Clone dedicado, no branch de dados
```powershell
git clone https://github.com/FinweeJur/controle-popular C:\coleta\controle-popular
cd C:\coleta\controle-popular
git switch -c dados/processos origin/main
git push -u origin dados/processos
```
O ciclo só empurra este branch. O merge na `main` e a publicação são do dono.

## 2. Ambiente (variáveis de USUÁRIO, nunca no repo)
- `ACERVO_DIR` — acervo privado de PDFs (ex.: `D:\acervo-processos`). Se ficar no
  `X:`, lembrar que o `X:` é um VHD dentro do `C:`; o coletor confere os dois e
  para abaixo de 20 GB livres.
- `ACERVO_ENTRADA` — opcional; padrão `%USERPROFILE%\Downloads\acervo-entrada`
  (pasta sincronizada pelo Syncthing a partir do desktop).
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — opcionais; sem eles o aviso vai só ao log.
- `PROCESSOS_LOG_DIR` — opcional; padrão `.logs-processos\` no clone (ignorado pelo git).

## 3. Tarefas
```powershell
$py = "C:\Users\<usuario>\AppData\Local\Programs\Python\Python312\python.exe"
schtasks /Create /TN ColetaProcessos-Semanal /SC WEEKLY /D SUN /ST 03:30 /TR "`"$py`" -u C:\coleta\controle-popular\scripts\processos\rodar_ciclo.py"
schtasks /Create /TN ReceberEntrada-Hora /SC HOURLY /TR "`"$py`" -u C:\coleta\controle-popular\scripts\processos\rodar_ciclo.py --so-receber"
```
Depois, nas propriedades de cada tarefa: "Executar o mais rápido possível após
uma inicialização agendada ser perdida" (o home-pc já ficou semanas offline) e
"Iniciar em" = `C:\coleta\controle-popular`.

Teste: `schtasks /Run /TN ColetaProcessos-Semanal` e ler o log do dia.
Primeira rodada para valer: `rodar_ciclo.py --sem-push`, conferir o commit,
depois empurrar à mão.

## 4. Syncthing (livre)
- `acervo-entrada`: desktop (envia) → home-pc (recebe). A extensão "Acervo"
  grava aqui (`extensao-acervo/LEIA-ME.md`).
- `ACERVO_DIR`: home-pc (envia) → desktop (só recebe), para o Vaire ler.
  Só o home-pc escreve no acervo.

## O que aborta o ciclo sem publicar
Clone fora do branch ou com mudança local, `git pull --ff-only` que não fecha,
coletor com erro (inclusive 403/429/CAPTCHA da fonte), guarda de CPF ou
padrão de segredo nos arquivos de dado. Em todos: aviso no Telegram e nada
commitado.
