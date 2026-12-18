"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  AlignJustify,
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  DESCRICAO_ORGANIZACAO,
  NOME_ORGANIZACAO,
  ORDEM_ORGANIZACOES,
  chaveDataAlbum,
  misturarLevemente,
  ordenarAlbuns,
  ordenarFotos,
  urlImagem,
  urlOriginal,
} from "@/lib/fotos-da-luta/ordem";
import type {
  AlbumFotos,
  AvisoGaleria,
  CatalogoFotos,
  FotoLinha,
  GaleriaAti,
  MetaCatalogo,
  OrganizacaoId,
} from "@/lib/fotos-da-luta/tipos";
import { criarZip } from "@/lib/fotos-da-luta/zip";
import CartaoPublicacao from "./CartaoPublicacao";
import LinhaDoTempoAlbuns, { type ItemLinhaTempo } from "./LinhaDoTempoAlbuns";
import styles from "./FotosDaLuta.module.css";

type ModoFotos = "bloco" | "lista";
type ModoAlbuns = "bloco" | "lista" | "compacta";
type FiltroOrg = OrganizacaoId | "todas";

interface Props {
  meta: MetaCatalogo;
  albuns: AlbumFotos[];
  creditos: string[];
  albunsSemPreview: string[];
  catalogoUrl: string;
  galeriasAtis: GaleriaAti[];
  avisosGalerias: AvisoGaleria[];
}

const POR_PAGINA = 48;

function badgeOrg(org: OrganizacaoId): string {
  switch (org) {
    case "MAB":
      return "bg-emerald-700 text-white";
    case "Aedas":
      return "bg-amber-700 text-white";
    case "Adai":
      return "bg-sky-800 text-white";
    case "Guaicuy":
      return "bg-teal-800 text-white";
    case "Nacab":
      return "bg-indigo-800 text-white";
    default:
      return "bg-neutral-800 text-white";
  }
}

function fmtData(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

function textoBuscaAlbum(a: AlbumFotos): string {
  return `${a.titulo} ${a.credito} ${a.org} ${NOME_ORGANIZACAO[a.org]} ${a.data} ${a.local} ${a.tags.join(" ")}`.toLowerCase();
}

function rolarAte(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduz = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduz ? "auto" : "smooth", block: "start" });
}

