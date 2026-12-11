"""API v1: catálogo, carrito, pedidos, pagos (webhook), seguimiento y contacto."""
import html
import json
import logging

from fastapi import APIRouter, Depends, Form, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...config import get_settings
from ...db import get_db
from ...models import Carrito, Pago, Pedido
from ...repositories import productos as repo
from ...schemas import (CarritoEntrada, CarritoGuardar, ContactoEntrada, Cotizacion, PedidoCreado, PedidoEntrada,
                        Seguimiento, SeguimientoItem)
from ...seguridad import limitador
from ...services import correo, pedidos as srv
from ...services.pagos.base import FirmaInvalida
from ...services.pagos.sandbox import PasarelaSandbox, obtener_pasarela
from ...services.precios import ErrorCarrito, cotizar

router = APIRouter(prefix="/api/v1")
log = logging.getLogger("vela.api")


@router.get("/salud")
def salud():
    return {"estado": "ok"}


# ---------- Catálogo (stock en vivo; los textos vienen prerenderizados del frontend) ----------
@router.get("/productos")
def listar_productos(db: Session = Depends(get_db)):
    return [{"slug": p.slug, "codigo": p.codigo, "precio": p.precio,
             "variantes": [{"sku": v.sku, "talla": v.talla, "stock": v.stock} for v in p.variantes]}
            for p in repo.productos_activos(db)]


@router.get("/productos/{slug}/stock")
def stock_producto(slug: str, db: Session = Depends(get_db)):
    p = repo.producto_por_slug(db, slug)
    if p is None:
        raise HTTPException(404, "Producto no encontrado")
    return {"slug": p.slug, "precio": p.precio,
            "variantes": [{"sku": v.sku, "talla": v.talla, "color": v.color, "stock": v.stock} for v in p.variantes]}


# ---------- Carrito ----------
@router.post("/carrito/cotizar", response_model=Cotizacion)
def cotizar_carrito(entrada: CarritoEntrada, db: Session = Depends(get_db)):
    """Recalcula todo en el servidor: precios de la base de datos, envío, cupón e IVA."""
    try:
        return cotizar(db, entrada.items, entrada.zona_envio, entrada.provincia, entrada.cupon)
    except ErrorCarrito as e:
        raise HTTPException(422, str(e))


@router.put("/carritos/{carrito_id}", status_code=204)
def guardar_carrito(carrito_id: str, entrada: CarritoGuardar, request: Request, db: Session = Depends(get_db)):
    if len(carrito_id) != 36:
        raise HTTPException(422, "Identificador inválido")
    limitador.verificar(request, "carrito", 60)
    c = db.get(Carrito, carrito_id) or Carrito(id=carrito_id)
    c.items = [i.model_dump() for i in entrada.items]
    db.add(c)
    db.commit()


# ---------- Pedidos ----------
@router.post("/pedidos", response_model=PedidoCreado, status_code=201)
def crear_pedido(entrada: PedidoEntrada, request: Request, db: Session = Depends(get_db)):
    limitador.verificar(request, "pedidos", get_settings().limite_pedidos_min)
    try:
        pedido, url, instrucciones = srv.crear_pedido(db, entrada)
    except ErrorCarrito as e:
        db.rollback()
        raise HTTPException(422, str(e))
    return PedidoCreado(codigo=pedido.codigo, estado=pedido.estado.value, total=pedido.total,
                        url_pago=url, instrucciones=instrucciones)


@router.get("/seguimiento", response_model=Seguimiento)
def seguimiento(codigo: str, correo: str, request: Request, db: Session = Depends(get_db)):
    limitador.verificar(request, "seguimiento", get_settings().limite_seguimiento_min)
    p = srv.buscar_para_seguimiento(db, codigo[:20], correo[:254])
    if p is None:   # mismo mensaje si no existe o el correo no coincide: no revela pedidos ajenos
        raise HTTPException(404, "No encontramos un pedido con ese código y correo.")
    e = p.envio_datos
    return Seguimiento(codigo=p.codigo, estado=p.estado.value, estado_texto=srv.TEXTO_ESTADO[p.estado],
                       creado=p.creado.isoformat(), total=p.total, envio=p.envio, metodo_pago=p.metodo_pago,
                       zona_envio=e.zona, courier=e.courier, guia=e.guia,
                       items=[SeguimientoItem(nombre=i.nombre, talla=i.talla, color=i.color, cantidad=i.cantidad,
                                              precio_unitario=i.precio_unitario) for i in p.items])


