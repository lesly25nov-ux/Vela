# Plan de medición — VELA (GA4)

Qué mide la tienda, cuándo se dispara cada evento y qué parámetros lleva. El código está en
`frontend/src/lib/analytics.ts`; el envío de compras desde el servidor, en `backend/app/services/analitica.py`.

## Reglas

| Regla | Cómo se cumple |
|---|---|
| **Sin consentimiento no se mide nada** | Consent Mode: todo `denied` por defecto. El script de GA4 **no se descarga** hasta que la clienta pulsa «Aceptar». Al aceptar o rechazar se envía `consent update`. Al rechazar se borran las cookies `_ga`. |
| **Nunca datos personales** | Ningún parámetro lleva nombre, correo, celular, cédula, RUC ni dirección. Además, un filtro (`limpiarParametros`) borra cualquier clave con esas palabras y cualquier valor que parezca un correo, un celular, una cédula o un RUC, y los códigos de pedido `VEL-` (salvo el `transaction_id` de `purchase`). |
| **Prototipo y modo de prueba no envían nada** | Con `VITE_DEMO=1` o `VITE_MODO_PRUEBAS=1` los eventos solo se escriben en la consola (`[GA4 · simulado] nombre {…}`). En el prototipo además se ven en el panel «Eventos GA4 (solo prototipo)». |
| **ID de GA4** | **[PENDIENTE]**. Se lee de la variable de compilación `VITE_GA_ID` (pública). Mientras esté vacía, no se mide nada. |
| **`purchase` solo con pago confirmado** | Tarjeta: en la página de confirmación, cuando el webhook firmado ya marcó el pedido como pagado. Transferencia: desde el servidor, al ejecutar `python manage.py confirmar-pago CODIGO` (Measurement Protocol). |

## Eventos

### Comercio electrónico (ya existían)

| Evento | Cuándo se dispara | Parámetros |
|---|---|---|
| `view_item_list` | Al abrir una categoría, el inicio (Destacados) o una búsqueda con resultados | `item_list_id`, `item_list_name`, `items`, `currency` |
| `view_item` | Al abrir la ficha de una prenda | `value`, `items`, `currency` |
| `add_to_cart` | Al agregar una prenda o subir la cantidad | `value`, `items`, `currency` |
| `remove_from_cart` | Al quitar una prenda o bajar la cantidad | `value`, `items`, `currency` |
| `begin_checkout` | Al pulsar «Finalizar compra» en el carrito | `value`, `items`, `currency` |
| `add_shipping_info` | Al completar el paso de envío | `value`, `shipping_tier` (retiro, riobamba o nacional), `items`, `currency` |
| `add_payment_info` | Al confirmar el pedido con un método de pago | `value`, `payment_type` (tarjeta o transferencia), `items`, `currency` |
| `purchase` | Pago confirmado (ver reglas) | `transaction_id` (código VEL-), `value`, `shipping`, `items`, `currency`; desde el servidor también `payment_type` |

`items` lleva por prenda: `item_id` (SKU o código), `item_name`, `item_category`, `item_variant` (talla · color, por ejemplo «M · Azul marino»), `price`, `quantity` y, en listados, `item_list_name` e `index`.

### Nuevos

