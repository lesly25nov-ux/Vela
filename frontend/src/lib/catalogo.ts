import { categorias, negocio, productos } from "virtual:catalogo";
import type { Producto } from "./tipos";

export { categorias, negocio, productos };

export const SITIO = (import.meta.env.VITE_SITE_URL as string | undefined) ?? negocio.url_sitio;
/** Tienda publicada para demostración: pagos simulados, aviso visible y sin indexar en Google. */
export const MODO_PRUEBAS = import.meta.env.VITE_MODO_PRUEBAS === "1";
/** Prototipo para presentar: SOLO la web, sin servidor. Carrito, checkout y seguimiento simulados en el navegador. */
export const DEMO = import.meta.env.VITE_DEMO === "1";
export const API = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000";

const porSlug = new Map(productos.map((p) => [p.slug, p]));
const porSku = new Map(productos.flatMap((p) => p.variantes.map((v) => [v.sku, { producto: p, variante: v }] as const)));

export const productoPorSlug = (slug: string) => porSlug.get(slug);
export const varianteMap = (sku: string) => porSku.get(sku);
export const categoriaPorSlug = (slug: string) => categorias.find((c) => c.slug === slug);
export const productosDeCategoria = (slug: string) => productos.filter((p) => p.categoria === slug);
export const destacados = () => productos.filter((p) => p.destacado);

export const stockTotal = (p: Producto) => p.variantes.reduce((s, v) => s + (v.stock ?? 0), 0);

export function dinero(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  return new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(Number(v));
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Búsqueda local: todas las palabras deben aparecer en nombre, categoría, etiquetas o descripción. */
export function buscar(consulta: string, lista: Producto[] = productos): Producto[] {
  const palabras = sinTildes(consulta).split(/\s+/).filter((w) => w.length > 1);
  if (!palabras.length) return [];
  return lista
    .map((p) => {
      const nombre = sinTildes(p.nombre);
      const texto = sinTildes([p.nombre, p.categoria_nombre, p.etiquetas.join(" "), p.descripcion_corta, p.variantes[0]?.color ?? ""].join(" "));
      if (!palabras.every((w) => texto.includes(w))) return null;
      return { p, puntos: palabras.filter((w) => nombre.includes(w)).length };
    })
    .filter((x): x is { p: Producto; puntos: number } => x !== null)
    .sort((a, b) => b.puntos - a.puntos)
    .map((x) => x.p);
}

/** «Lunes a sábado, 10:00 a 19:00», o null si VELA aún no lo confirma. */
export function horarioTexto(): string | null {
  const h = negocio.horario;
  return h.dias && h.apertura && h.cierre ? `${h.dias}, de ${h.apertura} a ${h.cierre}` : null;
}

/** Nombre del courier o un texto neutro mientras esté pendiente. */
export const courier = () => negocio.envios.courier ?? "courier";

/** true si la zona no tiene tarifa confirmada: el envío se muestra «por confirmar» y no se suma. */
export const envioPorConfirmar = (zonaId: string | null | undefined) =>
  zonaId != null && zonaId !== "retiro" && negocio.envios.zonas.find((z) => z.id === zonaId)?.costo == null;

export function enlaceWhatsApp(mensaje: string): string | null {
  const n = negocio.telefono_whatsapp?.replace(/\D/g, "");
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}` : null;
}
