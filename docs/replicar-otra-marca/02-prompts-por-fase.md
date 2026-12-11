# Prompts por fase: la secuencia que funcionó con Arizz Moda

Hay dos rutas. **La A es la recomendada**: reutiliza todo el código ya probado de Arizz y solo cambia la marca.

---

## Ruta A · Partir del código de Arizz como plantilla (recomendada, más rápida)

**Paso 1 · Copia del repositorio.** En GitHub, crea un repositorio **privado** nuevo, por ejemplo `Nueva-Marca`, y sube el contenido de
`Arizz-Moda-proyecto-completo.zip`, que va adjunto en el PDF. Después abre una sesión de Claude Code con ese repositorio.

**Paso 2 · Prompt de adaptación:**

```
Este repositorio es la tienda en línea de Arizz Moda. Quiero usarlo como PLANTILLA para la tienda de
[NOMBRE DE LA MARCA], que vende [QUÉ VENDE] en [CIUDAD, PAÍS].
Lee primero docs/replicar-otra-marca/04-adaptar-el-codigo.md y sigue esa lista.
Mantén todas las reglas del prompt maestro (docs/replicar-otra-marca/01-prompt-maestro.md): trabajo por fases,
preguntas en rondas de máximo 5 con ejemplo, nunca inventar datos del negocio (lo que falte va como [PENDIENTE]),
secretos solo en variables del servidor, móvil primero, accesibilidad y pruebas reales.
Empieza con la Ronda A de la Fase 0 para la nueva marca. Elimina de la plantilla todo dato, foto, logo y texto de Arizz:
nada de Arizz debe quedar visible en la nueva tienda.
Te adjunto: [logo, fotos, Excel de productos, material de la marca].
```

**Paso 3 · Identidad visual:**

```
Esta es la identidad de [MARCA]: colores [códigos o descripción], tipografías [nombres o estilo], tono [cercano/premium/...].
Ajusta la paleta (frontend/src/estilos.css → @theme), las fuentes, los logos (frontend/public/img) y los textos de inicio.
Verifica el contraste WCAG AA de cada color de texto y dime los valores medidos.
```

Después sigue los pasos 3 a 9 de la ruta B: catálogo, construcción, publicación, prototipo, analítica, panel GA4 y compendio.

---

## Ruta B · Desde cero (la que se siguió con Arizz)

### 1 · Arranque y material
```
Voy a empezar la construcción de una página web de [MARCA] utilizando Claude Code
```
```
Te adjunto antes todo el material que ya tengo de [MARCA]   ← adjuntar PDFs, compendios, fotos, logo
```

### 2 · Prompt maestro + Excel
Adjunta el Excel de productos y escribe (texto real que usó el equipo, adaptado):
```
Te adjunto un Excel con [N] productos para agregar en la web. No quiero la misma web anterior, ese es solo un prototipo.
Quiero que sigas este prompt: "[PEGAR 01-prompt-maestro.md]"
Pero antes de generar la página web necesito que complementes el Excel con los productos que ya teníamos en el compendio,
adapta esos productos con los criterios del Excel y, antes de la página web, envía el Excel para que te dé la confirmación.
El diseño de la web debe seguir las indicaciones del nuevo prompt manteniendo la esencia de [MARCA].
```

### 3 · Respuestas a las preguntas y fotos
Responde cada ronda punto por punto, como hizo el equipo:
```
Te adjunto nuevamente el Excel y las fotos extra. Respondo las dudas: [sí/no incluye IVA], [las fotos son propias y tengo
autorización de las modelos], renueva las [N] fotos con fondo neutro, apruebo las fichas extra, [tallas/variantes de todos].
```

### 4 · Construcción de la tienda
```
Ahora sí genera la página bajo el prompt descrito antes, no olvides todos los criterios que te dije.
```

### 5 · Respaldo y GitHub
```
Dame el zip y el link para ver cómo está.
¿Cómo subo la página a GitHub?            ← conectar la cuenta de GitHub cuando lo pida; repositorio PRIVADO
```

### 6 · Publicación
```
Vamos con la fase 4.
```
Si primero necesitas un prototipo para aprobar, sin servidor ni cobros:
```
Este es solo un prototipo visual para presentar: necesito el prototipo para que se apruebe y después damos todo lo legal.
```
Si en Cloudflare no encuentras la sección de compilación, envía una captura de pantalla y escribe «no encuentro build».

