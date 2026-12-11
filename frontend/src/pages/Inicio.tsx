import { useEffect } from "react";
import { Link } from "react-router";
import { Rejilla } from "../components/TarjetaProducto";
import { FotoSitio, Icono } from "../components/Ui";
import { evento, itemGA } from "../lib/analytics";
import { BotonWhatsApp } from "../components/WhatsApp";
import { articulos, fechaLarga } from "../lib/blog";
import { categorias, destacados, enlaceWhatsApp, negocio, productos, productosDeCategoria } from "../lib/catalogo";
import { Seo, ldOrganizacion, ldSitioWeb } from "../lib/seo";

const SECUNDARIO = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-perla/40 px-8 text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-perla hover:border-oro hover:text-oro";
const VALORES = ["Elegancia", "Feminidad", "Modernidad", "Confianza", "Comodidad"];

/** Sello circular de la portada: «TU ESENCIA · VELA · TU ESTILO». */
function Sello() {
  return (
    <Link to="/nosotros" aria-label="Conoce VELA" className="group absolute -bottom-8 left-2 grid size-28 place-items-center rounded-full bg-perla shadow-[0_12px_30px_-10px_rgba(22,20,20,.35)] sm:-left-10 sm:size-32">
      <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 size-full motion-safe:animate-[spin_24s_linear_infinite]">
        <defs><path id="circulo-sello" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" /></defs>
        <text className="fill-noche font-sans text-[10.5px] font-semibold uppercase tracking-[0.32em]"><textPath href="#circulo-sello">Tu esencia · VELA · Tu estilo ·</textPath></text>
      </svg>
      <Icono nombre="diagonal" className="size-5 text-oro-oscuro transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

export default function Inicio() {
  const favoritos = (destacados().length >= 4 ? destacados() : productos).slice(0, 8);

  useEffect(() => {
    evento("view_item_list", { item_list_id: "destacados", item_list_name: "Destacados", items: favoritos.map((p) => itemGA(p)) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Seo titulo="VELA | Vestidos casuales para mujer en Riobamba, Ecuador" ruta="/"
        descripcion="Vestidos casuales para mujer que combinan comodidad, elegancia y personalidad. Tallas S a XL, compra en línea y envíos a todo Ecuador."
        jsonLd={[ldOrganizacion(), ldSitioWeb()]} />

      {/* Portada */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[36rem] rounded-full bg-[radial-gradient(circle,#f1e4c9_0%,transparent_65%)] opacity-70" />
        <div className="contenedor relative grid items-center gap-14 pb-24 pt-10 md:grid-cols-12 md:pt-16">
          <div className="md:col-span-6 lg:col-span-7">
            <p className="sobretitulo mb-6">Vestidos casuales · {negocio.ciudad}, Ecuador</p>
            <h1 className="text-[3.6rem] leading-[0.98] sm:text-7xl lg:text-[6.2rem]">
              VELA
              <span className="block italic text-vino">Tu estilo,</span>
              <span className="block italic text-vino">tu esencia.</span>
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-humo">{negocio.subtitulo}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/vestidos" className="boton">Explorar colección</Link>
              <a href="#estilos" className="boton-claro">Conocer nuestros estilos <Icono nombre="flecha" className="size-4" /></a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md md:col-span-6 lg:col-span-5">
            <div className="overflow-hidden rounded-t-full rounded-b-3xl bg-noche">
              <FotoSitio nombre="hero" alt="Mujer con vestido tipo jumper de punto café, sobre fondo oscuro" ancho={370} alto={487} prioridad
                className="aspect-[4/5] w-full object-cover object-top" />
            </div>
            <Sello />
          </div>
        </div>
      </section>

      {/* Cinta de valores */}
      <section aria-label="Valores de VELA" className="overflow-hidden border-y border-linea bg-lino py-5">
        <div className="cinta flex w-max gap-10 whitespace-nowrap font-serif text-3xl italic text-noche/85 sm:text-4xl">
          {[0, 1].map((k) => (
            <span key={k} aria-hidden={k === 1} className="flex gap-10">
              {[...VALORES, ...VALORES].map((v, i) => <span key={i} className="flex items-center gap-10">{v}<span className="size-1.5 rounded-full bg-oro not-italic" /></span>)}
            </span>
          ))}
        </div>
      </section>

      {/* Nuevas tendencias */}
      <section className="contenedor grid items-center gap-14 py-24 md:grid-cols-2" aria-labelledby="titulo-tendencias">
        <div className="relative max-w-md">
          <FotoSitio nombre="tendencias" alt="Mujer con traje sastre color camel en tonos nude" ancho={432} alto={514} className="aspect-[5/6] w-full rounded-3xl object-cover" />
          <p className="absolute -bottom-6 right-0 rounded-2xl bg-noche px-6 py-4 text-perla sm:-right-10">
            <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-oro">Colección</span>
            <span className="font-serif text-2xl italic">Vestidos casuales</span>
          </p>
        </div>
        <div>
          <p className="sobretitulo mb-4">Nuevas tendencias</p>
          <h2 id="titulo-tendencias" className="text-5xl sm:text-6xl">Lo que viene, <em className="!text-oro-oscuro">llega suave</em></h2>
          <p className="mt-6 max-w-lg leading-relaxed text-humo">Lino natural, tonos nude y vino, siluetas que respiran. Las nuevas tendencias de VELA llegan pensadas para el clima y el ritmo de la mujer ecuatoriana: versátiles de día, refinadas de noche.</p>
          <ul className="mt-6 space-y-3 text-humo">
            {["Lino natural y telas que transpiran", "Paleta nude, rosa palo y vino profundo", "Siluetas midi y fluidas para todo cuerpo"].map((t) => (
              <li key={t} className="flex items-center gap-3"><span aria-hidden="true" className="size-1.5 rounded-full bg-oro" />{t}</li>
            ))}
          </ul>
          <Link to="/blog/tendencias-tonos-nude-y-vino" className="enlace-flecha mt-8">Descubrir tendencias <Icono nombre="flecha" className="size-4" /></Link>
        </div>
      </section>

      {/* Favoritos */}
      <section className="bg-lino/70 py-24" aria-labelledby="titulo-favoritos">
        <div className="contenedor">
          <p className="sobretitulo mb-4">Vestidos destacados</p>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <h2 id="titulo-favoritos" className="text-5xl sm:text-6xl">Los favoritos <em>de la casa</em></h2>
            <Link to="/vestidos" className="enlace-flecha">Ver todos <Icono nombre="flecha" className="size-4" /></Link>
          </div>
          <Rejilla productos={favoritos} lista="Destacados" />
        </div>
      </section>

      {/* Estilos (categorías) */}
      <section id="estilos" className="contenedor scroll-mt-24 py-24" aria-labelledby="titulo-estilos">
        <p className="sobretitulo mb-4">Colección de vestidos casuales</p>
        <h2 id="titulo-estilos" className="max-w-3xl text-5xl sm:text-6xl">{categorias.length} estilos, <em className="!text-oro-oscuro">una sola esencia: la tuya</em></h2>
        <ul className="mt-12 divide-y divide-linea border-y border-linea">
          {categorias.map((c, i) => {
            const lista = productosDeCategoria(c.slug);
            return (
              <li key={c.slug}>
                <Link to={`/categoria/${c.slug}`} className="group grid min-h-20 grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-5 sm:grid-cols-[3rem_1fr_auto_auto]">
                  <span className="font-sans text-xs text-humo">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-serif text-3xl transition-colors group-hover:text-vino sm:text-4xl">{c.nombre}</span>
                  <span className="hidden text-sm text-humo sm:block">{lista.length} prendas · desde ${Math.min(...lista.map((p) => p.precio)).toFixed(2)}</span>
                  <Icono nombre="flecha" className="size-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Mini blogs */}
      <section className="contenedor pb-24" aria-labelledby="titulo-blog">
        <p className="sobretitulo mb-4">Mini blogs</p>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <h2 id="titulo-blog" className="text-5xl sm:text-6xl">Ideas para <em>vestir tu día</em></h2>
          <Link to="/blog" className="enlace-flecha">Leer todos <Icono nombre="flecha" className="size-4" /></Link>
        </div>
        <ul className="grid gap-8 md:grid-cols-3">
          {articulos.slice(0, 3).map((a) => (
            <li key={a.slug}>
              <Link to={`/blog/${a.slug}`} className="group block">
                <div className="overflow-hidden rounded-3xl"><FotoSitio nombre={a.foto} alt={a.alt} ancho={695} alto={387} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></div>
                <p className="sobretitulo mt-5 !text-[0.62rem]">{fechaLarga(a.fecha)} · {a.minutos} min de lectura</p>
                <h3 className="mt-2 font-serif text-2xl leading-snug group-hover:text-vino">{a.titulo}</h3>
                <p className="mt-2 text-sm text-humo">{a.resumen}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Llamado final */}
      <section className="contenedor" aria-labelledby="titulo-esencia">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-vino px-6 py-20 text-center text-perla sm:px-12">
          <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none font-serif text-[30vw] leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,.08)] lg:text-[18rem]">VELA</p>
          <p className="relative text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-oro">Compra fácil y segura</p>
          <h2 id="titulo-esencia" className="relative mt-4 text-5xl sm:text-6xl">¿Lista para encontrar <em className="!text-oro">tu esencia</em>?</h2>
          <p className="relative mx-auto mt-5 max-w-xl text-perla/80">Elige tu vestido, tu talla y tu color, y paga en línea. Si tienes dudas, te asesoramos personalmente por WhatsApp.</p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/vestidos" className="boton-perla">Ver la colección</Link>
            {enlaceWhatsApp("x") ? (
              <BotonWhatsApp ubicacion="inicio" mensaje={`Hola ${negocio.nombre}, quiero asesoría para elegir un vestido.`} className={SECUNDARIO}>
                Hablar con VELA
              </BotonWhatsApp>
            ) : <Link to="/contacto" className={SECUNDARIO}>Hablar con VELA</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
