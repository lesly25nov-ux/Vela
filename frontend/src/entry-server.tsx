import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import App, { RUTAS_ESTATICAS } from "./App";
import { CarritoProvider } from "./features/cart/CarritoContext";
import { articulos } from "./lib/blog";
import { categorias, productos, SITIO } from "./lib/catalogo";
import { headHtml, type Head } from "./lib/seo";
import { HeadContext } from "./lib/seo";

export function render(url: string): { html: string; head: string } {
  const ctx: { head?: Head } = {};
  const html = renderToString(
    <HeadContext.Provider value={ctx}>
      <StaticRouter location={url}>
        <CarritoProvider><App /></CarritoProvider>
      </StaticRouter>
    </HeadContext.Provider>,
  );
  return { html, head: ctx.head ? headHtml(ctx.head) : "" };
}

export const rutas = [
  ...RUTAS_ESTATICAS,
  ...categorias.map((c) => `/categoria/${c.slug}`),
  ...productos.map((p) => `/producto/${p.slug}`),
  ...articulos.map((a) => `/blog/${a.slug}`),
];
/** Solo estas van al sitemap (no carrito, checkout ni búsqueda). */
export const rutasIndexables = rutas.filter((r) => !["/buscar", "/carrito", "/checkout"].includes(r));
export { SITIO };
