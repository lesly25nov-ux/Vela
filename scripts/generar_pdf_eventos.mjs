/* Genera docs/eventos-ga4-vela.pdf: los eventos GA4 de la tienda VELA explicados para la marca y conectados con el Excel.
 *
 * Fuentes (no se inventa nada):
 *   - frontend/src/lib/guiaEventos.ts   → qué mide cada evento y cómo probarlo (los mismos textos del panel del boceto)
 *   - content/catalogo.json             → el catálogo importado desde catalogo/Catalogo-tienda-completo.xlsx
 *   - content/negocio.json              → datos y pendientes de la marca
 *   - docs/ejemplo-eventos-boceto.json  → eventos reales registrados en una compra de prueba en el boceto
 *   - docs/img/panel-*.png              → capturas del panel «GA4 · n»
 *
 * Uso (desde la raíz del proyecto; necesita Playwright con Chromium):
 *   NODE_PATH=$(npm root -g) node scripts/generar_pdf_eventos.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)("playwright");   // Playwright global (NODE_PATH)

const RAIZ = path.join(__dirname, "..");
const leer = (r) => fs.readFileSync(path.join(RAIZ, r), "utf8");
const url = (r) => "file://" + path.join(RAIZ, r);

// ---------- Datos ----------
// Node 22.18+ quita los tipos de TypeScript al importar: se usan los mismos textos que el panel del boceto.
const { GUIA_EVENTOS, ETAPAS } = await import(pathToFileURL(path.join(RAIZ, "frontend/src/lib/guiaEventos.ts")).href);


const cat = JSON.parse(leer("content/catalogo.json"));
const neg = JSON.parse(leer("content/negocio.json"));
const flujo = JSON.parse(leer("docs/ejemplo-eventos-boceto.json")).reverse();   // el panel guarda el más reciente primero
const compra = flujo.find((e) => e.nombre === "purchase");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dinero = (n) => "$" + n.toFixed(2);

const estilos = cat.categorias.map((c) => {
  const ps = cat.productos.filter((p) => p.categoria === c.slug);
  const precios = ps.map((p) => p.precio);
  const colores = [...new Set(ps.flatMap((p) => p.variantes.map((v) => v.color)).filter(Boolean))];
  return { nombre: c.nombre, n: ps.length, skus: ps.reduce((s, p) => s + p.variantes.length, 0),
    rango: `${dinero(Math.min(...precios))} – ${dinero(Math.max(...precios))}`, colores, vestidos: ps.map((p) => p.nombre.replace(/^(Vestido|Conjunto|Enterizo) /, "")) };
});
const totalSkus = estilos.reduce((s, e) => s + e.skus, 0);
const tallas = neg.guia_tallas.tallas;
const clave = GUIA_EVENTOS.filter((g) => g.clave);
const fecha = new Date().toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" });

// ---------- Recorrido (diagrama) ----------
const colorEtapa = { "Descubrir": "#f3eee8", "Elegir": "#f7edeb", "Comprar": "#5c1f26", "Asesoría y contacto": "#f3e6cf", "Después de comprar": "#ece8e4", "Campañas": "#ffffff" };
const recorrido = ETAPAS.map((et, i) => {
  const evs = GUIA_EVENTOS.filter((g) => g.etapa === et);
  const oscuro = et === "Comprar";
  return `<div class="etapa ${oscuro ? "oscura" : ""}" style="background:${colorEtapa[et]}">
    <p class="num">${String(i + 1).padStart(2, "0")}</p><h3>${et}</h3>
    <ul>${evs.map((g) => `<li>${g.clave ? "★ " : ""}<code>${g.evento}</code></li>`).join("")}</ul></div>`;
}).join("");

// ---------- Tablas por etapa ----------
const tablas = ETAPAS.map((et) => `
  <h3 class="sub">${et}</h3>
  <table class="eventos"><thead><tr><th style="width:24%">Evento</th><th style="width:34%">Qué le dice a VELA</th><th style="width:24%">Cómo se dispara en el boceto</th><th>Parámetros</th></tr></thead>
  <tbody>${GUIA_EVENTOS.filter((g) => g.etapa === et).map((g) => `
    <tr${g.clave ? ' class="clave"' : ""}><td><strong>${esc(g.titulo)}</strong><br><code>${g.evento}</code>${g.clave ? '<br><span class="chip">Evento clave</span>' : ""}</td>
    <td>${esc(g.queMide)}</td><td>${esc(g.pruebalo)}</td><td class="mono">${esc(g.parametros)}</td></tr>`).join("")}
  </tbody></table>`).join("");

// ---------- HTML ----------
const fuente = (fam, file, peso, estilo = "normal") =>
  `@font-face{font-family:"${fam}";src:url("${url("frontend/node_modules/@fontsource/" + file)}") format("woff2");font-weight:${peso};font-style:${estilo};}`;

const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Eventos GA4 · VELA</title><style>
${fuente("Cormorant", "cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2", 500)}
${fuente("Cormorant", "cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2", 500, "italic")}
${fuente("Cormorant", "cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2", 600)}
${fuente("Manrope", "manrope/files/manrope-latin-400-normal.woff2", 400)}
${fuente("Manrope", "manrope/files/manrope-latin-600-normal.woff2", 600)}
${fuente("Manrope", "manrope/files/manrope-latin-700-normal.woff2", 700)}
@page{size:A4;margin:16mm 15mm 18mm;
  @bottom-left{content:"VELA · Eventos GA4 · boceto";font-family:Manrope,sans-serif;font-size:7pt;color:#8a817b}
  @bottom-right{content:counter(page) " / " counter(pages);font-family:Manrope,sans-serif;font-size:7pt;color:#8a817b}}
@page:first{margin:0;background:#161414;@bottom-left{content:none}@bottom-right{content:none}}
*{box-sizing:border-box}
body{margin:0;font-family:Manrope,sans-serif;font-size:9.6pt;line-height:1.5;color:#161414;background:#fff}
h1,h2,h3{font-family:Cormorant,serif;font-weight:500;margin:0;line-height:1.1}
h2{font-size:27pt;margin-bottom:4mm}
h2 em,h1 em{color:#5c1f26;font-style:italic}
.sobre{font-size:7.2pt;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#7f6129;margin:0 0 2mm}
.pagina{page-break-before:always}
p{margin:0 0 2.5mm}
.humo{color:#5e5653}
code,.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:8pt}
code{color:#7f6129}
/* portada */
.portada{height:297mm;background:#161414;color:#f9f8f4;padding:26mm 22mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
.portada img{width:58mm}
.portada h1{font-size:46pt;margin-top:auto}
.portada h1 em{color:#c5a059}
.portada .lead{font-size:12pt;color:#d9d2cb;max-width:140mm;margin-top:5mm}
.portada .kpis{display:flex;gap:6mm;margin-top:12mm}
.portada .kpi{border:1px solid #4a4440;border-radius:5mm;padding:5mm 6mm;flex:1}
.portada .kpi b{display:block;font-family:Cormorant,serif;font-size:30pt;font-weight:500;color:#c5a059;line-height:1}
.portada .kpi span{font-size:8.5pt;color:#d9d2cb}
.portada .pie{margin-top:12mm;font-size:8pt;color:#a39a93;border-top:1px solid #4a4440;padding-top:4mm;display:flex;justify-content:space-between}
.portada .marca-agua{position:absolute;right:-20mm;top:40mm;font-family:Cormorant,serif;font-size:170pt;color:transparent;-webkit-text-stroke:1px #2f2a28;line-height:1}
/* bloques */
.tarjetas{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin:4mm 0}
.tarjeta{border-radius:4mm;background:#f3eee8;padding:4.5mm 5mm}
.tarjeta h3{font-size:15pt;margin-bottom:1.5mm}
.tarjeta ul{margin:0;padding-left:4mm}
.tarjeta li{margin-bottom:1mm}
.tarjeta.rosa{background:#f7edeb}
.tarjeta.vino{background:#5c1f26;color:#f9f8f4}
.tarjeta.vino h3{color:#fff}
.tarjeta.vino code{color:#e2c78f}
.aviso{border:1px dashed #7f6129;border-radius:3mm;padding:3mm 4mm;color:#5e5653;font-size:8.6pt;margin:3mm 0}
.chip{display:inline-block;background:#5c1f26;color:#fff;border-radius:10mm;padding:.3mm 2.2mm;font-size:6.6pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-top:1mm}
/* recorrido */
.recorrido{display:grid;grid-template-columns:repeat(6,1fr);gap:2.5mm;margin:5mm 0}
.etapa{border-radius:4mm;padding:3.5mm 3mm;border:1px solid #e6ddd3;break-inside:avoid}
.etapa .num{font-size:7pt;font-weight:700;color:#7f6129;margin:0}
.etapa h3{font-size:12.5pt;margin:1mm 0 2mm}
.etapa ul{list-style:none;margin:0;padding:0}
.etapa li{font-size:7.4pt;margin-bottom:1mm}
.etapa.oscura{color:#fff;border-color:#5c1f26}
.etapa.oscura code,.etapa.oscura .num{color:#e2c78f}
.secuencia{display:flex;flex-wrap:wrap;gap:1.6mm;margin:3mm 0}
.secuencia span{border:1px solid #e6ddd3;border-radius:10mm;padding:.8mm 2.6mm;font-size:7.4pt;background:#f9f8f4}
.secuencia span b{color:#7f6129;margin-right:1mm}
.secuencia span.c{background:#5c1f26;color:#fff;border-color:#5c1f26}
.secuencia span.c b{color:#e2c78f}
/* tablas */
table{width:100%;border-collapse:collapse;margin:2mm 0 5mm}
th{text-align:left;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#7f6129;border-bottom:1.5px solid #161414;padding:2mm 2mm}
td{border-bottom:1px solid #e6ddd3;padding:2.2mm 2mm;vertical-align:top}
tr{break-inside:avoid}
tr.clave td{background:#f7edeb}
h3.sub{font-size:16pt;margin-top:5mm;color:#5c1f26}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}
.captura{width:100%;border-radius:4mm;border:1px solid #e6ddd3}
pre{background:#f9f8f4;border:1px solid #e6ddd3;border-radius:3mm;padding:3mm;font-size:7.2pt;line-height:1.35;white-space:pre-wrap;margin:0}
ol.pasos{padding-left:5mm;margin:0}
ol.pasos li{margin-bottom:2mm}
.mapa td:first-child{font-weight:600;white-space:nowrap}
</style></head><body>

<section class="portada">
  <span class="marca-agua">VELA</span>
  <img src="${url("frontend/public/img/marca/logo-vela-claro.svg")}" alt="VELA">
  <p class="sobre" style="color:#c5a059;margin-top:auto">Analítica · Google Analytics 4</p>
  <h1 style="margin-top:0">Eventos de la tienda <em>VELA</em></h1>
  <p class="lead">Qué mide la tienda en línea, qué aprende VELA de su clienta con cada evento y cómo se conecta con el catálogo en Excel. Boceto de presentación.</p>
  <div class="kpis">
    <div class="kpi"><b>${GUIA_EVENTOS.length}</b><span>eventos programados</span></div>
    <div class="kpi"><b>${clave.length}</b><span>eventos clave (conversiones)</span></div>
    <div class="kpi"><b>${ETAPAS.length}</b><span>etapas del recorrido de la clienta</span></div>
    <div class="kpi"><b>${totalSkus}</b><span>variantes (talla · color) medibles</span></div>
  </div>
  <div class="pie"><span>VELA · «${esc(neg.eslogan)}» · ${esc(neg.ciudad)}, Ecuador</span><span>${fecha}</span></div>
</section>

<section class="pagina">
  <p class="sobre">01 · Resumen</p>
  <h2>Lo que mide la tienda, <em>en una página</em></h2>
  <p>La tienda de VELA registra <strong>${GUIA_EVENTOS.length} eventos de Google Analytics 4</strong> que siguen a la clienta desde que descubre un vestido hasta que lo compra o pide asesoría. Cada vestido viaja en los eventos con los datos del <strong>Excel del catálogo</strong>: SKU, nombre, estilo, talla · color y precio. Así GA4 responde preguntas de negocio de VELA, no solo cuántas visitas hubo.</p>
  <div class="tarjetas">
    <div class="tarjeta"><h3>Qué está hecho</h3><ul>
      <li>${GUIA_EVENTOS.length} eventos: comercio electrónico estándar de GA4 y eventos propios de VELA (talla, guía de tallas, filtros, WhatsApp).</li>
      <li>Panel <strong>«GA4 · n»</strong> en el boceto con dos pestañas: <em>En vivo</em> (cada evento explicado y su JSON) y <em>Guía de eventos</em> (cómo provocar cada uno, con ✓ cuando ocurre).</li>
      <li>Compra de prueba completa verificada: ${flujo.length} eventos, de <code>page_view</code> a <code>purchase</code>.</li>
      <li>Pruebas automáticas de eventos, consentimiento y filtro de datos personales.</li></ul></div>
    <div class="tarjeta rosa"><h3>Reglas que se cumplen</h3><ul>
      <li><strong>Sin consentimiento no se mide nada</strong> (Consent Mode; GA4 no carga hasta aceptar cookies).</li>
      <li><strong>Nunca datos personales</strong>: un filtro borra nombres, correos, celulares, cédulas y direcciones.</li>
      <li><strong>purchase solo con pago confirmado</strong>, nunca al pulsar «Pagar».</li>
      <li>En el boceto <strong>no se envía nada a Google</strong>: los eventos solo se ven en el panel.</li></ul></div>
  </div>
  <div class="tarjeta vino"><h3>Los ${clave.length} eventos clave de VELA</h3>
    <p style="margin:0">${clave.map((g) => `<code>${g.evento}</code> ${esc(g.titulo.toLowerCase())}`).join(" · ")}. Se marcan como «evento clave» en GA4: son la venta, la intención de compra y los dos caminos de asesoría que distinguen a VELA (WhatsApp y formulario).</p></div>
  <div class="aviso"><strong>Pendiente para medir de verdad:</strong> el ID de medición de GA4 (G-…), el secreto del Measurement Protocol para compras por transferencia y el número de WhatsApp (sin él, <code>whatsapp_click</code> no se dispara). La promoción de temporada está apagada, por eso <code>view_promotion</code> y <code>select_promotion</code> aún no ocurren.</div>
</section>

<section class="pagina">
  <p class="sobre">02 · Recorrido de la clienta</p>
  <h2>Seis etapas, <em>un mismo vestido</em></h2>
  <p class="humo">Los eventos ordenados según el momento de la clienta. ★ = evento clave.</p>
  <div class="recorrido">${recorrido}</div>
  <h3 class="sub">Así se vio en una compra de prueba en el boceto</h3>
  <p class="humo">Inicio → Vestidos → filtro talla M → orden por precio → Vestido Perla → guía de tallas → talla M · Azul marino → carrito → checkout → pago simulado aprobado. Eventos registrados, en orden:</p>
  <div class="secuencia">${flujo.map((e, i) => `<span class="${GUIA_EVENTOS.find((g) => g.evento === e.nombre)?.clave ? "c" : ""}"><b>${i + 1}</b>${e.nombre}</span>`).join("")}</div>
  <p class="humo" style="font-size:8.4pt">Los <code>page_view</code> se repiten porque cada cambio de página se mide. <code>whatsapp_click</code> y <code>generate_lead</code> no aparecen porque esta clienta compró sin pedir asesoría.</p>
</section>

<section class="pagina">
  <p class="sobre">03 · Detalle de cada evento</p>
  <h2>Qué mide cada evento <em>para VELA</em></h2>
  <p class="humo">Son los mismos textos que muestra la pestaña «Guía de eventos» del panel del boceto. Las filas rosadas son eventos clave.</p>
  ${tablas}
</section>

<section class="pagina">
  <p class="sobre">04 · Conexión con el Excel</p>
  <h2>Del catálogo en Excel <em>a cada evento</em></h2>
  <p>Cada vez que una clienta ve, elige o compra un vestido, el evento lleva los datos que VELA escribió en <code>catalogo/Catalogo-tienda-completo.xlsx</code>. Si el Excel cambia (precio, colores, nuevos vestidos), los eventos cambian solos al importar el catálogo.</p>
  <table class="mapa"><thead><tr><th>Dato del evento</th><th>Hoja y columna del Excel</th><th>Ejemplo real (Vestido Perla)</th></tr></thead><tbody>
    <tr><td><code>item_id</code></td><td>Variantes · «SKU de la variante»</td><td class="mono">${esc(compra.params.items[0].item_id)}</td></tr>
    <tr><td><code>item_name</code></td><td>Productos · «Nombre del producto»</td><td>${esc(compra.params.items[0].item_name)}</td></tr>
    <tr><td><code>item_category</code></td><td>Productos · «Categoría» (los ${estilos.length} estilos de Categorias)</td><td>${esc(compra.params.items[0].item_category)}</td></tr>
    <tr><td><code>item_variant</code></td><td>Variantes · «Valor 1» (talla) y «Valor 2» (color)</td><td>${esc(compra.params.items[0].item_variant)}</td></tr>
    <tr><td><code>price</code> / <code>value</code></td><td>Productos · «Precio USD» (IVA incluido)</td><td>${dinero(compra.params.items[0].price)}</td></tr>
  </tbody></table>
  <h3 class="sub">Lo que hay en el Excel y se podrá medir</h3>
  <table><thead><tr><th>Estilo (item_category)</th><th>Vestidos</th><th>Variantes</th><th>Precio</th><th>Colores</th></tr></thead><tbody>
    ${estilos.map((e) => `<tr><td><strong>${esc(e.nombre)}</strong><br><span class="humo">${esc(e.vestidos.join(", "))}</span></td><td>${e.n}</td><td>${e.skus}</td><td>${e.rango}</td><td>${esc(e.colores.join(", "))}</td></tr>`).join("")}
    <tr><td><strong>Total</strong></td><td>${cat.productos.length}</td><td>${totalSkus}</td><td></td><td>Tallas ${tallas.join(", ")}</td></tr>
  </tbody></table>
</section>

<section class="pagina">
  <p class="sobre">05 · Preguntas que VELA podrá responder</p>
  <h2>De los datos <em>a las decisiones</em></h2>
  <table><thead><tr><th style="width:30%">Pregunta de VELA</th><th style="width:30%">Eventos y dato</th><th>Para qué sirve</th></tr></thead><tbody>
    <tr><td><strong>¿Qué estilo prefieren?</strong></td><td><code>view_item_list</code>, <code>purchase</code> por <code>item_category</code></td><td>Decidir qué estilo crece. Hoy hay ${estilos.map((e) => `${e.n} ${e.nombre.toLowerCase()}`).join(", ")}.</td></tr>
    <tr><td><strong>¿Qué talla y color comprar?</strong></td><td><code>select_size</code>, <code>add_to_cart</code> por <code>item_variant</code></td><td>Repartir el stock real (hoy pendiente) entre las ${totalSkus} variantes según lo que se elige, no a ciegas.</td></tr>
    <tr><td><strong>¿La foto o el precio frenan?</strong></td><td><code>view_item</code> frente a <code>add_to_cart</code> por vestido</td><td>Un vestido muy visto y poco agregado pide mejor foto (las actuales son genéricas) o revisar el precio.</td></tr>
    <tr><td><strong>¿Las clientas dudan de su talla?</strong></td><td><code>size_guide_view</code>, <code>whatsapp_click</code> con palabra TALLA</td><td>Si es alto, publicar ya la tabla de medidas S–XL (pendiente) y reforzar la asesoría.</td></tr>
    <tr><td><strong>¿Dónde están las clientas?</strong></td><td><code>add_shipping_info</code> por <code>shipping_tier</code></td><td>Negociar el courier: Chimborazo, resto del país o retiro en Riobamba.</td></tr>
    <tr><td><strong>¿Tarjeta o transferencia?</strong></td><td><code>add_payment_info</code> por <code>payment_type</code></td><td>Elegir y negociar la pasarela de pago (pendiente).</td></tr>
    <tr><td><strong>¿Qué buscan y no encuentran?</strong></td><td><code>search</code> (search_term), <code>filter_apply</code></td><td>Ideas para nuevos vestidos y para las descripciones del Excel.</td></tr>
    <tr><td><strong>¿Dónde se abandona la compra?</strong></td><td><code>view_cart</code> → <code>begin_checkout</code> → <code>add_shipping_info</code> → <code>add_payment_info</code> → <code>purchase</code></td><td>Ver en qué paso del embudo se pierden clientas y corregir ese paso.</td></tr>
  </tbody></table>
</section>

<section class="pagina">
  <p class="sobre">06 · La interfaz que guía los eventos</p>
  <h2>El panel <em>«GA4 · n»</em> del boceto</h2>
  <p>Abajo a la izquierda del boceto está el botón <strong>GA4 · n</strong> (n = eventos registrados). Funciona solo en el prototipo y no envía nada a Google.</p>
  <div class="cols">
    <div><img class="captura" src="${url("docs/img/panel-vivo.png")}" alt="Pestaña En vivo"><p class="humo" style="margin-top:2mm"><strong>En vivo:</strong> cada evento con su nombre en español, la etapa, qué significa para VELA y el JSON exacto que recibiría GA4.</p></div>
    <div><img class="captura" src="${url("docs/img/panel-guia.png")}" alt="Pestaña Guía de eventos"><p class="humo" style="margin-top:2mm"><strong>Guía de eventos:</strong> los ${GUIA_EVENTOS.length} eventos por etapa, qué mide cada uno, «Pruébalo» con un enlace directo y ✓ cuando ya ocurrió en la visita.</p></div>
  </div>
  <h3 class="sub">Ejemplo: la compra confirmada</h3>
  <pre>${esc(JSON.stringify({ evento: "purchase", ...compra.params }, null, 2))}</pre>
  <p class="humo" style="margin-top:2mm;font-size:8.4pt">«shipping: 0» porque la tarifa de envío aún no está definida: la tienda la muestra «por confirmar» y no la suma. No hay nombre, correo ni dirección: solo el código del pedido.</p>
</section>

<section class="pagina">
  <p class="sobre">07 · Para activarlo</p>
  <h2>Pasos para medir <em>de verdad</em></h2>
  <ol class="pasos">
    <li>Crear la propiedad de GA4 de VELA y un flujo de datos web con el dominio de la tienda. Copiar el <strong>ID de medición (G-…)</strong> en la variable <code>VITE_GA_ID</code> del sitio (es público).</li>
    <li>Marcar como <strong>eventos clave</strong>: ${clave.map((g) => `<code>${g.evento}</code>`).join(", ")}.</li>
    <li>Registrar las <strong>dimensiones personalizadas</strong> (ámbito evento): <code>ubicacion</code>, <code>palabra</code>, <code>tipo_filtro</code>, <code>valor</code>, <code>orden</code>, <code>resultado</code>, <code>pagina_origen</code>, <code>formulario</code>.</li>
    <li>Crear el <strong>secreto del Measurement Protocol</strong> y guardarlo solo en las variables del servidor (<code>GA_API_SECRET</code>), para medir las compras por transferencia.</li>
    <li>Entregar el <strong>número de WhatsApp</strong> para que <code>whatsapp_click</code> empiece a medirse.</li>
    <li>Probar: aceptar las cookies en la web y revisar GA4 → <em>Tiempo real</em> o <em>DebugView</em>.</li>
  </ol>
  <div class="aviso" style="margin-top:6mm"><strong>Fuentes de este documento:</strong> guía de eventos del código (<code>frontend/src/lib/guiaEventos.ts</code>), catálogo importado del Excel (<code>content/catalogo.json</code>), plan de medición (<code>docs/plan-de-medicion.md</code>) y una compra de prueba real en el boceto. Para regenerarlo: <code>node scripts/generar_pdf_eventos.mjs</code>.</div>
</section>
</body></html>`;

{
  const salidaHtml = path.join(RAIZ, "docs/.eventos-ga4-vela.html");
  fs.writeFileSync(salidaHtml, html);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("file://" + salidaHtml, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(RAIZ, "docs/eventos-ga4-vela.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  await b.close();
  fs.unlinkSync(salidaHtml);
  console.log("PDF listo: docs/eventos-ga4-vela.pdf");
}
