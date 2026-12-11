import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { API, DEMO, varianteMap } from "../../lib/catalogo";
import { evento, itemGA } from "../../lib/analytics";
import { desdeAlmacen, reducir, unidades, type EstadoCarrito } from "./carrito";

const CLAVE = "vela-carrito";
const nuevoId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "00000000-0000-4000-8000-000000000000");

interface Ctx {
  estado: EstadoCarrito;
  unidades: number;
  agregar: (sku: string, cantidad?: number) => void;
  cambiar: (sku: string, cantidad: number) => void;
  quitar: (sku: string) => void;
  vaciar: () => void;
}

const CarritoCtx = createContext<Ctx | null>(null);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [estado, despachar] = useReducer(reducir, { id: "", items: [] });
  const cargado = useRef(false);

  useEffect(() => {
    despachar({ tipo: "cargar", estado: desdeAlmacen(localStorage.getItem(CLAVE), nuevoId) });
    cargado.current = true;
    const sincronizar = (e: StorageEvent) => {
      if (e.key === CLAVE) despachar({ tipo: "cargar", estado: desdeAlmacen(e.newValue, nuevoId) });
    };
    window.addEventListener("storage", sincronizar);   // mantiene iguales varias pestañas abiertas
    return () => window.removeEventListener("storage", sincronizar);
  }, []);

  useEffect(() => {
    if (!cargado.current || !estado.id) return;
    localStorage.setItem(CLAVE, JSON.stringify(estado));
    if (DEMO) return;   // prototipo sin servidor
    // Copia anónima en el servidor (solo SKU y cantidades), con retardo para no saturar.
    const t = setTimeout(() => {
      fetch(`${API}/api/v1/carritos/${estado.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: estado.items }),
      }).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(t);
  }, [estado]);

  const valor = useMemo<Ctx>(() => {
    const maxDe = (sku: string) => varianteMap(sku)?.variante.stock ?? 0;
    return {
      estado,
      unidades: unidades(estado),
      agregar: (sku, cantidad = 1) => {
        despachar({ tipo: "agregar", sku, cantidad, max: maxDe(sku) });
        const m = varianteMap(sku);
        if (m) evento("add_to_cart", { value: m.producto.precio * cantidad, items: [itemGA(m.producto, m.variante, cantidad)] });
      },
      cambiar: (sku, cantidad) => {
        const antes = estado.items.find((i) => i.sku === sku)?.cantidad ?? 0;
        despachar({ tipo: "cantidad", sku, cantidad, max: maxDe(sku) });
        const m = varianteMap(sku);
        if (m && cantidad < antes) evento("remove_from_cart", { value: m.producto.precio * (antes - cantidad), items: [itemGA(m.producto, m.variante, antes - cantidad)] });
        if (m && cantidad > antes) evento("add_to_cart", { value: m.producto.precio * (cantidad - antes), items: [itemGA(m.producto, m.variante, cantidad - antes)] });
      },
      quitar: (sku) => {
        const linea = estado.items.find((i) => i.sku === sku);
        despachar({ tipo: "quitar", sku });
        const m = varianteMap(sku);
        if (m && linea) evento("remove_from_cart", { value: m.producto.precio * linea.cantidad, items: [itemGA(m.producto, m.variante, linea.cantidad)] });
      },
      vaciar: () => despachar({ tipo: "vaciar" }),
    };
  }, [estado]);

  return <CarritoCtx.Provider value={valor}>{children}</CarritoCtx.Provider>;
}

export function useCarrito(): Ctx {
  const c = useContext(CarritoCtx);
  if (!c) throw new Error("useCarrito fuera de CarritoProvider");
  return c;
}
