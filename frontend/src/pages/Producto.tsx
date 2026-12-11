import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Dialogo } from "../components/Dialogo";
import { TablaTallas } from "../components/TablaTallas";
import { BotonWhatsApp } from "../components/WhatsApp";
import { eventoVerCarrito } from "../features/cart/vistaCarrito";
import { Muestra, Rejilla } from "../components/TarjetaProducto";
import { Foto, Icono, Migas } from "../components/Ui";
import { useCarrito } from "../features/cart/CarritoContext";
import { evento, itemGA, varianteGA } from "../lib/analytics";
import { PROTEGIDO } from "../lib/zonaProtegida";
import { api } from "../lib/api";
import { coloresDe } from "../lib/colores";
import { dinero, negocio, productoPorSlug, productos, productosDeCategoria } from "../lib/catalogo";
import { Seo, ldMigas, ldProducto } from "../lib/seo";
import NoEncontrado from "./NoEncontrado";

/** Ideas de combinación: se toman de la descripción larga (frases que empiezan con «Combínalo» o «Úsalo»). */
function ideasDeCombinacion(texto: string): string[] {
  const frase = texto.split(/(?<=\.)\s+/).find((f) => /^(Combínalo|Úsalo|Para la oficina|De día)/.test(f));
  if (!frase) return [];
  return frase.replace(/^(Combínalo|Úsalo)\s+/, "").replace(/\.$/, "")
    .split(/;\s*|,\s*(?:o|y)\s+(?=con\s)|\s+o\s+(?=con\s)/).map((s) => s.trim()).filter((s) => s.length > 8)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 3);
}

