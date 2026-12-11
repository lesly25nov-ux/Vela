import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Rejilla } from "../components/TarjetaProducto";
import { Encabezado, Migas } from "../components/Ui";
import { evento, itemGA } from "../lib/analytics";
import { categoriaPorSlug, categorias, dinero, negocio, productos, productosDeCategoria } from "../lib/catalogo";
import { Seo, ldMigas } from "../lib/seo";
import NoEncontrado from "./NoEncontrado";

/** Valor de sort_apply para cada orden. «novedad» queda pendiente: falta la fecha de ingreso de cada prenda. */
const ORDEN_GA: Record<string, string> = { relevancia: "destacados", "precio-asc": "precio_asc", "precio-desc": "precio_desc" };
const ORDENES = { relevancia: "Destacados", "precio-asc": "Precio: menor a mayor", "precio-desc": "Precio: mayor a menor" } as const;

/** Vista «todas»: /vestidos muestra la colección completa con los mismos filtros. */
const TODAS = { slug: "", nombre: "Vestidos VELA", descripcion: "Toda la colección de vestidos casuales VELA: casuales, frescos, románticos, elegantes y conjuntos. Elige tu estilo, tu color y tu talla." };

export default function Categoria({ todas = false }: { todas?: boolean }) {
  const { slug: slugRuta = "" } = useParams();
  const slug = todas ? "" : slugRuta;
  const cat = todas ? TODAS : categoriaPorSlug(slug);
  const ruta = todas ? "/vestidos" : `/categoria/${slug}`;
  const [params, setParams] = useSearchParams();
  const todos = todas ? productos : productosDeCategoria(slug);
  const precios = todos.map((p) => p.precio);
  const min = Math.min(...precios), max = Math.max(...precios);
  const [talla, setTalla] = useState(params.get("talla") ?? "");
  const tope = Number(params.get("max") ?? max);
  const orden = (params.get("orden") ?? "relevancia") as keyof typeof ORDENES;

  const lista = useMemo(() => {
    let l = todos.filter((p) => p.precio <= tope && (!talla || p.variantes.some((v) => v.talla === talla && (v.stock ?? 0) > 0)));
    if (orden === "precio-asc") l = [...l].sort((a, b) => a.precio - b.precio);
    if (orden === "precio-desc") l = [...l].sort((a, b) => b.precio - a.precio);
    else l = [...l].sort((a, b) => Number(b.destacado) - Number(a.destacado));
    return l;
  }, [todos, tope, talla, orden]);

  useEffect(() => {
    if (cat) evento("view_item_list", { item_list_id: cat.slug || "todas", item_list_name: cat.nombre, items: lista.map((p) => itemGA(p)) });
  }, [cat?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);

  if (!cat) return <NoEncontrado />;
  const filtro = (tipo: "talla" | "precio", valor: string) =>
    evento("filter_apply", { tipo_filtro: tipo, valor, item_list_name: cat.nombre });
  const cambiar = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };

  return (
    <div className="contenedor">
      <Seo titulo={todas ? "Vestidos casuales para mujer | VELA" : `Vestidos ${cat.nombre.toLowerCase()} para mujer | VELA`} ruta={ruta}
        descripcion={cat.descripcion.slice(0, 155).replace(/\s+\S*$/, "") + "."}
        jsonLd={[ldMigas(todas ? [{ nombre: "Inicio", ruta: "/" }, { nombre: "Vestidos", ruta }] : [{ nombre: "Inicio", ruta: "/" }, { nombre: "Vestidos", ruta: "/vestidos" }, { nombre: cat.nombre, ruta }])]} />
      <Migas items={todas ? [{ nombre: "Inicio", ruta: "/" }, { nombre: "Vestidos" }] : [{ nombre: "Inicio", ruta: "/" }, { nombre: "Vestidos", ruta: "/vestidos" }, { nombre: cat.nombre }]} />
      <Encabezado sobre={`${todos.length} prendas`} titulo={cat.nombre}><p>{cat.descripcion}</p></Encabezado>

      <nav aria-label="Otras categorías" className="-mx-5 mb-8 overflow-x-auto px-5">
        <ul className="flex gap-2">
          <li>
            <Link to="/vestidos" aria-current={todas ? "page" : undefined}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-5 text-sm ${todas ? "border-vino bg-vino text-perla" : "border-linea bg-perla hover:border-vino"}`}>
              Todos
            </Link>
          </li>
          {categorias.map((c) => (
            <li key={c.slug}>
              <Link to={`/categoria/${c.slug}`} aria-current={c.slug === slug ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-5 text-sm ${c.slug === slug ? "border-vino bg-vino text-perla" : "border-linea bg-perla hover:border-vino"}`}>
                {c.nombre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form className="mb-12 grid gap-6 rounded-3xl bg-lino/70 p-5 sm:grid-cols-3 sm:p-6" aria-label="Filtros" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend className="etiqueta">Talla disponible</legend>
          <div className="flex flex-wrap gap-2">
            {["", ...negocio.guia_tallas.tallas].map((t) => (
              <button key={t || "todas"} type="button" aria-pressed={talla === t}
                onClick={() => { setTalla(t); cambiar("talla", t); filtro("talla", t || "todas"); }}
                className={`min-h-11 min-w-11 rounded-full border px-3 text-sm ${talla === t ? "border-vino bg-vino text-perla" : "border-linea bg-perla hover:border-vino"}`}>
                {t || "Todas"}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="precio-max" className="etiqueta">Precio hasta: <strong>{dinero(tope)}</strong></label>
          <input id="precio-max" type="range" min={min} max={max} step={1} value={tope}
            onChange={(e) => {
              const v = e.target.value;
              cambiar("max", v === String(max) ? "" : v);
              clearTimeout(reloj.current);   // el deslizador cambia muchas veces: se registra solo el valor final
              reloj.current = setTimeout(() => filtro("precio", `hasta_${v}`), 700);
            }} className="h-11 w-full accent-vino" />
        </div>
        <div>
          <label htmlFor="orden" className="etiqueta">Ordenar por</label>
          <select id="orden" className="campo" value={orden} onChange={(e) => { cambiar("orden", e.target.value === "relevancia" ? "" : e.target.value); evento("sort_apply", { orden: ORDEN_GA[e.target.value], item_list_name: cat.nombre }); }}>
            {Object.entries(ORDENES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </form>

      <p className="sr-only" aria-live="polite">{lista.length} prendas encontradas</p>
      {lista.length ? <Rejilla productos={lista} prioridad={4} lista={cat.nombre} />
        : <p className="py-16 text-center text-humo">No hay prendas con esos filtros. Prueba con otra talla o un precio mayor.</p>}
    </div>
  );
}
