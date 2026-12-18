# Extensão "Acervo" — captura assistida

Salva o PDF aberto na aba atual em `Downloads\acervo-entrada\<caso>\<número CNJ>\`.
O receptor `scripts/processos/receber_entrada.py` leva o arquivo ao acervo privado.

## Regra
Área logada de tribunal (PJe, eproc, e-SAJ) é navegada **só por você**, com a sua
credencial. A extensão não navega, não clica, não lê outras abas, não faz requisição
própria e não mexe em CAPTCHA: o download é feito pelo próprio navegador, na sua sessão.
Documento capturado **nunca** entra no catálogo público.

## Instalar (Chrome ou Edge, sem loja, custo zero)
1. Abra `chrome://extensions` (ou `edge://extensions`) e ligue o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e escolha esta pasta.
3. Fixe o ícone "Acervo" na barra.

## Usar
1. Entre no portal, abra o documento em PDF numa aba.
2. Clique no ícone, confira o caso e o número CNJ (vem preenchido quando aparece na URL ou no título).
3. **Salvar no acervo**.

Se o PDF abre dentro de um visualizador do portal (sem URL própria de `.pdf`),
use o botão de download do portal e salve na mesma pasta
`Downloads\acervo-entrada\<caso>\<número>\` — o receptor aceita do mesmo jeito.

Com o Syncthing, a pasta `acervo-entrada` sai deste PC para o home-pc, que é o único
que roda o receptor e escreve no acervo.
