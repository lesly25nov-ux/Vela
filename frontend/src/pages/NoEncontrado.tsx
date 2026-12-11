import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { evento } from "../lib/analytics";
import { Rejilla } from "../components/TarjetaProducto";
import { destacados } from "../lib/catalogo";
import { Seo } from "../lib/seo";

export default function NoEncontrado() {
  const { pathname } = useLocation();
  useEffect(() => { evento("page_not_found", { page_path: pathname }); }, [pathname]);
  return (
    <div className="contenedor py-16">
      <Seo titulo="Página no encontrada | VELA" descripcion="La página que buscas no existe." ruta="/404" noindex />
      <div className="mx-auto max-w-xl text-center">
        <p className="sobretitulo">Error 404</p>
        <h1 className="mt-4 text-5xl">Esta página no existe</h1>
        <p className="mt-4 text-humo">Puede que la prenda ya no esté disponible o que el enlace tenga un error.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="boton">Ir al inicio</Link>
          <Link to="/buscar" className="boton-claro">Buscar prendas</Link>
        </div>
      </div>
      <h2 className="mb-8 mt-20 text-3xl">Prendas destacadas</h2>
      <Rejilla productos={destacados()} lista="Destacados 404" />
    </div>
  );
}
