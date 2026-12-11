"""Cálculo de precios, envío, descuento e IVA. SIEMPRE en el servidor, a partir de la base de datos."""
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import negocio as neg
from ..models import Cupon
from ..repositories.productos import variantes_por_sku
from ..schemas import Cotizacion, ItemCarrito, LineaCotizada

CENT = Decimal("0.01")


class ErrorCarrito(ValueError):
    pass


def redondear(v: Decimal) -> Decimal:
    return v.quantize(CENT, rounding=ROUND_HALF_UP)


def zona_final(zona: str | None, provincia: str | None) -> str | None:
    if zona is None:
        return None
    return "retiro" if zona == "retiro" else neg.zona_para_provincia(provincia)


def costo_envio(zona_id: str | None, subtotal: Decimal) -> Decimal | None:
    if zona_id is None:
        return None
    z = neg.zona(zona_id)
    if z is None:
        raise ErrorCarrito("Zona de envío no válida")
    gratis = neg.negocio()["envios"].get("envio_gratis_desde")
    if gratis is not None and zona_id != "retiro" and subtotal >= Decimal(str(gratis)):
        return Decimal("0.00")
    if z["costo"] is None:   # tarifa aún no definida por la marca: «por confirmar», no se suma al total
        return Decimal("0.00")
    return redondear(Decimal(str(z["costo"])))


def aplicar_cupon(db: Session, codigo: str | None, subtotal: Decimal) -> tuple[Decimal, str | None, str | None]:
    if not codigo:
        return Decimal("0.00"), None, None
    c = db.scalar(select(Cupon).where(Cupon.codigo == codigo.upper()))
    hoy = datetime.now(timezone.utc)
    vence = c.vence.replace(tzinfo=timezone.utc) if c and c.vence and c.vence.tzinfo is None else (c.vence if c else None)
    if (not c or not c.activo or (vence and vence < hoy) or (c.usos_max is not None and c.usos >= c.usos_max)
            or (c.minimo_compra is not None and subtotal < c.minimo_compra)):
        return Decimal("0.00"), None, "El cupón no es válido o ya no está disponible."
    d = subtotal * c.valor / 100 if c.tipo == "porcentaje" else c.valor
    return redondear(min(d, subtotal)), c.codigo, None


def cotizar(db: Session, items: list[ItemCarrito], zona: str | None = None, provincia: str | None = None,
            cupon: str | None = None, estricto: bool = False) -> Cotizacion:
    """estricto=True (al crear el pedido) convierte cualquier problema de stock en error."""
    agrupado: dict[str, int] = {}
    for it in items:
        agrupado[it.sku] = agrupado.get(it.sku, 0) + it.cantidad
    variantes = variantes_por_sku(db, list(agrupado))
    lineas, avisos, subtotal = [], [], Decimal("0.00")
    for sku, cant in agrupado.items():
        v = variantes.get(sku)
        if v is None or v.producto.estado != "activo" or v.precio_efectivo is None:
            msg = f"El producto {sku} ya no está disponible."
            if estricto:
                raise ErrorCarrito(msg)
            avisos.append(msg)
            continue
        if v.stock < cant:
            msg = (f"Solo quedan {v.stock} unidades de {v.producto.nombre} talla {v.talla}."
                   if v.stock > 0 else f"{v.producto.nombre} talla {v.talla} está agotado.")
            if estricto:
                raise ErrorCarrito(msg)
            avisos.append(msg)
        precio = redondear(v.precio_efectivo)
        total = redondear(precio * cant)
        subtotal += total
        lineas.append(LineaCotizada(sku=sku, nombre=v.producto.nombre, slug=v.producto.slug, talla=v.talla,
                                    color=v.color, precio_unitario=precio, cantidad=cant, total=total,
                                    stock_disponible=v.stock))
    if estricto and not lineas:
        raise ErrorCarrito("El carrito está vacío.")
    descuento, _, aviso_cupon = aplicar_cupon(db, cupon, subtotal)
    if aviso_cupon:
        if estricto:
            raise ErrorCarrito(aviso_cupon)
        avisos.append(aviso_cupon)
    zid = zona_final(zona, provincia)
    envio = costo_envio(zid, subtotal - descuento)
    total = subtotal - descuento + (envio or Decimal("0"))
    tasa = neg.tasa_iva()
    iva = redondear(total - total / (1 + tasa))   # precios con IVA incluido: se desglosa
    return Cotizacion(lineas=lineas, subtotal=redondear(subtotal), descuento=descuento, envio=envio,
                      zona_envio=zid, total=redondear(total), iva_incluido=iva, avisos=avisos)
