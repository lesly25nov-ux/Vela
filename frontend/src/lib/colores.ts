import type { Producto } from "./tipos";

/** Tono aproximado de cada color del Excel, solo para la muestra visual (el nombre siempre se escribe en texto). */
const TONOS: Record<string, string> = {
  "Beige": "#e5d6c3", "Azul marino": "#243656", "Blanco": "#ffffff", "Floral rosa": "#e9b9c3", "Floral vino": "#7a2a36",
  "Floral blanco": "#f4efe9", "Denim claro": "#a9bfd8", "Denim azul": "#5d7ea8", "Crudo": "#efe7d8", "Verde salvia": "#a9b8a0",
  "Rosa palo": "#e7c3c0", "Gris topo": "#8c847c", "Negro": "#1a1a1a", "Vino": "#5c1f26", "Azul cielo": "#bcd5ec",
  "Verde campo": "#4f8a4b", "Crema": "#efe6d4", "Verde oliva": "#6e7a4a", "Negro satén": "#26211f", "Azul claro": "#c6d9ee",
  "Blanco con lunares": "#f6f3ee", "Negro con lunares": "#2a2a2a", "Lila": "#b9a1dc",
};
export const tono = (color: string | null | undefined) => (color && TONOS[color]) || "#d8cfc5";

export const coloresDe = (p: Producto) => [...new Set(p.variantes.map((v) => v.color).filter((c): c is string => !!c))];
export const tallasDe = (p: Producto, color?: string | null) =>
  [...new Set(p.variantes.filter((v) => !color || v.color === color).map((v) => v.talla).filter((t): t is string => !!t))];
