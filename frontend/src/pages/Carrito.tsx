import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { eventoVerCarrito } from "../features/cart/vistaCarrito";
import { Foto, Icono, Migas } from "../components/Ui";
import { useCarrito } from "../features/cart/CarritoContext";
import { evento, itemGA } from "../lib/analytics";
import { api, type Cotizacion } from "../lib/api";
import { dinero, varianteMap } from "../lib/catalogo";
import { Seo } from "../lib/seo";
import { PROTEGIDO } from "../lib/zonaProtegida";

/** Pide la cotización al servidor cada vez que cambia el carrito. */
export function useCotizacion(extra: object = {}) {
  const { estado } = useCarrito();
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const clave = JSON.stringify([estado.items, extra]);
  useEffect(() => {
    if (!estado.items.length) { setCot(null); return; }
    let vigente = true;
    setCargando(true);
    const t = setTimeout(() => {
      api.cotizar({ items: estado.items, ...extra })
        .then((c) => { if (vigente) { setCot(c); setError(""); } })
        .catch((e) => vigente && setError(e.message))
        .finally(() => vigente && setCargando(false));
    }, 250);
    return () => { vigente = false; clearTimeout(t); };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return { cot, error, cargando };
}

export default function Carrito() {
  const { estado, cambiar, quitar, unidades } = useCarrito();
  const { cot, error, cargando } = useCotizacion();
  const navegar = useNavigate();
  const { state } = useLocation();
  const registrado = useRef(false);
  useEffect(() => {
    // view_cart una sola vez por visita; si se llegó desde «Ver carrito» del panel, ya se registró allí.
    if (registrado.current || !estado.id) return;   // espera a que el carrito se lea del navegador
    registrado.current = true;
    if (!(state as { vistaRegistrada?: boolean } | null)?.vistaRegistrada) eventoVerCarrito(estado.items);
  }, [estado.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const irACheckout = () => {
    evento("begin_checkout", {
      value: Number(cot?.total ?? 0),
      items: estado.items.flatMap((i) => { const m = varianteMap(i.sku); return m ? [itemGA(m.producto, m.variante, i.cantidad)] : []; }),
    });
    navegar("/checkout");
  };

  return (
    <div className="contenedor">
      <Seo titulo="Tu carrito | VELA" descripcion="Revisa las prendas de tu carrito antes de pagar." ruta="/carrito" noindex />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Carrito" }]} />
      <h1 className="mb-10 text-4xl sm:text-5xl">Tu carrito</h1>

      {!estado.items.length ? (
        <div className="border-y border-linea py-16 text-center">
          <p className="font-serif text-2xl">Tu carrito está vacío.</p>
          <Link to="/" className="boton mt-6">Ver la colección</Link>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-12">
          <ul className="divide-y divide-linea border-y border-linea lg:col-span-8">
            {estado.items.map((it) => {
              const m = varianteMap(it.sku);
              const linea = cot?.lineas.find((l) => l.sku === it.sku);
              if (!m) return (
                <li key={it.sku} className="flex items-center justify-between py-5 text-humo">
                  <span>Una prenda de tu carrito ya no está disponible.</span>
                  <button type="button" className="enlace min-h-11 px-2" onClick={() => quitar(it.sku)}>Quitar</button>
                </li>
              );
              const max = Math.min(10, linea?.stock_disponible ?? m.variante.stock ?? 0);
              return (
                <li key={it.sku} className="flex gap-4 py-6 sm:gap-6">
                  <Link to={`/producto/${m.producto.slug}`} className="w-24 shrink-0 bg-lino/40 sm:w-32">
                    <Foto img={m.producto.imagenes[0]} sizes="128px" className="aspect-square w-full object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <div>
                        <Link to={`/producto/${m.producto.slug}`} className="inline-flex min-h-11 items-center font-serif text-xl sm:text-2xl">{m.producto.nombre}</Link>
                        <p className="text-sm text-humo">Talla {m.variante.talla}{m.variante.color ? ` · ${m.variante.color}` : ""}</p>
                      </div>
                      <p className="whitespace-nowrap">{linea ? dinero(linea.total) : dinero(m.producto.precio * it.cantidad)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <div className="flex items-center border border-linea" role="group" aria-label={`Cantidad de ${m.producto.nombre}`}>
                        <button type="button" className="grid size-11 place-items-center" aria-label="Quitar una" onClick={() => cambiar(it.sku, it.cantidad - 1)}><Icono nombre="menos" /></button>
                        <span className="w-8 text-center" aria-live="polite">{it.cantidad}</span>
                        <button type="button" className="grid size-11 place-items-center disabled:opacity-40" aria-label="Agregar una" disabled={it.cantidad >= max}
                          onClick={() => cambiar(it.sku, it.cantidad + 1)}><Icono nombre="mas" /></button>
                      </div>
                      <button type="button" className="enlace min-h-11 px-2 text-sm text-humo" onClick={() => quitar(it.sku)}>Quitar</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="lg:col-span-4" aria-labelledby="resumen">
            <div className="bg-perla p-6">
              <h2 id="resumen" className="text-2xl">Resumen</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between"><dt>Subtotal ({unidades} {unidades === 1 ? "prenda" : "prendas"})</dt><dd>{cot ? dinero(cot.subtotal) : "…"}</dd></div>
                <div className="flex justify-between text-humo"><dt>Envío</dt><dd>Se calcula en el siguiente paso</dd></div>
                <div className="flex justify-between border-t border-linea pt-3 text-base"><dt>Total</dt><dd>{cot ? dinero(cot.total) : "…"}</dd></div>
                <p className="text-xs text-humo">Precios con IVA incluido{cot ? ` (IVA: ${dinero(cot.iva_incluido)})` : ""}.</p>
              </dl>
              <div aria-live="polite">
                {cot?.avisos.map((a) => <p key={a} className="mt-3 text-sm text-alerta">{a}</p>)}
                {error && <p className="mt-3 text-sm text-alerta">{error}</p>}
              </div>
              <button type="button" className="boton mt-6 w-full" disabled={!cot || cargando || cot.avisos.length > 0 || !!error} onClick={irACheckout} {...PROTEGIDO}>
                Continuar con la compra
              </button>
              <div className="mt-2 text-center"><Link to="/" className="enlace inline-flex min-h-11 items-center text-sm">Seguir comprando</Link></div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