# ---------- Pagos ----------
@router.post("/webhooks/pagos/{proveedor}")
async def webhook_pago(proveedor: str, request: Request, db: Session = Depends(get_db)):
    """Único punto que puede confirmar un pago con tarjeta. Verifica la firma antes de leer nada."""
    cuerpo = await request.body()
    if len(cuerpo) > 10_000:
        raise HTTPException(413, "Cuerpo demasiado grande")
    try:
        pasarela = obtener_pasarela(proveedor)
        if pasarela.nombre != get_settings().pago_proveedor:
            raise FirmaInvalida("Proveedor no habilitado")
        ev = pasarela.verificar_webhook({k.lower(): v for k, v in request.headers.items()}, cuerpo)
    except (FirmaInvalida, RuntimeError, json.JSONDecodeError, KeyError):
        log.warning("webhook rechazado (%s)", proveedor)
        raise HTTPException(400, "Webhook inválido")
    resultado = srv.procesar_evento_pago(db, pasarela.nombre, ev)
    return {"resultado": resultado}


def _pagina_sandbox(ref: str, pedido: Pedido) -> str:
    c = html.escape
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Pasarela de PRUEBAS</title>
<style>body{{font-family:system-ui,sans-serif;background:#f4f1ec;margin:0;padding:24px;color:#161412}}
.c{{max-width:420px;margin:40px auto;background:#fff;padding:28px;border-radius:12px;border:1px solid #ddd}}
.b{{display:block;width:100%;min-height:48px;margin-top:12px;border:0;border-radius:8px;font-size:16px;cursor:pointer}}
.ok{{background:#161412;color:#fff}}.no{{background:#eee;color:#161412}}.aviso{{background:#fff4d6;padding:10px;border-radius:8px;font-size:14px}}</style></head>
<body><main class="c"><p class="aviso"><strong>Modo de pruebas.</strong> Aquí iría el formulario de tarjeta de la pasarela contratada.
VELA nunca ve ni guarda los datos de la tarjeta.</p>
<h1 style="font-size:20px">Pedido {c(pedido.codigo)}</h1><p>Total a pagar: <strong>${pedido.total:.2f} USD</strong></p>
<form method="post" action="/api/v1/pagos/sandbox/{c(ref)}/simular"><input type="hidden" name="resultado" value="aprobado">
<button class="b ok" type="submit">Simular pago aprobado</button></form>
<form method="post" action="/api/v1/pagos/sandbox/{c(ref)}/simular"><input type="hidden" name="resultado" value="rechazado">
<button class="b no" type="submit">Simular pago rechazado</button></form></main></body></html>"""


def _pago_sandbox(ref: str, db: Session) -> tuple[Pago, Pedido]:
    if get_settings().pago_proveedor != "sandbox":
        raise HTTPException(404, "No disponible")
    pago = db.scalar(select(Pago).where(Pago.proveedor == "sandbox", Pago.referencia == ref))
    if pago is None:
        raise HTTPException(404, "Pago no encontrado")
    return pago, db.get(Pedido, pago.pedido_id)


@router.get("/pagos/sandbox/{ref}", response_class=HTMLResponse)
def checkout_sandbox(ref: str, db: Session = Depends(get_db)):
    _, pedido = _pago_sandbox(ref, db)
    return HTMLResponse(_pagina_sandbox(ref, pedido))


@router.post("/pagos/sandbox/{ref}/simular")
def simular_sandbox(ref: str, resultado: str = Form(...), db: Session = Depends(get_db)):
    """Simula a la pasarela: construye un webhook FIRMADO y lo pasa por la misma verificación que uno real."""
    pago, pedido = _pago_sandbox(ref, db)
    if resultado not in ("aprobado", "rechazado"):
        raise HTTPException(422, "Resultado inválido")
    pas = PasarelaSandbox()
    cabeceras, cuerpo = pas.construir_webhook(ref, resultado, pago.monto)
    srv.procesar_evento_pago(db, "sandbox", pas.verificar_webhook(cabeceras, cuerpo))
    return RedirectResponse(f"{get_settings().frontend_url}/pedido/confirmacion?codigo={pedido.codigo}", status_code=303)


# ---------- Contacto ----------
@router.post("/contacto", status_code=202)
def contacto(entrada: ContactoEntrada, request: Request):
    limitador.verificar(request, "contacto", get_settings().limite_contacto_min)
    # Sin EMAIL_STORE_NOTIFY configurado, el mensaje queda en var/correos (desarrollo) para no perderlo.
    destino = get_settings().correo_tienda or "pendiente-configurar@vela.ec"
    correo.enviar(destino, "Mensaje desde la web",
                  f"Nombre: {entrada.nombre}\nCorreo: {entrada.correo}\n\n{entrada.mensaje}", "contacto")
    return {"estado": "recibido"}
