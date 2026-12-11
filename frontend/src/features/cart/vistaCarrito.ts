import { evento, itemGA } from "../../lib/analytics";
import { varianteMap } from "../../lib/catalogo";

/** view_cart con los precios del catálogo (IVA incluido). Lo usan /carrito y el panel «Agregado al carrito». */
export function eventoVerCarrito(items: { sku: string; cantidad: number }[]) {
  const lista = items.flatMap((i) => { const m = varianteMap(i.sku); return m ? [itemGA(m.producto, m.variante, i.cantidad)] : []; });
  const valor = Math.round(lista.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
  return evento("view_cart", { value: valor, items: lista });
}
