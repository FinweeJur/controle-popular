/**
 * @file apps/web/app/educacao/componentes/academico/contatos-util.ts
 * @description Utilidades de contato e link dos cartões do acervo acadêmico.
 *
 * Papel no portal: normalizar a exibição de telefone, e-mail e URL que vêm das
 * fontes oficiais. URL só vira link se for http(s); e-mail só vira mailto se
 * tiver formato de e-mail. O resto sai como texto — nunca vira href perigoso.
 */

/** Devolve o valor quando preenchido; senão, o texto padrão. */
export function textoOu(valor: string, padrao: string): string {
  const v = (valor || "").trim();
  return v ? v : padrao;
}

/** Rótulo curto de um link: host quando for URL, senão o próprio texto. */
export function rotuloLink(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 40);
  }
}

/** Telefone da fonte vira link `tel:` só com dígitos e o sinal de +. */
export function telHref(telefone: string): string {
  const primeiro = telefone.split(";")[0] ?? "";
  return `tel:${primeiro.replace(/[^\d+]/g, "")}`;
}

/** E-mail só vira `mailto:` quando parece e-mail mesmo. */
export function emailHref(email: string): string | null {
  const limpo = email.trim();
  return /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(limpo) ? `mailto:${limpo}` : null;
}
