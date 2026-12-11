import { useEffect, useState } from "react";

/** Botones que nada flotante puede tapar (agregar al carrito, continuar con la compra, pagar…).
 *  Se marcan con el atributo data-protegido. */
export const PROTEGIDO = { "data-protegido": "" } as const;

type Zona = (ancho: number, alto: number) => { izquierda: number; derecha: number; arriba: number; abajo: number };

/** true mientras algún botón protegido pasa por la zona donde vive un botón flotante: entonces el flotante se oculta. */
export function useTapariaProtegido(zona: Zona): boolean {
  const [tapa, setTapa] = useState(false);
  useEffect(() => {
    const medir = () => {
      const z = zona(window.innerWidth, window.innerHeight);
      const choca = [...document.querySelectorAll<HTMLElement>("[data-protegido]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left < z.derecha && r.right > z.izquierda && r.top < z.abajo && r.bottom > z.arriba;
      });
      setTapa(choca);
    };
    medir();
    window.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    const t = setInterval(medir, 400);   // la página cambia sin desplazarse (pasos del checkout, panel abierto…)
    return () => { window.removeEventListener("scroll", medir); window.removeEventListener("resize", medir); clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return tapa;
}

/** Zonas (con 8 px de margen) de los botones flotantes: abajo a la derecha (WhatsApp) y abajo a la izquierda (GA4). */
export const ZONA_DERECHA: Zona = (w, h) => ({ izquierda: w - 88, derecha: w, arriba: h - 88, abajo: h });
export const ZONA_IZQUIERDA: Zona = (_w, h) => ({ izquierda: 0, derecha: 150, arriba: h - 68, abajo: h });
