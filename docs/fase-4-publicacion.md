# Fase 4 — Publicar la tienda paso a paso

> **¿Solo necesitas mostrar el prototipo para que lo aprueben?** Usa `docs/publicar-prototipo.md`: solo Cloudflare, gratis y sin claves. Esta guía es para la tienda con servidor y pedidos reales.

La tienda se publica en dos partes:

| Parte | Dónde | Qué hace | Dirección que tendrá (al inicio) |
|---|---|---|---|
| **Servidor (API) + base de datos** | Railway | Precios, pedidos, pagos, stock, correos | `https://algo.up.railway.app` |
| **Web** | Cloudflare Pages | Las páginas que ve la clienta | `https://algo.pages.dev` |

Se publica **primero en modo de prueba** (`pruebas`). La web funciona completa, pero los pagos son simulados, se ve un aviso «Tienda en modo de prueba» y Google no la indexa todavía. Así pueden mostrarla al docente y probarla sin cobrar a nadie. El paso a cobros reales está al final y requiere el contrato con una pasarela.

> **Regla de oro de las claves:** las claves y contraseñas se pegan **solo** en el panel de Railway (pestaña *Variables*). Nunca en el chat con Claude, en el código, en GitHub ni en Cloudflare. Cloudflare solo recibe datos públicos.

> Los menús de Railway y Cloudflare cambian de nombre de vez en cuando. Si un botón no se llama exactamente igual, busca el más parecido.

---

## Paso 1 — Railway: base de datos y servidor (≈ 15 min)

1. Entra a **railway.com** → *Login* → **Login with GitHub** con la cuenta `joeltoalombo123-rgb`. Revisa el plan y el crédito de prueba disponibles en su página de precios antes de continuar.
2. **New Project → Deploy from GitHub repo** → elige **VELA-tienda**. Si no aparece, pulsa *Configure GitHub App* y dale acceso a ese repositorio.
   - Railway encuentra solo el `Dockerfile` y el `railway.json` del proyecto. El primer intento puede fallar porque faltan las variables: es normal.
3. Dentro del proyecto: **+ Create → Database → PostgreSQL**. Se crea la base de datos.
4. Haz clic en el servicio **VELA-tienda** (no en la base de datos) → pestaña **Variables** → *New Variable*, y crea estas:

   | Variable | Valor |
   |---|---|
   | `APP_ENV` | `pruebas` |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (así, con las llaves: Railway lo reemplaza por la conexión real) |
   | `PAYMENT_PROVIDER` | `sandbox` |
   | `PAYMENT_WEBHOOK_SECRET` | Un texto **aleatorio y largo** (40 caracteres o más) que inventes. Usa el generador de contraseñas de tu celular o navegador. **No lo escribas en el chat.** |
   | `CLIENT_IP_HEADER` | `x-forwarded-for` |
   | `EMAIL_BACKEND` | `archivo` (en modo de prueba los correos no salen; ver Paso 5) |
   | `FRONTEND_URL` | por ahora `https://example.com`; se cambia en el Paso 3 |
   | `API_URL` | por ahora `https://example.com`; se cambia en el punto 6 |

5. Pulsa **Deploy** (o *Apply changes*) y espera a que el servicio quede en verde (*Active* / *Online*).
6. Pestaña **Settings → Networking → Generate Domain**. Copia la dirección, por ejemplo `https://vela-tienda-production.up.railway.app`.
   - Vuelve a **Variables** y cambia `API_URL` por esa dirección.
7. Prueba: abre `https://TU-DIRECCION.up.railway.app/api/v1/salud` en el navegador. Debe decir `{"estado":"ok"}`.

Si el despliegue falla, abre **Deployments → View logs**. Si dice *«Configuración incompleta para pruebas: …»*, falta la variable que nombra.

---

## Paso 2 — Cloudflare Pages: la web (≈ 10 min)

1. Entra a **dash.cloudflare.com** y crea una cuenta gratuita.
2. **Workers & Pages → Create → Pages → Connect to Git** → conecta GitHub y elige **VELA-tienda**.
3. Configuración de compilación:

   | Campo | Valor |
   |---|---|
   | Framework preset | `None` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory (avanzado) | `frontend` |

4. **Environment variables** (todas son públicas; aquí no va ningún secreto):

   | Variable | Valor |
   |---|---|
   | `VITE_API_URL` | la dirección de Railway del Paso 1.6 (sin `/` al final) |
   | `VITE_SITE_URL` | por ahora `https://vela-tienda.pages.dev`; se corrige en el punto 6 si Cloudflare te da otra |
   | `VITE_MODO_PRUEBAS` | `1` |
   | `NODE_VERSION` | `22` |
   | `VITE_GA_ID` | vacío por ahora (ver Paso 5) |

5. **Save and Deploy**. Tarda 1 a 3 minutos y te da una dirección como `https://vela-tienda.pages.dev`.
6. Si la dirección es distinta a la que pusiste en `VITE_SITE_URL`, ve a **Settings → Variables**, corrígela y en **Deployments** pulsa **Retry deployment**. Esa dirección va en las URL canónicas y en el sitemap.

---

## Paso 3 — Conectar las dos partes (≈ 3 min)

1. En **Railway → VELA-tienda → Variables**, cambia `FRONTEND_URL` por la dirección exacta de Cloudflare (por ejemplo `https://vela-tienda.pages.dev`, sin `/` al final). Railway vuelve a desplegar solo.
   - Esto es lo que permite que la web hable con el servidor y que, después de pagar, la página de prueba regrese a la tienda.

