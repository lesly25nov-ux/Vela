import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { TablaTallas } from "../components/TablaTallas";
import { Encabezado, FotoSitio, Icono, Migas, Pendiente } from "../components/Ui";
import { BotonWhatsApp } from "../components/WhatsApp";
import { evento, guardarConsentimiento, leerConsentimiento } from "../lib/analytics";
import { api, ErrorApi } from "../lib/api";
import { DEMO, horarioTexto, negocio } from "../lib/catalogo";
import { Seo, ldMigas } from "../lib/seo";

const ACTUALIZADO = "4 de diciembre de 2026";
const n = negocio;
const correo = n.correo ?? null;
const horario = horarioTexto();
const tallas = n.guia_tallas.tallas;
const listaTallas = tallas.slice(0, -1).join(", ") + " y " + tallas[tallas.length - 1];
const Dato = ({ v, falta }: { v: string | null | undefined; falta: string }) => (v ? <>{v}</> : <Pendiente>{falta}</Pendiente>);

function Pagina({ ruta, titulo, seo, descripcion, sobre, children, borradorLegal = false, jsonLd = [] }: {
  ruta: string; titulo: string; seo: string; descripcion: string; sobre?: string; children: ReactNode; borradorLegal?: boolean; jsonLd?: object[];
}) {
  return (
    <div className="contenedor max-w-3xl">
      <Seo titulo={`${seo} | VELA`} descripcion={descripcion} ruta={ruta}
        jsonLd={[ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: titulo, ruta }]), ...jsonLd]} />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: titulo }]} />
      <Encabezado sobre={sobre} titulo={titulo} />
      {borradorLegal && (
        <p className="mb-8 rounded-2xl border border-dashed border-oro-oscuro bg-perla p-4 text-sm text-oro-oscuro">
          <strong>Borrador para revisión de un abogado.</strong> Este texto es una base de trabajo y no constituye asesoría legal.
          Última actualización: {ACTUALIZADO}.
        </p>
      )}
      <div className="prosa">{children}</div>
    </div>
  );
}

// ---------------- Envíos ----------------
export function Envios() {
  return (
    <Pagina ruta="/envios" titulo="Envíos y entregas" seo="Envíos a todo Ecuador" sobre="Ayuda"
      descripcion="Envíos de vestidos VELA a todo Ecuador. Cómo funciona la entrega, costos y seguimiento de tu pedido.">
      <h2>Envío a domicilio</h2>
      <p>Enviamos a todo Ecuador{n.envios.courier ? ` con ${n.envios.courier}` : ""}. <Dato v={n.envios.courier} falta="empresa de envíos (courier)" /></p>
      <ul>
        {n.envios.zonas.filter((z) => z.id !== "retiro").map((z) => (
          <li key={z.id}>{z.nombre}: {z.costo != null ? `$${z.costo.toFixed(2)}` : <Pendiente>costo</Pendiente>}{z.tiempo ? `, ${z.tiempo}` : ""}</li>
        ))}
      </ul>
      <p>Mientras la tarifa no esté definida, el carrito muestra el envío como «por confirmar» y no lo suma al total.</p>
      <h2>Retiro en {n.ciudad}</h2>
      <p>Gratis. <Dato v={n.direccion} falta="punto de retiro" />. {horario ?? <Pendiente>horario de atención</Pendiente>}</p>
      <h2>Tiempos de entrega</h2>
      <p>Preparamos tu pedido después de confirmar el pago. <Pendiente>tiempos de entrega por zona</Pendiente></p>
      <h2>Seguimiento</h2>
      <p>Cuando lo enviemos recibirás el número de guía por correo. También puedes consultarlo en <Link to="/seguimiento">Seguir mi pedido</Link>.</p>
    </Pagina>
  );
}

