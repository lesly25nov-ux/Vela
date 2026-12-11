import { createContext, useContext, useLayoutEffect } from "react";
import { DEMO, MODO_PRUEBAS, SITIO, negocio } from "./catalogo";

const SIN_INDEXAR = MODO_PRUEBAS || DEMO;
import type { Producto } from "./tipos";

export interface Head {
  titulo: string;
  descripcion: string;
  ruta: string;
  imagen?: string;
  noindex?: boolean;
  jsonLd?: object[];
  tipo?: "website" | "product";
}

/** En el prerender se llena este objeto; en el navegador, <Seo> actualiza el <head>. */
export const HeadContext = createContext<{ head?: Head } | null>(null);

const absoluta = (ruta: string) => SITIO.replace(/\/$/, "") + ruta;

export function Seo(props: Head) {
  const ctx = useContext(HeadContext);
  if (ctx) ctx.head = props;
  // useLayoutEffect: el título queda listo antes de que se registre page_view (ver App.tsx).
  useLayoutEffect(() => {
    document.title = props.titulo;
    const meta = (sel: string, attr: string, val: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${sel}]`);
      if (!el) {
        el = document.createElement("meta");
        const [k, v] = sel.split("=");
        el.setAttribute(k, v.replace(/"/g, ""));
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
    };
    meta('name="description"', "content", props.descripcion);
    meta('name="robots"', "content", props.noindex || SIN_INDEXAR ? "noindex, follow" : "index, follow");
    meta('property="og:title"', "content", props.titulo);
    meta('property="og:description"', "content", props.descripcion);
    meta('property="og:url"', "content", absoluta(props.ruta));
    let can = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!can) {
      can = document.createElement("link");
      can.rel = "canonical";
      document.head.appendChild(can);
    }
    can.href = absoluta(props.ruta);
    document.getElementById("jsonld")?.remove();
    if (props.jsonLd?.length) {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.id = "jsonld";
      s.textContent = JSON.stringify(props.jsonLd.length === 1 ? props.jsonLd[0] : props.jsonLd);
      document.head.appendChild(s);
    }
  }, [props]);
  return null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** HTML del <head> para el prerender. */
export function headHtml(h: Head): string {
  const img = absoluta(h.imagen ?? "/img/og-vela.jpg");
  const ld = h.jsonLd?.length
    ? `<script type="application/ld+json" id="jsonld">${JSON.stringify(h.jsonLd.length === 1 ? h.jsonLd[0] : h.jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";
  return [
    `<title>${esc(h.titulo)}</title>`,
    `<meta name="description" content="${esc(h.descripcion)}">`,
    `<meta name="robots" content="${h.noindex || SIN_INDEXAR ? "noindex, follow" : "index, follow"}">`,
    `<link rel="canonical" href="${absoluta(h.ruta)}">`,
    `<meta property="og:type" content="${h.tipo ?? "website"}">`,
    `<meta property="og:site_name" content="${esc(negocio.nombre)}">`,
    `<meta property="og:locale" content="es_EC">`,
    `<meta property="og:title" content="${esc(h.titulo)}">`,
    `<meta property="og:description" content="${esc(h.descripcion)}">`,
    `<meta property="og:url" content="${absoluta(h.ruta)}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ld,
  ].join("\n    ");
}

// ---------- Datos estructurados ----------
export function ldOrganizacion() {
  const sameAs = Object.values(negocio.redes).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: negocio.nombre,
    alternateName: negocio.marca_legal,
    url: SITIO,
    logo: absoluta("/img/og-vela.jpg"),
    image: absoluta("/img/og-vela.jpg"),
    description: negocio.propuesta_valor,
    address: { "@type": "PostalAddress", addressLocality: negocio.ciudad, addressRegion: negocio.provincia, addressCountry: "EC",
      ...(negocio.direccion ? { streetAddress: negocio.direccion } : {}) },
    ...(negocio.horario.schema ? { openingHours: negocio.horario.schema } : {}),
    currenciesAccepted: "USD",
    ...(negocio.telefono_whatsapp ? { telephone: negocio.telefono_whatsapp } : {}),
    ...(negocio.correo ? { email: negocio.correo } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function ldSitioWeb() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: negocio.nombre,
    url: SITIO,
    inLanguage: "es-EC",
    potentialAction: { "@type": "SearchAction", target: `${SITIO}/buscar?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
}

export function ldMigas(items: { nombre: string; ruta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nombre, item: absoluta(it.ruta) })),
  };
}

export function ldProducto(p: Producto) {
  const disponible = p.variantes.some((v) => (v.stock ?? 0) > 0);
  const img = p.imagenes[0];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nombre,
    sku: p.id,
    description: p.descripcion_corta,
    image: img ? [absoluta(`${img.base}-1200.webp`)] : [],
    brand: { "@type": "Brand", name: negocio.nombre },
    category: p.categoria_nombre,
    ...(p.variantes[0]?.color ? { color: p.variantes[0].color } : {}),
    size: p.variantes.map((v) => v.talla).filter(Boolean).join(", "),
    offers: {
      "@type": "Offer",
      url: absoluta(`/producto/${p.slug}`),
      priceCurrency: "USD",
      price: p.precio.toFixed(2),
      availability: disponible ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: negocio.nombre },
    },
  };
}
