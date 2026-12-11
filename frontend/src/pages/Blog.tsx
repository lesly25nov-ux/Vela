import { Link, useParams } from "react-router";
import { Encabezado, FotoSitio, Icono, Migas } from "../components/Ui";
import { articuloPorSlug, articulos, fechaLarga, type Articulo as TArticulo } from "../lib/blog";
import { Seo, ldMigas } from "../lib/seo";
import NoEncontrado from "./NoEncontrado";

const ALTO: Record<string, number> = { "blog-oficina": 317 };

function Tarjeta({ a }: { a: TArticulo }) {
  return (
    <Link to={`/blog/${a.slug}`} className="group block">
      <div className="overflow-hidden rounded-3xl">
        <FotoSitio nombre={a.foto} alt={a.alt} ancho={695} alto={ALTO[a.foto] ?? 387} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      </div>
      <p className="sobretitulo mt-5 !text-[0.62rem]">{fechaLarga(a.fecha)} · {a.minutos} min de lectura</p>
      <h2 className="mt-2 font-serif text-2xl leading-snug group-hover:text-vino">{a.titulo}</h2>
      <p className="mt-2 text-sm text-humo">{a.resumen}</p>
      <span className="enlace-flecha mt-4">Leer <Icono nombre="flecha" className="size-4" /></span>
    </Link>
  );
}

export function Blog() {
  return (
    <div className="contenedor pb-20">
      <Seo titulo="Mini blogs de moda | VELA" ruta="/blog"
        descripcion="Ideas para combinar vestidos casuales, tendencias de color, telas frescas y guía de siluetas. Mini blogs de VELA."
        jsonLd={[ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Mini blogs", ruta: "/blog" }])]} />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Mini blogs" }]} />
      <Encabezado sobre="Mini blogs" titulo="Ideas para vestir tu día"><p>Consejos breves para combinar, elegir tu talla y llevar las tendencias a tu estilo.</p></Encabezado>
      <ul className="mt-6 grid gap-x-8 gap-y-14 md:grid-cols-2">
        {articulos.map((a) => <li key={a.slug}><Tarjeta a={a} /></li>)}
      </ul>
    </div>
  );
}

export function Articulo() {
  const { slug = "" } = useParams();
  const a = articuloPorSlug(slug);
  if (!a) return <NoEncontrado />;
  const ruta = `/blog/${a.slug}`;
  const otros = articulos.filter((x) => x.slug !== a.slug).slice(0, 3);
  return (
    <>
      <Seo titulo={`${a.titulo} | VELA`} ruta={ruta} descripcion={a.resumen} imagen={`/img/sitio/${a.foto}.jpg`}
        jsonLd={[ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Mini blogs", ruta: "/blog" }, { nombre: a.titulo, ruta }]),
          { "@context": "https://schema.org", "@type": "BlogPosting", headline: a.titulo, datePublished: a.fecha, description: a.resumen }]} />
      <article className="contenedor max-w-3xl pb-16">
        <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Mini blogs", ruta: "/blog" }, { nombre: a.titulo }]} />
        <p className="sobretitulo mb-4">{fechaLarga(a.fecha)} · {a.minutos} min de lectura</p>
        <h1 className="text-4xl leading-tight sm:text-6xl">{a.titulo}</h1>
        <p className="mt-5 text-lg text-humo">{a.resumen}</p>
        <FotoSitio nombre={a.foto} alt={a.alt} ancho={695} alto={ALTO[a.foto] ?? 387} prioridad className="mt-10 w-full rounded-3xl object-cover" />
        <div className="mt-10 space-y-6 text-lg leading-relaxed text-noche/90">
          {a.parrafos.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="mt-14 rounded-[2rem] bg-vino px-6 py-12 text-center text-perla">
          <p className="font-serif text-4xl">¿Te inspiró? <em className="!text-oro">Encuentra tu vestido.</em></p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={a.enlace.ruta} className="boton-perla">{a.enlace.texto}</Link>
            <Link to="/vestidos" className="inline-flex min-h-12 items-center rounded-full border border-perla/40 px-8 text-[0.8rem] font-semibold uppercase tracking-[0.16em] hover:border-oro hover:text-oro">Toda la colección</Link>
          </div>
        </div>
      </article>
      <section className="contenedor pb-20" aria-labelledby="titulo-mas">
        <h2 id="titulo-mas" className="mb-10 text-4xl sm:text-5xl">Más <em>mini blogs</em></h2>
        <ul className="grid gap-8 md:grid-cols-3">{otros.map((x) => <li key={x.slug}><Tarjeta a={x} /></li>)}</ul>
      </section>
    </>
  );
}
