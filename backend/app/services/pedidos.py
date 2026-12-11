"""Creación de pedidos, confirmación de pago (solo por webhook verificado o por la tienda para
transferencia/efectivo) y descuento de stock atómico."""
import logging
import secrets
from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import negocio as neg
from ..models import Cliente, Cupon, Envio, EstadoPedido, ItemPedido, Pago, Pedido, Variante
from ..schemas import PedidoEntrada
from . import correo
from .pagos.base import EventoPago
from .pagos.sandbox import obtener_pasarela
from .precios import ErrorCarrito, cotizar

log = logging.getLogger("vela.pedidos")
ALFABETO = "23456789ABCDEFGHJKMNPQRSTVWXYZ"   # sin 0/O/1/I/L para evitar confusiones

TEXTO_ESTADO = {
    EstadoPedido.pendiente_pago: "Esperando confirmación del pago",
    EstadoPedido.pagado: "Pago confirmado: estamos preparando tu pedido",
    EstadoPedido.pago_rechazado: "El pago fue rechazado",
    EstadoPedido.revision_stock: "Pago confirmado: estamos verificando disponibilidad y te contactaremos",
    EstadoPedido.enviado: "En camino",
    EstadoPedido.listo_retiro: "Listo para retirar en el local",
    EstadoPedido.entregado: "Entregado",
    EstadoPedido.cancelado: "Cancelado",
}


def nuevo_codigo(db: Session) -> str:
    while True:
        c = "VEL-" + "".join(secrets.choice(ALFABETO) for _ in range(8))
        if not db.scalar(select(Pedido.id).where(Pedido.codigo == c)):
            return c


def instrucciones_pago(metodo: str, codigo: str) -> str | None:
    if metodo == "transferencia":
        return (f"Transfiere el total indicando el código {codigo} y envía el comprobante por WhatsApp. "
                "Datos bancarios: [PENDIENTE]. Tu pedido se confirma cuando verifiquemos la transferencia.")
    if metodo == "efectivo_local":
        return (f"Paga en efectivo al retirar en nuestro local de Riobamba indicando el código {codigo}. "
                "Reservamos las prendas por 48 horas [PENDIENTE: confirmar plazo].")
    return None


def crear_pedido(db: Session, entrada: PedidoEntrada) -> tuple[Pedido, str | None, str | None]:
    if entrada.metodo_pago == "efectivo_local" and entrada.envio.zona != "retiro":
        raise ErrorCarrito("El pago en efectivo solo está disponible para retiro en el local.")
    if entrada.envio.zona != "retiro":
        e = entrada.envio
        if not (e.provincia and e.ciudad and e.direccion):
            raise ErrorCarrito("Completa provincia, ciudad y dirección para el envío.")
        if e.provincia not in neg.negocio()["provincias_ecuador"]:
            raise ErrorCarrito("Provincia no válida.")
    cot = cotizar(db, entrada.items, entrada.envio.zona, entrada.envio.provincia, entrada.cupon, estricto=True)

    c = entrada.cliente
    cliente = Cliente(nombre=c.nombre, correo=str(c.correo).lower(), telefono=c.telefono,
                      identificacion=c.identificacion, acepta_terminos=datetime.now(timezone.utc),
                      acepta_marketing=c.acepta_marketing)
    pedido = Pedido(codigo=nuevo_codigo(db), cliente=cliente, metodo_pago=entrada.metodo_pago,
                    subtotal=cot.subtotal, descuento=cot.descuento, envio=cot.envio, total=cot.total,
                    iva_incluido=cot.iva_incluido, ga_client_id=entrada.ga_client_id, cupon_codigo=entrada.cupon.upper() if entrada.cupon and cot.descuento else None)
    pedido.items = [ItemPedido(sku=l.sku, nombre=l.nombre, talla=l.talla, color=l.color,
                               precio_unitario=l.precio_unitario, cantidad=l.cantidad) for l in cot.lineas]
    e = entrada.envio
    pedido.envio_datos = Envio(zona=cot.zona_envio, destinatario=c.nombre, telefono=c.telefono,
                               provincia=e.provincia if e.zona != "retiro" else None,
                               ciudad=e.ciudad if e.zona != "retiro" else None,
                               direccion=e.direccion if e.zona != "retiro" else None,
                               referencia=e.referencia if e.zona != "retiro" else None,
                               costo=cot.envio, courier=None if e.zona == "retiro" else neg.negocio()["envios"]["courier"])
    db.add(pedido)
    db.flush()

    url_pago = None
    instrucciones = instrucciones_pago(entrada.metodo_pago, pedido.codigo)
    if entrada.metodo_pago == "tarjeta":
        pasarela = obtener_pasarela()
        chk = pasarela.crear_checkout(pedido.codigo, pedido.total, f"Pedido {pedido.codigo} VELA")
        pedido.pagos.append(Pago(proveedor=pasarela.nombre, referencia=chk.referencia, monto=pedido.total))
        url_pago = chk.url
    db.commit()
    log.info("pedido creado %s (%s)", pedido.codigo, entrada.metodo_pago)
    if instrucciones:
        correo.pedido_recibido_sin_pago(pedido, instrucciones)
    return pedido, url_pago, instrucciones


