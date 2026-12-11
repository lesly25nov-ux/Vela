/** Panel visible de eventos GA4 — SOLO PROTOTIPO (VITE_DEMO=1).
 *  App.tsx lo carga con import() únicamente cuando VITE_DEMO=1, así que en la tienda real no se compila.
 *  Muestra exactamente lo que se enviaría con gtag("event", nombre, params), pero no envía nada a Google. */
import { useEffect, useRef, useState } from "react";
import { useTapariaProtegido, ZONA_IZQUIERDA } from "../lib/zonaProtegida";
import { Link } from "react-router";
import { ETAPAS, GUIA_EVENTOS, guiaDe } from "../lib/guiaEventos";
import { EVENTO_REGISTRO, leerConsentimiento, leerRegistro, limpiarRegistro, type RegistroGA } from "../lib/analytics";

const CLAVE_ESTADO = "vela-panel-ga4";          // abierto | minimizado | cerrado (sobrevive al cambio de página)

type Estado = "abierto" | "minimizado" | "cerrado";
type Consent = "si" | "no" | "sin_decidir";

const leerEstado = (): Estado => (sessionStorage.getItem(CLAVE_ESTADO) as Estado | null) ?? "cerrado";
const consentimiento = (): Consent => { const c = leerConsentimiento(); return c === null ? "sin_decidir" : c.analitica ? "si" : "no"; };
const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-EC", { hour12: false });

