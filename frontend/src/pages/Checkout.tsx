import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Migas } from "../components/Ui";
import { useCarrito } from "../features/cart/CarritoContext";
import { evento, idClienteGA, itemGA } from "../lib/analytics";
import { api, ErrorApi } from "../lib/api";
import { courier, dinero, envioPorConfirmar, horarioTexto, negocio, varianteMap } from "../lib/catalogo";
import { Seo } from "../lib/seo";
import { useCotizacion } from "./Carrito";
import { PROTEGIDO } from "../lib/zonaProtegida";

type Paso = 1 | 2 | 3;
interface Datos {
  nombre: string; correo: string; telefono: string; identificacion: string;
  zona: "retiro" | "domicilio"; provincia: string; ciudad: string; direccion: string; referencia: string;
  metodo: "tarjeta" | "transferencia" | "efectivo_local"; terminos: boolean; marketing: boolean;
}

const VACIO: Datos = { nombre: "", correo: "", telefono: "", identificacion: "", zona: "domicilio", provincia: "", ciudad: "",
  direccion: "", referencia: "", metodo: "tarjeta", terminos: false, marketing: false };

function Campo({ id, etiqueta, error, ayuda, ...rest }: { id: string; etiqueta: string; error?: string; ayuda?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="etiqueta">{etiqueta}{rest.required ? "" : " (opcional)"}</label>
      <input id={id} name={id} className={`campo ${error ? "!border-alerta" : ""}`} aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined} {...rest} />
      {ayuda && !error && <p id={`${id}-ayuda`} className="mt-1 text-xs text-humo">{ayuda}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-alerta">{error}</p>}
    </div>
  );
}

