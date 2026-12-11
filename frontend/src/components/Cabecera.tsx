import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useCarrito } from "../features/cart/CarritoContext";
import { categorias, negocio } from "../lib/catalogo";
import { Icono, Logo } from "./Ui";

/** Menú del sitio de VELA (como en el PDF): Inicio, Nosotros, Vestidos, Mini blogs y Contacto. */
const MENU = [
  { ruta: "/", nombre: "Inicio" },
  { ruta: "/nosotros", nombre: "Nosotros" },
  { ruta: "/vestidos", nombre: "Vestidos" },
  { ruta: "/blog", nombre: "Mini blogs" },
  { ruta: "/contacto", nombre: "Contacto" },
];

export function Cabecera() {
  const { unidades } = useCarrito();
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const loc = useLocation();
  const navegar = useNavigate();

  useEffect(() => setAbierto(false), [loc.pathname]);
  useEffect(() => {
    document.body.style.overflow = abierto ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto]);

  const activo = (ruta: string) => (ruta === "/vestidos" ? loc.pathname.startsWith("/vestidos") || loc.pathname.startsWith("/categoria") || loc.pathname.startsWith("/producto")
    : ruta === "/blog" ? loc.pathname.startsWith("/blog") : loc.pathname === ruta);

  return (
    <header className="sticky top-0 z-40 border-b border-linea/70 bg-crema/95 backdrop-blur supports-[backdrop-filter]:bg-crema/85">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-full focus:bg-vino focus:px-4 focus:py-3 focus:text-perla">
        Saltar al contenido
      </a>
      <div className="contenedor flex h-16 items-center justify-between gap-4 sm:h-20">
        <button type="button" className="-ml-2 grid size-11 place-items-center lg:hidden" aria-label="Abrir menú" aria-expanded={abierto}
          aria-controls="menu-movil" onClick={() => setAbierto(true)}>
          <Icono nombre="menu" className="size-6" />
        </button>

        <Link to="/" className="flex min-h-11 shrink-0 items-center" aria-label={`${negocio.nombre}, ir al inicio`}>
          <Logo className="h-8 w-auto sm:h-9" />
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-9 text-[0.75rem] font-medium uppercase tracking-[0.22em]">
            {MENU.map((e) => (
              <li key={e.ruta}>
                <NavLink to={e.ruta} aria-current={activo(e.ruta) ? "page" : undefined}
                  className={`py-2 transition-colors hover:text-vino ${activo(e.ruta) ? "text-oro-oscuro" : "text-noche"}`}>
                  {e.nombre}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <form role="search" className="hidden items-center rounded-full border border-linea bg-perla/60 pl-4 xl:flex" onSubmit={(e) => { e.preventDefault(); if (q.trim()) navegar(`/buscar?q=${encodeURIComponent(q.trim())}`); }}>
            <label htmlFor="buscar-cabecera" className="sr-only">Buscar vestidos</label>
            <input id="buscar-cabecera" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-10 w-28 bg-transparent text-sm focus:outline-none" />
            <button type="submit" className="grid size-11 place-items-center" aria-label="Buscar"><Icono nombre="buscar" /></button>
          </form>
          <Link to="/buscar" className="grid size-11 place-items-center xl:hidden" aria-label="Buscar"><Icono nombre="buscar" /></Link>
          <Link to="/carrito" className="relative grid size-11 place-items-center" aria-label={`Carrito, ${unidades} ${unidades === 1 ? "prenda" : "prendas"}`}>
            <Icono nombre="bolsa" className="size-6" />
            {unidades > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-vino px-1 text-[0.7rem] leading-5 text-perla">{unidades}</span>
            )}
          </Link>
          <Link to="/vestidos" className="boton ml-1 hidden !min-h-10 !px-6 sm:inline-flex">Comprar</Link>
        </div>
      </div>

      {/* Menú móvil */}
      <div id="menu-movil" className={`fixed inset-0 z-50 lg:hidden ${abierto ? "" : "pointer-events-none"}`} aria-hidden={!abierto} inert={!abierto}>
        <div className={`absolute inset-0 bg-noche/40 transition-opacity ${abierto ? "opacity-100" : "opacity-0"}`} onClick={() => setAbierto(false)} />
        <div role="dialog" aria-modal="true" aria-label="Menú"
          className={`absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-crema p-6 shadow-xl transition-transform ${abierto ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between">
            <Logo className="h-8 w-auto" />
            <button type="button" className="grid size-11 place-items-center" aria-label="Cerrar menú" onClick={() => setAbierto(false)} tabIndex={abierto ? 0 : -1}>
              <Icono nombre="cerrar" className="size-6" />
            </button>
          </div>
          <ul className="mt-8 space-y-1">
            {MENU.map((e) => (
              <li key={e.ruta}>
                <Link to={e.ruta} tabIndex={abierto ? 0 : -1} className="block py-2.5 font-serif text-3xl">{e.nombre}</Link>
              </li>
            ))}
          </ul>
          <p className="sobretitulo mt-8">Estilos</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 text-sm">
            {categorias.map((c) => (
              <li key={c.slug}><Link tabIndex={abierto ? 0 : -1} className="block py-2.5" to={`/categoria/${c.slug}`}>{c.nombre}</Link></li>
            ))}
          </ul>
          <ul className="mt-auto space-y-1 border-t border-linea pt-6 text-sm">
            <li><Link tabIndex={abierto ? 0 : -1} className="block py-2.5" to="/guia-de-tallas">Guía de tallas</Link></li>
            <li><Link tabIndex={abierto ? 0 : -1} className="block py-2.5" to="/seguimiento">Seguir mi pedido</Link></li>
          </ul>
        </div>
      </div>
    </header>
  );
}