export default function FotosDaLutaClient({
  meta,
  albuns,
  creditos,
  albunsSemPreview,
  catalogoUrl,
  galeriasAtis,
  avisosGalerias,
}: Props) {
  const semPreview = useMemo(() => new Set(albunsSemPreview), [albunsSemPreview]);
  const [busca, setBusca] = useState("");
  const [orgFiltro, setOrgFiltro] = useState<FiltroOrg>("todas");
  const [albumFiltro, setAlbumFiltro] = useState("todos");
  const [modoAlbuns, setModoAlbuns] = useState<ModoAlbuns>("bloco");
  const [modoFotos, setModoFotos] = useState<ModoFotos>("bloco");
  const [limite, setLimite] = useState(POR_PAGINA);
  const [ribbonPausado, setRibbonPausado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [selecionadas, setSelecionadas] = useState<Set<string>>(() => new Set());
  const [baixando, setBaixando] = useState<{ total: number; feitos: number } | null>(null);
  const [linksCopiados, setLinksCopiados] = useState(false);
  const [avisoSelecao, setAvisoSelecao] = useState("");
  const selectAllRef = useRef<HTMLInputElement | null>(null);
  const [fotosCatalogo, setFotosCatalogo] = useState<FotoLinha[] | null>(null);
  const [carregandoFotos, setCarregandoFotos] = useState(false);
  const [erroFotos, setErroFotos] = useState("");
  const [indiceLightbox, setIndiceLightbox] = useState<number | null>(null);
  const iniciouCarga = useRef(false);
  const acervoRef = useRef<HTMLElement | null>(null);

  const carregarFotos = useCallback(() => {
    if (iniciouCarga.current) return;
    iniciouCarga.current = true;
    setCarregandoFotos(true);
    setErroFotos("");
    fetch(catalogoUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: CatalogoFotos) => {
        setFotosCatalogo(data.fotos);
      })
      .catch(() => {
        iniciouCarga.current = false;
        setErroFotos("Não foi possível carregar o acervo agora. Tente novamente.");
      })
      .finally(() => setCarregandoFotos(false));
  }, [catalogoUrl]);

  useEffect(() => {
    const el = acervoRef.current;
    if (!el || fotosCatalogo || iniciouCarga.current) return;
    if (typeof IntersectionObserver === "undefined") {
      carregarFotos();
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          carregarFotos();
          obs.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [carregarFotos, fotosCatalogo]);

  const albunsBase = useMemo(() => ordenarAlbuns(albuns), [albuns]);

  const albunsExibidos = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = albunsBase.filter((a) => {
      if (orgFiltro !== "todas" && a.org !== orgFiltro) return false;
      if (!termo) return true;
      return textoBuscaAlbum(a).includes(termo);
    });
    if (orgFiltro === "todas" && !termo) return misturarLevemente(filtrados, 7);
    return filtrados;
  }, [albunsBase, orgFiltro, busca]);

  const destaques = useMemo(
    () =>
      ORDEM_ORGANIZACOES.map((org) => albunsBase.find((a) => a.org === org)).filter(
        (a): a is AlbumFotos => Boolean(a),
      ),
    [albunsBase],
  );

  const termoBusca = busca.trim().toLowerCase();

  const fotosFiltradas = useMemo(() => {
    if (!fotosCatalogo) return [] as FotoLinha[];
    const idxAlbum = albumFiltro !== "todos" ? albuns.findIndex((a) => a.id === albumFiltro) : -1;
    const orgAtiva = orgFiltro;
    const filtradas = fotosCatalogo.filter((f) => {
      const a = albuns[f[0]];
      if (!a) return false;
      if (idxAlbum >= 0) return f[0] === idxAlbum;
      if (albumFiltro !== "todos") return false;
      if (orgAtiva !== "todas" && a.org !== orgAtiva) return false;
      if (termoBusca) {
        const c = creditos[f[2]] ?? "";
        return `${textoBuscaAlbum(a)} ${c}`.includes(termoBusca);
      }
      return true;
    });
    const misturar = albumFiltro === "todos" && orgFiltro === "todas" && !termoBusca;
    return ordenarFotos(filtradas, albuns, { intervalo: misturar ? 14 : 0 });
  }, [fotosCatalogo, albumFiltro, orgFiltro, termoBusca, albuns, creditos]);

  const fotosVisiveis = useMemo(
    () => fotosFiltradas.slice(0, limite),
    [fotosFiltradas, limite],
  );

  const todasFiltradasSelecionadas =
    fotosFiltradas.length > 0 && fotosFiltradas.every((f) => selecionadas.has(f[1]));
  const algumasFiltradasSelecionadas =
    !todasFiltradasSelecionadas && fotosFiltradas.some((f) => selecionadas.has(f[1]));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = algumasFiltradasSelecionadas;
    }
  }, [algumasFiltradasSelecionadas]);

  const alternarSelecao = useCallback((id: string) => {
    setSelecionadas((prev) => {
      const proximo = new Set(prev);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });
    setAvisoSelecao("");
  }, []);

  const alternarTodas = useCallback(() => {
    setSelecionadas((prev) => {
      const proximo = new Set(prev);
      if (todasFiltradasSelecionadas) {
        for (const f of fotosFiltradas) proximo.delete(f[1]);
      } else {
        for (const f of fotosFiltradas) proximo.add(f[1]);
      }
      return proximo;
    });
    setAvisoSelecao("");
  }, [fotosFiltradas, todasFiltradasSelecionadas]);

  const limparSelecao = useCallback(() => {
    setSelecionadas(new Set());
    setAvisoSelecao("");
  }, []);

  const copiarLinksSelecionadas = useCallback(() => {
    if (!fotosCatalogo || selecionadas.size === 0) return;
    const linhas = fotosCatalogo
      .filter((f) => selecionadas.has(f[1]))
      .map((f) => {
        const a = albuns[f[0]];
        if (!a) return "";
        const credito = creditos[f[2]] ?? a.credito;
        return `${a.titulo} — ${urlOriginal(a, f[1])} — Foto: ${credito} · Local: ${a.local}`;
      })
      .filter(Boolean);
    const marcar = () => {
      setLinksCopiados(true);
      window.setTimeout(() => setLinksCopiados(false), 2200);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(linhas.join("\n")).then(marcar).catch(() => undefined);
      return;
    }
    const area = document.createElement("textarea");
    area.value = linhas.join("\n");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    marcar();
  }, [albuns, creditos, fotosCatalogo, selecionadas]);

  const baixarSelecionadas = useCallback(async () => {
    if (!fotosCatalogo || selecionadas.size === 0 || baixando) return;
    const itens = fotosCatalogo.filter((f) => selecionadas.has(f[1]));
    if (itens.length === 0) return;
    setAvisoSelecao("");
    setBaixando({ total: itens.length, feitos: 0 });
    const arquivos: { nome: string; dados: Uint8Array }[] = [];
    const usados = new Set<string>();
    let falhas = 0;
    let cursor = 0;
    let feitos = 0;

    const nomeDe = (f: FotoLinha) => {
      const a = albuns[f[0]];
      const org = (a?.org ?? "foto").toUpperCase();
      const data = (a?.dataIso || f[3] || "sem-data").slice(0, 10);
      const creditoSlug = (creditos[f[2]] ?? "credito")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24) || "credito";
      let nome = `${data}_${org}_${creditoSlug}_${f[1]}.jpg`;
      let n = 2;
      while (usados.has(nome)) {
        nome = `${data}_${org}_${creditoSlug}_${f[1]}_${n}.jpg`;
        n += 1;
      }
      usados.add(nome);
      return nome;
    };

    const trabalhador = async () => {
      for (;;) {
        const i = cursor;
        cursor += 1;
        if (i >= itens.length) return;
        const f = itens[i];
        const url = urlImagem(f[4] || f[5] || f[6]);
        try {
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const dados = new Uint8Array(await resp.arrayBuffer());
          arquivos.push({ nome: nomeDe(f), dados });
        } catch {
          falhas += 1;
        }
        feitos += 1;
        setBaixando({ total: itens.length, feitos });
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(4, itens.length) }, () => trabalhador()),
    );

    if (arquivos.length > 0) {
      const zip = criarZip(arquivos);
      const copia = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer;
      const blob = new Blob([copia], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fotos-da-luta-${arquivos.length}-selecionadas.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 20000);
    }
    setBaixando(null);
    if (falhas > 0) {
      setAvisoSelecao(`${falhas} foto(s) não puderam ser baixadas; o ZIP traz as demais.`);
    } else {
      setAvisoSelecao("ZIP gerado com as fotos selecionadas.");
    }
  }, [albuns, baixando, creditos, fotosCatalogo, selecionadas]);

  const selecionarAlbum = useCallback(
    (a: AlbumFotos) => {
      setAlbumFiltro(a.id);
      setOrgFiltro(a.org);
      setBusca("");
      setLimite(POR_PAGINA);
      carregarFotos();
      window.setTimeout(() => rolarAte("acervo-fotos"), 60);
    },
    [carregarFotos],
  );

  const limparFiltros = useCallback(() => {
    setBusca("");
    setOrgFiltro("todas");
    setAlbumFiltro("todos");
    setLimite(POR_PAGINA);
  }, []);

  const copiarListaCompacta = useCallback(() => {
    const linhas = albunsExibidos.map(
      (a) =>
        `- ${a.titulo} — ${a.link} — ${a.data} — Foto: ${a.credito} · Local: ${a.local} · Tags: ${a.tags.join(", ")}`,
    );
    const texto = linhas.join("\n");
    const marcar = () => {
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(texto).then(marcar).catch(() => undefined);
      return;
    }
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    marcar();
  }, [albunsExibidos]);

  const albunsAtis = useMemo(
    () => galeriasAtis.filter((g) => g.tipo === "album"),
    [galeriasAtis],
  );
  const totalAlbunsSite = albuns.length + albunsAtis.length;
  const totalFotosAlbunsSite =
    meta.totalFotos + albunsAtis.reduce((total, g) => total + g.total, 0);
  const totalPublicacoes = galeriasAtis.length - albunsAtis.length;

  const ribbonA = albunsBase.slice(0, 14);
  const ribbonB = albunsBase.slice(14, 28);

  const totaisPorOrg = useMemo(() => {
    const mapa = new Map<OrganizacaoId, { albuns: number; fotos: number }>();
    for (const org of ORDEM_ORGANIZACOES) mapa.set(org, { albuns: 0, fotos: 0 });
    for (const a of albuns) {
      const v = mapa.get(a.org);
      if (v) {
        v.albuns += 1;
        v.fotos += a.total;
      }
    }
    return mapa;
  }, [albuns]);

  const galeriasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return galeriasAtis.filter((g) => {
      if (orgFiltro !== "todas" && g.org !== orgFiltro) return false;
      if (!termo) return true;
      return `${g.titulo} ${g.credito} ${g.org} ${NOME_ORGANIZACAO[g.org]} ${g.data} ${g.local} ${g.tags.join(" ")} ${g.tipo}`
        .toLowerCase()
        .includes(termo);
    });
  }, [galeriasAtis, orgFiltro, busca]);

  const albunsAtisFiltrados = useMemo(
    () => galeriasFiltradas.filter((g) => g.tipo === "album"),
    [galeriasFiltradas],
  );
  const publicacoesAtisFiltradas = useMemo(
    () => galeriasFiltradas.filter((g) => g.tipo === "foto-reportagem"),
    [galeriasFiltradas],
  );

  const itensLinhaTempo = useMemo<ItemLinhaTempo[]>(() => {
    const termo = busca.trim().toLowerCase();
    const lista: ItemLinhaTempo[] = [];
    albuns.forEach((a) => {
      if (orgFiltro !== "todas" && a.org !== orgFiltro) return;
      const texto = `${a.titulo} ${a.credito} ${a.capaCredito} ${a.org} ${NOME_ORGANIZACAO[a.org]} ${a.data} ${a.local} ${a.tags.join(" ")}`.toLowerCase();
      if (termo && !texto.includes(termo)) return;
      lista.push({
        id: `album-${a.id}`,
        org: a.org,
        titulo: a.titulo,
        data: a.data,
        dataIso: a.dataIso,
        local: a.local,
        capa: urlImagem(a.capa),
        capaCredito: a.capaCredito || a.credito,
        credito: a.credito,
        total: a.total,
        link: a.link,
        temPreview: !semPreview.has(a.id),
        albumId: a.id,
        origem: "album",
      });
    });
    galeriasAtis
      .filter((g) => g.tipo === "album")
      .forEach((g) => {
        if (orgFiltro !== "todas" && g.org !== orgFiltro) return;
        const texto = `${g.titulo} ${g.credito} ${g.org} ${NOME_ORGANIZACAO[g.org]} ${g.data} ${g.local} ${g.tags.join(" ")}`.toLowerCase();
        if (termo && !texto.includes(termo)) return;
        lista.push({
          id: `ati-${g.id}`,
          org: g.org,
          titulo: g.titulo,
          data: g.data,
          dataIso: g.dataIso,
          local: g.local,
          capa: g.capa,
          capaCredito: g.credito,
          credito: g.credito,
          total: g.total,
          link: g.link,
          pagina: g.pagina,
          temPreview: false,
          origem: "ati",
        });
      });
    lista.sort(
      (a, b) =>
        chaveDataAlbum(a.dataIso, a.data).localeCompare(chaveDataAlbum(b.dataIso, b.data)) ||
        a.id.localeCompare(b.id),
    );
    return lista;
  }, [albuns, galeriasAtis, semPreview, orgFiltro, busca]);

  const verFotosDoAlbum = useCallback(
    (albumId: string) => {
      const a = albuns.find((x) => x.id === albumId);
      if (a) selecionarAlbum(a);
    },
    [albuns, selecionarAlbum],
  );

  const resumoFiltro = useMemo(() => {
    if (albumFiltro !== "todos") {
      const a = albuns.find((x) => x.id === albumFiltro);
      return a ? `Álbum: ${a.titulo}` : "";
    }
    if (orgFiltro !== "todas") return `Organização: ${NOME_ORGANIZACAO[orgFiltro]}`;
    return "";
  }, [albumFiltro, orgFiltro, albuns]);

  return (
    <div className="min-w-0 max-w-full space-y-12 overflow-x-clip">
      {/* HERO */}
      <header className="relative overflow-hidden rounded-3xl border border-border bg-surface">
        <div className={`${styles.brilho} pointer-events-none absolute inset-0`} aria-hidden="true" />
        <div className="relative grid min-w-0 gap-8 px-5 pt-8 sm:px-8 sm:pt-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-10">
          <div className="min-w-0 space-y-5 pb-4">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Acervo fotográfico · {meta.geradoEm}
            </p>
            <h1 className="break-words font-display text-[clamp(1.75rem,7vw,3.4rem)] font-semibold leading-[1.05] tracking-tight text-text">
              Fotos da Luta dos Atingidos por Barragens
            </h1>
            <p className="max-w-2xl break-words text-[1.05em] leading-relaxed text-text-soft">
              {meta.subtitulo}. São <strong className="text-text">{totalAlbunsSite} álbuns</strong> de
              MAB, Aedas, Adai, Instituto Guaicuy e Nacab, com{" "}
              <strong className="text-text">
                {totalFotosAlbunsSite.toLocaleString("pt-BR")} fotos
              </strong>{" "}
              de atos, marchas, jornadas e romarias — cada uma com o crédito de quem fotografou e o
              link para a publicação original. As {totalPublicacoes} publicações das ATIs ficam em
              seção própria.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#acervo-fotos"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Explorar as fotos
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#albuns"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                Ver álbuns
              </a>
              <a
                href="#destaques"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Destaques por organização
              </a>
            </div>
          </div>

          {/* Infinite Drift (faixas de capas em movimento continuo) */}
          <div className="relative -mx-5 flex min-w-0 max-w-full flex-col justify-center gap-3 overflow-hidden pb-8 sm:-mx-8 lg:mx-0 lg:pb-10">
            <div className={`${styles.ribbonMask} w-full min-w-0 space-y-3 overflow-hidden py-1`}>
              <div
                className={`${styles.ribbonTrack} ${ribbonPausado ? styles.pausado : ""}`}
                aria-hidden="true"
              >
                {[...ribbonA, ...ribbonA].map((a, i) => (
                  <figure
                    key={`a-${a.id}-${i}`}
                    className="relative h-52 w-72 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-sm sm:h-56 sm:w-80"
                  >
                    <img
                      src={urlImagem(a.capa)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ${badgeOrg(a.org)}`}
                    >
                      {a.org}
                    </span>
                  </figure>
                ))}
              </div>
              <div
                className={`${styles.ribbonTrack} ${styles.ribbonTrackReverse} ${ribbonPausado ? styles.pausado : ""}`}
                aria-hidden="true"
              >
                {[...ribbonB, ...ribbonB].map((a, i) => (
                  <figure
                    key={`b-${a.id}-${i}`}
                    className="relative h-52 w-72 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-sm sm:h-56 sm:w-80"
                  >
                    <img
                      src={urlImagem(a.capa)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ${badgeOrg(a.org)}`}
                    >
                      {a.org}
                    </span>
                  </figure>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between px-5 text-xs text-text-soft sm:px-8 lg:px-0">
              <span>Capas dos álbuns em movimento contínuo</span>
              <button
                type="button"
                onClick={() => setRibbonPausado((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-pressed={ribbonPausado}
              >
                {ribbonPausado ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {ribbonPausado ? "Retomar movimento" : "Pausar movimento"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* BENTO DE NÚMEROS */}
      <section aria-label="Números do acervo" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icone: <FolderOpen className="h-5 w-5" aria-hidden="true" />,
            rotulo: "Álbuns catalogados",
            valor: totalAlbunsSite.toLocaleString("pt-BR"),
            nota: `${meta.totalAlbuns} no acervo Flickr + ${albunsAtis.length} álbuns das ATIs · ${totalPublicacoes} publicações à parte`,
          },
          {
            icone: <ImageIcon className="h-5 w-5" aria-hidden="true" />,
            rotulo: "Fotos nos álbuns",
            valor: totalFotosAlbunsSite.toLocaleString("pt-BR"),
            nota: `${meta.totalFotosComPreview.toLocaleString("pt-BR")} com preview direto do Flickr + ${(totalFotosAlbunsSite - meta.totalFotos).toLocaleString("pt-BR")} nos álbuns das ATIs`,
          },
          {
            icone: <Users className="h-5 w-5" aria-hidden="true" />,
            rotulo: "Organizações",
            valor: String(ORDEM_ORGANIZACOES.length),
            nota: "MAB, Aedas, Adai, Instituto Guaicuy e Nacab",
          },
          {
            icone: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
            rotulo: "Créditos e links originais",
            valor: "100%",
            nota: `${creditos.length} créditos individuais e coletivos distintos · ${totalPublicacoes} publicações com crédito à parte`,
          },
        ].map((c) => (
          <div
            key={c.rotulo}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md motion-reduce:transform-none"
          >
            <div className="flex items-center gap-2 text-primary">
              {c.icone}
              <span className="text-xs font-semibold uppercase tracking-wider">{c.rotulo}</span>
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-text">{c.valor}</p>
            <p className="mt-1 text-xs leading-relaxed text-text-soft">{c.nota}</p>
          </div>
        ))}
      </section>

      {/* DESTAQUES — Accordion Gallery */}
      <section id="destaques" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-text">
              Destaques por organização
            </h2>
            <p className="text-sm text-text-soft">
              O álbum mais recente de cada organização. Passe o mouse ou foque com o teclado para
              expandir.
            </p>
          </div>
        </div>
        <div className={`${styles.accordionWrap} flex-col md:flex-row`}>
          {destaques.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => selecionarAlbum(a)}
              className={`${styles.accordionPanel} group relative h-36 overflow-hidden rounded-2xl border border-border text-left shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:h-80`}
              aria-label={`Ver fotos do álbum ${a.titulo}, ${a.org}, ${a.data}`}
            >
              <img
                src={urlImagem(a.capa)}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" aria-hidden="true" />
              <span
                className={`absolute left-3 top-3 rounded-md px-2 py-0.5 text-xs font-bold uppercase ${badgeOrg(a.org)}`}
              >
                {a.org}
              </span>
              <span className="absolute inset-x-0 bottom-0 space-y-1 p-4 text-white">
                <span className="block text-xs font-semibold uppercase tracking-wider text-white/80">
                  {a.data} · {a.total} fotos
                </span>
                <span className="block font-display text-lg font-semibold leading-tight drop-shadow md:text-xl">
                  {a.titulo}
                </span>
                <span className="block text-xs text-white/85">Foto: {a.credito}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* BUSCA E FILTROS */}
      <section
        aria-label="Busca e filtros"
        className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Buscar por álbum, crédito, organização ou data</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setLimite(POR_PAGINA);
              }}
              placeholder="Buscar por nome, fotógrafx, data, local, tag ou organização…"
              className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-9 pr-10 text-sm text-text placeholder:text-text-soft focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {busca ? (
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setLimite(POR_PAGINA);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-soft hover:bg-surface hover:text-text"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOrgFiltro("todas");
                setAlbumFiltro("todos");
                setLimite(POR_PAGINA);
              }}
              aria-pressed={orgFiltro === "todas" && albumFiltro === "todos"}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                orgFiltro === "todas" && albumFiltro === "todos"
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-text hover:border-primary hover:text-primary"
              }`}
            >
              Todas
            </button>
            {ORDEM_ORGANIZACOES.map((org) => {
              const ativa = orgFiltro === org && albumFiltro === "todos";
              return (
                <button
                  key={org}
                  type="button"
                  onClick={() => {
                    setAlbumFiltro("todos");
                    setOrgFiltro(org);
                    setLimite(POR_PAGINA);
                  }}
                  aria-pressed={ativa}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    ativa
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-text hover:border-primary hover:text-primary"
                  }`}
                >
                  {NOME_ORGANIZACAO[org]}
                </button>
              );
            })}
            {(busca || orgFiltro !== "todas" || albumFiltro !== "todos") && (
              <button
                type="button"
                onClick={limparFiltros}
                className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-soft">
          {ORDEM_ORGANIZACOES.map((org) => {
            const t = totaisPorOrg.get(org);
            return (
              <span key={org} title={DESCRICAO_ORGANIZACAO[org]}>
                <strong className="text-text">{NOME_ORGANIZACAO[org]}</strong>:{" "}
                {t?.albuns ?? 0} álbuns · {(t?.fotos ?? 0).toLocaleString("pt-BR")} fotos
              </span>
            );
          })}
        </div>
      </section>

      <LinhaDoTempoAlbuns itens={itensLinhaTempo} onVerFotos={verFotosDoAlbum} />

      {/* ÁLBUNS */}
      <section id="albuns" aria-labelledby="titulo-albuns" className="space-y-5 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="titulo-albuns" className="font-display text-2xl font-semibold text-text">
              Álbuns ({albunsExibidos.length})
            </h2>
            <p className="max-w-2xl text-sm text-text-soft">
              Três visões: bloco com capas, lista com miniaturas ou lista compacta com metadados
              (fotógrafx, data, local e tags), para pesquisar e copiar como no catálogo inicial.
            </p>
          </div>
          <div className="flex max-w-full flex-wrap gap-2">
            <div
              className="inline-flex max-w-full flex-wrap rounded-xl border border-border bg-surface p-1"
              role="group"
              aria-label="Modo de visualização dos álbuns"
            >
              <button
                type="button"
                onClick={() => setModoAlbuns("bloco")}
                aria-pressed={modoAlbuns === "bloco"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  modoAlbuns === "bloco" ? "bg-primary text-white" : "text-text-soft hover:text-text"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Bloco
              </button>
              <button
                type="button"
                onClick={() => setModoAlbuns("lista")}
                aria-pressed={modoAlbuns === "lista"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  modoAlbuns === "lista" ? "bg-primary text-white" : "text-text-soft hover:text-text"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Lista
              </button>
              <button
                type="button"
                onClick={() => setModoAlbuns("compacta")}
                aria-pressed={modoAlbuns === "compacta"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  modoAlbuns === "compacta" ? "bg-primary text-white" : "text-text-soft hover:text-text"
                }`}
              >
                <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
                Lista compacta
              </button>
            </div>
            {modoAlbuns === "compacta" && albunsExibidos.length > 0 ? (
              <button
                type="button"
                onClick={copiarListaCompacta}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {copiado ? "Lista copiada!" : "Copiar lista compacta"}
              </button>
            ) : null}
          </div>
        </div>

        {albunsExibidos.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
            Nenhum álbum encontrado para “{busca}”.{" "}
            <button type="button" onClick={limparFiltros} className="font-semibold text-primary underline">
              Limpar filtros
            </button>
          </p>
        ) : modoAlbuns === "bloco" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {albunsExibidos.map((a, i) => (
              <article
                key={a.id}
                className={`${styles.cardReveal} group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transform-none`}
                style={{ "--i": Math.min(i, 14) } as CSSProperties}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
                  <img
                    src={urlImagem(a.capa)}
                    srcSet={`${urlImagem(a.capaQ)} 320w, ${urlImagem(a.capa)} 640w`}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    alt={`Capa do álbum ${a.titulo} — crédito ${a.credito}`}
                    loading="lazy"
                    decoding="async"
                    className={`${styles.zoomImg} h-full w-full object-cover`}
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm ${badgeOrg(a.org)}`}
                  >
                    {a.org}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
                    {a.total} fotos
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-soft">
                    {a.data}
                  </p>
                  <h3 className="font-display text-[1.05em] font-semibold leading-snug text-text [overflow-wrap:anywhere]">
                    {a.titulo}
                  </h3>
                  <p className="text-xs leading-relaxed text-text-soft">Foto: {a.credito}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                    {semPreview.has(a.id) ? (
                      <span className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-text-soft">
                        Fotos no álbum original
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => selecionarAlbum(a)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Ver fotos
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <a
                      href={a.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Álbum original
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">(abre em nova aba)</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : modoAlbuns === "compacta" ? (
          <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {albunsExibidos.map((a) => (
              <li key={a.id} className="flex flex-col gap-1.5 px-4 py-3 text-sm transition hover:bg-surface-2 sm:flex-row sm:items-start sm:gap-3">
                <div className="min-w-0 flex-1 break-words">
                  <p className="font-semibold leading-snug text-text [overflow-wrap:anywhere]">
                    <span className={`mr-2 inline-block rounded-md px-1.5 py-0.5 align-middle text-xs font-bold uppercase ${badgeOrg(a.org)}`}>
                      {a.org}
                    </span>
                    <a href={a.link} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-primary hover:underline">
                      {a.titulo}
                    </a>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-text-soft">
                    <span className="font-semibold text-text">{a.data}</span> · Foto: {a.credito} ·{" "}
                    <span className="font-semibold text-text">Local:</span> {a.local} · {a.total} fotos
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {a.tags.map((t) => (
                      <span key={t} className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-soft">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {!semPreview.has(a.id) && (
                    <button
                      type="button"
                      onClick={() => selecionarAlbum(a)}
                      className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                    >
                      Ver fotos
                    </button>
                  )}
                  <a
                    href={a.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-text transition hover:border-primary hover:text-primary"
                    aria-label={`Abrir álbum original de ${a.titulo} no Flickr (nova aba)`}
                  >
                    Original
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <ul className="space-y-3">
            {albunsExibidos.map((a) => (
              <li key={a.id}>
                <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-3 shadow-sm transition hover:border-primary/40 sm:flex-row sm:items-center">
                  <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-24 sm:w-40">
                    <img
                      src={urlImagem(a.capaQ || a.capa)}
                      alt={`Capa do álbum ${a.titulo} — crédito ${a.credito}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ${badgeOrg(a.org)}`}
                    >
                      {a.org}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-soft">
                      {a.data} · {a.total} fotos · {NOME_ORGANIZACAO[a.org]}
                    </p>
                    <h3 className="font-display text-base font-semibold leading-snug text-text [overflow-wrap:anywhere]">
                      {a.titulo}
                    </h3>
                    <p className="text-xs text-text-soft">Foto: {a.credito}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {!semPreview.has(a.id) && (
                      <button
                        type="button"
                        onClick={() => selecionarAlbum(a)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Ver fotos
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <a
                      href={a.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text transition hover:border-primary hover:text-primary"
                    >
                      Álbum original
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ACERVO DE FOTOS */}
      <section
        id="acervo-fotos"
        ref={acervoRef}
        aria-labelledby="titulo-fotos"
        className="space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="titulo-fotos" className="font-display text-2xl font-semibold text-text">
              Acervo de fotos
            </h2>
            <p className="max-w-2xl text-sm text-text-soft">
              {fotosCatalogo
                ? `${fotosFiltradas.length.toLocaleString("pt-BR")} fotos no recorte atual. Clique em qualquer foto para abrir o carrossel com crédito e link original.`
                : "As fotos são carregadas sob demanda para a página abrir leve. Role um pouco ou aguarde."}
            </p>
          </div>
          <div
            className="inline-flex rounded-xl border border-border bg-surface p-1"
            role="group"
            aria-label="Modo de visualização das fotos"
          >
            <button
              type="button"
              onClick={() => setModoFotos("bloco")}
              aria-pressed={modoFotos === "bloco"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                modoFotos === "bloco" ? "bg-primary text-white" : "text-text-soft hover:text-text"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Bloco
            </button>
            <button
              type="button"
              onClick={() => setModoFotos("lista")}
              aria-pressed={modoFotos === "lista"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                modoFotos === "lista" ? "bg-primary text-white" : "text-text-soft hover:text-text"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Lista
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-text-soft">
          <label className="flex w-full min-w-0 flex-col items-start gap-1 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
            <span className="shrink-0 font-semibold text-text">Recorte:</span>
            <select
              value={albumFiltro}
              onChange={(e) => {
                const v = e.target.value;
                setAlbumFiltro(v);
                setLimite(POR_PAGINA);
                if (v === "todos") return;
                const a = albuns.find((x) => x.id === v);
                if (a) setOrgFiltro(a.org);
              }}
              className="w-full max-w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 sm:w-auto sm:max-w-[min(22rem,70vw)]"
            >
              <option value="todos">Todos os álbuns</option>
              {albunsBase.map((a) => (
                <option key={a.id} value={a.id}>
                  [{a.org}] {a.titulo}
                </option>
              ))}
            </select>
          </label>
          {resumoFiltro ? <span className="font-medium text-primary">{resumoFiltro}</span> : null}
          <span>Cada foto traz o crédito e o link para a publicação original no Flickr.</span>
        </div>

        {fotosCatalogo ? (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-xs shadow-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-text">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={todasFiltradasSelecionadas}
                onChange={alternarTodas}
                disabled={fotosFiltradas.length === 0}
                className="h-4 w-4 accent-primary"
              />
              Selecionar todas ({fotosFiltradas.length.toLocaleString("pt-BR")})
            </label>
            <span className="text-text-soft">
              Selecionadas: <strong className="text-text">{selecionadas.size.toLocaleString("pt-BR")}</strong>
            </span>
            <button
              type="button"
              onClick={limparSelecao}
              disabled={selecionadas.size === 0}
              className="rounded-lg border border-border px-2.5 py-1.5 font-semibold text-text transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
            >
              Limpar seleção
            </button>
            <button
              type="button"
              onClick={copiarLinksSelecionadas}
              disabled={selecionadas.size === 0}
              className="rounded-lg border border-border px-2.5 py-1.5 font-semibold text-text transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
            >
              {linksCopiados ? "Links copiados!" : "Copiar links"}
            </button>
            <button
              type="button"
              onClick={baixarSelecionadas}
              disabled={selecionadas.size === 0 || Boolean(baixando)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {baixando
                ? `Baixando ${baixando.feitos}/${baixando.total}…`
                : "Baixar selecionadas (.zip)"}
            </button>
            {selecionadas.size > 150 && !baixando ? (
              <span className="w-full text-text-soft">
                Seleção grande: o ZIP pode ter centenas de MB e demorar para montar.
              </span>
            ) : null}
            {baixando ? (
              <progress
                className="h-2 w-full accent-primary"
                max={baixando.total}
                value={baixando.feitos}
                aria-label="Progresso do download das fotos selecionadas"
              />
            ) : null}
            {avisoSelecao ? (
              <span className="w-full font-medium text-primary" role="status" aria-live="polite">
                {avisoSelecao}
              </span>
            ) : null}
          </div>
        ) : null}

        {erroFotos ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-text-soft">
            <p className="font-semibold text-text">{erroFotos}</p>
            <button
              type="button"
              onClick={carregarFotos}
              className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white"
            >
              Tentar carregar de novo
            </button>
          </div>
        ) : !fotosCatalogo ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
            <p className="text-sm text-text-soft">
              {carregandoFotos
                ? "Carregando o acervo de fotos…"
                : "O acervo é carregado quando você chega nesta seção."}
            </p>
            {!carregandoFotos && (
              <button
                type="button"
                onClick={carregarFotos}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Carregar fotos do acervo
              </button>
            )}
          </div>
        ) : fotosFiltradas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
            Nenhuma foto encontrada para “{busca}”.{" "}
            <button type="button" onClick={limparFiltros} className="font-semibold text-primary underline">
              Limpar filtros
            </button>
          </p>
        ) : modoFotos === "bloco" ? (
          <>
            <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 xl:columns-5">
              {fotosVisiveis.map((f, i) => {
                const album = albuns[f[0]];
                const credito = creditos[f[2]] ?? album?.credito ?? "";
                const imgGrande = urlImagem(f[4] || f[5]);
                const imgCartao = urlImagem(f[5] || f[4]);
                const imgMini = urlImagem(f[6] || f[5]);
                const dataFoto = f[3] ? fmtData(f[3]) : album?.data ?? "";
                return (
                  <article
                    key={f[1]}
                    className={`${styles.cardReveal} relative mb-3 break-inside-avoid overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition hover:border-primary/40 hover:shadow-md`}
                  >
                    <label className="absolute left-2 top-2 z-10 inline-flex cursor-pointer items-center justify-center rounded-md bg-black/60 p-1.5 shadow-sm backdrop-blur-sm hover:bg-black/80">
                      <input
                        type="checkbox"
                        checked={selecionadas.has(f[1])}
                        onChange={() => alternarSelecao(f[1])}
                        className="h-4 w-4 accent-primary"
                        aria-label={`Selecionar foto de ${credito}`}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setIndiceLightbox(i)}
                      className={`${styles.painelFoto} block w-full overflow-hidden bg-surface-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                      aria-label={`Abrir foto de ${credito} no álbum ${album?.titulo ?? ""}`}
                    >
                      <img
                        src={imgCartao}
                        srcSet={`${imgMini} 240w, ${imgCartao} 800w${imgGrande && imgGrande !== imgCartao ? `, ${imgGrande} 1024w` : ""}`}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        alt={`Foto de ${credito} — ${album?.titulo ?? "acervo"}`}
                        loading="lazy"
                        decoding="async"
                        className={`${styles.zoomImg} h-auto w-full`}
                      />
                    </button>
                    <div className="space-y-1 p-2.5">
                      <p className="text-xs font-semibold leading-snug text-text">
                        Foto: {credito}
                      </p>
                      <p className="line-clamp-2 text-xs leading-snug text-text-soft [overflow-wrap:anywhere]">
                        {album?.titulo}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-xs text-text-soft">
                        <span>
                          {album?.org} · {dataFoto}
                        </span>
                        <a
                          href={urlOriginal(album, f[1])}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
                        >
                          original
                          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          <span className="sr-only">(Flickr, abre em nova aba)</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {fotosVisiveis.map((f, i) => {
              const album = albuns[f[0]];
              const credito = creditos[f[2]] ?? album?.credito ?? "";
              const imgMini = urlImagem(f[6] || f[5] || f[4]);
              const dataFoto = f[3] ? fmtData(f[3]) : album?.data ?? "";
              return (
                <li key={f[1]} className="flex flex-wrap items-center gap-3 p-3 transition hover:bg-surface-2 sm:flex-nowrap">
                  <input
                    type="checkbox"
                    checked={selecionadas.has(f[1])}
                    onChange={() => alternarSelecao(f[1])}
                    className="h-4 w-4 shrink-0 accent-primary"
                    aria-label={`Selecionar foto de ${credito}`}
                  />
                  <button
                    type="button"
                    onClick={() => setIndiceLightbox(i)}
                    className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    aria-label={`Abrir foto de ${credito} no carrossel`}
                  >
                    <img
                      src={imgMini}
                      alt={`Foto de ${credito} — ${album?.titulo ?? "acervo"}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text">
                      {album?.titulo}
                    </p>
                    <p className="truncate text-xs text-text-soft">
                      Foto: {credito} · {album?.org} · {dataFoto}
                    </p>
                  </div>
                  <span
                    className={`hidden shrink-0 rounded-md px-2 py-0.5 text-xs font-bold uppercase sm:inline ${badgeOrg(album.org)}`}
                  >
                    {album.org}
                  </span>
                  <a
                    href={urlOriginal(album, f[1])}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-text transition hover:border-primary hover:text-primary"
                  >
                    Original
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    <span className="sr-only">(Flickr, abre em nova aba)</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}

        {fotosCatalogo && fotosFiltradas.length > fotosVisiveis.length ? (
          <div className="flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLimite((n) => n + POR_PAGINA)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Carregar mais fotos
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                +{Math.min(POR_PAGINA, fotosFiltradas.length - fotosVisiveis.length)}
              </span>
            </button>
            <p className="text-xs text-text-soft" aria-live="polite">
              Mostrando {fotosVisiveis.length.toLocaleString("pt-BR")} de{" "}
              {fotosFiltradas.length.toLocaleString("pt-BR")} fotos
            </p>
          </div>
        ) : null}
      </section>

      {/* ÁLBUNS DE FOTOS DAS ATIs (Biblioteca FOTOS da Aedas) */}
      <section
        id="albuns-atis"
        aria-labelledby="titulo-albuns-atis"
        className="space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="titulo-albuns-atis"
              className="font-display text-2xl font-semibold text-text"
            >
              Álbuns de fotos das ATIs ({albunsAtisFiltrados.length})
            </h2>
            <p className="max-w-3xl text-sm text-text-soft">
              Álbuns da Biblioteca FOTOS da Aedas no Flickr oficial, com capa, crédito e links
              para o álbum e para a página original. As matérias e notas com fotos ficam na seção
              de publicações, separada dos álbuns.
            </p>
          </div>
        </div>

        {albunsAtisFiltrados.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
            Nenhuma galeria encontrada para “{busca}”.{" "}
            <button
              type="button"
              onClick={limparFiltros}
              className="font-semibold text-primary underline"
            >
              Limpar filtros
            </button>
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {albunsAtisFiltrados.map((g, i) => (
              <article
                key={g.id}
                className={`${styles.cardReveal} group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transform-none`}
                style={{ "--i": Math.min(i, 14) } as CSSProperties}
              >
                <a
                  href={g.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative block aspect-[16/10] overflow-hidden bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  aria-label={`Abrir publicação original de ${g.titulo} (nova aba)`}
                >
                  <img
                    src={g.capa}
                    alt={`${g.tipo === "album" ? "Capa do álbum" : "Foto de destaque da matéria"}: ${g.titulo} — crédito ${g.credito}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className={`${styles.zoomImg} h-full w-full object-cover`}
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm ${badgeOrg(g.org)}`}
                  >
                    {g.org}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
                    {g.tipo === "album"
                      ? `${g.total} fotos`
                      : `publicação · ${g.total} ${g.total === 1 ? "foto" : "fotos"}`}
                  </span>
                </a>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-soft">
                    {g.data}
                    {g.local ? ` · ${g.local}` : ""}
                  </p>
                  <h3 className="font-display text-base font-semibold leading-snug text-text [overflow-wrap:anywhere]">
                    {g.titulo}
                  </h3>
                  <p className="break-words text-xs leading-relaxed text-text-soft">
                    Crédito: {g.credito}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                    {g.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-soft"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <a
                      href={g.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Publicação original
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">(abre em nova aba)</span>
                    </a>
                    {g.pagina ? (
                      <a
                        href={g.pagina}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-text transition hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Página da biblioteca
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span className="sr-only">(abre em nova aba)</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {avisosGalerias.length > 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-4 text-xs leading-relaxed text-text-soft">
            <p className="font-semibold text-text">
              Não importadas por falta de crédito verificável
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {avisosGalerias.map((a) => (
                <li key={a.url}>
                  <strong className="text-text">{a.org}</strong> —{" "}
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {a.titulo}
                  </a>
                  : {a.texto}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* PUBLICAÇÕES DAS ATIs (matérias e notas com fotos) — separadas dos álbuns */}
      <section
        id="publicacoes-atis"
        aria-labelledby="titulo-publicacoes-atis"
        className="space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="titulo-publicacoes-atis"
              className="font-display text-2xl font-semibold text-text"
            >
              Publicações das ATIs ({publicacoesAtisFiltradas.length})
            </h2>
            <p className="max-w-3xl text-sm text-text-soft">
              Matérias e notas com fotos publicadas nos sites oficiais de Aedas, Adai, Guaicuy e
              Nacab — seção separada dos álbuns de fotos. Cada card traz o crédito identificado na
              publicação e o link para a matéria original; publicações sem crédito verificável
              ficaram de fora.
            </p>
          </div>
        </div>

        {publicacoesAtisFiltradas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-soft">
            Nenhuma publicação encontrada para “{busca}”.{" "}
            <button
              type="button"
              onClick={limparFiltros}
              className="font-semibold text-primary underline"
            >
              Limpar filtros
            </button>
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {publicacoesAtisFiltradas.map((g, i) => (
              <CartaoPublicacao key={g.id} g={g} i={i} />
            ))}
          </div>
        )}
      </section>

      {indiceLightbox !== null && fotosFiltradas.length > 0 ? (
        <Lightbox
          fotos={fotosFiltradas}
          indice={Math.min(indiceLightbox, fotosFiltradas.length - 1)}
          albuns={albuns}
          creditos={creditos}
          onMudar={setIndiceLightbox}
          onFechar={() => setIndiceLightbox(null)}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lightbox / carrossel                                                */
/* ------------------------------------------------------------------ */

function Lightbox({
  fotos,
  indice,
  albuns,
  creditos,
  onMudar,
  onFechar,
}: {
  fotos: FotoLinha[];
  indice: number;
  albuns: AlbumFotos[];
  creditos: string[];
  onMudar: (i: number) => void;
  onFechar: () => void;
}) {
  const total = fotos.length;
  const fecharRef = useRef<HTMLButtonElement | null>(null);
  const [erroEm, setErroEm] = useState<number | null>(null);

  const anterior = useCallback(() => onMudar((indice - 1 + total) % total), [indice, total, onMudar]);
  const proxima = useCallback(() => onMudar((indice + 1) % total), [indice, total, onMudar]);

  useEffect(() => {
    fecharRef.current?.focus();
  }, []);

  useEffect(() => {
    const anteriorOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anteriorOverflow;
    };
  }, []);

  const erroImg = erroEm === indice;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onFechar();
      else if (e.key === "ArrowLeft") anterior();
      else if (e.key === "ArrowRight") proxima();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [anterior, proxima, onFechar]);

  const f = fotos[indice];
  const album = albuns[f[0]];
  const credito = creditos[f[2]] ?? album?.credito ?? "";
  const imgPrincipal = urlImagem(f[4] || f[5] || f[6]);
  const imgFallback = urlImagem(f[5] || f[4] || f[6]);
  const dataFoto = f[3] ? fmtData(f[3]) : album?.data ?? "";
  const original = album ? urlOriginal(album, f[1]) : "#";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${indice + 1} de ${total}: ${credito}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div className="flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
            {indice + 1} / {total.toLocaleString("pt-BR")} fotos
          </p>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <a
              href={original}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900 transition hover:bg-white/90"
            >
              Publicação original no Flickr
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              ref={fecharRef}
              type="button"
              onClick={onFechar}
              className="rounded-lg border border-white/20 p-2 text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Fechar visualização"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black">
          <button
            type="button"
            onClick={anterior}
            className="absolute left-2 z-10 rounded-full bg-black/60 p-2.5 text-white transition hover:bg-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-4"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <img
            key={f[1]}
            src={erroImg ? imgFallback : imgPrincipal}
            onError={() => setErroEm(indice)}
            alt={`Foto de ${credito} — ${album?.titulo ?? "acervo"}`}
            className={`${styles.lightboxImg} max-h-[68vh] w-auto max-w-full object-contain`}
          />
          <button
            type="button"
            onClick={proxima}
            className="absolute right-2 z-10 rounded-full bg-black/60 p-2.5 text-white transition hover:bg-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4"
            aria-label="Próxima foto"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2 border-t border-white/10 bg-neutral-950 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {album ? (
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold uppercase ${badgeOrg(album.org)}`}
              >
                {album.org}
              </span>
            ) : null}
            <span className="text-xs text-white/70">{dataFoto}</span>
          </div>
          <p className="break-words font-display text-lg font-semibold leading-snug text-white sm:text-xl">
            {album?.titulo}
          </p>
          <p className="break-words text-sm text-white/85">
            <strong className="font-semibold text-white">Crédito:</strong> Foto: {credito}
            {album?.local ? ` · Local: ${album.local}` : ""}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={original}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Ver publicação original
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            {album ? (
              <a
                href={album.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Abrir álbum completo
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </div>
          <p className="text-xs text-white/55">
            Use as setas ← e → do teclado para navegar; Esc fecha.
          </p>
        </div>
      </div>
    </div>
  );
}
