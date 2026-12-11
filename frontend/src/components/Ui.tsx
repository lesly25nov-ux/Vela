import { Link } from "react-router";
import type { ReactNode } from "react";
import type { Imagen } from "../lib/tipos";

/** Foto responsiva AVIF/WebP con respaldo JPG. Ancho/alto fijos para evitar saltos de diseño (CLS). */
export function Foto({ img, sizes, prioridad = false, className = "" }: { img: Imagen; sizes: string; prioridad?: boolean; className?: string }) {
  const set = (ext: string) => img.anchos.map((w) => `${img.base}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={`${img.base}-800.jpg`}
        alt={img.alt}
        width={800}
        height={Math.round((800 * img.alto) / img.ancho)}
        loading={prioridad ? "eager" : "lazy"}
        decoding={prioridad ? "sync" : "async"}
        {...(prioridad ? { fetchPriority: "high" as const } : {})}
        className={className}
      />
    </picture>
  );
}

/** Foto fija del sitio (portada, nosotros, blog) en /img/sitio: WebP con respaldo JPG. */
export function FotoSitio({ nombre, alt, ancho, alto, className = "", prioridad = false }: { nombre: string; alt: string; ancho: number; alto: number; className?: string; prioridad?: boolean }) {
  return (
    <picture>
      <source type="image/webp" srcSet={`/img/sitio/${nombre}.webp`} />
      <img src={`/img/sitio/${nombre}.jpg`} alt={alt} width={ancho} height={alto} loading={prioridad ? "eager" : "lazy"}
        decoding={prioridad ? "sync" : "async"} {...(prioridad ? { fetchPriority: "high" as const } : {})} className={className} />
    </picture>
  );
}

/** Logo de VELA (vela dorada + palabra). `claro` para el pie de fondo negro. */
export function Logo({ claro = false, className = "h-9 w-auto" }: { claro?: boolean; className?: string }) {
  return <img src={claro ? "/img/marca/logo-vela-claro.svg" : "/img/marca/logo-vela.svg"} alt="VELA" width={234} height={60} className={className} />;
}

/** Marcador visible para datos que el negocio aún no ha confirmado. Nunca se inventa el dato. */
export function Pendiente({ children }: { children: ReactNode }) {
  return <span className="pendiente">[Pendiente: {children}]</span>;
}

export function Migas({ items }: { items: { nombre: string; ruta?: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="py-5 text-xs uppercase tracking-[0.16em] text-humo">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {it.ruta ? <Link className="enlace inline-flex min-h-11 items-center" to={it.ruta}>{it.nombre}</Link> : <span aria-current="page" className="text-noche">{it.nombre}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Encabezado({ sobre, titulo, children }: { sobre?: string; titulo: string; children?: ReactNode }) {
  return (
    <header className="max-w-3xl pb-8 pt-2">
      {sobre && <p className="sobretitulo mb-4">{sobre}</p>}
      <h1 className="text-5xl sm:text-6xl">{titulo}</h1>
      {children && <div className="mt-4 text-lg text-humo">{children}</div>}
    </header>
  );
}

export type NombreIcono = "bolsa" | "buscar" | "menu" | "cerrar" | "whatsapp" | "menos" | "mas" | "flecha" | "flecha-izq" | "diagonal"
  | "instagram" | "correo" | "ubicacion" | "check" | "chispa" | "corazon" | "sol" | "personas" | "camion" | "escudo";
export function Icono({ nombre, className = "size-5" }: { nombre: NombreIcono; className?: string }) {
  const p: Record<string, ReactNode> = {
    bolsa: <path d="M6 7h12l1 13H5L6 7Zm3 0V6a3 3 0 0 1 6 0v1" />,
    buscar: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    cerrar: <path d="M6 6l12 12M18 6 6 18" />,
    menos: <path d="M6 12h12" />,
    mas: <path d="M6 12h12M12 6v12" />,
    flecha: <path d="M5 12h14m-5-5 5 5-5 5" />,
    "flecha-izq": <path d="M19 12H5m5-5-5 5 5 5" />,
    diagonal: <path d="M7 17 17 7m-8 0h8v8" />,
    instagram: <><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r="0.6" /></>,
    correo: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    ubicacion: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
    check: <path d="m5 12.5 4.2 4L19 7" />,
    chispa: <path d="M12 3.5 13.8 10l6.2 2-6.2 2L12 20.5 10.2 14 4 12l6.2-2L12 3.5Z" />,
    corazon: <path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10Z" />,
    sol: <><circle cx="12" cy="12" r="3.5" /><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
    personas: <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15.5 6a3 3 0 0 1 0 5.5M17 14a5 5 0 0 1 3.5 5" /></>,
    camion: <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
    escudo: <path d="M12 3.5 19 6v6c0 4.2-3 7.3-7 8.5-4-1.2-7-4.3-7-8.5V6l7-2.5Zm-3 8.7 2.2 2.1L15.5 10" />,
    whatsapp: <path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20Zm5-11c0 3.5 2.5 6 6 6l1.2-1.6-2-1-1 .8a4 4 0 0 1-2.4-2.4l.8-1-1-2L9 9Z" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {p[nombre]}
    </svg>
  );
}
