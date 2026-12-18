// Captura assistida — o humano abriu o documento logado; isto só o salva.
// Lê APENAS a URL e o título da aba ativa (permissão activeTab, concedida no
// clique). Não injeta script, não navega, não clica, não faz fetch próprio:
// quem baixa é o gerenciador de downloads do navegador, com a sessão da pessoa.

const RE_CNJ = /(\d{7})-?(\d{2})\.?(\d{4})\.?(\d)\.?(\d{2})\.?(\d{4})/;

function formatar(m) {
  return `${m[1]}-${m[2]}.${m[3]}.${m[4]}.${m[5]}.${m[6]}`;
}

// Dígito verificador CNJ (mód. 97, Res. 65/2008) — mesmo algoritmo de scripts/processos/cnj.py.
function valido(numero) {
  const m = RE_CNJ.exec(numero || "");
  if (!m) return false;
  const base = BigInt(`${m[1]}${m[3]}${m[4]}${m[5]}${m[6]}00`);
  const dv = 98n - (base % 97n);
  return String(dv).padStart(2, "0") === m[2];
}

function nomeSeguro(s) {
  return (s || "documento").replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120);
}

const $ = (id) => document.getElementById(id);
let abaUrl = "";

chrome.tabs.query({ active: true, currentWindow: true }, ([aba]) => {
  if (!aba) return;
  abaUrl = aba.url || "";
  const m = RE_CNJ.exec(`${aba.title || ""} ${decodeURIComponent(abaUrl)}`);
  if (m) $("numero").value = formatar(m);
  const doUrl = decodeURIComponent(abaUrl.split("?")[0].split("/").pop() || "");
  $("nome").value = nomeSeguro(doUrl.toLowerCase().endsWith(".pdf") ? doUrl : `${aba.title || "documento"}.pdf`);
});

$("salvar").addEventListener("click", () => {
  const caso = $("caso").value;
  const m = RE_CNJ.exec($("numero").value.trim());
  const status = $("status");
  if (!m || !valido($("numero").value.trim())) {
    status.textContent = "Número CNJ inválido (o dígito verificador não fecha).";
    return;
  }
  if (!/^https?:/.test(abaUrl)) {
    status.textContent = "Abra o PDF na aba antes de salvar.";
    return;
  }
  let nome = nomeSeguro($("nome").value);
  if (!nome.toLowerCase().endsWith(".pdf")) nome += ".pdf";
  chrome.downloads.download(
    { url: abaUrl, filename: `acervo-entrada/${caso}/${formatar(m)}/${nome}`, conflictAction: "uniquify", saveAs: false },
    (id) => {
      status.textContent = chrome.runtime.lastError
        ? `Falhou: ${chrome.runtime.lastError.message}`
        : `Salvo (download ${id}). O receptor leva ao acervo na próxima rodada.`;
    }
  );
});
