import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AvisoCookies } from "./components/AvisoCookies";
import { PromoTemporada } from "./components/PromoTemporada";
import { AsesoriaFlotante } from "./components/WhatsApp";
import { vistaDePagina } from "./lib/analytics";
import { Cabecera } from "./components/Cabecera";
import { Pie } from "./components/Pie";
import Buscar from "./pages/Buscar";
import Carrito from "./pages/Carrito";
import Categoria from "./pages/Categoria";
import Checkout from "./pages/Checkout";
import Confirmacion from "./pages/Confirmacion";
import { Contacto, Cookies, Devoluciones, Envios, GuiaTallas, Preguntas, Privacidad, Terminos } from "./pages/Informativas";
import Inicio from "./pages/Inicio";
import Nosotros from "./pages/Nosotros";
import { Articulo, Blog } from "./pages/Blog";
import NoEncontrado from "./pages/NoEncontrado";
import Producto from "./pages/Producto";
import Seguimiento from "./pages/Seguimiento";
import { DEMO, MODO_PRUEBAS } from "./lib/catalogo";
import PagoDemo from "./pages/PagoDemo";

/** Rutas de contenido fijo que se prerenderizan (además de categorías y productos). */
export const RUTAS_ESTATICAS = [
  "/", "/vestidos", "/nosotros", "/blog", "/buscar", "/carrito", "/checkout", "/seguimiento", "/envios", "/cambios-y-devoluciones",
  "/terminos", "/privacidad", "/cookies", "/preguntas-frecuentes", "/guia-de-tallas", "/contacto",
];

/** Panel visible de eventos GA4: solo existe en el prototipo. Con VITE_DEMO distinto de 1, Vite elimina esta rama
 *  y el archivo src/demo/PanelGA4.tsx no entra en la compilación de la tienda real. */
const PanelGA4 = import.meta.env.VITE_DEMO === "1" ? lazy(() => import("./demo/PanelGA4")) : null;

/** Sube al inicio y registra page_view. Va DESPUÉS de <main> y con useLayoutEffect: así corre cuando <Seo> ya
 *  puso el título nuevo y ANTES de los eventos de la página (view_item_list, view_item…), que usan useEffect. */
function ArribaAlNavegar() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    vistaDePagina(pathname, document.title);
  }, [pathname]);
  return null;
}

export default function App() {
  const [cookies, setCookies] = useState(false);
  const [avisoVisible, setAvisoVisible] = useState(false);
  const [enNavegador, setEnNavegador] = useState(false);
  useEffect(() => setEnNavegador(true), []);
  return (
    <>
      {(MODO_PRUEBAS || DEMO) && (
        <p role="note" className="bg-noche px-4 py-2 text-center text-xs text-perla sm:text-sm">
          {DEMO ? <>Boceto de presentación de <span className="text-oro">VELA</span>: fotos genéricas de referencia, stock de demostración y pago simulado. No se realizan ventas ni cobros.</>
            : "Tienda en modo de prueba: los pagos son simulados y no se cobra nada."}
        </p>
      )}
      <Cabecera />
      <main id="contenido" tabIndex={-1} className="min-h-[60vh] outline-none">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/vestidos" element={<Categoria todas />} />
          <Route path="/categoria/:slug" element={<Categoria />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Articulo />} />
          <Route path="/producto/:slug" element={<Producto />} />
          <Route path="/buscar" element={<Buscar />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pedido/confirmacion" element={<Confirmacion />} />
          {DEMO && <Route path="/pedido/pago-demo" element={<PagoDemo />} />}
          <Route path="/seguimiento" element={<Seguimiento />} />
          <Route path="/envios" element={<Envios />} />
          <Route path="/cambios-y-devoluciones" element={<Devoluciones />} />
          <Route path="/terminos" element={<Terminos />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/cookies" element={<Cookies />} />
          <Route path="/preguntas-frecuentes" element={<Preguntas />} />
          <Route path="/guia-de-tallas" element={<GuiaTallas />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>
      <Pie onCookies={() => setCookies(true)} />
      <ArribaAlNavegar />
      <AsesoriaFlotante ocultar={avisoVisible} />
      <PromoTemporada />
      {PanelGA4 && enNavegador && <Suspense fallback={null}><PanelGA4 /></Suspense>}
      <AvisoCookies forzar={cookies} alCerrar={() => setCookies(false)} alCambiarVisible={setAvisoVisible} />
    </>
  );
}
