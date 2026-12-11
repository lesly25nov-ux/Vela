import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { evento } from "../lib/analytics";
import { enlaceWhatsApp, negocio } from "../lib/catalogo";
import { useTapariaProtegido, ZONA_DERECHA } from "../lib/zonaProtegida";
import { Dialogo } from "./Dialogo";
import { Icono, Pendiente } from "./Ui";

export type Palabra = "TALLA" | "ESTILO" | "LOOK";
export type Ubicacion = "inicio" | "ficha" | "contacto" | "flotante" | "guia_tallas";

/** Mensajes prellenados. La palabra clave va al inicio para que el equipo la reconozca. */
export const MENSAJES: Record<Palabra, string> = {
  TALLA: "Hola VELA, TALLA: quiero asesoría para elegir mi talla.",
  ESTILO: "Hola VELA, ESTILO: quiero que me sugieran un vestido para mi estilo.",
  LOOK: "Hola VELA, LOOK: quiero ideas para combinar mi vestido."
};

/** Botón de WhatsApp de la tienda. Registra whatsapp_click (sin datos personales).
 *  Mientras el número esté pendiente, muestra el aviso [Pendiente] y no abre ningún enlace. */
export function BotonWhatsApp({ ubicacion, palabra, mensaje, children, className = "boton" }: {
  ubicacion: Ubicacion;
  palabra?: Palabra;
  mensaje?: string;
  children: ReactNode;
  className?: string;
}) {
  const wa = enlaceWhatsApp(mensaje ?? (palabra ? MENSAJES[palabra] : "Hola VELA, tengo una consulta."));
  if (!wa) return <p className="text-sm text-humo">{children}: <Pendiente>número de WhatsApp</Pendiente></p>;
  return (
    <a href={wa} target="_blank" rel="noopener" className={className}
      onClick={() => evento("whatsapp_click", { ubicacion, palabra: palabra ?? "ninguna" })}>
      <Icono nombre="whatsapp" /> {children}
    </a>
  );
}

const RUTAS_SIN_BOTON = /^\/(carrito|checkout|pedido)(\/|$)/;

/** Botón flotante de asesoría. Se oculta:
 *  - mientras está visible el aviso de cookies (no se encima),
 *  - en carrito, checkout y pago (no tapa el pago),
 *  - mientras un botón protegido (como «Agregar al carrito») pasa por debajo: no lo tapa en 360 px. */
export function AsesoriaFlotante({ ocultar = false }: { ocultar?: boolean }) {
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);
  const tapariaCompra = useTapariaProtegido(ZONA_DERECHA);
  const [montado, setMontado] = useState(false);   // solo en el navegador: no entra en el HTML prerenderizado
  useEffect(() => setMontado(true), []);

  useEffect(() => setAbierto(false), [pathname]);

  const oculto = !montado || ocultar || RUTAS_SIN_BOTON.test(pathname) || tapariaCompra;
  const hayNumero = !!enlaceWhatsApp("x");

  return (
    <>
      {!oculto && !abierto && (
        <button type="button" onClick={() => setAbierto(true)} aria-haspopup="dialog" aria-label="Asesoría por WhatsApp"
          className="fixed bottom-4 right-4 z-30 grid size-14 place-items-center rounded-full bg-vino text-perla shadow-[0_8px_24px_rgba(92,31,38,0.35)] hover:bg-vino-oscuro focus-visible:outline-offset-4"
          data-testid="whatsapp-flotante">
          <Icono nombre="whatsapp" className="size-7" />
        </button>
      )}
      <Dialogo abierto={abierto} alCerrar={() => setAbierto(false)} variante="esquina" sobre="Asesoría por WhatsApp" titulo="¿En qué te ayudamos?">
        {!hayNumero && (
          <p className="mb-4 rounded-2xl border border-dashed border-oro-oscuro p-3 text-sm text-humo">
            <Pendiente>número de WhatsApp</Pendiente> Cuando el equipo lo entregue, cada opción abrirá WhatsApp con tu mensaje listo.
          </p>
        )}
        <ul className="space-y-3">
          {negocio.palabras_whatsapp.map((w) => {
            const palabra = w.palabra as Palabra;
            const wa = enlaceWhatsApp(MENSAJES[palabra] ?? `Hola VELA, ${w.palabra}`);
            const cuerpo = (
              <>
                <span className="block font-medium tracking-[0.12em] text-noche">{w.palabra}</span>
                <span className="block text-sm text-humo">{w.para}</span>
              </>
            );
            return (
              <li key={w.palabra}>
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener" onClick={() => { evento("whatsapp_click", { ubicacion: "flotante", palabra }); setAbierto(false); }}
                    className="block min-h-11 rounded-2xl border border-linea bg-crema p-3 hover:border-vino">{cuerpo}</a>
                ) : (
                  <div className="rounded-2xl border border-linea bg-crema/60 p-3" aria-disabled="true">{cuerpo}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Dialogo>
    </>
  );
}
