import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icono } from "./Ui";

const ENFOCABLES = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select,textarea,[tabindex]:not([tabindex="-1"])';

/** Ventana emergente accesible de VELA.
 *  - role="dialog" + aria-modal, con título enlazado.
 *  - Botón de cierre visible (44 px) y cierre con Esc o tocando fuera.
 *  - Foco atrapado dentro mientras está abierta; al cerrar vuelve al botón que la abrió.
 *  - No bloquea el desplazamiento de la página y queda DEBAJO del aviso de cookies (z-40 < z-50). */
export function Dialogo({ abierto, alCerrar, titulo, sobre, children, variante = "modal", etiquetaCerrar = "Cerrar", id }: {
  abierto: boolean;
  alCerrar: () => void;
  titulo: ReactNode;
  sobre?: string;
  children: ReactNode;
  variante?: "modal" | "lateral" | "esquina";
  etiquetaCerrar?: string;
  id?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const previo = useRef<HTMLElement | null>(null);
  const idTitulo = useId();
  const cerrarRef = useRef(alCerrar);
  cerrarRef.current = alCerrar;

  useEffect(() => {
    if (!abierto) return;
    previo.current = document.activeElement as HTMLElement | null;
    const c = caja.current;
    const primero = c?.querySelector<HTMLElement>("[data-autofoco]") ?? c?.querySelector<HTMLElement>(ENFOCABLES);
    primero?.focus();
    const teclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); cerrarRef.current(); return; }
      if (e.key !== "Tab" || !c) return;
      const lista = [...c.querySelectorAll<HTMLElement>(ENFOCABLES)].filter((el) => !el.closest("[hidden]"));
      if (!lista.length) return;
      const [ini, fin] = [lista[0], lista[lista.length - 1]];
      if (e.shiftKey && (document.activeElement === ini || !c.contains(document.activeElement))) { e.preventDefault(); fin.focus(); }
      else if (!e.shiftKey && (document.activeElement === fin || !c.contains(document.activeElement))) { e.preventDefault(); ini.focus(); }
    };
    document.addEventListener("keydown", teclado);
    return () => {
      document.removeEventListener("keydown", teclado);
      previo.current?.focus?.();
    };
  }, [abierto]);

  if (!abierto) return null;
  const posicion = {
    modal: "inset-x-4 top-1/2 mx-auto max-h-[85vh] max-w-lg -translate-y-1/2",
    lateral: "inset-y-0 right-0 w-full max-w-sm",
    esquina: "bottom-4 right-4 left-4 mx-auto max-w-sm sm:left-auto",
  }[variante];

  return (
    <div className="fixed inset-0 z-40" id={id}>
      <div className="absolute inset-0 bg-noche/30" aria-hidden="true" onClick={() => alCerrar()} data-testid="fondo-dialogo" />
      <div ref={caja} role="dialog" aria-modal="true" aria-labelledby={idTitulo}
        className={`absolute flex flex-col overflow-y-auto border border-linea bg-perla p-6 shadow-[0_20px_60px_rgba(22,20,18,0.18)] ${posicion}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {sobre && <p className="sobretitulo mb-1">{sobre}</p>}
            <h2 id={idTitulo} className="font-serif text-3xl leading-tight">{titulo}</h2>
          </div>
          <button type="button" onClick={alCerrar} aria-label={etiquetaCerrar}
            className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center border border-transparent hover:border-linea">
            <Icono nombre="cerrar" className="size-6" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
