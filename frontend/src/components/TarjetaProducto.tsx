import { Link } from "react-router";
import { evento, itemGA } from "../lib/analytics";
import { coloresDe, tallasDe, tono } from "../lib/colores";
import { dinero, stockTotal } from "../lib/catalogo";
import type { Producto } from "../lib/tipos";
import { Foto } from "./Ui";

/** Círculo con el tono del color. SVG con atributo fill: no usa estilos en línea (los bloquea la CSP). */
export function Muestra({ color, className = "size-4" }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="9.25" fill={tono(color)} stroke="#16141433" strokeWidth="1.5" />
      {color.startsWith("Floral") && <><circle cx="7" cy="7.5" r="2.4" fill="#d9718b" /><circle cx="13" cy="12.5" r="2" fill="#7f9a6c" /></>}
      {color.includes("lunares") && <><circle cx="7" cy="7" r="1.5" fill={color.startsWith("Negro") ? "#fff" : "#1a1a1a"} /><circle cx="13" cy="9" r="1.5" fill={color.startsWith("Negro") ? "#fff" : "#1a1a1a"} /><circle cx="9" cy="13.5" r="1.5" fill={color.startsWith("Negro") ? "#fff" : "#1a1a1a"} /></>}
    </svg>
  );
}

export function TarjetaProducto({ p, prioridad = false, onClick }: { p: Producto; prioridad?: boolean; onClick?: () => void }) {
  const agotado = stockTotal(p) === 0;
  const colores = coloresDe(p);
  const tallas = tallasDe(p);
  return (
    <article className="group">
      <Link to={`/producto/${p.slug}`} onClick={onClick} className="block">
        <div className="relative overflow-hidden rounded-3xl bg-lino">
          {p.imagenes[0] && (
            <Foto img={p.imagenes[0]} prioridad={prioridad} sizes="(min-width:1280px) 300px, (min-width:768px) 30vw, 50vw"
              className="aspect-[4/5] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]" />
          )}
          <span className="absolute inset-x-3 top-3 flex flex-wrap justify-between gap-2">
            <span className={agotado ? "insignia-oscura" : "insignia"}>{agotado ? "Agotado" : "Disponible"}</span>
            {p.destacado && <span className="insignia-oscura">Favorito</span>}
          </span>
        </div>
        <div className="mt-4 space-y-1.5 px-1">
          <p className="sobretitulo !text-[0.62rem]">{p.categoria_nombre}</p>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-serif text-xl leading-snug sm:text-[1.45rem]">{p.nombre}</h3>
            <p className="shrink-0 font-serif text-lg">
              {p.precio_anterior && <s className="mr-2 text-humo">{dinero(p.precio_anterior)}</s>}
              {dinero(p.precio)}
            </p>
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-humo">{p.descripcion_corta}</p>
          <div className="flex items-center justify-between gap-3 pt-1">
            <ul className="flex gap-1.5" aria-label={`Colores: ${colores.join(", ")}`}>
              {colores.map((c) => <li key={c} title={c}><Muestra color={c} className="size-3.5" /></li>)}
            </ul>
            {!agotado && <p className="text-[0.7rem] uppercase tracking-[0.14em] text-humo">{tallas.join(" · ")}</p>}
          </div>
        </div>
      </Link>
    </article>
  );
}

/** Rejilla de prendas. Con `lista`, cada clic registra select_item con el nombre del listado y la posición. */
export function Rejilla({ productos, prioridad = 0, lista }: { productos: Producto[]; prioridad?: number; lista?: string }) {
  const alElegir = (p: Producto, i: number) => {
    if (lista) evento("select_item", { item_list_name: lista, items: [{ ...itemGA(p), item_list_name: lista, index: i }] });
  };
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
      {productos.map((p, i) => <TarjetaProducto key={p.slug} p={p} prioridad={i < prioridad} onClick={() => alElegir(p, i)} />)}
    </div>
  );
}
