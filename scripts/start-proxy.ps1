# Sobe o proxy TCP para o Postgres do Guara em 127.0.0.1:15432.
#
# POR QUE EXISTE: `etl/betim/.env` e os demais `.env` de ETL apontam para
# 127.0.0.1:15432. Ate 29/10/2026 esse proxy era o `cp-postgres-597bd0`
# (projeto antigo `controle-popular`, apagado). Desde 07/12/2026 o banco do
# portal e o `postgres-cb61f5` no projeto `meu-projeto-f177`.
#
# Idempotente: se 15432 ja esta escutando, nao sobe outro proxy.

$root = "X:\DevCoder\OpenCode\controle-popular"
$log = Join-Path $root "proxy.log"
$err = Join-Path $root "proxy.err"

$listening = Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Host "JA_ESCUTANDO pid=$($listening[0].OwningProcess)"
  exit 0
}

Remove-Item $log, $err -Force -ErrorAction SilentlyContinue
$p = Start-Process -FilePath "node" -ArgumentList @(
  'C:\nodejs\node_modules\@guaracloud\cli\bin\run.js',
  'proxy',
  '--project', 'meu-projeto-f177',
  '--service', 'postgres-cb61f5',
  '--local-port', '15432'
) -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError $err -PassThru

$deadline = (Get-Date).AddSeconds(20)
$listen = $null
while ((Get-Date) -lt $deadline) {
  Start-Sleep -Milliseconds 500
  $listen = Get-NetTCPConnection -LocalPort 15432 -State Listen -ErrorAction SilentlyContinue
  if ($listen) { break }
}

Write-Host "PID=$($p.Id) HasExited=$($p.HasExited)"
if ($listen) {
  Write-Host "LISTEN pid=$($listen[0].OwningProcess)"
  exit 0
}
Write-Host "NOT LISTENING"
if (Test-Path $log) { Write-Host "---log---"; Get-Content $log -Tail 15 }
if (Test-Path $err) { Write-Host "---err---"; Get-Content $err -Tail 15 }
exit 1
