# Guía de administración (día a día)

Todos los comandos se ejecutan dentro de la carpeta `backend`. Usa `.venv/bin/python` en tu computadora; en Railway se usa `python` desde la consola del servicio.

## Productos, precios y fotos

1. Edita `catalogo/Catalogo-tienda-completo.xlsx`: nombre, precio, stock por talla, peso, fotos y estado (`activo` o `borrador`).
2. Ejecuta `python3 scripts/importar_catalogo.py` desde la raíz. Revisa `content/validacion.txt`: ahí se ve qué producto quedó en borrador y por qué.
3. Ejecuta `python manage.py sincronizar` para actualizar la base de datos. Agrega `--con-stock` solo la primera vez o si quieres **reemplazar** el stock con el del Excel.
4. Sube los cambios a GitHub. Cloudflare publica la web de nuevo en unos minutos.

## Stock del día a día (ventas en el local)

```bash
python manage.py stock P05-M-CAF 3        # deja la talla M de la Blusa Cleo con 3 unidades
```

## Pedidos

```bash
python manage.py pedidos                         # últimos pedidos
python manage.py pedidos --estado pendiente_pago
python manage.py confirmar-pago VEL-XXXXXXXX     # transferencia o efectivo ya verificados → descuenta stock, envía correo y registra la compra en GA4 (si la clienta aceptó la analítica)
python manage.py enviado VEL-XXXXXXXX 1234567890 # número de guía del courier → correo a la clienta
python manage.py listo-retiro VEL-XXXXXXXX
python manage.py entregado VEL-XXXXXXXX
python manage.py cancelar VEL-XXXXXXXX
```

Si un pedido queda en **revision_stock**, el pago entró pero la talla se agotó. Escribe a la clienta y ofrécele otra talla, otra prenda o la devolución.

## Cupones (solo para Navidad y fin de año)

```bash
python manage.py cupon NAVIDAD10 porcentaje 10
```