export default function PanelGA4() {
  const [listo, setListo] = useState(false);             // se monta solo en el navegador (no altera el HTML prerenderizado)
  const [estado, setEstadoReal] = useState<Estado>("cerrado");
  const [eventos, setEventos] = useState<RegistroGA[]>([]);
  const [consent, setConsent] = useState<Consent>("sin_decidir");
  const [vista, setVista] = useState<"vivo" | "guia">("vivo");
  const panel = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const tapa = useTapariaProtegido(ZONA_IZQUIERDA);   // se aparta si taparía «Agregar al carrito» o «Pagar»

  const setEstado = (e: Estado) => { sessionStorage.setItem(CLAVE_ESTADO, e); setEstadoReal(e); };

  useEffect(() => {
    setEstadoReal(leerEstado());
    setEventos(leerRegistro());   // incluye los eventos ocurridos mientras el panel cargaba
    setConsent(consentimiento());
    setListo(true);
    const nuevo = () => setEventos(leerRegistro());   // analytics.ts ya lo guardó (más reciente primero)
    const cambioConsent = () => setConsent(consentimiento());
    window.addEventListener(EVENTO_REGISTRO, nuevo);
    window.addEventListener("vela-consentimiento", cambioConsent);
    return () => { window.removeEventListener(EVENTO_REGISTRO, nuevo); window.removeEventListener("vela-consentimiento", cambioConsent); };
  }, []);

  // Esc cierra el panel (si no hay otra ventana emergente abierta encima).
  useEffect(() => {
    if (estado !== "abierto") return;
    const tecla = (e: KeyboardEvent) => {
      const otraVentana = [...document.querySelectorAll('[role="dialog"]')].some((d) => !d.closest('[aria-hidden="true"],[inert]'));
      if (e.key !== "Escape" || otraVentana) return;
      setEstado("cerrado");
      boton.current?.focus();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [estado]);

  useEffect(() => { if (estado === "abierto") panel.current?.focus(); }, [estado]);

  if (!listo) return null;
  const vistos = new Set(eventos.map((e) => e.nombre));
  const limpiar = () => { limpiarRegistro(); setEventos([]); };
  const textoConsent = { si: "sí", no: "no (rechazada)", sin_decidir: "no (sin decidir)" }[consent];

  if (estado === "cerrado") {
    if (tapa) return null;
    return (
      <button ref={boton} type="button" onClick={() => setEstado("abierto")} data-testid="boton-ga4"
        aria-label={`Ver eventos GA4 del prototipo: ${eventos.length} registrados`}
        className="fixed bottom-4 left-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-vino bg-perla px-4 font-sans text-sm font-medium tracking-[0.08em] text-vino shadow-[0_8px_24px_rgba(22,20,18,0.15)] hover:bg-vino hover:text-perla">
        GA4 · <span data-testid="contador-ga4">{eventos.length}</span>
      </button>
    );
  }

  if (estado === "minimizado") {
    return (
      <div role="region" aria-label="Eventos GA4 (solo prototipo), minimizado"
        className="fixed bottom-4 left-4 z-30 flex items-center gap-1 rounded-full border border-vino bg-perla pl-4 font-sans text-sm text-noche shadow-[0_8px_24px_rgba(22,20,18,0.15)]">
        <span>Eventos GA4 · <span data-testid="contador-ga4">{eventos.length}</span></span>
        <button type="button" onClick={() => setEstado("abierto")} className="min-h-11 px-3 underline underline-offset-4">Abrir</button>
        <button type="button" onClick={() => setEstado("cerrado")} aria-label="Cerrar panel de eventos" className="grid size-11 place-items-center text-lg">×</button>
      </div>
    );
  }

  return (
    <aside ref={panel} tabIndex={-1} role="region" aria-labelledby="titulo-panel-ga4" data-testid="panel-ga4"
      className="fixed inset-x-0 bottom-0 z-[35] flex max-h-[60vh] flex-col overflow-hidden rounded-t-3xl border-t-2 border-vino bg-perla font-sans text-noche shadow-[0_-12px_40px_rgba(22,20,18,0.2)] outline-none sm:inset-x-auto sm:bottom-4 sm:left-4 sm:max-h-[78vh] sm:w-[28rem] sm:rounded-3xl sm:border-2">
      <header className="border-b border-linea bg-vino px-4 py-3 text-perla">
        <div className="flex items-center justify-between gap-2">
          <h2 id="titulo-panel-ga4" className="font-sans text-base font-medium tracking-[0.04em]">Eventos GA4 (solo prototipo)</h2>
          <div className="flex shrink-0">
            <button type="button" onClick={limpiar} className="min-h-11 px-2 text-sm underline underline-offset-4">Limpiar</button>
            <button type="button" onClick={() => setEstado("minimizado")} aria-label="Minimizar panel" className="grid size-11 place-items-center text-xl">–</button>
            <button type="button" onClick={() => { setEstado("cerrado"); }} aria-label="Cerrar panel de eventos" className="grid size-11 place-items-center text-xl">×</button>
          </div>
        </div>
        <p className="text-sm" data-testid="estado-ga4">
          Analítica: <strong>{textoConsent}</strong> · Envío: <strong>simulado</strong> · Eventos: <strong>{eventos.length}</strong>
        </p>
      </header>
      <p className="border-b border-linea bg-crema px-4 py-2 text-xs text-humo">
        ID de GA4 <span className="pendiente">[Pendiente]</span> (G-XXXXXXXXXX): en el prototipo no se envía nada a Google Analytics.
        Sin consentimiento no se registra ningún evento.
      </p>
      {consent !== "si" && (
        <p role="status" className="border-b border-linea px-4 py-2 text-sm text-alerta">
          {consent === "no" ? "La clienta rechazó las cookies de analítica: no se registra ningún evento." : "Aún no hay decisión sobre cookies: no se registra ningún evento hasta que acepte."}
        </p>
      )}
      <div role="tablist" aria-label="Vista del panel" className="flex border-b border-linea text-sm">
        {([["vivo", `En vivo (${eventos.length})`], ["guia", `Guía de eventos (${vistos.size}/${GUIA_EVENTOS.length})`]] as const).map(([v, t]) => (
          <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
            className={`min-h-11 flex-1 px-3 font-medium ${vista === v ? "border-b-2 border-vino text-vino" : "text-humo hover:text-noche"}`}>{t}</button>
        ))}
      </div>
      {vista === "vivo" ? (
        <ol className="flex-1 divide-y divide-linea overflow-y-auto" aria-live="polite" data-testid="lista-ga4">
          {eventos.length === 0 && <li className="px-4 py-6 text-center text-sm text-humo">Todavía no hay eventos. Abre «Guía de eventos» para ver cómo provocar cada uno.</li>}
          {eventos.map((e, i) => {
            const g = guiaDe(e.nombre);
            return (
              <li key={`${e.hora}-${eventos.length - i}`} className="px-4 py-3">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-medium text-oro-oscuro">{e.nombre}</span>
                  <time dateTime={e.hora} className="text-xs text-humo">{hora(e.hora)}</time>
                </p>
                {g && <p className="mt-0.5 text-xs text-noche"><strong className="font-semibold">{g.titulo}</strong> · {g.etapa}{g.clave ? " · evento clave" : ""}. <span className="text-humo">{g.queMide}</span></p>}
                <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-crema p-2 font-mono text-[0.72rem] leading-snug" data-testid="json-ga4">
                  {JSON.stringify(e.params, null, 2)}
                </pre>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3" data-testid="guia-ga4">
          <p className="text-xs text-humo">Cada evento dice qué aprende VELA de su clienta y cómo verlo aquí. ✓ = ya ocurrió en esta visita.</p>
          {ETAPAS.map((etapa) => (
            <section key={etapa} className="mt-4">
              <h3 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-oro-oscuro">{etapa}</h3>
              <ul className="mt-2 space-y-2">
                {GUIA_EVENTOS.filter((g) => g.etapa === etapa).map((g) => {
                  const hecho = vistos.has(g.evento);
                  return (
                    <li key={g.evento} className={`rounded-2xl border p-3 text-xs ${hecho ? "border-ok/40 bg-[#eef5f0]" : "border-linea bg-crema"}`}>
                      <p className="flex items-baseline justify-between gap-2">
                        <span><strong className="text-sm font-semibold text-noche">{g.titulo}</strong> <code className="text-oro-oscuro">{g.evento}</code></span>
                        <span className={hecho ? "font-semibold text-ok" : "text-humo"}>{hecho ? "✓ visto" : "pendiente"}</span>
                      </p>
                      {g.clave && <p className="mt-1 font-semibold text-vino">Evento clave (conversión)</p>}
                      <p className="mt-1 text-noche">{g.queMide}</p>
                      <p className="mt-1 text-humo"><strong className="text-noche">Pruébalo:</strong> {g.pruebalo}{g.ruta && <> <Link to={g.ruta} className="enlace text-vino">Ir</Link></>}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </aside>
  );
}
