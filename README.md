# VELA — tienda en línea (boceto)

Tienda en línea de **VELA**, vestidos casuales para mujer en Riobamba, Ecuador. «Tu estilo, tu esencia».
Hecha con el mismo proceso que la tienda de Arizz Moda (ver `docs/replicar-otra-marca/`); identidad, colores y contenido son propios de VELA.

> **Estado: boceto de presentación.** Las fotos son genéricas de referencia tomadas del sitio en PDF, el stock es de
> demostración y el pago es simulado. Lo que falta de la marca está en `content/negocio.json` → `pendientes`.

## Carpetas

| Carpeta | Qué contiene |
|---|---|
| `catalogo/` | Excel maestro (`Catalogo-tienda-completo.xlsx`) y fotos con fondo neutro. **Aquí se editan los productos.** |
| `content/` | Datos que lee la web: `catalogo.json`, `catalogo.csv`, `negocio.json`. Se generan desde el Excel. |
| `scripts/` | `importar_catalogo.py`: pasa el Excel a `content/` y crea las fotos en AVIF/WebP. |
| `frontend/` | Sitio web (React + Vite + TypeScript + Tailwind). Cada página sale como HTML listo para Google. |
| `backend/` | API (FastAPI): carrito, pedidos, pagos, stock, correos, seguimiento. |
| `docs/` | Arquitectura, seguridad, guía de administración, publicación y el método para replicar en otra marca. |

## Arrancar en tu computadora

Necesitas Python 3.11 o superior y Node 20 o superior.

```bash
# 1. Catálogo (solo cuando cambie el Excel)
python3 scripts/preparar_excel_vela.py    # arma el Excel de VELA desde la plantilla (una sola vez)
python3 scripts/importar_catalogo.py --boceto   # --boceto: publica con stock de demostración

# 2. Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python manage.py sincronizar --con-stock
.venv/bin/uvicorn app.main:app --reload --port 8000

# 3. Frontend (otra terminal)
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Para probar una compra completa, usa la pasarela de pruebas (sandbox). Agrega una prenda, ve a «Finalizar compra», elige **Tarjeta** y, en la página de pruebas, pulsa «Simular pago aprobado».

## Pruebas

```bash
cd backend && .venv/bin/python -m pytest       # 32 pruebas: precios, pedidos, webhook firmado, stock, seguridad, compras hacia GA4
cd frontend && npm test                        # 45 pruebas: carrito, búsqueda, SEO, eventos GA4, Consent Mode, pop-ups, panel GA4
cd frontend && npm run build                   # compila y genera el HTML de cada página
```

## Reglas que no se rompen

- Los precios y totales los calcula **siempre el servidor**. El navegador solo guarda la prenda y la cantidad.
- Un pedido con tarjeta queda **pagado solo con el webhook firmado** de la pasarela, y el stock se descuenta en ese momento. Los datos de tarjeta nunca pasan por nuestro servidor.
- Los secretos van **solo** en las variables del servidor (Railway), nunca en el frontend ni en el repositorio. `.env` está en `.gitignore`.
- No se inventan datos del negocio. Lo que falta aparece en la web como **[PENDIENTE]**; la lista está en `content/negocio.json` → `pendientes`.
- Los productos sin precio, stock o peso quedan en **borrador** y no se publican. Excepción: con `--boceto`, a falta solo de stock, peso o derechos de fotos se publican con stock de demostración (5), marcados en `boceto_pendientes`.
- Logo: `scripts/generar_logo.py` lo redibuja en SVG desde el PDF (pendiente el archivo original de la marca).

**Publicar el prototipo para presentarlo (solo web, gratis):** `docs/publicar-prototipo.md`.
**Publicar la tienda con servidor:** `docs/fase-4-publicacion.md` (Railway + Cloudflare Pages, primero en modo de prueba).

**Analítica (eventos GA4, conversiones clave):** `docs/plan-de-medicion.md`.

Más detalle: `docs/arquitectura.md`, `docs/checklist-seguridad.md` y `docs/guia-administracion.md`.