export default function Checkout() {
  const { estado } = useCarrito();
  const navegar = useNavigate();
  const [paso, setPaso] = useState<Paso>(1);
  const [d, setD] = useState<Datos>(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const zonaApi = d.zona === "retiro" ? "retiro" : "nacional";
  const extra = useMemo(() => (paso >= 2 ? { zona_envio: zonaApi, provincia: d.provincia || undefined } : {}), [paso, zonaApi, d.provincia]);
  const { cot, error: errorCot } = useCotizacion(extra);
  const items = estado.items.flatMap((i) => { const m = varianteMap(i.sku); return m ? [itemGA(m.producto, m.variante, i.cantidad)] : []; });
  /** Total de la cotización del servidor; si aún no llegó, la suma de las prendas (IVA incluido). */
  const valor = () => Number(cot?.total ?? 0) || Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;

  useEffect(() => { if (estado.id && !estado.items.length && !enviando) navegar("/carrito", { replace: true }); }, [estado, enviando, navegar]);
  useEffect(() => { document.getElementById(`paso-${paso}`)?.focus(); }, [paso]);

  const set = <K extends keyof Datos>(k: K, v: Datos[K]) => { setD((x) => ({ ...x, [k]: v })); setErrores((e) => ({ ...e, [k]: "" })); };

  const validarPaso1 = () => {
    const e: Record<string, string> = {};
    if (d.nombre.trim().length < 3) e.nombre = "Escribe tu nombre y apellido.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) e.correo = "Escribe un correo válido.";
    if (!/^(\+?593|0)9\d{8}$/.test(d.telefono.replace(/[\s\-()]/g, ""))) e.telefono = "Escribe un celular de Ecuador, por ejemplo 0991234567.";
    if (d.identificacion && !/^\d{10}(\d{3})?$/.test(d.identificacion)) e.identificacion = "Cédula de 10 dígitos o RUC de 13.";
    setErrores(e);
    return !Object.keys(e).length;
  };
  const validarPaso2 = () => {
    const e: Record<string, string> = {};
    if (d.zona === "domicilio") {
      if (!d.provincia) e.provincia = "Elige la provincia.";
      if (d.ciudad.trim().length < 2) e.ciudad = "Escribe la ciudad.";
      if (d.direccion.trim().length < 8) e.direccion = "Escribe calle, número e intersección.";
    }
    setErrores(e);
    return !Object.keys(e).length;
  };

  const siguiente = (ev: FormEvent) => {
    ev.preventDefault();
    if (paso === 1 && validarPaso1()) setPaso(2);
    else if (paso === 2 && validarPaso2()) {
      evento("add_shipping_info", { value: valor(), shipping_tier: d.zona, items });
      if (d.zona !== "retiro" && d.metodo === "efectivo_local") set("metodo", "tarjeta");
      setPaso(3);
    }
  };

  const pagar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!d.terminos) { setErrores({ terminos: "Debes aceptar los términos y la política de privacidad." }); return; }
    evento("add_payment_info", { value: valor(), payment_type: d.metodo, items });
    setEnviando(true); setErrorGeneral("");
    try {
      // Identificador anónimo de GA4, solo con consentimiento: permite registrar la compra por transferencia o
      // efectivo cuando la tienda confirme el pago (desde el servidor). Sin consentimiento no se envía.
      const gaId = await idClienteGA();
      const r = await api.crearPedido({
        ...(gaId ? { ga_client_id: gaId } : {}),
        items: estado.items,
        cliente: { nombre: d.nombre, correo: d.correo, telefono: d.telefono, identificacion: d.identificacion || null,
          acepta_terminos: d.terminos, acepta_marketing: d.marketing },
        envio: d.zona === "retiro" ? { zona: "retiro" }
          : { zona: "nacional", provincia: d.provincia, ciudad: d.ciudad, direccion: d.direccion, referencia: d.referencia || null },
        metodo_pago: d.metodo,
      });
      // Para la página de confirmación (consulta el estado con código + correo). Solo en esta pestaña.
      sessionStorage.setItem("vela-ultimo-pedido", JSON.stringify({ codigo: r.codigo, correo: d.correo, instrucciones: r.instrucciones, items }));
      if (r.url_pago) window.location.assign(r.url_pago);   // checkout alojado de la pasarela
      else navegar(`/pedido/confirmacion?codigo=${r.codigo}`);
    } catch (e) {
      setEnviando(false);
      if (e instanceof ErrorApi && e.errores.length) {
        setErrores(Object.fromEntries(e.errores.map((x) => [x.campo.split(".").pop()!, x.mensaje])));
        setErrorGeneral("Revisa los datos marcados.");
      } else setErrorGeneral(e instanceof Error ? e.message : "No se pudo crear el pedido.");
    }
  };

  const Titulo = ({ n, t }: { n: Paso; t: string }) => (
    <h2 id={`paso-${n}`} tabIndex={-1} className={`flex items-center gap-3 text-2xl sm:text-3xl ${paso < n ? "text-humo" : ""}`}>
      <span className={`grid size-8 place-items-center rounded-full border text-sm font-sans ${paso >= n ? "border-noche" : "border-linea"}`}>{n}</span>{t}
    </h2>
  );

  return (
    <div className="contenedor">
      <Seo titulo="Finalizar compra | VELA" descripcion="Datos de contacto, entrega y pago." ruta="/checkout" noindex />
      <Migas items={[{ nombre: "Carrito", ruta: "/carrito" }, { nombre: "Finalizar compra" }]} />
      <h1 className="mb-10 text-4xl sm:text-5xl">Finalizar compra</h1>

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          {/* Paso 1 */}
          <section aria-labelledby="paso-1" className="border-b border-linea pb-10">
            <Titulo n={1} t="Tus datos" />
            {paso === 1 ? (
              <form noValidate onSubmit={siguiente} className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2"><Campo id="nombre" etiqueta="Nombre y apellido" required autoComplete="name" value={d.nombre} onChange={(e) => set("nombre", e.target.value)} error={errores.nombre} /></div>
                <Campo id="correo" etiqueta="Correo" type="email" required autoComplete="email" inputMode="email" value={d.correo} onChange={(e) => set("correo", e.target.value)} error={errores.correo} ayuda="Te enviaremos aquí la confirmación." />
                <Campo id="telefono" etiqueta="Celular" type="tel" required autoComplete="tel" inputMode="tel" value={d.telefono} onChange={(e) => set("telefono", e.target.value)} error={errores.telefono} ayuda="Para coordinar la entrega." />
                <div className="sm:col-span-2"><Campo id="identificacion" etiqueta="Cédula o RUC para la factura" inputMode="numeric" value={d.identificacion} onChange={(e) => set("identificacion", e.target.value)} error={errores.identificacion} ayuda="Si lo dejas vacío, la factura se emite a consumidor final." /></div>
                <div className="sm:col-span-2"><button className="boton w-full sm:w-auto" type="submit" {...PROTEGIDO}>Continuar a la entrega</button></div>
              </form>
            ) : (
              <p className="mt-3 text-sm text-humo">{d.nombre} · {d.correo} · {d.telefono} <button type="button" className="enlace ml-2 min-h-11 text-noche" onClick={() => setPaso(1)}>Editar</button></p>
            )}
          </section>

          {/* Paso 2 */}
          <section aria-labelledby="paso-2" className="border-b border-linea pb-10">
            <Titulo n={2} t="Entrega" />
            {paso === 2 && (
              <form noValidate onSubmit={siguiente} className="mt-6 space-y-5">
                <fieldset className="grid gap-3 sm:grid-cols-2">
                  <legend className="etiqueta">¿Cómo quieres recibirla?</legend>
                  {([["domicilio", `Envío a domicilio (${courier()})`, "A todo Ecuador"], ["retiro", "Retiro en tienda", `${negocio.ciudad}, gratis`]] as const).map(([v, t, s]) => (
                    <label key={v} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border p-4 ${d.zona === v ? "border-vino bg-perla" : "border-linea"}`}>
                      <input type="radio" name="zona" value={v} checked={d.zona === v} onChange={() => set("zona", v)} className="size-5 accent-vino" />
                      <span><span className="block">{t}</span><span className="text-sm text-humo">{s}</span></span>
                    </label>
                  ))}
                </fieldset>
                {d.zona === "domicilio" ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="provincia" className="etiqueta">Provincia</label>
                      <select id="provincia" className={`campo ${errores.provincia ? "!border-alerta" : ""}`} value={d.provincia} onChange={(e) => set("provincia", e.target.value)}
                        aria-invalid={!!errores.provincia} aria-describedby={errores.provincia ? "provincia-error" : undefined} autoComplete="address-level1">
                        <option value="">Elige…</option>
                        {negocio.provincias_ecuador.map((p) => <option key={p}>{p}</option>)}
                      </select>
                      {errores.provincia && <p id="provincia-error" className="mt-1 text-sm text-alerta">{errores.provincia}</p>}
                    </div>
                    <Campo id="ciudad" etiqueta="Ciudad" required autoComplete="address-level2" value={d.ciudad} onChange={(e) => set("ciudad", e.target.value)} error={errores.ciudad} />
                    <div className="sm:col-span-2"><Campo id="direccion" etiqueta="Dirección" required autoComplete="street-address" value={d.direccion} onChange={(e) => set("direccion", e.target.value)} error={errores.direccion} ayuda="Calle principal, número y calle secundaria." /></div>
                    <div className="sm:col-span-2"><Campo id="referencia" etiqueta="Referencia" value={d.referencia} onChange={(e) => set("referencia", e.target.value)} ayuda="Ej.: casa blanca junto a la farmacia." /></div>
                  </div>
                ) : (
                  <p className="bg-perla p-4 text-sm text-humo">
                    Retira en {negocio.direccion ?? <span className="pendiente">[Pendiente: dirección del local]</span>}, {horarioTexto()?.toLowerCase() ?? <span className="pendiente">[Pendiente: horario]</span>}.
                    Te escribiremos cuando tu pedido esté listo.
                  </p>
                )}
                {negocio.envios.tarifas_provisionales && d.zona === "domicilio" && (
                  <p className="text-xs text-humo">El costo de envío se confirma antes del despacho. <span className="pendiente">[Pendiente: courier, tabla por zona y tiempos]</span></p>
                )}
                <button className="boton w-full sm:w-auto" type="submit" {...PROTEGIDO}>Continuar al pago</button>
              </form>
            )}
            {paso === 3 && (
              <p className="mt-3 text-sm text-humo">{d.zona === "retiro" ? "Retiro en Riobamba" : `${d.direccion}, ${d.ciudad}, ${d.provincia}`}
                <button type="button" className="enlace ml-2 min-h-11 text-noche" onClick={() => setPaso(2)}>Editar</button></p>
            )}
          </section>

          {/* Paso 3 */}
          <section aria-labelledby="paso-3">
            <Titulo n={3} t="Pago" />
            {paso === 3 && (
              <form noValidate onSubmit={pagar} className="mt-6 space-y-5">
                <fieldset className="space-y-3">
                  <legend className="etiqueta">Forma de pago</legend>
                  {([["tarjeta", "Tarjeta de crédito o débito", "Pagas en la página segura de la pasarela. VELA nunca ve los datos de tu tarjeta."],
                    ["transferencia", "Transferencia bancaria", "Recibirás los datos por correo. El pedido se confirma al verificar el pago."]] as [Datos["metodo"], string, string][]).map(([v, t, s]) => (
                    <label key={v} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${d.metodo === v ? "border-vino bg-perla" : "border-linea"}`}>
                      <input type="radio" name="metodo" value={v} checked={d.metodo === v} onChange={() => set("metodo", v)} className="mt-1 size-5 shrink-0 accent-vino" />
                      <span><span className="block">{t}</span><span className="text-sm text-humo">{s}</span></span>
                    </label>
                  ))}
                </fieldset>
                <label className="flex cursor-pointer gap-3 text-sm">
                  <input type="checkbox" checked={d.terminos} onChange={(e) => set("terminos", e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-vino"
                    aria-invalid={!!errores.terminos} aria-describedby={errores.terminos ? "terminos-error" : undefined} />
                  <span>Acepto los <Link to="/terminos" className="enlace" target="_blank">términos y condiciones</Link> y la <Link to="/privacidad" className="enlace" target="_blank">política de privacidad</Link>. Mis datos se usan solo para procesar y entregar este pedido.</span>
                </label>
                {errores.terminos && <p id="terminos-error" className="text-sm text-alerta">{errores.terminos}</p>}
                <label className="flex cursor-pointer gap-3 text-sm text-humo">
                  <input type="checkbox" checked={d.marketing} onChange={(e) => set("marketing", e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-vino" />
                  <span>Quiero recibir avisos de nuevas colecciones (opcional).</span>
                </label>
                <div aria-live="assertive">{errorGeneral && <p className="text-sm text-alerta">{errorGeneral}</p>}</div>
                <button className="boton w-full" type="submit" {...PROTEGIDO} disabled={enviando || !cot || cot.avisos.length > 0}>
                  {enviando ? "Procesando…" : d.metodo === "tarjeta" ? `Pagar ${cot ? dinero(cot.total) : ""}` : `Confirmar pedido ${cot ? dinero(cot.total) : ""}`}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Resumen */}
        <aside className="lg:col-span-5" aria-label="Resumen del pedido">
          <div className="rounded-3xl bg-perla p-6 lg:sticky lg:top-28">
            <h2 className="text-2xl">Tu pedido</h2>
            <ul className="mt-4 divide-y divide-linea text-sm">
              {(cot?.lineas ?? []).map((l) => (
                <li key={l.sku} className="flex justify-between gap-3 py-3"><span>{l.nombre} · {l.talla} × {l.cantidad}</span><span>{dinero(l.total)}</span></li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-linea pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{cot ? dinero(cot.subtotal) : "…"}</dd></div>
              {cot && Number(cot.descuento) > 0 && <div className="flex justify-between"><dt>Descuento</dt><dd>−{dinero(cot.descuento)}</dd></div>}
              <div className="flex justify-between"><dt>Envío</dt><dd>{envioPorConfirmar(cot?.zona_envio) ? "Por confirmar" : cot?.envio != null ? dinero(cot.envio) : "Elige la entrega"}</dd></div>
              <div className="flex justify-between border-t border-linea pt-2 text-base"><dt>Total</dt><dd>{cot ? dinero(cot.total) : "…"}</dd></div>
              <p className="text-xs text-humo">IVA incluido{cot ? `: ${dinero(cot.iva_incluido)}` : ""}. Calculado por la tienda; no depende de tu navegador.</p>
            </dl>
            <div aria-live="polite">
              {cot?.avisos.map((a) => <p key={a} className="mt-3 text-sm text-alerta">{a} <Link to="/carrito" className="enlace">Revisar carrito</Link></p>)}
              {errorCot && <p className="mt-3 text-sm text-alerta">{errorCot}</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