export default function Producto() {
  const { slug = "" } = useParams();
  const p = productoPorSlug(slug);
  const { agregar, estado } = useCarrito();
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries((p?.variantes ?? []).map((v) => [v.sku, v.stock ?? 0])));
  const colores = p ? coloresDe(p) : [];
  const [color, setColor] = useState<string | null>(colores[0] ?? null);
  const [sku, setSku] = useState<string>("");
  const [error, setError] = useState("");
  const [agregado, setAgregado] = useState(false);
  const [guia, setGuia] = useState(false);
  const [panel, setPanel] = useState(false);
  const navegar = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!p) return;
    setSku(""); setColor(coloresDe(p)[0] ?? null); setAgregado(false); setGuia(false); setPanel(false);
    evento("view_item", { value: p.precio, items: [itemGA(p)] });
    api.stock(p.slug).then((r) => setStock(Object.fromEntries(r.variantes.map((v) => [v.sku, v.stock])))).catch(() => undefined);
  }, [p?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <NoEncontrado />;
  const enCarrito = (s: string) => estado.items.find((i) => i.sku === s)?.cantidad ?? 0;
  const relacionados = [...productosDeCategoria(p.categoria), ...productos.filter((x) => x.destacado)]
    .filter((x, i, a) => x.slug !== p.slug && a.findIndex((y) => y.slug === x.slug) === i).slice(0, 4);
  const variantesColor = p.variantes.filter((v) => !color || v.color === color);
  const variante = p.variantes.find((v) => v.sku === sku);
  const disponible = p.variantes.some((v) => (stock[v.sku] ?? 0) > 0);
  const ideas = ideasDeCombinacion(p.descripcion_larga);
  const stockDemo = p.variantes.some((v) => (v as { stock_demo?: boolean }).stock_demo);

  const alAgregar = () => {
    if (!sku) { setError("Elige una talla."); return; }
    if (enCarrito(sku) >= (stock[sku] ?? 0)) { setError("Ya tienes en el carrito todas las unidades disponibles de esta talla."); return; }
    setError(""); agregar(sku, 1); setAgregado(true); setPanel(true);
  };
  const elegirColor = (c: string) => {
    setColor(c); setAgregado(false); setError("");
    const misma = p.variantes.find((v) => v.color === c && v.talla === variante?.talla);
    setSku(misma && (stock[misma.sku] ?? 0) > 0 ? misma.sku : "");
  };
  const abrirGuia = () => { setGuia(true); evento("size_guide_view", { item_id: p.id, item_name: p.nombre, pagina_origen: pathname }); };
  const verCarrito = () => {
    eventoVerCarrito(estado.items);
    navegar("/carrito", { state: { vistaRegistrada: true } });   // /carrito no lo repite
  };
  const mensajeTalla = `Hola ${negocio.nombre}, TALLA: quiero asesoría de talla para «${p.nombre}»${color ? ` en ${color.toLowerCase()}` : ""}.`;

  return (
    <div className="contenedor">
      <Seo titulo={p.seo_titulo ?? `${p.nombre} | VELA`} descripcion={p.seo_descripcion ?? p.descripcion_corta}
        ruta={`/producto/${p.slug}`} imagen={`${p.imagenes[0]?.base}-800.jpg`} tipo="product"
        jsonLd={[ldProducto(p), ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: p.categoria_nombre, ruta: `/categoria/${p.categoria}` }, { nombre: p.nombre, ruta: `/producto/${p.slug}` }])]} />
      <Migas items={[{ nombre: "Vestidos", ruta: "/vestidos" }, { nombre: p.categoria_nombre, ruta: `/categoria/${p.categoria}` }, { nombre: p.nombre }]} />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        {/* Galería */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-[2rem] bg-lino">
            <Foto img={p.imagenes[0]} prioridad sizes="(min-width:1024px) 46vw, 100vw" className="aspect-[4/5] w-full object-cover object-top" />
          </div>
          {negocio.boceto && <p className="mt-3 text-xs text-humo">Foto genérica de referencia para el boceto. La prenda real puede variar.</p>}
        </div>

        {/* Información de compra */}
        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-28">
            <p className="flex flex-wrap items-center gap-3">
              <span className={disponible ? "insignia" : "insignia-oscura"}>{disponible ? "Disponible" : "Agotado"}</span>
              <Link to={`/categoria/${p.categoria}`} className="sobretitulo hover:text-vino">{p.categoria_nombre}</Link>
            </p>
            <h1 className="mt-4 text-5xl sm:text-6xl">{p.nombre}</h1>
            <p className="mt-4 font-serif text-3xl">
              {p.precio_anterior && <s className="mr-3 text-xl text-humo">{dinero(p.precio_anterior)}</s>}
              {dinero(p.precio)} <span className="font-sans text-sm text-humo">USD · IVA incluido</span>
            </p>
            <p className="mt-5 leading-relaxed text-humo">{p.descripcion_corta}</p>

            <div id="zona-compra">
              {colores.length > 0 && (
                <fieldset className="mt-8">
                  <legend className="sobretitulo mb-3">Color: <span className="font-sans normal-case tracking-normal text-noche">{color}</span></legend>
                  <div className="flex flex-wrap gap-2">
                    {colores.map((c) => (
                      <label key={c} title={c} className={`grid size-12 cursor-pointer place-items-center rounded-full border-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-vino ${color === c ? "border-oro" : "border-transparent hover:border-linea"}`}>
                        <input type="radio" name="color" value={c} checked={color === c} onChange={() => elegirColor(c)} className="sr-only" />
                        <Muestra color={c} className="size-8" /><span className="sr-only">{c}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <fieldset className="mt-6">
                <legend className="flex w-full items-center justify-between">
                  <span className="sobretitulo">Elige tu talla {variante && <span className="font-sans normal-case tracking-normal text-noche">{variante.talla}</span>}</span>
                  <button type="button" onClick={abrirGuia} aria-haspopup="dialog" className="enlace inline-flex min-h-11 items-center text-sm text-humo">Guía de tallas</button>
                </legend>
                <div className="flex flex-wrap gap-3">
                  {variantesColor.map((v) => {
                    const s = stock[v.sku] ?? 0;
                    return (
                      <label key={v.sku} className={`relative grid size-12 cursor-pointer place-items-center rounded-full border text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-vino
                        ${s === 0 ? "cursor-not-allowed border-linea text-humo/60 line-through" : sku === v.sku ? "border-noche bg-noche text-perla" : "border-linea bg-perla hover:border-noche"}`}>
                        <input type="radio" name="talla" value={v.sku} disabled={s === 0} checked={sku === v.sku}
                          onChange={() => {
                            setSku(v.sku); setError(""); setAgregado(false);
                            evento("select_size", { item_id: p.id, item_name: p.nombre, item_variant: varianteGA(v) });
                          }} className="sr-only" />
                        {v.talla}<span className="sr-only">{s === 0 ? " (agotada)" : ""}</span>
                      </label>
                    );
                  })}
                </div>
                {sku && (stock[sku] ?? 0) > 0 && (stock[sku] ?? 0) <= 2 && !stockDemo && <p className="mt-2 text-sm text-humo">Quedan {stock[sku]} en esta talla.</p>}
              </fieldset>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <button type="button" className="boton w-full" onClick={alAgregar} id="boton-agregar" {...PROTEGIDO}>
                  <Icono nombre="bolsa" className="size-4" /> Agregar al carrito
                </button>
                <BotonWhatsApp ubicacion="ficha" palabra="TALLA" className="boton-claro w-full" mensaje={mensajeTalla}>Asesoría de talla</BotonWhatsApp>
              </div>
              <p role="status" aria-live="polite" className={`mt-2 min-h-6 text-sm ${error ? "text-alerta" : "text-ok"}`}>
                {error || (agregado ? <>Agregado. <Link to="/carrito" className="enlace text-noche">Ver carrito</Link></> : "")}
              </p>
              <ul className="mt-2 space-y-2 text-xs text-humo">
                <li className="flex items-center gap-2"><Icono nombre="camion" className="size-4 text-oro-oscuro" />Envíos a todo Ecuador. Costo y tiempo: <span className="pendiente !text-[0.6rem]">por confirmar</span></li>
                <li className="flex items-center gap-2"><Icono nombre="escudo" className="size-4 text-oro-oscuro" />Pago seguro en la pasarela: la tienda nunca ve los datos de tu tarjeta.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Características y cómo combinarlo (como en el sitio en PDF) */}
      <div className="mt-16 grid gap-6 lg:grid-cols-2">
        <section className="rounded-[2rem] bg-lino p-8 sm:p-10" aria-labelledby="caracteristicas">
          <h2 id="caracteristicas" className="text-3xl">Características</h2>
          <ul className="mt-5 space-y-3">
            {p.especificaciones.map((e) => (
              <li key={e} className="flex gap-3 text-humo"><Icono nombre="check" className="mt-1 size-4 shrink-0 text-oro-oscuro" />{e.charAt(0).toUpperCase() + e.slice(1)}</li>
            ))}
          </ul>
          {p.cuidados && <p className="mt-5 border-t border-linea pt-4 text-sm text-humo"><strong className="font-semibold text-noche">Cuidados: </strong>{p.cuidados}</p>}
        </section>
        <section className="rounded-[2rem] bg-rosa p-8 sm:p-10" aria-labelledby="combinar">
          <h2 id="combinar" className="text-3xl">Cómo <em>combinarlo</em></h2>
          {ideas.length ? (
            <ul className="mt-5 space-y-3">
              {ideas.map((i) => <li key={i} className="flex gap-3 text-humo"><span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-vino" />{i}</li>)}
            </ul>
          ) : <p className="mt-5 text-humo">Escríbenos la palabra <strong className="text-noche">LOOK</strong> por WhatsApp y te ayudamos a combinarlo.</p>}
        </section>
      </div>

      <div className="mt-6 divide-y divide-linea border-y border-linea">
        <details className="group py-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">Descripción completa<span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span></summary>
          <p className="mt-2 max-w-3xl leading-relaxed text-humo">{p.descripcion_larga}</p>
        </details>
        <details className="group py-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">Envíos y cambios<span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span></summary>
          <p className="mt-2 max-w-3xl text-humo">Enviamos a todo Ecuador. <span className="pendiente">[Pendiente: courier, costos y tiempos]</span> <span className="pendiente">[Pendiente: política de cambios]</span>{" "}
            <Link to="/envios" className="enlace text-noche">Más información</Link></p>
        </details>
        {p.preguntas.map((q) => (
          <details key={q.pregunta} className="group py-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">{q.pregunta}<span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span></summary>
            <p className="mt-2 max-w-3xl text-humo">{q.respuesta}</p>
          </details>
        ))}
      </div>

      <Dialogo abierto={guia} alCerrar={() => setGuia(false)} sobre={`Tallas ${negocio.guia_tallas.tallas.join(", ")}`} titulo="Guía de tallas">
        <TablaTallas />
        <p className="mt-4 text-sm text-humo">¿Entre dos tallas? En tejidos elásticos quédate con tu talla habitual; en telas fluidas, si te gusta más relajado, sube una talla. O escríbenos la palabra <strong className="text-noche">TALLA</strong>.</p>
        <div className="mt-4">
          <BotonWhatsApp ubicacion="ficha" palabra="TALLA" className="boton w-full" mensaje={mensajeTalla}>Pedir asesoría de talla</BotonWhatsApp>
        </div>
      </Dialogo>

      <Dialogo abierto={panel && !!variante} alCerrar={() => setPanel(false)} variante="lateral" sobre="Listo" titulo="Agregado al carrito">
        {variante && (
          <div className="flex gap-4 border-y border-linea py-4">
            {p.imagenes[0] && <Foto img={p.imagenes[0]} sizes="96px" className="aspect-[4/5] w-24 shrink-0 rounded-xl object-cover object-top" />}
            <div className="space-y-1">
              <p className="font-serif text-xl leading-snug">{p.nombre}</p>
              <p className="text-sm text-humo">Talla <strong className="text-noche">{variante.talla}</strong>{variante.color && <> · {variante.color}</>}</p>
              <p>{dinero(variante.precio ?? p.precio)} <span className="text-sm text-humo">IVA incluido</span></p>
            </div>
          </div>
        )}
        <div className="mt-6 grid gap-3">
          <button type="button" className="boton w-full" onClick={verCarrito} data-autofoco>Ver carrito</button>
          <button type="button" className="boton-claro w-full" onClick={() => setPanel(false)}>Seguir comprando</button>
        </div>
      </Dialogo>

      {relacionados.length > 0 && (
        <section className="pt-24" aria-labelledby="relacionados">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 id="relacionados" className="text-4xl sm:text-5xl">Completa tu <em className="!text-oro-oscuro">mirada</em></h2>
            <Link to="/vestidos" className="enlace-flecha">Ver catálogo <Icono nombre="flecha" className="size-4" /></Link>
          </div>
          <Rejilla productos={relacionados} lista="Relacionados" />
        </section>
      )}
    </div>
  );
}
