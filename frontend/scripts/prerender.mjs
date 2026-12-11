// Genera un HTML por ruta (legible sin JavaScript), sitemap.xml, robots.txt y cabeceras de seguridad
// para Cloudflare Pages. Se ejecuta después de `vite build` y del build SSR.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(raiz, "dist");
const plantilla = readFileSync(resolve(dist, "index.html"), "utf-8");
const { render, rutas, rutasIndexables, SITIO } = await import(pathToFileURL(resolve(raiz, "dist-ssr/entry-server.js")).href);

// Páginas que dependen de parámetros de la URL o del navegador: se sirve el <head> correcto
// pero el contenido lo monta el navegador (evita diferencias al hidratar).
const SOLO_CLIENTE = new Set(["/buscar", "/checkout", "/seguimiento", "/pedido/confirmacion", "/pedido/pago-demo"]);

const escribir = (ruta, html) => {
  const archivo = ruta === "/" ? resolve(dist, "index.html") : resolve(dist, `.${ruta}/index.html`);
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, html);
};
const pagina = (url, archivo) => {
  const { html, head } = render(url);
  const cuerpo = SOLO_CLIENTE.has(url) ? "" : html;
  // data-ruta: el navegador solo «hidrata» si el HTML corresponde a la ruta visitada.
  const salida = plantilla.replace("<!--head-->", head).replace('<div id="app"><!--app-->', `<div id="app" data-ruta="${archivo ? "" : url}">${cuerpo}`);
  if (archivo) writeFileSync(resolve(dist, archivo), salida);
  else escribir(url, salida);
};

const demo = process.env.VITE_DEMO === "1";
for (const r of [...rutas, "/pedido/confirmacion", ...(demo ? ["/pedido/pago-demo"] : [])]) pagina(r);
pagina("/404-no-existe", "404.html");

const hoy = new Date().toISOString().slice(0, 10);
const base = SITIO.replace(/\/$/, "");
writeFileSync(resolve(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  rutasIndexables.map((r) => `  <url><loc>${base}${r === "/" ? "/" : r}</loc><lastmod>${hoy}</lastmod></url>`).join("\n") +
  `\n</urlset>\n`);
const pruebas = process.env.VITE_MODO_PRUEBAS === "1" || process.env.VITE_DEMO === "1";
writeFileSync(resolve(dist, "robots.txt"), pruebas ? `# Modo de prueba: no indexar todavía\nUser-agent: *\nDisallow: /\n` :
  `User-agent: *\nAllow: /\nDisallow: /carrito\nDisallow: /checkout\nDisallow: /pedido/\nDisallow: /buscar\n\nSitemap: ${base}/sitemap.xml\n`);

// Cabeceras de seguridad (Cloudflare Pages lee el archivo _headers).
const api = (process.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const csp = [
  "default-src 'self'",
  "script-src 'self' https://www.googletagmanager.com",
  "style-src 'self'",
  "img-src 'self' data: https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  `connect-src 'self' ${api} https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");
writeFileSync(resolve(dist, "_headers"), `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Cross-Origin-Opener-Policy: same-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/img/*
  Cache-Control: public, max-age=2592000
`);

rmSync(resolve(raiz, "dist-ssr"), { recursive: true, force: true });
console.log(`Prerender listo: ${rutas.length + 2} páginas, sitemap con ${rutasIndexables.length} URL.`);
