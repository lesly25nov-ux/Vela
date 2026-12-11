# Qué cambiar en el código para otra marca

Todo lo comercial vive en **dos fuentes de datos**: el Excel y `content/negocio.json`. El código casi no se toca.

## 1 · Datos (sin programar)

| Archivo | Qué cambiar |
|---|---|
| `catalogo/Catalogo-tienda-completo.xlsx` | Hojas *Configuracion* (nombre de la tienda, moneda, IVA, meta de productos), *Categorias*, *Productos*, *Variantes*, *Imagenes* y *Preguntas*. Las columnas «(auto)» se calculan solas. |
| `catalogo/imagenes/` | Fotos nuevas con los nombres de la hoja *Imagenes*. Las de Arizz se borran. |
| `content/negocio.json` | nombre, marca_legal, razon_social, ruc, eslogan, subtitulo, propuesta_valor, url_sitio, ciudad, provincia, direccion, telefono_whatsapp, correo, redes, horario, palabras_whatsapp, iva, pagos, envios (tarifas), devoluciones, guia_tallas.medidas, temporada (fechas y oferta) y pendientes. Lo que falte va en `null` y aparece como [PENDIENTE]. |
| `negocio.md` y `CLAUDE.md` | Resumen de la marca para Claude (lo reescribe en la Fase 0). |

Después de editar el Excel: `python3 scripts/importar_catalogo.py`. Genera `content/catalogo.json`, `catalogo.csv`, las fotos AVIF/WebP y `content/validacion.txt`.

## 2 · Identidad visual

| Archivo | Qué cambiar |
|---|---|
| `frontend/src/estilos.css` → `@theme` | 10 colores (marfil, hueso, arena, linea, tinta, piedra, camel, camel-oscuro, alerta, ok). Conviene renombrarlos o dejar los nombres y cambiar solo los códigos. Comprueba el contraste AA. |
| `frontend/src/estilos.css` → `@import "@fontsource/..."` y `--font-serif` / `--font-sans` | Tipografías. Instálalas con `npm install @fontsource/NOMBRE`. |
| `frontend/public/img/logo-arizz-negro.*`, `logo-arizz-blanco.*`, `icono-*.png`, `public/favicon.ico` | Logos e íconos nuevos. Cambia también las rutas en `Cabecera.tsx`, `Pie.tsx` y `lib/seo.tsx`. |
| `frontend/index.html` | `theme-color` y título por defecto. |

## 3 · Textos con el nombre de la marca

| Archivo | Qué cambiar |
|---|---|
| `frontend/src/pages/Inicio.tsx` | Titular («Elegancia que no necesita logo»), bloques de la portada y SEO del inicio. |
| `frontend/src/pages/Informativas.tsx` | Envíos, devoluciones, términos, privacidad, cookies, preguntas frecuentes, guía de tallas y contacto: los textos legales mencionan la marca y Ecuador. **Revisión de un abogado.** |
| `frontend/src/lib/seo.tsx` | Datos estructurados (Organization, tienda de ropa) y nombre del sitio. |
| `frontend/src/components/WhatsApp.tsx` | Mensajes prellenados de cada palabra clave. |
| `frontend/src/components/Cabecera.tsx`, `Pie.tsx` | Texto alternativo del logo y enlaces del pie. |
| `backend/app/services/correo.py` | Plantillas de los correos de confirmación y envío. |
| `backend/app/api/v1/rutas.py`, `backend/app/main.py`, `backend/app/config.py` | Nombre de la API, correo remitente por defecto (`pedidos@...`), nombre de la base local y página de pago de prueba. |

## 4 · Identificadores técnicos (opcional, recomendable)

| Dónde | Valor de Arizz | Cambiar a |
|---|---|---|
| Prefijo del código de pedido: `backend/app/services/pedidos.py`, `frontend/src/lib/demo.ts`, `frontend/src/lib/analytics.ts` (filtro `ARZ-`), `pages/Seguimiento.tsx` (placeholder) | `ARZ-` | 3 letras de la marca, en todos los lugares a la vez |
| Claves del navegador: `CarritoContext.tsx`, `demo.ts`, `analytics.ts`, `PromoTemporada.tsx`, `demo/PanelGA4.tsx` | `arizz-...` | `marca-...` |
| Nombre del Worker: `frontend/wrangler.jsonc` | `arizz-moda` | nombre del proyecto en Cloudflare |
| Plugin del catálogo: `frontend/vite.config.ts` | `arizz-catalogo` | cualquiera |
| Logs: `getLogger("arizz.*")` en `backend/app` | `arizz.` | nombre corto |

Para encontrar todo lo que falta, desde la raíz:
```
git grep -n -i "arizz\|ARZ-\|riobamba\|marco arizaga"
```

## 5 · Si el rubro no es ropa

- La guía de tallas (`TablaTallas.tsx`, `guia_tallas` en negocio.json) y `select_size` se pueden quitar o convertir en «guía de medidas».
- Los atributos de variante (Talla, Color) son libres en el Excel: por ejemplo, «Capacidad», «Sabor» o «Tamaño».
- Las palabras de WhatsApp y los mensajes prellenados se adaptan al negocio.

## 6 · Verificar

```
cd backend && .venv/bin/python -m pytest        # deben pasar todas
cd frontend && npm run typecheck && npm test && npm run build
VITE_DEMO=1 npm run build                         # prototipo sin servidor
```
Algunas pruebas usan datos de Arizz (por ejemplo, «Blusa Miranda» o el SKU `P01-M-BLA`). Pide a Claude que las actualice con los productos nuevos.
