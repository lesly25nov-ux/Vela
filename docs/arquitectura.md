# Arquitectura

## Por qué esta arquitectura (en 5 líneas)

1. **Páginas prerenderizadas** (React + Vite): Google y las IA leen todo el contenido sin ejecutar JavaScript, y la página carga rápido en celulares con datos móviles.
2. **API propia en FastAPI**: precios, stock y pedidos se controlan en el servidor, así nadie puede alterar un total desde el navegador.
3. **Pasarela alojada + webhook firmado**: la tarjeta se escribe en la página de la pasarela, no en la nuestra. Solo un aviso firmado confirma el pago.
4. **Cloudflare Pages (web) + Railway (API y PostgreSQL)**: planes gratuitos o baratos, HTTPS automático y despliegue desde GitHub.
5. **Una sola fuente de datos** (el Excel → `/content`): el equipo edita productos sin tocar código.

## Flujo de una compra

```
Clienta ── elige talla ──> Carrito (localStorage: solo SKU + cantidad)
   │                         │ POST /api/v1/carrito/cotizar → el servidor calcula subtotal, envío, IVA y total
   ▼
Checkout: 1 Datos → 2 Entrega → 3 Pago
   │ POST /api/v1/pedidos  (el servidor vuelve a cotizar; pedido = pendiente_pago)
   ├─ Tarjeta ──> página de la pasarela (sandbox en pruebas)
   │                 └─ webhook firmado HMAC-SHA256 → POST /api/v1/webhooks/pagos/{proveedor}
   │                      verifica firma, hora (±5 min), monto y que no esté repetido
   │                      → pedido «pagado», descuenta stock, envía correo
   ├─ Transferencia / efectivo en local ──> pedido pendiente; la tienda confirma con manage.py
   ▼
/pedido/confirmacion → consulta el estado → evento GA4 «purchase» SOLO si está pagado
/seguimiento → código VEL- + correo
```

## Modelo de datos

`Categoria` 1─n `Producto` 1─n `Variante` (SKU, talla, color, precio, stock) · `Producto` 1─n `Imagen` ·
`Carrito` (anónimo, por UUID) · `Cliente` 1─n `Pedido` 1─n `ItemPedido` (copia nombre, talla y precio del momento) ·
`Pedido` 1─n `Pago` (proveedor, referencia, estado, eventos recibidos) · `Pedido` 1─1 `Envio` (zona, provincia, dirección, guía) · `Cupon`.

Estados del pedido: `pendiente_pago → pagado → enviado | listo_retiro → entregado`, además de `pago_rechazado`, `cancelado` y `revision_stock`. El último se usa cuando el pago llegó pero otra clienta compró la última unidad: la tienda contacta a la clienta.

## Páginas

Inicio · Categoría (filtros de talla y precio, orden) · Producto (galería, tallas, stock en vivo) · Búsqueda · Carrito · Checkout · Confirmación · Seguimiento · Envíos · Cambios y devoluciones · Términos · Privacidad · Cookies · Contacto/WhatsApp · Preguntas frecuentes · Guía de tallas · 404.

## SEO y analítica

- Cada página tiene un título, una descripción, una URL canónica y Open Graph propios.
- JSON-LD: `ClothingStore` (Organization), `WebSite` con buscador, `BreadcrumbList`, `Product` + `Offer`, `FAQPage`.
- Se generan `sitemap.xml` y `robots.txt`. Carrito, checkout y búsqueda llevan `noindex`.
- Fotos en AVIF/WebP en 3 tamaños con `srcset`. Todas cargan en diferido, menos la primera.
- Eventos GA4: `view_item_list`, `view_item`, `add_to_cart`, `remove_from_cart`, `begin_checkout`, `add_shipping_info`, `add_payment_info` y `purchase` (este último solo después de que el servidor confirma el pago). GA4 solo se carga si la persona acepta las cookies.

## Mediciones (4 de diciembre de 2026, con el sitio compilado)

- Celular a 360 px: sin desplazamiento horizontal en las 16 páginas revisadas, todos los botones y enlaces de ≥ 44 px, todas las imágenes con `alt`, un solo `h1` por página.
- LCP con 4G lenta simulada y CPU 4 veces más lenta: Inicio 0,62 s; Producto 0,62 s; Categoría 0,70 s. La meta es menos de 2,5 s. Medido en un servidor local; hay que repetirlo con PageSpeed Insights cuando la web esté publicada.
- Compra de prueba de punta a punta: pago aprobado en el sandbox → confirmación → el stock bajó de 3 a 2 → se escribió el correo de confirmación.
