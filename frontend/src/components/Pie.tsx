import { Link } from "react-router";
import { categorias, enlaceWhatsApp, horarioTexto, negocio } from "../lib/catalogo";
import { Icono, Logo } from "./Ui";

export function Pie({ onCookies }: { onCookies: () => void }) {
  const ig = negocio.redes.instagram, tt = negocio.redes.tiktok;
  const wa = enlaceWhatsApp(`Hola ${negocio.nombre}, quiero información sobre sus vestidos.`);
  const horario = horarioTexto();
  const enlace = "inline-flex min-h-11 items-center text-perla/80 transition-colors hover:text-oro";
  return (
    <footer className="mt-24 overflow-hidden bg-noche text-perla">
      <div className="contenedor grid gap-12 pb-6 pt-16 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo claro className="h-9 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-perla/75">
            {negocio.eslogan}. Vestidos casuales que combinan comodidad, elegancia y personalidad, hechos para acompañarte cada día.
          </p>
          <ul className="mt-6 flex gap-3" aria-label="Redes y contacto">
            {[["instagram", ig, "Instagram"], ["whatsapp", wa, "WhatsApp"], ["correo", negocio.correo ? `mailto:${negocio.correo}` : null, "Correo"]].map(([i, href, n]) => (
              <li key={i}>
                {href ? <a href={href} rel="noopener" aria-label={n!} className="grid size-11 place-items-center rounded-full border border-perla/25 hover:border-oro hover:text-oro"><Icono nombre={i as "instagram"} className="size-4" /></a>
                  : <span title={`${n}: pendiente`} className="grid size-11 place-items-center rounded-full border border-dashed border-perla/25 text-perla/50"><Icono nombre={i as "instagram"} className="size-4" /><span className="sr-only">{n}: pendiente de confirmar</span></span>}
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="Navegación" className="lg:col-span-2">
          <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-oro">Navegación</h2>
          <ul className="text-sm">
            {[["/", "Inicio"], ["/nosotros", "Nosotros"], ["/vestidos", "Vestidos"], ["/blog", "Mini blogs"], ["/contacto", "Contacto"]].map(([r, n]) => (
              <li key={r}><Link className={enlace} to={r}>{n}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Estilos" className="lg:col-span-3">
          <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-oro">Estilos y ayuda</h2>
          <ul className="text-sm">
            {categorias.map((c) => <li key={c.slug}><Link className={enlace} to={`/categoria/${c.slug}`}>{c.nombre}</Link></li>)}
            {[["/guia-de-tallas", "Guía de tallas"], ["/envios", "Envíos"], ["/cambios-y-devoluciones", "Cambios y devoluciones"],
              ["/preguntas-frecuentes", "Preguntas frecuentes"], ["/seguimiento", "Seguir mi pedido"]].map(([r, n]) => (
              <li key={r}><Link className={enlace} to={r}>{n}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="text-sm lg:col-span-3">
          <h2 className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-oro">Contacto</h2>
          <ul className="space-y-3 text-perla/80">
            <li className="flex items-center gap-3"><Icono nombre="whatsapp" className="size-4 text-oro" />
              {negocio.telefono_whatsapp ?? <span className="text-perla/60">WhatsApp [pendiente]</span>}</li>
            <li className="flex items-center gap-3"><Icono nombre="instagram" className="size-4 text-oro" />
              {ig ? <a href={ig} rel="noopener" className="hover:text-oro">Instagram</a> : <span className="text-perla/60">Instagram [pendiente]</span>}
              {tt && <a href={tt} rel="noopener" className="hover:text-oro">TikTok</a>}</li>
            <li className="flex items-center gap-3"><Icono nombre="ubicacion" className="size-4 text-oro" />{negocio.ciudad}, Ecuador</li>
            <li className="text-perla/60">{horario ?? "Horario de atención [pendiente]"}</li>
          </ul>
        </div>
      </div>

      {/* Firma gigante en contorno, como en el sitio en PDF (decorativa) */}
      <p aria-hidden="true" className="select-none text-center font-serif text-[26vw] leading-[0.85] tracking-[0.06em] text-transparent [-webkit-text-stroke:1px_#4a4440] lg:text-[16rem]">
        VELA
      </p>

      <div className="border-t border-perla/10">
        <div className="contenedor flex flex-col gap-3 py-6 text-[0.7rem] uppercase tracking-[0.2em] text-perla/60 lg:flex-row lg:items-center lg:justify-between">
          <p>© {new Date().getFullYear()} {negocio.nombre} · {negocio.ciudad}, Ecuador {negocio.ruc ? `· RUC ${negocio.ruc}` : "· RUC [pendiente]"}</p>
          <ul className="flex flex-wrap gap-x-5 normal-case tracking-normal">
            <li><Link className="inline-flex min-h-11 items-center hover:text-perla" to="/terminos">Términos y condiciones</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:text-perla" to="/privacidad">Privacidad</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:text-perla" to="/cookies">Cookies</Link></li>
            <li><button type="button" className="min-h-11 underline underline-offset-4 hover:text-perla" onClick={onCookies}>Configurar cookies</button></li>
          </ul>
          <p>Precios en dólares (USD)</p>
        </div>
      </div>
    </footer>
  );
}
