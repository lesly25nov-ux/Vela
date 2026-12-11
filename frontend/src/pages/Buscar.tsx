import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Rejilla } from "../components/TarjetaProducto";
import { Encabezado, Migas } from "../components/Ui";
import { evento, itemGA } from "../lib/analytics";
import { buscar, categorias } from "../lib/catalogo";
import { Seo } from "../lib/seo";
import { Link } from "react-router";

export default function Buscar() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const [texto, setTexto] = useState(q);
  const resultados = buscar(q);
  useEffect(() => setTexto(q), [q]);
  useEffect(() => {
    if (!q) return;
    evento("search", { search_term: q });
    if (resultados.length) evento("view_item_list", { item_list_id: "busqueda", item_list_name: "Búsqueda", items: resultados.map((p) => itemGA(p)) });
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="contenedor">
      <Seo titulo={q ? `«${q}» | Buscar en VELA` : "Buscar | VELA"} descripcion="Busca vestidos casuales, frescos, románticos y elegantes en VELA." ruta="/buscar" noindex />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Buscar" }]} />
      <Encabezado titulo="Buscar" />
      <form role="search" className="mb-10 flex max-w-xl gap-3" onSubmit={(e) => { e.preventDefault(); setParams(texto.trim() ? { q: texto.trim() } : {}); }}>
        <label htmlFor="q" className="sr-only">¿Qué buscas?</label>
        <input id="q" type="search" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: vestido de lino, floral, negro" autoFocus />
        <button className="boton shrink-0">Buscar</button>
      </form>
      <p aria-live="polite" className="mb-8 text-humo">
        {q ? (resultados.length ? `${resultados.length} ${resultados.length === 1 ? "resultado" : "resultados"} para «${q}»` : `No encontramos prendas para «${q}».`) : ""}
      </p>
      {resultados.length > 0 ? <Rejilla productos={resultados} prioridad={4} lista="Búsqueda" /> : (
        <div>
          <p className="mb-4">Explora por categoría:</p>
          <ul className="flex flex-wrap gap-2">
            {categorias.map((c) => <li key={c.slug}><Link to={`/categoria/${c.slug}`} className="boton-claro">{c.nombre}</Link></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