// ---------------- Cambios y devoluciones ----------------
export function Devoluciones() {
  return (
    <Pagina ruta="/cambios-y-devoluciones" titulo="Cambios y devoluciones" seo="Cambios y devoluciones" sobre="Ayuda" borradorLegal
      descripcion="Política de cambios y devoluciones de VELA: devoluciones por defectos de fabricación y cómo solicitarlas.">
      <h2>Política actual</h2>
      <p><Pendiente>política de cambios y devoluciones de VELA</Pendiente> Mientras se define, este texto describe una base habitual para tiendas en línea en Ecuador.</p>
      <h2>Plazo</h2>
      <p>Reporta cualquier inconveniente dentro de {n.devoluciones.plazo_dias ? `${n.devoluciones.plazo_dias} días` : <Pendiente>plazo en días</Pendiente>} desde que recibas tu pedido.</p>
      <h2>Cómo solicitarlo</h2>
      <ul>
        <li>Escríbenos por WhatsApp o a <Dato v={correo} falta="correo de contacto" /> con tu código de pedido (VEL-…) y fotos de la prenda.</li>
        <li>La prenda debe estar sin uso, con sus etiquetas.</li>
      </ul>
      <h2>Para elegir bien la talla</h2>
      <p>Te ayudamos antes de comprar: escribe <strong>TALLA</strong> por WhatsApp o revisa la <Link to="/guia-de-tallas">guía de tallas</Link>.</p>
      <h2>Nota para la revisión legal</h2>
      <p>La Ley Orgánica de Defensa del Consumidor regula las ventas a distancia (por internet), incluido un derecho de devolución. Confirmar con un abogado la política definitiva de VELA para compras en línea y ajustar este texto.</p>
    </Pagina>
  );
}

// ---------------- Términos ----------------
export function Terminos() {
  return (
    <Pagina ruta="/terminos" titulo="Términos y condiciones" seo="Términos y condiciones" sobre="Legal" borradorLegal
      descripcion="Términos y condiciones de compra en la tienda en línea de VELA.">
      <h2>1. Quiénes somos</h2>
      <p>Esta tienda pertenece a {n.marca_legal} (razón social: <Dato v={n.razon_social} falta="razón social" />, RUC <Dato v={n.ruc} falta="RUC" />), con sede en {n.ciudad}, Ecuador.</p>
      <h2>2. Precios e impuestos</h2>
      <p>Todos los precios están en dólares de los Estados Unidos e incluyen el IVA vigente ({Math.round(n.iva.tasa * 100)} %). El costo de envío se muestra antes de pagar. El precio que vale es el que ves al confirmar el pedido.</p>
      <h2>3. Pedido y pago</h2>
      <ul>
        <li>El pedido se confirma cuando recibimos el pago: con tarjeta, cuando la pasarela lo aprueba; con transferencia, cuando la verificamos.</li>
        <li>Los pagos con tarjeta se procesan en la página segura de la pasarela (<Dato v={n.pagos.pasarela} falta="pasarela de pago" />). VELA no ve ni guarda los datos de tu tarjeta.</li>
        <li>Si una prenda se agota mientras pagas, te contactamos para ofrecerte otra talla, otra prenda o la devolución total.</li>
      </ul>
      <h2>4. Factura electrónica</h2>
      <p>Emitimos factura electrónica autorizada por el SRI a nombre de la cédula o RUC que indiques, o a consumidor final.</p>
      <h2>5. Envíos y entrega</h2>
      <p>Ver <Link to="/envios">Envíos y retiro</Link>.</p>
      <h2>6. Cambios y devoluciones</h2>
      <p>Ver <Link to="/cambios-y-devoluciones">Cambios y devoluciones</Link>.</p>
      <h2>7. Fotos y colores</h2>
      <p>{n.boceto ? "En este boceto las fotos son genéricas de referencia y serán reemplazadas por fotos de las prendas reales." : "Las fotos son de nuestras propias prendas."} El color puede variar ligeramente según la pantalla.</p>
      <h2>8. Reclamos</h2>
      <p>Escríbenos a <Dato v={correo} falta="correo de contacto" />. Si no quedas conforme, puedes acudir a la Defensoría del Pueblo, según la Ley Orgánica de Defensa del Consumidor.</p>
      <h2>9. Ley aplicable</h2>
      <p>Estas condiciones se rigen por las leyes de la República del Ecuador.</p>
    </Pagina>
  );
}

