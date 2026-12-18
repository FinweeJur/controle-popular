"use client";

import { useSyncExternalStore, useState, useRef, useEffect } from "react";
import { useTheme } from "next-themes";
import { ChevronDown } from "lucide-react";

export const THEMES = [
  { value: "pequi", label: "Pequi", emoji: "🌰", cor: "#f2701d", cor2: "#0d0b08", desc: "Laranja & preto" },
  { value: "cerrado", label: "Cerrado", emoji: "🌾", cor: "#c97b5a", cor2: "#ffc300", desc: "Terracota & ipê" },
  { value: "mata-atlantica", label: "Mata Atlântica", emoji: "🌿", cor: "#3a6b35", cor2: "#ffd700", desc: "Verde-serra & dourado" },
  { value: "caatinga", label: "Caatinga", emoji: "🌵", cor: "#d97724", cor2: "#eab308", desc: "Âmbar & sol do sertão" },
  { value: "pantanal", label: "Pantanal", emoji: "💧", cor: "#0284c7", cor2: "#f59e0b", desc: "Azul-águas & tuiuiú" },
  { value: "manguebeat", label: "Manguebeat", emoji: "🦀", cor: "#ee5b3b", cor2: "#3bc9a7", desc: "Vermelho-caranguejo & maré" },
  { value: "light", label: "Claro", emoji: "☀️", cor: "#12467b", cor2: "#f7f8fa", desc: "Azul & branco" },
  { value: "dark", label: "Escuro", emoji: "🌙", cor: "#4a90d9", cor2: "#0b1220", desc: "Azul-noite & grafite" },
  { value: "high-contrast", label: "Alto contraste", emoji: "◐", cor: "#000000", cor2: "#ffffff", desc: "Preto & branco puro" },
] as const;

const emptySubscribe = () => () => {};

/**
 * Os 9 temas como chips no fluxo — modo `inline` do seletor, extraído do
 * componente grande para manter `ThemeSwitcher` no limite de 120 linhas
 * do CodeScene (§9). Sem popper absoluto: serve ao cartão de
 * acessibilidade do Seu Nonô, cujo painel tem 384px com `overflow-hidden`
 * e área rolável (bug do dono no PC, 11/10/2026 — o dropdown da navbar
 * era cortado no limite visível e a rolagem não chegava até ele).
 */
function TemasInline({
  atual,
  aoEscolher,
}: {
  atual?: string;
  aoEscolher: (valor: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Escolher tema e bioma">
      {THEMES.map((t) => {
        const ativo = atual === t.value;
        return (
          <button
            key={t.value}
            type="button"
            aria-pressed={ativo}
            onClick={() => aoEscolher(t.value)}
            title={t.desc}
            className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors duration-150 ${
              ativo
                ? "border-primary bg-primary/15 font-semibold text-primary"
                : "border-border bg-surface text-text hover:border-primary hover:text-primary"
            }`}
          >
            <span className="flex shrink-0 gap-1" aria-hidden="true">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-border"
                style={{ backgroundColor: t.cor }}
              />
              <span
                className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-border"
                style={{ backgroundColor: t.cor2 }}
              />
            </span>
            <span aria-hidden="true">{t.emoji}</span>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/** True only after the client has hydrated. */
function useHasMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/**
 * Seletor de Biomas e Temas do Controle Popular.
 * Permite alternar instantaneamente entre Pequi (padrão), Cerrado, Mata Atlântica,
 * Caatinga, Pantanal, Manguebeat, Claro, Escuro e Alto contraste.
 * Design compacto que não transborda na TopNav em telas menores.
 *
 * `inline` (11/10/2026): renderiza os temas como chips no FLUXO, sem o
 * dropdown `absolute` — para uso dentro do cartão de acessibilidade do
 * Seu Nonô, cujo painel tem 384px com `overflow-hidden` e área rolável:
 * o popper era cortado no limite visível e nem a rolagem o alcançava
 * (bug do dono no PC). Na TopNav, o modo padrão (dropdown) continua.
 */
export default function ThemeSwitcher({ inline = false }: { inline?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();
  const [aberto, setAberto] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAberto(false);
      }
    }
    if (aberto) {
      document.addEventListener("mousedown", handleClickFora);
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.removeEventListener("mousedown", handleClickFora);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [aberto]);

  if (!mounted) {
    return <span className="inline-block h-7 w-28 rounded-md bg-surface-2 animate-pulse" aria-hidden="true" />;
  }

  const temaAtual = THEMES.find((t) => t.value === theme) || THEMES[0];

  if (inline) {
    return <TemasInline atual={theme} aoEscolher={setTheme} />;
  }

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-haspopup="listbox"
        aria-label={`Tema visual atual: ${temaAtual.label}. Clique para alternar temas e biomas.`}
        className="cp-btn-anim flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[12px] font-medium text-text transition-colors duration-150 hover:border-primary hover:text-primary"
      >
        <span
          className="inline-block h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
          style={{ backgroundColor: temaAtual.cor }}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{temaAtual.emoji}</span>
        <span className="font-semibold">{temaAtual.label}</span>
        <ChevronDown
          size={12}
          aria-hidden="true"
          className={`transition-transform duration-150 ${aberto ? "rotate-180 text-primary" : "text-text-soft"}`}
        />
      </button>

      {aberto && (
        <div
          role="listbox"
          aria-label="Opções de temas e biomas do portal"
          className="absolute right-0 z-50 mt-1.5 w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-1.5 shadow-xl backdrop-blur-md"
        >
          <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-text-soft border-b border-border/60 mb-1">
            Biomas & Temas Visuais
          </div>
          <div className="max-h-[min(70vh,26rem)] space-y-0.5 overflow-y-auto overscroll-contain">
            {THEMES.map((t) => {
              const ativo = theme === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="option"
                  aria-selected={ativo}
                  onClick={() => {
                    setTheme(t.value);
                    setAberto(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-100 ${
                    ativo
                      ? "bg-primary/15 font-semibold text-primary"
                      : "text-text hover:bg-surface-2"
                  }`}
                >
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="flex shrink-0 gap-1" aria-hidden="true">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-border"
                        style={{ backgroundColor: t.cor }}
                      />
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-border"
                        style={{ backgroundColor: t.cor2 }}
                      />
                    </span>
                    <span aria-hidden="true">{t.emoji}</span>
                    <span className="font-medium">{t.label}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-right text-xs text-text-soft">
                    {t.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
