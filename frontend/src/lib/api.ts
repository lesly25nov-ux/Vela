import { API, DEMO } from "./catalogo";
import * as demo from "./demo";

export interface LineaCotizada {
  sku: string; nombre: string; slug: string; talla: string | null; color: string | null;
  precio_unitario: string; cantidad: number; total: string; stock_disponible: number;
}
export interface Cotizacion {
  lineas: LineaCotizada[]; subtotal: string; descuento: string; envio: string | null; zona_envio: string | null;
  total: string; iva_incluido: string; moneda: string; avisos: string[];
}
export interface PedidoCreado { codigo: string; estado: string; total: string; url_pago: string | null; instrucciones: string | null }
export interface Seguimiento {
  codigo: string; estado: string; estado_texto: string; creado: string; total: string; envio: string;
  metodo_pago: string; zona_envio: string; courier: string | null; guia: string | null;
  items: { nombre: string; talla: string | null; color: string | null; cantidad: number; precio_unitario: string }[];
}

export class ErrorApi extends Error {
  constructor(mensaje: string, public estado: number, public errores: { campo: string; mensaje: string }[] = []) {
    super(mensaje);
  }
}

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}/api/v1${ruta}`, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new ErrorApi("No pudimos conectar con la tienda. Revisa tu conexión e inténtalo otra vez.", 0);
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = typeof datos.detail === "string" ? datos.detail : "Ocurrió un error. Inténtalo otra vez.";
    throw new ErrorApi(r.status === 429 ? "Demasiados intentos. Espera un minuto." : msg, r.status, datos.errores ?? []);
  }
  return datos as T;
}

/** En el prototipo sin servidor (VITE_DEMO=1) las mismas funciones se resuelven en el navegador. */
async function local<T>(fn: () => T): Promise<T> {
  await new Promise((r) => setTimeout(r, 250));
  try { return fn(); } catch (e) {
    if (e instanceof demo.ErrorDemo) throw new ErrorApi(e.message, e.estado, e.errores);
    throw e;
  }
}

const apiServidor = {
  cotizar: (body: object) => pedir<Cotizacion>("/carrito/cotizar", { method: "POST", body: JSON.stringify(body) }),
  crearPedido: (body: object) => pedir<PedidoCreado>("/pedidos", { method: "POST", body: JSON.stringify(body) }),
  seguimiento: (codigo: string, correo: string) =>
    pedir<Seguimiento>(`/seguimiento?codigo=${encodeURIComponent(codigo)}&correo=${encodeURIComponent(correo)}`),
  stock: (slug: string) =>
    pedir<{ variantes: { sku: string; talla: string; stock: number }[] }>(`/productos/${encodeURIComponent(slug)}/stock`),
  contacto: (body: object) => pedir<{ estado: string }>("/contacto", { method: "POST", body: JSON.stringify(body) }),
};

const apiDemo: typeof apiServidor = {
  cotizar: (body) => local(() => demo.cotizar(body as Parameters<typeof demo.cotizar>[0])),
  crearPedido: (body) => local(() => demo.crearPedido(body as Parameters<typeof demo.crearPedido>[0])),
  seguimiento: (codigo, correo) => local(() => demo.seguimiento(codigo, correo)),
  stock: (slug) => local(() => demo.stock(slug)),
  contacto: () => local(() => ({ estado: "recibido" })),
};

export const api = DEMO ? apiDemo : apiServidor;