// ---------------- Privacidad ----------------
export function Privacidad() {
  return (
    <Pagina ruta="/privacidad" titulo="Política de privacidad" seo="Política de privacidad" sobre="Legal" borradorLegal
      descripcion="Cómo VELA trata tus datos personales según la Ley Orgánica de Protección de Datos Personales del Ecuador.">
      <h2>Responsable del tratamiento</h2>
      <p>{n.marca_legal}, RUC <Dato v={n.ruc} falta="RUC" />, {n.ciudad}, Ecuador. Contacto para temas de datos: <Dato v={correo} falta="correo de contacto" />.</p>
      <h2>Qué datos recogemos y para qué</h2>
      <ul>
        <li><strong>Para tu compra</strong> (nombre, correo, celular, cédula o RUC opcional, dirección): procesar el pedido, emitir la factura, coordinar la entrega y avisarte su estado. Base: ejecución del contrato y obligación legal tributaria.</li>
        <li><strong>Mensajes de contacto</strong> (nombre, correo, mensaje): responderte. Base: tu consentimiento.</li>
        <li><strong>Avisos de colecciones</strong>: solo si marcas la casilla. Puedes darte de baja cuando quieras.</li>
        <li><strong>Analítica</strong> (Google Analytics): solo si aceptas en el aviso de cookies. Se usa para saber qué páginas y prendas interesan más.</li>
      </ul>
      <p>No pedimos datos que no necesitamos, no vendemos tus datos y no tomamos decisiones automatizadas sobre ti.</p>
      <h2>Quién más los trata (encargados)</h2>
      <ul>
        <li>Pasarela de pago (<Dato v={n.pagos.pasarela} falta="nombre" />): procesa el cobro con tarjeta. Nosotros nunca vemos tu tarjeta.</li>
        <li>Empresa de envíos (<Dato v={n.envios.courier} falta="nombre" />): recibe tu nombre, celular y dirección para entregar el paquete.</li>
        <li>Proveedor de facturación electrónica: emite tu factura ante el SRI. <Pendiente>nombre del proveedor</Pendiente></li>
        <li>Proveedores de alojamiento web y de correo transaccional. <Pendiente>nombres de los proveedores</Pendiente></li>
        <li>Google (Analytics), solo con tu consentimiento.</li>
      </ul>
      <p>Algunos proveedores pueden almacenar datos fuera del Ecuador; trabajamos solo con proveedores que ofrecen garantías adecuadas de protección.</p>
      <h2>Cuánto tiempo los guardamos</h2>
      <p>Los datos de compra, el tiempo que exige la normativa tributaria; los de contacto, hasta resolver tu consulta; los de avisos, hasta que te des de baja. <Pendiente>confirmar plazos con el contador</Pendiente></p>
      <h2>Tus derechos</h2>
      <p>Según la Ley Orgánica de Protección de Datos Personales puedes pedir acceso, rectificación, actualización, eliminación, oposición, portabilidad y suspensión del tratamiento, y retirar tu consentimiento. Escríbenos a <Dato v={correo} falta="correo de contacto" />; respondemos dentro de los plazos de ley. También puedes presentar un reclamo ante la Superintendencia de Protección de Datos Personales.</p>
      <h2>Seguridad</h2>
      <p>Usamos conexión cifrada (HTTPS), guardamos solo lo necesario y no registramos datos personales en los registros técnicos del sistema.</p>
    </Pagina>
  );
}

// ---------------- Cookies ----------------
export function Cookies() {
  const [c, setC] = useState(() => (typeof window === "undefined" ? null : leerConsentimiento()));
  return (
    <Pagina ruta="/cookies" titulo="Política de cookies" seo="Política de cookies" sobre="Legal" borradorLegal
      descripcion="Qué cookies usa VELA y cómo aceptarlas o rechazarlas.">
      <h2>Necesarias (siempre activas)</h2>
      <ul>
        <li><strong>vela-carrito</strong> (almacenamiento local): guarda las prendas de tu carrito. No contiene datos personales.</li>
        <li><strong>vela-consentimiento</strong> (almacenamiento local): recuerda tu decisión sobre las cookies.</li>
      </ul>
      <h2>Analítica (solo con tu permiso)</h2>
      <ul><li><strong>_ga, _ga_*</strong> (Google Analytics 4): miden visitas y compras de forma agregada. Duración: hasta 2 años.</li></ul>
      <p>No usamos cookies de publicidad.</p>
      <h2>Tu decisión</h2>
      <p>Estado actual: <strong>{c ? (c.analitica ? "analítica aceptada" : "analítica rechazada") : "sin decidir"}</strong>.</p>
      <div className="not-prose mt-4 flex flex-wrap gap-3">
        <button type="button" className="boton-claro" onClick={() => { guardarConsentimiento(false); setC(leerConsentimiento()); }}>Rechazar analítica</button>
        <button type="button" className="boton-claro" onClick={() => { guardarConsentimiento(true); setC(leerConsentimiento()); }}>Aceptar analítica</button>
      </div>
    </Pagina>
  );
}