---

## Paso 4 — Probar en vivo (≈ 10 min)

Desde el celular, en la dirección `.pages.dev`:

- [ ] Se ve el aviso «Tienda en modo de prueba».
- [ ] Entra a una prenda, elige talla y **Agregar al carrito**. En el carrito aparece el total con IVA y envío.
- [ ] **Finalizar compra** → datos → entrega a domicilio → **Tarjeta** → acepta los términos → pagar.
- [ ] En la página de prueba de la pasarela pulsa **Simular pago aprobado**. Debe volver a la tienda con «¡Gracias por tu compra!».
- [ ] En **Seguir mi pedido**, escribe el código VEL- y el correo: debe aparecer «Pagado».
- [ ] Repite con **Simular pago rechazado**: debe decir que no se cobró y la prenda sigue en el carrito.
- [ ] Prueba **Rechazar** en el aviso de cookies y luego **Configurar cookies** al pie de página.

Para administrar (stock, pedidos): en Railway, servicio **VELA-tienda → los tres puntos → Shell** (o *Railway CLI*), y usa los comandos de `docs/guia-administracion.md`, por ejemplo `python manage.py pedidos`.

---

## Paso 5 — Opcionales para el modo de prueba

- **Google Analytics 4:** crea una propiedad en analytics.google.com → *Flujo de datos web* con la dirección `.pages.dev`. Copia el **ID de medición** (`G-…`, es público) en `VITE_GA_ID` de Cloudflare y vuelve a desplegar. Acepta las cookies en la web y revisa los eventos en *Admin → DebugView*. Para las compras por transferencia o efectivo crea en el mismo flujo un **secreto de la API del Measurement Protocol** y ponlo en Railway como `GA_API_SECRET` (secreto), junto con `GA_MEASUREMENT_ID`. Qué evento marcar como clave: `docs/plan-de-medicion.md`.
- **Correos reales:** contrata un proveedor de correo transaccional con SMTP (por ejemplo Brevo o Resend). Necesitarás verificar el dominio propio. Luego, en Railway: `EMAIL_BACKEND=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (secreto, **solo en Railway**), `EMAIL_FROM` y `EMAIL_STORE_NOTIFY`.
- **Respaldos:** en Railway, base de datos **Postgres → Backups**. Activa los respaldos automáticos si tu plan los incluye.

---

## Paso 6 — Pasar a cobros reales (cuando se cumpla la lista de abajo)

1. **Dominio propio** (por ejemplo `vela.ec`, a confirmar):
   - Cómpralo y agrégalo en Cloudflare → Pages → **Custom domains**.
   - Para el servidor, crea `api.vela.ec` en Railway → Settings → Networking → **Custom Domain** y sigue las instrucciones de DNS que te muestre.
   - Actualiza `VITE_SITE_URL`, `VITE_API_URL`, `FRONTEND_URL` y `API_URL`.
2. **Pasarela:** con el contrato firmado (Datafast, PayPhone o Kushki), Claude programa el adaptador, que hoy no existe. Las claves que entregue la pasarela se pegan **solo en Railway** y `PAYMENT_PROVIDER` toma el nombre de esa pasarela.
3. En Railway: `APP_ENV=produccion`. La API **no arranca** en producción con `sandbox` ni sin el secreto: es una protección a propósito.
4. En Cloudflare: `VITE_MODO_PRUEBAS=0` y vuelve a desplegar. Se quita el aviso y Google puede indexar.
5. **Google Search Console:** agrega el dominio y envía `https://tu-dominio/sitemap.xml`.

### Lista de verificación antes de lanzar con cobros reales

**Negocio y datos (hoy marcados [PENDIENTE] en la web)**
- [ ] Precio, stock y peso de P19 a P30 en el Excel, y volver a ejecutar `scripts/importar_catalogo.py`.
- [ ] WhatsApp, dirección, correo y redes en `content/negocio.json`.
- [ ] RUC y razón social.
- [ ] Tabla de envíos y tiempos de entrega definitivos.
- [ ] Plazo de devoluciones.
- [ ] Tabla de medidas por talla.
- [ ] Datos bancarios para transferencias.
- [ ] Revisar que ninguna página muestre [PENDIENTE]: buscar «PENDIENTE» en la web publicada.

**Legal**
- [ ] Un abogado revisa Términos, Privacidad, Cookies y Cambios y devoluciones. Punto clave: la LODC y las ventas a distancia frente a la política «solo por defectos».
- [ ] Facturación electrónica SRI: proveedor elegido y conectado, o proceso manual definido.
- [ ] Autorizaciones escritas de las modelos guardadas.

**Pagos**
- [ ] Contrato con la pasarela y su adaptador programado y probado en el ambiente de pruebas de esa pasarela.
- [ ] Una compra real de bajo monto aprobada y su devolución verificadas de principio a fin.

**Técnica**
- [ ] `APP_ENV=produccion`, `VITE_MODO_PRUEBAS=0` y dominio propio con HTTPS.
- [ ] securityheaders.com con nota A o mejor, tanto en la web como en `api.`.
- [ ] PageSpeed Insights (celular): LCP < 2,5 s en Inicio, una categoría y un producto.
- [ ] Correos reales llegando (no a spam) y aviso a la tienda en cada pedido.
- [ ] Respaldos automáticos de PostgreSQL activos.
- [ ] Verificación en dos pasos en GitHub, Railway, Cloudflare, la pasarela y el correo.
- [ ] GA4: los eventos llegan solo después de aceptar cookies, y `purchase` solo con pago aprobado.
