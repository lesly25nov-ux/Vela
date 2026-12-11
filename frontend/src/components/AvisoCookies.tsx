import { useEffect, useState } from "react";
import { Link } from "react-router";
import { cargarGA, guardarConsentimiento, leerConsentimiento } from "../lib/analytics";

/** Banner de cookies: «Rechazar» es tan visible y fácil como «Aceptar». Sin consentimiento no se carga analítica. */
export function AvisoCookies({ forzar, alCerrar, alCambiarVisible }: { forzar: boolean; alCerrar: () => void; alCambiarVisible?: (v: boolean) => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { alCambiarVisible?.(visible); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = leerConsentimiento();
    if (c?.analitica) cargarGA();
    setVisible(!c);
  }, []);
  useEffect(() => { if (forzar) setVisible(true); }, [forzar]);

  if (!visible) return null;
  const decidir = (si: boolean) => { guardarConsentimiento(si); setVisible(false); alCerrar(); };

  return (
    <section role="region" aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-linea bg-perla p-5 shadow-[0_-8px_30px_rgba(22,20,18,0.08)] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-md sm:border">
      <h2 className="font-serif text-2xl">Tu privacidad</h2>
      <p className="mt-2 text-sm text-humo">
        Usamos cookies necesarias para el carrito. Con tu permiso, también usamos Google Analytics para saber qué prendas interesan más.
        Puedes cambiar tu decisión cuando quieras. <Link to="/cookies" className="enlace text-noche">Más información</Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" className="boton-claro !px-3" onClick={() => decidir(false)}>Rechazar</button>
        <button type="button" className="boton-claro !px-3" onClick={() => decidir(true)}>Aceptar</button>
      </div>
    </section>
  );
}
