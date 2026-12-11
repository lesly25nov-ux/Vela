/** PROTOTIPO SIN SERVIDOR (VITE_DEMO=1): imita la API en el propio navegador para presentar la tienda
 *  publicando solo la web. No hay ventas ni cobros reales; los pedidos se guardan únicamente en este navegador.
 *  Usa las mismas reglas que el servidor (precios del catálogo, zonas de envío, IVA incluido) para que los
 *  números del prototipo coincidan con los de la tienda real. En la tienda real, todo esto lo calcula el servidor. */
import { negocio, productoPorSlug, varianteMap } from "./catalogo";
import type { Cotizacion, LineaCotizada, PedidoCreado, Seguimiento } from "./api";

class ErrorDemo extends Error {
  constructor(mensaje: string, public estado = 400, public errores: { campo: string; mensaje: string }[] = []) { super(mensaje); }
}
export { ErrorDemo };

const CLAVE = "vela-demo-pedidos";
const cent = (v: number) => Math.round(v * 100);
const txt = (c: number) => (c / 100).toFixed(2);

export const TEXTO_ESTADO: Record<string, string> = {
  pendiente_pago: "Esperando confirmación del pago",
  pagado: "Pago confirmado: estamos preparando tu pedido",
  pago_rechazado: "El pago fue rechazado",
};

interface PedidoDemo extends Seguimiento { correo: string }
const leer = (): Record<string, PedidoDemo> => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? "{}"); } catch { return {}; } };
const guardar = (p: PedidoDemo) => localStorage.setItem(CLAVE, JSON.stringify({ ...leer(), [p.codigo]: p }));

function zonaFinal(zona: string | null | undefined, provincia: string | null | undefined): string | null {
  if (!zona) return null;
  if (zona === "retiro") return "retiro";
  const z = negocio.envios.zonas.find((x) => provincia && x.provincias.includes(provincia)) ?? negocio.envios.zonas.find((x) => x.provincias.includes("*"));
  return z?.id ?? null;
}

interface Entrada { items?: { sku: string; cantidad: number }[]; zona_envio?: string | null; provincia?: string | null; cupon?: string | null }

export function cotizar(e: Entrada): Cotizacion {
  const lineas: LineaCotizada[] = []; const avisos: string[] = []; let subtotal = 0;
  for (const it of e.items ?? []) {
    const m = varianteMap(it.sku);
    if (!m) { avisos.push("Una prenda de tu carrito ya no está disponible."); continue; }
    const stock = m.variante.stock ?? 0;
    const precio = cent(m.variante.precio ?? m.producto.precio);
    const cant = Math.min(it.cantidad, stock);
    if (cant < it.cantidad) avisos.push(`${m.producto.nombre} (${m.variante.talla}): solo quedan ${stock}.`);
    if (cant <= 0) continue;
    subtotal += precio * cant;
    lineas.push({ sku: it.sku, nombre: m.producto.nombre, slug: m.producto.slug, talla: m.variante.talla, color: m.variante.color,
      precio_unitario: txt(precio), cantidad: cant, total: txt(precio * cant), stock_disponible: stock });
  }
  if (e.cupon) throw new ErrorDemo("Cupón no válido o vencido.");
  const zid = zonaFinal(e.zona_envio, e.provincia);
  const z = negocio.envios.zonas.find((x) => x.id === zid);
  const gratis = negocio.envios.envio_gratis_desde;
  const envio = z ? (gratis != null && zid !== "retiro" && subtotal >= cent(gratis) ? 0 : cent(z.costo ?? 0)) : null;
  const total = subtotal + (envio ?? 0);
  const iva = Math.round(total - total / (1 + negocio.iva.tasa));
  return { lineas, subtotal: txt(subtotal), descuento: "0.00", envio: envio === null ? null : txt(envio), zona_envio: zid,
    total: txt(total), iva_incluido: txt(iva), moneda: "USD", avisos };
}

interface EntradaPedido {
  items: { sku: string; cantidad: number }[];
  cliente: { nombre: string; correo: string; telefono: string };
  envio: { zona: string; provincia?: string };
  metodo_pago: string;
}

export function crearPedido(e: EntradaPedido): PedidoCreado {
  if (e.metodo_pago === "efectivo_local" && e.envio.zona !== "retiro") throw new ErrorDemo("El pago en efectivo solo está disponible para retiro en el local.");
  const c = cotizar({ items: e.items, zona_envio: e.envio.zona, provincia: e.envio.provincia });
  if (c.avisos.length || !c.lineas.length) throw new ErrorDemo(c.avisos[0] ?? "Tu carrito está vacío.", 409);
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codigo = "VEL-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => letras[b % letras.length]).join("");
  guardar({
    codigo, correo: e.cliente.correo.trim().toLowerCase(), estado: "pendiente_pago", estado_texto: TEXTO_ESTADO.pendiente_pago,
    creado: new Date().toISOString(), total: c.total, envio: c.envio ?? "0.00", metodo_pago: e.metodo_pago,
    zona_envio: c.zona_envio ?? "retiro", courier: c.zona_envio === "retiro" ? null : negocio.envios.courier, guia: null,
    items: c.lineas.map((l) => ({ nombre: l.nombre, talla: l.talla, color: l.color, cantidad: l.cantidad, precio_unitario: l.precio_unitario })),
  });
  const instrucciones = e.metodo_pago === "transferencia"
    ? `Transfiere el total indicando el código ${codigo} y envía el comprobante por WhatsApp. Datos bancarios: [PENDIENTE]. Tu pedido se confirma cuando verifiquemos la transferencia.`
    : e.metodo_pago === "efectivo_local"
      ? `Paga en efectivo al retirar en nuestro local de Riobamba indicando el código ${codigo}. Reservamos las prendas por 48 horas [PENDIENTE: confirmar plazo].`
      : null;
  return { codigo, estado: "pendiente_pago", total: c.total,
    url_pago: e.metodo_pago === "tarjeta" ? `/pedido/pago-demo?codigo=${codigo}` : null, instrucciones };
}

export function seguimiento(codigo: string, correo: string): Seguimiento {
  const p = leer()[codigo.trim().toUpperCase()];
  if (!p || p.correo !== correo.trim().toLowerCase()) throw new ErrorDemo("No encontramos un pedido con ese código y correo.", 404);
  const { correo: _c, ...pub } = p;
  return pub;
}

/** Simula el resultado de la pasarela de pago (en la tienda real lo decide el webhook firmado). */
export function simularPago(codigo: string, aprobado: boolean): void {
  const p = leer()[codigo];
  if (!p || p.estado !== "pendiente_pago") return;
  const estado = aprobado ? "pagado" : "pago_rechazado";
  guardar({ ...p, estado, estado_texto: TEXTO_ESTADO[estado] });
}

export function stock(slug: string) {
  const p = productoPorSlug(slug);
  if (!p) throw new ErrorDemo("Producto no encontrado", 404);
  return { variantes: p.variantes.map((v) => ({ sku: v.sku, talla: v.talla ?? "", stock: v.stock ?? 0 })) };
}

export function totalPedido(codigo: string): string | null {
  return leer()[codigo]?.total ?? null;
}