| Evento | Cuándo se dispara | Parámetros |
|---|---|---|
| `page_view` | En cada cambio de página (la web es de una sola página; GA4 se configura con `send_page_view: false` para no duplicar) | `page_path` (solo la ruta, **sin** `?…`), `page_title`, `page_location` |
| `select_item` | Clic en una prenda desde un listado | `item_list_name` (nombre de la categoría, «Destacados», «Relacionados», «Búsqueda» o «Destacados 404»), `items` (con `index`), `currency` |
| `view_cart` | Visita a `/carrito`, o al pulsar «Ver carrito» en el panel de prenda agregada (en ese caso no se repite al llegar al carrito) | `currency` USD, `value` (precios con IVA), `items` |
| `search` | Búsqueda en `/buscar` | `search_term` (si parece un correo o un número personal, se descarta) |
| `whatsapp_click` | Clic en cualquier botón de WhatsApp o de asesoría de talla que abre WhatsApp | `ubicacion`: inicio, ficha, contacto, flotante (y `guia_tallas`, la página de guía de tallas) · `palabra`: TALLA, ESTILO, LOOK o `ninguna` |
| `select_size` | Elegir talla en la ficha | `item_id`, `item_name`, `item_variant` (talla · color) |
| `size_guide_view` | Abrir la guía de tallas (ventana en la ficha o la página `/guia-de-tallas`) | `item_id` e `item_name` (desde la ficha), `pagina_origen` (ruta donde se abrió) |
| `filter_apply` | Filtro de talla o de precio en una categoría | `tipo_filtro` (talla o precio), `valor` (S, M, L, XL, todas · `hasta_30`), `item_list_name`. El deslizador de precio se registra una sola vez, 0,7 s después de soltarlo. |
| `sort_apply` | Cambiar el orden en una categoría | `orden`: `precio_asc`, `precio_desc` o `destacados` (orden por defecto), `item_list_name` |
| `generate_lead` | Envío correcto del formulario de `/contacto` | `formulario: "contacto"` — nada del contenido |
| `order_tracking` | Consulta en `/seguimiento` | `resultado`: `encontrado` o `no_encontrado`. **Nunca** el código ni el correo. |
| `page_not_found` | Visita a la página 404 | `page_path` |
| `view_promotion` | Se muestra la oferta de temporada | `promotion_id`, `promotion_name`, `creative_slot: "popup_temporada"` |
| `select_promotion` | Clic en el botón de la oferta de temporada | `promotion_id`, `promotion_name`, `creative_slot` |

**Orden por «novedad»:** [PENDIENTE]. Necesita la fecha de ingreso de cada prenda en el Excel; no se inventa. Cuando exista, se agrega la opción y `sort_apply` enviará `orden: "novedad"`.

**WhatsApp:** mientras el número esté [PENDIENTE], los botones muestran el aviso y no abren ningún enlace, así que `whatsapp_click` no se dispara.

## Conversiones clave (marcarlas en GA4)

En GA4 → Administrar → Eventos (o «Eventos clave»), marcar como evento clave:

1. `purchase` — venta confirmada.
2. `begin_checkout` — intención de compra.
3. `whatsapp_click` — la clienta pide asesoría (canal de asesoría de VELA).
4. `generate_lead` — mensaje enviado por el formulario de contacto.

## Dimensiones personalizadas (registrarlas en GA4)

GA4 → Administrar → Definiciones personalizadas → Crear dimensión (ámbito: evento):
`ubicacion`, `palabra`, `tipo_filtro`, `valor`, `orden`, `resultado`, `pagina_origen`, `formulario`.

## Compras por transferencia (servidor)

- En el checkout, **solo si la clienta aceptó la analítica**, el navegador envía su identificador anónimo de GA4 (`ga_client_id`, formato `números.números`). Sin consentimiento no se envía y la compra no se mide.
- Al ejecutar `python manage.py confirmar-pago CODIGO`, el servidor envía `purchase` por Measurement Protocol con el código del pedido, los importes y las prendas. Ningún dato personal.
- Solo con `APP_ENV=produccion` y con `GA_MEASUREMENT_ID` y `GA_API_SECRET` configurados en Railway. En pruebas o sin claves, solo deja una línea en el log («GA4 simulado»).
- `GA_API_SECRET` es un **secreto**: solo en las variables de Railway, nunca en el repositorio ni en el frontend. **[PENDIENTE]**: lo crea el equipo en GA4 → Flujos de datos → Web → Secretos de la API del Measurement Protocol.

## Cómo verificar

- **Prototipo:** abre la web, acepta las cookies y pulsa el botón **«GA4 · n»** (abajo a la izquierda). Cada evento aparece arriba con su hora y su JSON. También en la consola del navegador (F12).
- **Tienda real:** GA4 → Informes → Tiempo real, o DebugView con la extensión «Google Analytics Debugger».
- **Pruebas automáticas:** `cd frontend && npm test` (eventos, consentimiento, filtro de datos personales, ventanas emergentes y panel) y `cd backend && .venv/bin/python -m pytest` (compras desde el servidor).

## Guía de eventos en el boceto

El panel **«GA4 · n»** tiene dos pestañas: **En vivo** (cada evento con su explicación para VELA y su JSON) y
**Guía de eventos** (los 22 eventos por etapa, qué mide cada uno para la marca, cómo provocarlo y ✓ cuando ya ocurrió).
Los textos están en `frontend/src/lib/guiaEventos.ts`. Documento para presentar: `docs/eventos-ga4-vela.pdf`.