// ---------------- Preguntas frecuentes ----------------
const FAQ: [string, string][] = [
  ["¿Qué tallas tienen?", `Nuestros vestidos vienen en tallas ${listaTallas}. Si dudas, escríbenos TALLA por WhatsApp y te asesoramos.`],
  ["¿Cómo compro?", "Elige tu vestido, el color y la talla, agrégalo al carrito y paga en línea con tarjeta o transferencia. Recibirás un código de pedido VEL- por correo."],
  ["¿Los precios incluyen IVA?", "Sí. Los precios están en dólares e incluyen IVA."],
  ["¿Cómo puedo pagar?", "Con tarjeta de crédito o débito en la página segura de la pasarela, o por transferencia bancaria."],
  ["¿Hacen envíos a todo Ecuador?", `Sí, a todo el país. El costo del envío se confirma según tu provincia. También puedes retirar gratis en ${n.ciudad}.`],
  ["¿Cómo sigo mi pedido?", "Con el código VEL- que te llega por correo y tu correo, en la página Seguir mi pedido."],
  ["¿Es seguro pagar con tarjeta?", "Sí. Pagas en la página de la pasarela de pago; VELA nunca ve ni guarda los datos de tu tarjeta."],
];
export function Preguntas() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <Pagina ruta="/preguntas-frecuentes" titulo="Preguntas frecuentes" seo="Preguntas frecuentes" sobre="Ayuda" jsonLd={[ld]}
      descripcion="Tallas, pagos, envíos, devoluciones y seguimiento de pedidos en VELA.">
      <div className="not-prose divide-y divide-linea border-y border-linea">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group py-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl">{q}<span aria-hidden="true" className="font-sans transition-transform group-open:rotate-45">+</span></summary>
            <p className="mt-2 text-humo">{a}</p>
          </details>
        ))}
      </div>
    </Pagina>
  );
}

// ---------------- Guía de tallas ----------------
export function GuiaTallas() {
  const { pathname } = useLocation();
  useEffect(() => { evento("size_guide_view", { pagina_origen: pathname }); }, [pathname]);
  return (
    <Pagina ruta="/guia-de-tallas" titulo="Guía de tallas" seo="Guía de tallas de vestidos para mujer" sobre="Ayuda"
      descripcion="Guía de tallas de vestidos VELA y asesoría personalizada para elegir tu talla.">
      <p>Nuestros vestidos vienen en tallas <strong>{listaTallas}</strong>.</p>
      <h2>Tabla de medidas</h2>
      <div className="not-prose"><TablaTallas /></div>
      <h2>¿Entre dos tallas?</h2>
      <p>Escríbenos la palabra <strong>TALLA</strong> por WhatsApp con tu medida de cintura y cadera, y te decimos cuál te queda mejor.</p>
      <div className="not-prose mt-4"><BotonWhatsApp ubicacion="guia_tallas" palabra="TALLA">Pedir asesoría de talla</BotonWhatsApp></div>
    </Pagina>
  );
}

