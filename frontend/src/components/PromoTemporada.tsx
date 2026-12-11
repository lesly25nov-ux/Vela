import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { evento, leerConsentimiento } from "../lib/analytics";
import { negocio } from "../lib/catalogo";
import type { Negocio } from "../lib/tipos";
import { Dialogo } from "./Dialogo";
import { Pendiente } from "./Ui";

type Temporada = Negocio["temporada"];
const CLAVE_SESION = "vela-promo-vista";
const RUTAS_SIN_PROMO = /^\/(carrito|checkout|pedido)(\/|$)/;
const SLOT = "popup_temporada";

/** Fecha local (Ecuador) en formato AAAA-MM-DD. */
const hoyLocal = () => new Date().toLocaleDateString("sv-SE");

/** ¿Está activa la campaña hoy? Exige activa=true y ambas fechas (inclusive). Sin fechas, nunca se muestra. */
export function temporadaVigente(t: Temporada, hoy = hoyLocal()): boolean {
  return !!(t.activa && t.desde && t.hasta && t.desde <= hoy && hoy <= t.hasta);
}

/** Oferta de temporada (Navidad y fin de año). Apagada por defecto en content/negocio.json.
 *  - Solo entre las fechas configuradas, una vez por sesión y después de que la clienta decidió sobre las cookies
 *    (así nunca aparece encima del aviso). Nunca en carrito, checkout ni pago.
 *  - Sin cuentas regresivas, sin «últimas unidades» y sin descuentos inventados: la oferta queda [Pendiente]. */
export function PromoTemporada({ config = negocio.temporada, hoy, retraso = 2500 }: { config?: Temporada; hoy?: string; retraso?: number }) {
  const { pathname } = useLocation();
  const [abierta, setAbierta] = useState(false);
  const [decidio, setDecidio] = useState(false);
  const mostrada = useRef(false);

  useEffect(() => {
    const ver = () => setDecidio(leerConsentimiento() !== null);
    ver();
    window.addEventListener("vela-consentimiento", ver);
    return () => window.removeEventListener("vela-consentimiento", ver);
  }, []);

  useEffect(() => {
    if (mostrada.current || !decidio || !temporadaVigente(config, hoy) || RUTAS_SIN_PROMO.test(pathname)) return;
    if (sessionStorage.getItem(CLAVE_SESION)) return;
    const t = setTimeout(() => {   // espera a que la página cargue: no afecta al LCP
      mostrada.current = true;
      sessionStorage.setItem(CLAVE_SESION, "1");
      setAbierta(true);
      evento("view_promotion", { promotion_id: config.id, promotion_name: config.titulo, creative_slot: SLOT });
    }, retraso);
    return () => clearTimeout(t);
  }, [decidio, pathname, config, hoy, retraso]);

  return (
    <Dialogo abierto={abierta} alCerrar={() => setAbierta(false)} sobre="Navidad y fin de año" titulo={config.titulo}>
      <p className="text-humo">{config.texto}</p>
      <p className="mt-4">{config.oferta ?? <Pendiente>porcentaje o precio de la oferta</Pendiente>}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link to={config.enlace} className="boton" data-autofoco
          onClick={() => { evento("select_promotion", { promotion_id: config.id, promotion_name: config.titulo, creative_slot: SLOT }); setAbierta(false); }}>
          {config.boton}
        </Link>
        <button type="button" className="boton-claro" onClick={() => setAbierta(false)}>Ahora no</button>
      </div>
    </Dialogo>
  );
}
