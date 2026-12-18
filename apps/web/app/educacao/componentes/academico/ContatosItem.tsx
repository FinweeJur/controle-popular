/**
 * @file apps/web/app/educacao/componentes/academico/ContatosItem.tsx
 * @description Linha de contatos de um registro do acervo acadêmico.
 *
 * Mostra só o que a fonte publica: e-mails, telefone, links http(s) e a origem
 * do e-mail. URL fora de http(s) e e-mail malformado saem como texto; nunca
 * viram href. Limita a cinco links visíveis e informa quantos ficaram de fora.
 */

import { Link2, Mail, Phone } from "lucide-react";
import { rotuloOrigemEmail, urlSegura } from "@/lib/educacao/academico-tipos";
import { emailHref, rotuloLink, telHref } from "./contatos-util";

interface ContatosItemProps {
  emails: string[];
  telefone: string;
  links: string[];
  origemEmail: string;
}

function ItemEmail({ email }: { email: string }) {
  const href = emailHref(email);
  if (!href) {
    return (
      <span className="inline-flex items-center gap-1">
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        {email}
      </span>
    );
  }
  return (
    <a href={href} className="inline-flex items-center gap-1 text-text hover:text-primary">
      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
      {email}
    </a>
  );
}

export default function ContatosItem({
  emails,
  telefone,
  links,
  origemEmail,
}: ContatosItemProps) {
  const validos = links.map(urlSegura).filter((u): u is string => Boolean(u));
  const visiveis = validos.slice(0, 5);
  const restantes = validos.length - visiveis.length;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-xs text-text-soft">
      {emails.map((email) => (
        <ItemEmail key={email} email={email} />
      ))}
      {telefone ? (
        <a href={telHref(telefone)} className="inline-flex items-center gap-1 text-text hover:text-primary">
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          {telefone}
        </a>
      ) : null}
      {visiveis.map((url, i) => (
        <a
          key={`${url}-${i}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          {rotuloLink(url)}
        </a>
      ))}
      {restantes > 0 ? <span>+{restantes} links</span> : null}
      {origemEmail ? <span>Origem do e-mail: {rotuloOrigemEmail(origemEmail)}</span> : null}
    </div>
  );
}
