import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Encabezado, Migas } from "../components/Ui";
import { evento } from "../lib/analytics";
import { api, ErrorApi, type Seguimiento as S } from "../lib/api";
import { dinero } from "../lib/catalogo";
import { Seo } from "../lib/seo";

const PASOS = ["pendiente_pago", "pagado", "enviado", "entregado"];

export default function Seguimiento() {
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(params.get("codigo") ?? "");
  const [correo, setCorreo] = useState("");
  const [seg, setSeg] = useState<S | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const consultar = async (e: FormEvent) => {
    e.preventDefault();
    setCargando(true); setError(""); setSeg(null);
    // order_tracking solo lleva el resultado: nunca el código ni el correo.
    try { setSeg(await api.seguimiento(codigo.trim(), correo.trim())); evento("order_tracking", { resultado: "encontrado" }); }
    catch (err) {
      if (err instanceof ErrorApi && err.estado === 404) evento("order_tracking", { resultado: "no_encontrado" });
      setError(err instanceof Error ? err.message : "No se pudo consultar.");
    }
    finally { setCargando(false); }
  };
  const idx = seg ? Math.max(0, PASOS.indexOf(seg.estado === "listo_retiro" ? "enviado" : seg.estado === "revision_stock" ? "pagado" : seg.estado)) : 0;

  return (
    <div className="contenedor max-w-3xl">
      <Seo titulo="Seguimiento de pedido | VELA" descripcion="Consulta el estado de tu pedido con tu código y tu correo." ruta="/seguimiento" />
      <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Seguimiento" }]} />
      <Encabezado titulo="Seguir mi pedido"><p>Escribe el código que recibiste por correo (empieza con VEL-) y el correo con el que compraste.</p></Encabezado>
      <form onSubmit={consultar} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label htmlFor="codigo" className="etiqueta">Código de pedido</label>
          <input id="codigo" className="campo uppercase" required value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="VEL-XXXXXXXX" autoComplete="off" /></div>
        <div><label htmlFor="correo-seg" className="etiqueta">Correo</label>
          <input id="correo-seg" type="email" className="campo" required value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" /></div>
        <button className="boton" disabled={cargando}>{cargando ? "Buscando…" : "Consultar"}</button>
      </form>
      <div aria-live="polite" className="mt-10">
        {error && <p className="text-alerta">{error}</p>}
        {seg && (
          <section className="bg-perla p-6">
            <p className="sobretitulo">Pedido {seg.codigo} · {new Date(seg.creado).toLocaleDateString("es-EC")}</p>
            <h2 className="mt-2 text-3xl">{seg.estado_texto}</h2>
            {!["pago_rechazado", "cancelado"].includes(seg.estado) && (
              <ol className="mt-6 grid grid-cols-4 gap-2 text-center text-xs">
                {["Pedido", "Pagado", seg.zona_envio === "retiro" ? "Listo" : "Enviado", "Entregado"].map((t, i) => (
                  <li key={t}><span className={`mb-2 block h-1 ${i <= idx ? "bg-noche" : "bg-linea"}`} />{t}</li>
                ))}
              </ol>
            )}
            {seg.guia && <p className="mt-6">Guía {seg.courier}: <strong>{seg.guia}</strong></p>}
            <ul className="mt-6 divide-y divide-linea border-y border-linea text-sm">
              {seg.items.map((i) => <li key={i.nombre + i.talla} className="flex justify-between py-3"><span>{i.nombre} · {i.talla} × {i.cantidad}</span><span>{dinero(Number(i.precio_unitario) * i.cantidad)}</span></li>)}
            </ul>
            <p className="mt-4 text-right">Envío {dinero(seg.envio)} · <strong>Total {dinero(seg.total)}</strong></p>
          </section>
        )}
      </div>
    </div>
  );
}
