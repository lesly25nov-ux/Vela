# Seguridad y cumplimiento

## Ya implementado (y probado)

| Control | Dónde |
|---|---|
| Totales calculados en el servidor; el carrito del navegador solo tiene SKU y cantidad | `backend/app/services/precios.py` |
| Pago confirmado solo por webhook con firma HMAC-SHA256, hora (±300 s), monto e idempotencia | `services/pagos/`, `services/pedidos.py` |
| Stock que se descuenta solo con el pago confirmado y nunca baja de cero | `pedidos.py` → `_descontar_stock` |
| Datos de tarjeta fuera de nuestro servidor (pasarela alojada) | `PasarelaSandbox`; el adaptador real seguirá el mismo esquema |
| Validación estricta (Pydantic, campos extra rechazados, celular de Ecuador, términos obligatorios) | `schemas.py` |
| Límite de solicitudes por IP en pedidos, contacto y seguimiento | `seguridad.py` |
| Cabeceras: CSP, HSTS (en producción), nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy | API: `seguridad.py`; web: `frontend/dist/_headers` |
| Seguimiento con código + correo, comparados en tiempo constante | `rutas.py` |
| Registros sin datos personales (solo código de pedido y estado) | `pedidos.py`, `correo.py` |
| Anti-spam en contacto (campo trampa) | `ContactoEntrada.sitio_web` |
| Fuera de tu PC (`pruebas` y `produccion`) la API exige secreto del webhook y PostgreSQL, activa HSTS y oculta /docs; en `produccion` no acepta el sandbox | `config.py` |
| La IP para los límites no se puede falsificar con cabeceras inventadas (`CLIENT_IP_HEADER`) | `seguridad.py` |
| El servidor corre sin permisos de administrador y sin registro de URLs (que podrían llevar correos) | `Dockerfile` |
| Secretos solo en variables de entorno; `.env` en `.gitignore` | `.gitignore`, `.env.example` |
| Banner de cookies con «Rechazar» igual de fácil que «Aceptar»; GA4 solo con consentimiento | `AvisoCookies.tsx`, `analytics.ts` |
| Consent Mode: todo denegado por defecto; GA4 no se descarga antes de «Aceptar»; se reabre desde el pie («Configurar cookies») | `analytics.ts`, `Pie.tsx`, `consentimiento.test.ts` |
| Ningún dato personal en eventos GA4 (filtro de claves y valores: correo, celular, cédula, RUC, código de pedido) | `limpiarParametros` en `analytics.ts`, `eventos.test.tsx` |
| `GA_API_SECRET` (Measurement Protocol) solo en Railway; nunca en el log ni en el frontend | `backend/app/services/analitica.py`, `test_analitica.py` |
| El panel de eventos GA4 solo existe en el prototipo (`VITE_DEMO=1`); en la tienda real no se compila | `App.tsx`, `src/demo/PanelGA4.tsx` |

## Antes de publicar (lo hace el equipo)

- [ ] Un abogado revisa Términos, Privacidad, Cookies y Cambios y devoluciones. Hoy son **borradores**. Punto clave: la LODC regula las ventas a distancia; hay que confirmar si la política «solo por defectos» es válida para compras en línea.
- [ ] Contratar la pasarela (Datafast, PayPhone o Kushki) y programar su adaptador. La API se niega a arrancar en producción con el sandbox.
- [ ] Facturación electrónica del SRI: elegir un proveedor y conectarlo, o emitir las facturas a mano desde el listado de pedidos.
- [ ] Pegar los secretos **solo** en Railway (webhook, SMTP, base de datos). Nunca en el chat, el código ni Cloudflare.
- [ ] `APP_ENV=produccion`, dominio con HTTPS y `FRONTEND_URL` y `API_URL` con los dominios reales.
- [ ] Revisar los encabezados de seguridad en securityheaders.com y la velocidad en PageSpeed Insights.
- [ ] Activar los respaldos automáticos de PostgreSQL en Railway.
- [ ] Usar contraseñas únicas y verificación en dos pasos en GitHub, Railway, Cloudflare, la pasarela y el correo.
