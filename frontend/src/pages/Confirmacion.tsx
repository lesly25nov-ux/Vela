import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useCarrito } from "../features/cart/CarritoContext";
import { evento, type ItemGA } from "../lib/analytics";
import { api, type Seguimiento } from "../lib/api";
import { dinero } from "../lib/catalogo";
import { Seo } from "../lib/seo";

interface Ultimo { codigo: string; correo: string; instrucciones: string | null; items: ItemGA[] }

export default function Confirmacion() {
  const [params] = useSearchParams();
  const codigo = params.get("codigo") ?? "";
  const { vaciar } = useCarrito();
  const [seg, setSeg] = useState<Seguimiento | null>(null);
  const [ultimo, setUltimo] = useState<Ultimo | null>(null);
  const intentos = useRef(0);

  useEffect(() => {
    let u: Ultimo | null = null;
    try { u = JSON.parse(sessionStorage.getItem("vela-ultimo-pedido") ?? "null"); } catch { /* vacío */ }
    if (!u || u.codigo !== codigo) return;
    setUltimo(u);
    let t: ReturnType<typeof setTimeout>;
    const consultar = () => api.seguimiento(u!.codigo, u!.correo).then((s) => {
      setSeg(s);
      if (s.estado !== "pago_rechazado") vaciar();
      // purchase SOLO cuando el servidor confirmó el pago (webhook verificado), y una sola vez por pedido.
      if (["pagado", "revision_stock"].includes(s.estado) && !sessionStorage.getItem(`vela-purchase-${s.codigo}`)) {
        evento("purchase", { transaction_id: s.codigo, value: Number(s.total), shipping: Number(s.envio), items: u!.items });
        sessionStorage.setItem(`vela-purchase-${s.codigo}`, "1");
      }
      if (s.estado === "pendiente_pago" && s.metodo_pago === "tarjeta" && intentos.current++ < 10) t = setTimeout(consultar, 3000);
    }).catch(() => undefined);
    consultar();
    return () => clearTimeout(t);
  }, [codigo]); // eslint-disable-line react-hooks/exhaustive-deps

  const rechazado = seg?.estado === "pago_rechazado";
  return (
    <div className="contenedor max-w-2xl py-16 text-center">
      <Seo titulo="Confirmación de pedido | VELA" descripcion="Estado de tu pedido en VELA." ruta="/pedido/confirmacion" noindex />
      <p className="sobretitulo">Pedido {codigo}</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">
        {rechazado ? "El pago no se completó" : seg && ["pagado", "revision_stock"].includes(seg.estado) ? "¡Gracias por tu compra!" : "Recibimos tu pedido"}
      </h1>
      <div aria-live="polite" className="mt-6 space-y-4 text-humo">
        {seg ? <p className="text-lg">{seg.estado_texto}.</p> : !ultimo && <p>Revisa tu correo: ahí está el resumen y el enlace de seguimiento.</p>}
        {ultimo?.instrucciones && <p className="bg-perla p-4 text-left text-sm">{ultimo.instrucciones}</p>}
        {seg && !rechazado && <p>Total: <strong className="text-noche">{dinero(seg.total)}</strong> (IVA incluido). Te enviamos la confirmación por correo.</p>}
        {rechazado && <p>No se realizó ningún cobro y tus prendas siguen en el carrito.</p>}
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {rechazado ? <Link to="/checkout" className="boton">Intentar de nuevo</Link> : <Link to={`/seguimiento?codigo=${codigo}`} className="boton">Seguir mi pedido</Link>}
        <Link to="/" className="boton-claro">Volver a la tienda</Link>
      </div>
    </div>
  );
}
