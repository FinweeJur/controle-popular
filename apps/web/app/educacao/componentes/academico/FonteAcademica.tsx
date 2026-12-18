/**
 * @file apps/web/app/educacao/componentes/academico/FonteAcademica.tsx
 * @description Citação ABNT, origem das fontes e ressalva de privacidade.
 *
 * Fica no rodapé do tópico para responder "de onde veio?", "quando foi
 * acessado?" e "por que nome, e-mail e telefone estão públicos?".
 */

export default function FonteAcademica() {
  return (
    <div className="rounded-2xl border border-border bg-surface-2 p-4 text-xs leading-relaxed text-text-soft">
      <p>
        <strong className="text-text">Fonte (ABNT):</strong> CAPES.{" "}
        <em>Plataforma Sucupira: programas de pós-graduação stricto sensu</em>. Brasília, 2026.
        Disponível em:{" "}
        <a
          href="https://sucupira.capes.gov.br/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline"
        >
          https://sucupira.capes.gov.br/
        </a>
        . Acesso em: 18 dez. 2026.
      </p>
      <p className="mt-2">
        <strong className="text-text">Expansão:</strong> CAPES Sucupira Projetos 2024; portais
        CKAN de universidades e institutos federais; MinCiencias (Colômbia); ANID (Chile);
        PROCIENCIA/CONCYTEC (Peru); MinCyT/CONICET (Argentina); CLACSO; ABLAC; ABNc; SBN/ABOT;
        DCFMUSP; DCC UNIFESP; PROEC UNIFAL-MG e outros. Gerado por{" "}
        <code className="rounded bg-surface px-1 py-0.5">
          scripts/importar-academico-antigravity.py
        </code>
        .
      </p>
      <p className="mt-2">
        <strong className="text-text">Privacidade:</strong> nomes, e-mails e telefones são os
        contatos institucionais publicados nas fontes oficiais do acervo. O portal não cruza
        esses dados com CPF nem publica documento de pessoa física. A base legal é o dado
        público oficial (LGPD, art. 7º, §3º).
      </p>
    </div>
  );
}