// ---------------- Contacto ----------------
export function Contacto() {
  const [f, setF] = useState({ nombre: "", correo: "", mensaje: "", acepta: false, sitio: "" });
  const [estado, setEstado] = useState<"" | "enviando" | "ok">("");
  const [error, setError] = useState("");
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.acepta) { setError("Acepta la política de privacidad para enviarnos tu mensaje."); return; }
    setEstado("enviando"); setError("");
    try {
      await api.contacto({ nombre: f.nombre, correo: f.correo, mensaje: f.mensaje, acepta_privacidad: f.acepta, ...(f.sitio ? { sitio_web: f.sitio } : {}) });
      setEstado("ok");
      evento("generate_lead", { formulario: "contacto" });   // sin nombre, correo ni mensaje
    } catch (err) {
      setEstado("");
      setError(err instanceof ErrorApi && err.errores.length ? err.errores.map((x) => x.mensaje).join(" ") : (err as Error).message);
    }
  };
  return (
    <div className="contenedor pb-20">
      <Seo titulo="Contacto | VELA" ruta="/contacto"
        descripcion="Escríbenos para elegir tu talla, combinar tu vestido o resolver dudas sobre tu pedido. VELA, vestidos casuales en Riobamba, Ecuador."
        jsonLd={[ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Contacto", ruta: "/contacto" }])]} />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Contacto" }]} />
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="sobretitulo mb-4">Contacto</p>
          <h1 className="text-5xl sm:text-6xl">Hablemos de <em>tu próximo vestido</em></h1>
          <p className="mt-5 text-lg text-humo">¿Dudas con tu talla o con cómo combinarlo? Escríbenos y te ayudamos.</p>
          <FotoSitio nombre="contacto" alt="Vestidos colgados en un perchero de la tienda" ancho={564} alto={350} className="mt-8 aspect-[8/5] w-full rounded-3xl object-cover" />
          <ul className="mt-8 space-y-5">
            <li className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-rosa text-vino"><Icono nombre="whatsapp" /></span>
              <div><p className="font-semibold">WhatsApp</p><div className="mt-2"><BotonWhatsApp ubicacion="contacto" className="enlace-flecha">Escribir por WhatsApp</BotonWhatsApp></div>
                <ul className="mt-3 space-y-1 text-sm text-humo">{n.palabras_whatsapp.map((w) => <li key={w.palabra}><strong className="text-noche">{w.palabra}</strong>: {w.para}</li>)}</ul></div></li>
            <li className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-rosa text-vino"><Icono nombre="correo" /></span>
              <div><p className="font-semibold">Correo</p><p className="text-humo">{correo ? <a className="enlace" href={`mailto:${correo}`}>{correo}</a> : <Pendiente>correo</Pendiente>}</p></div></li>
            <li className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-rosa text-vino"><Icono nombre="ubicacion" /></span>
              <div><p className="font-semibold">{n.ciudad}, {n.provincia}</p><p className="text-humo">Tienda en línea con envíos a todo Ecuador.<br />{horario ?? <Pendiente>horario de atención</Pendiente>}</p></div></li>
            <li className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-rosa text-vino"><Icono nombre="instagram" /></span>
              <div><p className="font-semibold">Redes</p><p className="text-humo">{n.redes.instagram ? <a className="enlace" href={n.redes.instagram}>Instagram</a> : <Pendiente>Instagram y TikTok</Pendiente>}</p></div></li>
          </ul>
        </div>
        <form onSubmit={enviar} className="space-y-4 self-start rounded-[2rem] bg-perla p-6 shadow-[0_20px_50px_-30px_rgba(22,20,20,.35)] sm:p-10 lg:col-span-7" noValidate>
          <h2 className="font-serif text-3xl">Escríbenos</h2>
          {estado === "ok" ? <p role="status" className="rounded-2xl bg-lino p-4">{DEMO ? "Boceto: en la tienda real este mensaje llegaría a VELA. Aquí no se envía ni se guarda." : "Gracias, recibimos tu mensaje. Te responderemos pronto."}</p> : (
            <>
              <div><label htmlFor="c-nombre" className="etiqueta">Nombre</label><input id="c-nombre" className="campo" required minLength={2} autoComplete="name" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></div>
              <div><label htmlFor="c-correo" className="etiqueta">Correo</label><input id="c-correo" type="email" className="campo" required autoComplete="email" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} /></div>
              <div><label htmlFor="c-mensaje" className="etiqueta">Mensaje</label><textarea id="c-mensaje" className="campo min-h-32" required minLength={10} maxLength={2000} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} /></div>
              <div className="hidden" aria-hidden="true"><label htmlFor="c-sitio">Sitio web</label><input id="c-sitio" tabIndex={-1} autoComplete="off" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} /></div>
              <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-vino" checked={f.acepta} onChange={(e) => setF({ ...f, acepta: e.target.checked })} />
                <span>Acepto que usen mis datos para responder este mensaje, según la <Link to="/privacidad" className="enlace">política de privacidad</Link>.</span></label>
              <p aria-live="polite" className="text-sm text-alerta">{error}</p>
              <button className="boton w-full" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Enviar mensaje"}</button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