def _descontar_stock(db: Session, pedido: Pedido) -> bool:
    """Descuenta stock de todos los ítems o de ninguno. Usa UPDATE condicional (stock >= cantidad)
    para que dos pagos simultáneos no vendan la misma prenda dos veces; si un ítem falla,
    devuelve lo ya descontado (compensación) en la misma transacción."""
    hechos = []
    for it in pedido.items:
        r = db.execute(update(Variante).where(Variante.sku == it.sku, Variante.stock >= it.cantidad)
                       .values(stock=Variante.stock - it.cantidad))
        if r.rowcount != 1:
            for sku, cant in hechos:
                db.execute(update(Variante).where(Variante.sku == sku).values(stock=Variante.stock + cant))
            return False
        hechos.append((it.sku, it.cantidad))
    return True


def confirmar_pago(db: Session, pedido: Pedido) -> None:
    """Marca un pedido como pagado y descuenta stock. Se llama tras un webhook verificado o
    cuando la tienda confirma una transferencia o un pago en efectivo."""
    if pedido.estado not in (EstadoPedido.pendiente_pago, EstadoPedido.pago_rechazado):
        return
    if not _descontar_stock(db, pedido):
        raise _SinStock()
    pedido.estado = EstadoPedido.pagado
    if pedido.cupon_codigo:
        db.execute(update(Cupon).where(Cupon.codigo == pedido.cupon_codigo).values(usos=Cupon.usos + 1))


class _SinStock(Exception):
    pass


def procesar_evento_pago(db: Session, proveedor: str, ev: EventoPago) -> str:
    pago = db.scalar(select(Pago).where(Pago.proveedor == proveedor, Pago.referencia == ev.referencia))
    if pago is None:
        return "referencia_desconocida"
    if ev.id_evento in (pago.eventos or []):
        return "duplicado"                       # idempotencia: el mismo webhook puede llegar varias veces
    pago.eventos = [*(pago.eventos or []), ev.id_evento]
    pedido = db.get(Pedido, pago.pedido_id)
    if ev.monto != pago.monto or ev.moneda != "USD":
        log.warning("monto no coincide en pedido %s", pedido.codigo)
        pago.estado = "monto_invalido"
        db.commit()
        return "monto_invalido"
    if ev.estado == "rechazado":
        pago.estado = "rechazado"
        if pedido.estado == EstadoPedido.pendiente_pago:
            pedido.estado = EstadoPedido.pago_rechazado
        db.commit()
        return "rechazado"
    pago.estado = "aprobado"
    try:
        confirmar_pago(db, pedido)
    except _SinStock:
        pedido.estado = EstadoPedido.revision_stock
        log.warning("pedido %s pagado sin stock suficiente", pedido.codigo)
    db.commit()
    if pedido.estado in (EstadoPedido.pagado, EstadoPedido.revision_stock):
        correo.confirmacion_pedido(pedido)
    return pedido.estado.value


def buscar_para_seguimiento(db: Session, codigo: str, correo_cliente: str) -> Pedido | None:
    p = db.scalar(select(Pedido).where(Pedido.codigo == codigo.upper().strip()))
    if p is None or not secrets.compare_digest(p.cliente.correo, correo_cliente.lower().strip()):
        return None
    return p