### 7 · Analítica y pop-ups (texto completo del equipo, adaptado)
```
Vamos a ampliar la analítica y agregar pop-ups a la tienda de [MARCA]. Mantén todas las reglas del prompt maestro:
no inventes datos del negocio, lo que falte va como [PENDIENTE], móvil primero, accesibilidad y pruebas reales.
Trabaja por incrementos y, al terminar, entrégame: (a) resumen de cambios, (b) lista de [PENDIENTE] y (c) resultado real de las pruebas.

# 1. EVENTOS GA4 NUEVOS — en frontend/lib/analytics, junto a los 8 de comercio electrónico. Solo si la clienta aceptó las cookies.
- select_item (item_list_name, items) · view_cart (currency USD, value, items) · search (search_term)
- whatsapp_click (ubicacion: inicio, ficha, contacto, flotante; palabra: [PALABRAS CLAVE DE LA MARCA] o ninguna)
- select_size (item_id, item_name, item_variant) · size_guide_view (item_id y página de origen)
- filter_apply (tipo_filtro, valor, item_list_name) · sort_apply (orden: precio_asc, precio_desc, novedad)
- generate_lead (envío del formulario de contacto, sin datos personales)
- order_tracking (resultado: encontrado o no_encontrado; nunca el código ni el correo)
- page_not_found (page_path) · view_promotion y select_promotion (promotion_id, promotion_name, creative_slot)
Reglas: nunca datos personales en ningún parámetro. Consent Mode: todo denegado por defecto. En prototipo y modo pruebas no se
envía nada a GA4, solo consola. purchase solo con pago confirmado; transferencia y efectivo desde el servidor al confirmar el pago.
El ID de GA4 sigue [PENDIENTE] y se lee de una variable de entorno. Documenta en docs/plan-de-medicion.md cada evento y las
conversiones clave: purchase, whatsapp_click, generate_lead y begin_checkout.

# 2. POP-UPS — con la identidad de [MARCA], cierre con botón visible y Esc, foco atrapado, sin bloquear la navegación y sin
aparecer encima del aviso de cookies.
1. Aviso de cookies: «Rechazar» igual que «Aceptar», GA4 no carga antes de aceptar, se reabre desde el pie.
2. Guía de tallas en la ficha (tabla de medidas; si faltan, [PENDIENTE] + botón de asesoría por WhatsApp). Dispara size_guide_view.
3. Asesoría por WhatsApp (botón flotante) con las opciones [PALABRAS CLAVE]; mensaje prellenado; si falta el número, [PENDIENTE]
   y no abre enlaces. Que no tape «Agregar al carrito» a 360 px. Dispara whatsapp_click.
4. Confirmación de agregado al carrito (panel lateral): prenda, talla, precio con IVA, «Ver carrito» y «Seguir comprando».
5. Oferta de temporada entre fechas configurables en content/negocio.json, apagada por defecto, una vez por sesión, sin cuentas
   regresivas, sin «últimas unidades» ni descuentos inventados. Dispara view_promotion y select_promotion.
No agregues pop-ups de boletín, de descuento por primera compra ni de intención de salida.

# 3. VERIFICACIÓN — pruebas automáticas de cada evento y de cada pop-up; revisión a 360 px (desbordes, botones de 44 px, nada
tapa el carrito ni el pago); contraste WCAG AA; LCP < 2,5 s; recorrido completo del prototipo con la consola abierta mostrando
el orden de los eventos. Sube los cambios al repositorio privado con un mensaje claro.
```

### 8 · Panel de eventos para la presentación
```
# PANEL VISIBLE DE EVENTOS GA4 (SOLO PROTOTIPO)
Para la presentación necesito ver los eventos en la propia página, no en la consola. Con el diseño de [MARCA].
- Botón flotante abajo a la izquierda «GA4 · n» que no choque con WhatsApp ni con el carrito, también a 360 px.
- Panel «Eventos GA4 (solo prototipo)» con «Analítica: sí/no» y «Envío: simulado».
- Cada evento arriba de la lista con nombre, hora y parámetros en JSON legible; incluye page_view.
- Aviso fijo: «ID de GA4 [PENDIENTE] (G-XXXXXXXXXX): en el prototipo no se envía nada a Google Analytics. Sin consentimiento no
  se registra ningún evento».
- Cerrar (X y Esc), limpiar y minimizar; recuerda si estaba abierto al cambiar de página.
- Si se rechazan las cookies, lo dice y no registra eventos.
- Solo existe con VITE_DEMO=1.
- Pruebas: el contador sube, el JSON coincide con lo que se enviaría a GA4 y nada aparece sin consentimiento ni fuera del prototipo.
- Capturas del recorrido final con el panel abierto.
```

### 9 · Documentación final
```
Quiero que recopiles toda la información de este chat en un PDF: adjunta todos los archivos, procesos, fotos y prompts,
todo lo que conllevó la creación de esta página web, que me sirva para crear otra de otra marca.
```

---

## Consejos que funcionaron

- **Un pedido grande y bien estructurado** (con secciones numeradas, reglas y criterios de verificación) rinde más que muchos mensajes sueltos.
- **Pide siempre el resultado real de las pruebas**, no una suposición.
- **Responde las rondas de preguntas punto por punto.** Lo que no sepas, déjalo como [PENDIENTE]: Claude no lo inventa.
- **Las claves nunca se pegan en el chat**: se ponen en los paneles de Railway o Cloudflare.
- **Guarda los entregables**: la máquina en la nube es temporal. Pide el zip y sube el código a GitHub.
