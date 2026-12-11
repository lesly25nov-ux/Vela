import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { dinero } from "../lib/catalogo";
import { simularPago, totalPedido } from "../lib/demo";
import { Seo } from "../lib/seo";
import { PROTEGIDO } from "../lib/zonaProtegida";

/** Solo en el prototipo: ocupa el lugar de la página segura de la pasarela (Datafast, PayPhone o Kushki). */
export default function PagoDemo() {
  const [params] = useSearchParams();
  const codigo = params.get("codigo") ?? "";
  const navegar = useNavigate();
  const [total] = useState(() => (typeof window === "undefined" ? null : totalPedido(codigo)));
  const decidir = (ok: boolean) => { simularPago(codigo, ok); navegar(`/pedido/confirmacion?codigo=${codigo}`, { replace: true }); };

  return (
    <div className="contenedor max-w-lg py-16">
      <Seo titulo="Pasarela de pago (simulada) | VELA" descripcion="Pago simulado del prototipo." ruta="/pedido/pago-demo" noindex />
      <div className="border border-linea bg-perla p-8">
        <p className="sobretitulo">Pasarela de pago · simulación</p>
        <h1 className="mt-3 text-4xl">Pago con tarjeta</h1>
        <p className="mt-4 text-humo">
          En la tienda real, aquí se abre la página segura de la pasarela de pago y la clienta escribe su tarjeta allí,
          nunca en la web de VELA. En este prototipo no se pide ninguna tarjeta.
        </p>
        <p className="mt-6 text-lg">Pedido <strong>{codigo}</strong>{total && <> · Total <strong>{dinero(total)}</strong></>}</p>
        {total ? (
          <div className="mt-8 grid gap-3">
            <button type="button" className="boton" {...PROTEGIDO} onClick={() => decidir(true)}>Simular pago aprobado</button>
            <button type="button" className="boton-claro" {...PROTEGIDO} onClick={() => decidir(false)}>Simular pago rechazado</button>
          </div>
        ) : <p className="mt-6 text-alerta">No encontramos este pedido en este navegador.</p>}
      </div>
    </div>
  );
}
