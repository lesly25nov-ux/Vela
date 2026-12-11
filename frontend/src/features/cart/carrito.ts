/** Lógica pura del carrito (sin React), fácil de probar. El carrito solo guarda SKU y cantidad:
 *  los precios SIEMPRE los calcula el servidor al cotizar y al crear el pedido. */
export interface LineaCarrito {
  sku: string;
  cantidad: number;
}

export interface EstadoCarrito {
  id: string;
  items: LineaCarrito[];
}

export const MAX_POR_ITEM = 10;
export const MAX_LINEAS = 30;

export type Accion =
  | { tipo: "agregar"; sku: string; cantidad: number; max?: number }
  | { tipo: "cantidad"; sku: string; cantidad: number; max?: number }
  | { tipo: "quitar"; sku: string }
  | { tipo: "vaciar" }
  | { tipo: "cargar"; estado: EstadoCarrito };

const limitar = (n: number, max = MAX_POR_ITEM) => Math.max(0, Math.min(Math.floor(n), Math.min(max, MAX_POR_ITEM)));

export function reducir(estado: EstadoCarrito, a: Accion): EstadoCarrito {
  switch (a.tipo) {
    case "agregar": {
      const existe = estado.items.find((i) => i.sku === a.sku);
      if (!existe && estado.items.length >= MAX_LINEAS) return estado;
      const cantidad = limitar((existe?.cantidad ?? 0) + a.cantidad, a.max);
      if (cantidad === 0) return estado;
      return {
        ...estado,
        items: existe
          ? estado.items.map((i) => (i.sku === a.sku ? { ...i, cantidad } : i))
          : [...estado.items, { sku: a.sku, cantidad }],
      };
    }
    case "cantidad": {
      const cantidad = limitar(a.cantidad, a.max);
      return {
        ...estado,
        items: cantidad === 0 ? estado.items.filter((i) => i.sku !== a.sku)
          : estado.items.map((i) => (i.sku === a.sku ? { ...i, cantidad } : i)),
      };
    }
    case "quitar":
      return { ...estado, items: estado.items.filter((i) => i.sku !== a.sku) };
    case "vaciar":
      return { ...estado, items: [] };
    case "cargar":
      return a.estado;
  }
}

/** Lee el carrito guardado validando la forma (el localStorage puede estar manipulado). */
export function desdeAlmacen(texto: string | null, nuevoId: () => string): EstadoCarrito {
  try {
    const d = JSON.parse(texto ?? "null");
    if (d && typeof d.id === "string" && Array.isArray(d.items)) {
      const items = d.items
        .filter((i: unknown): i is LineaCarrito =>
          !!i && typeof (i as LineaCarrito).sku === "string" && /^[A-Z0-9-]{2,40}$/.test((i as LineaCarrito).sku)
          && Number.isInteger((i as LineaCarrito).cantidad) && (i as LineaCarrito).cantidad > 0)
        .slice(0, MAX_LINEAS)
        .map((i: LineaCarrito) => ({ sku: i.sku, cantidad: limitar(i.cantidad) }));
      return { id: d.id, items };
    }
  } catch {
    /* carrito corrupto: se empieza de nuevo */
  }
  return { id: nuevoId(), items: [] };
}

export const unidades = (e: EstadoCarrito) => e.items.reduce((s, i) => s + i.cantidad, 0);
