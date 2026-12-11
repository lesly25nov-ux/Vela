/** Consentimiento de cookies y eventos de GA4 (ver docs/plan-de-medicion.md).
 *
 *  - Consent Mode (básico): todo DENEGADO por defecto. El script de GA4 NO se descarga hasta que la clienta
 *    acepta; al aceptar o rechazar se envía `consent update`.
 *  - Ningún evento se envía sin consentimiento.
 *  - En el prototipo (VITE_DEMO=1) y en modo de prueba (VITE_MODO_PRUEBAS=1) nada sale hacia Google:
 *    los eventos solo se escriben en la consola del navegador para verificarlos.
 *  - Nunca viajan datos personales: un filtro elimina nombres, correos, celulares, cédulas o RUC. */
import type { Producto, Variante } from "./tipos";

const CLAVE = "vela-consentimiento";
/** Un evento tal como saldría hacia GA4: gtag("event", nombre, params). */
export type RegistroGA = { nombre: string; params: Record<string, unknown>; hora: string };
/** Evento del navegador que avisa de cada registro (lo escucha el panel del prototipo). */
export const EVENTO_REGISTRO = "vela-ga4";
/** En el prototipo, la lista de eventos se guarda en la pestaña (sessionStorage) para el panel: sobrevive a la recarga. */
export const CLAVE_REGISTRO = "vela-panel-ga4-eventos";
export function leerRegistro(): RegistroGA[] {
  try { return JSON.parse(sessionStorage.getItem(CLAVE_REGISTRO) ?? "[]"); } catch { return []; }
}
export function limpiarRegistro() { sessionStorage.removeItem(CLAVE_REGISTRO); window.__velaEventos = []; }
export type Consentimiento = { analitica: boolean; fecha: string } | null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __velaEventos?: RegistroGA[];
  }
}

const env = import.meta.env;
const GA_ID = env.VITE_GA_ID as string | undefined;
/** Prototipo o tienda en modo de prueba: los eventos se simulan en la consola. */
export const SOLO_CONSOLA = env.VITE_DEMO === "1" || env.VITE_MODO_PRUEBAS === "1";

export function leerConsentimiento(): Consentimiento {
  if (typeof localStorage === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? "null");
  } catch {
    return null;
  }
}

const CONSENT_DENEGADO = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };

/** Se llama al arrancar la web: deja preparado Consent Mode con todo denegado, sin descargar nada de Google. */
export function iniciarConsentMode() {
  if (typeof window === "undefined" || SOLO_CONSOLA || !GA_ID || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", { ...CONSENT_DENEGADO, wait_for_update: 500 });
  if (leerConsentimiento()?.analitica) cargarGA();
}

export function guardarConsentimiento(analitica: boolean) {
  localStorage.setItem(CLAVE, JSON.stringify({ analitica, fecha: new Date().toISOString() }));
  if (analitica) cargarGA();
  else revocarGA();
  window.dispatchEvent(new Event("vela-consentimiento"));
  // La vista de la página actual ocurrió antes de aceptar: se registra ahora, ya con permiso.
  if (analitica) vistaDePagina(location.pathname, document.title);
}

let scriptCargado = false;
/** Descarga GA4 solo con consentimiento, y nunca en el prototipo ni en modo de prueba. */
export function cargarGA() {
  if (SOLO_CONSOLA) { console.info("[GA4 · simulado] consentimiento: analítica aceptada (no se descarga GA4)"); return; }
  if (!GA_ID || typeof document === "undefined" || !leerConsentimiento()?.analitica) return;
  if (!window.gtag) iniciarConsentMode();
  window.gtag!("consent", "update", { analytics_storage: "granted" });
  if (scriptCargado) return;
  scriptCargado = true;
  window.gtag!("js", new Date());
  window.gtag!("config", GA_ID, { send_page_view: false });   // page_view lo envía la tienda en cada cambio de página
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

function revocarGA() {
  if (SOLO_CONSOLA) { console.info("[GA4 · simulado] consentimiento: analítica rechazada"); return; }
  if (window.gtag) window.gtag("consent", "update", CONSENT_DENEGADO);
  document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => n.startsWith("_ga"))
    .forEach((n) => (document.cookie = `${n}=; Max-Age=0; path=/; domain=${location.hostname.replace(/^www\./, "")}`));
}

/** Identificador anónimo de GA4 para que el servidor registre la compra por transferencia o efectivo.
 *  Solo existe si la clienta aceptó la analítica; si no, devuelve null. */
export function idClienteGA(espera = 800): Promise<string | null> {
  if (SOLO_CONSOLA || !GA_ID || !window.gtag || !leerConsentimiento()?.analitica) return Promise.resolve(null);
  return new Promise((ok) => {
    const t = setTimeout(() => ok(null), espera);
    window.gtag!("get", GA_ID, "client_id", (id: string) => { clearTimeout(t); ok(/^\d+\.\d+$/.test(id ?? "") ? id : null); });
  });
}

export interface ItemGA {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  item_list_name?: string;
  index?: number;
  price: number;
  quantity: number;
}

/** «M · Azul marino»: en VELA la talla y el color definen la variante (y el stock que hay que comprar). */
export const varianteGA = (v: Variante) => [v.talla, v.color].filter(Boolean).join(" · ");

export function itemGA(p: Producto, v?: Variante | null, cantidad = 1): ItemGA {
  return {
    item_id: v?.sku ?? p.id,
    item_name: p.nombre,
    item_category: p.categoria_nombre,
    ...(v?.talla ? { item_variant: varianteGA(v) } : {}),
    price: v?.precio ?? p.precio,
    quantity: cantidad,
  };
}

export type Evento =
  // comercio electrónico
  | "page_view"
  | "view_item_list" | "select_item" | "view_item" | "add_to_cart" | "remove_from_cart" | "view_cart"
  | "begin_checkout" | "add_shipping_info" | "add_payment_info" | "purchase"
  | "view_promotion" | "select_promotion"
  // interacción y conversión
  | "search" | "whatsapp_click" | "select_size" | "size_guide_view" | "filter_apply" | "sort_apply"
  | "generate_lead" | "order_tracking" | "page_not_found";

/** Eventos que llevan moneda (valor monetario). */
const CON_MONEDA = new Set<Evento>(["view_item_list", "select_item", "view_item", "add_to_cart", "remove_from_cart", "view_cart",
  "begin_checkout", "add_shipping_info", "add_payment_info", "purchase"]);

// ---------- Filtro de datos personales ----------
const PALABRAS_PROHIBIDAS = new Set(["nombre", "name", "correo", "email", "mail", "telefono", "celular", "phone", "cedula",
  "ruc", "identificacion", "direccion", "address", "apellido"]);
const sinTilde = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const claveProhibida = (k: string) => sinTilde(k).split(/[_\-\s]+/).some((t) => PALABRAS_PROHIBIDAS.has(t));
const CLAVES_PERMITIDAS = new Set(["item_name", "item_list_name", "promotion_name"]);
const PARECE_CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PARECE_NUMERO_PERSONAL = /(\+?593|\b0)9\d{8}\b|\b\d{10}(001)?\b/;   // celular EC, cédula (10) o RUC (13)
const PARECE_CODIGO_PEDIDO = /\bVEL-[A-Z0-9]{8}\b/i;

/** Quita cualquier dato personal antes de enviar. `purchase` conserva su transaction_id (código VEL-, no es dato personal). */
export function limpiarParametros(nombre: string, params: Record<string, unknown>): Record<string, unknown> {
  const limpiar = (v: unknown, clave = ""): unknown => {
    if (Array.isArray(v)) return v.map((x) => limpiar(x));
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>)
        .filter(([k]) => CLAVES_PERMITIDAS.has(k) || !claveProhibida(k))
        .map(([k, x]) => [k, limpiar(x, k)])
        .filter(([, x]) => x !== undefined));
    }
    if (typeof v === "string") {
      if (PARECE_CORREO.test(v) || PARECE_NUMERO_PERSONAL.test(v)) return undefined;
      if (PARECE_CODIGO_PEDIDO.test(v) && !(nombre === "purchase" && clave === "transaction_id")) return undefined;
    }
    return v;
  };
  return limpiar(params) as Record<string, unknown>;
}

/** Envía (o en prototipo/prueba, registra en la consola) un evento. Solo con consentimiento.
 *  Devuelve true si el evento salió (o se simuló), para las pruebas. */
export function evento(nombre: Evento, params: Record<string, unknown> = {}): boolean {
  if (typeof window === "undefined") return false;
  const consentido = !!leerConsentimiento()?.analitica;
  const datos = limpiarParametros(nombre, CON_MONEDA.has(nombre) ? { currency: "USD", ...params } : params);
  if (SOLO_CONSOLA) {
    if (!consentido) { console.info(`[GA4 · no registrado: sin consentimiento] ${nombre}`); return false; }
    const registro: RegistroGA = { nombre, params: datos, hora: new Date().toISOString() };
    (window.__velaEventos ??= []).push(registro);
    try { sessionStorage.setItem(CLAVE_REGISTRO, JSON.stringify([registro, ...leerRegistro()].slice(0, 200))); } catch { /* sin espacio */ }
    console.info(`[GA4 · simulado] ${nombre}`, datos);
    window.dispatchEvent(new CustomEvent<RegistroGA>(EVENTO_REGISTRO, { detail: registro }));
    return true;
  }
  if (!consentido || !window.gtag) return false;
  window.gtag("event", nombre, datos);
  return true;
}

/** Utilidad para el listado de prendas: lista de items con posición. */
export const itemsDeLista = (lista: Producto[], nombreLista: string) =>
  lista.map((p, i) => ({ ...itemGA(p), item_list_name: nombreLista, index: i }));

/** page_view en cada cambio de ruta (la web es de una sola página). Solo la ruta, sin parámetros de búsqueda:
 *  así nunca viajan códigos de pedido ni correos que pudieran ir en la URL. */
export function vistaDePagina(ruta: string, titulo: string) {
  if (ruta.length > 1) ruta = ruta.replace(/\/$/, "");   // /seguimiento/ y /seguimiento son la misma página
  return evento("page_view", { page_path: ruta, page_title: titulo, page_location: `${location.origin}${ruta}` });
}
