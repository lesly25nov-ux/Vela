"""Correo transaccional. 'archivo' (desarrollo) guarda cada mensaje como .eml en var/correos;
'smtp' lo envía con el proveedor configurado. Los logs nunca incluyen la dirección de correo."""
import logging
import smtplib
import ssl
from datetime import datetime
from email.message import EmailMessage
from pathlib import Path

from ..config import get_settings

log = logging.getLogger("vela.correo")
CARPETA = Path("var/correos")


def enviar(destino: str, asunto: str, texto: str, etiqueta: str) -> None:
    s = get_settings()
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = s.correo_remitente, destino, asunto
    msg.set_content(texto)
    try:
        if s.correo_backend == "smtp":
            with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15) as srv:
                srv.starttls(context=ssl.create_default_context())
                if s.smtp_usuario:
                    srv.login(s.smtp_usuario, s.smtp_clave)
                srv.send_message(msg)
        else:
            CARPETA.mkdir(parents=True, exist_ok=True)
            (CARPETA / f"{datetime.now():%Y%m%d-%H%M%S-%f}-{etiqueta}.eml").write_bytes(bytes(msg))
        log.info("correo enviado: %s", etiqueta)
    except Exception:  # un correo fallido no debe romper el pago
        log.exception("fallo al enviar correo: %s", etiqueta)


def _lineas(pedido) -> str:
    return "\n".join(f"- {i.nombre} (talla {i.talla}) x{i.cantidad}: ${i.precio_unitario * i.cantidad:.2f}"
                     for i in pedido.items)


def confirmacion_pedido(pedido) -> None:
    s = get_settings()
    texto = (
        f"Hola {pedido.cliente.nombre.split()[0]},\n\n"
        f"Recibimos el pago de tu pedido {pedido.codigo}. ¡Gracias por comprar en VELA!\n\n"
        f"{_lineas(pedido)}\n\nEnvío: ${pedido.envio:.2f}\nTotal (IVA incluido): ${pedido.total:.2f}\n\n"
        f"Sigue tu pedido aquí: {s.frontend_url}/seguimiento?codigo={pedido.codigo}\n\n"
        "VELA · Riobamba, Ecuador"
    )
    enviar(pedido.cliente.correo, f"VELA: pedido {pedido.codigo} confirmado", texto, f"confirmacion-{pedido.codigo}")
    if s.correo_tienda:
        enviar(s.correo_tienda, f"Nuevo pedido pagado {pedido.codigo}",
               f"Pedido {pedido.codigo} pagado. Total ${pedido.total:.2f}. Estado: {pedido.estado.value}.\n\n{_lineas(pedido)}",
               f"tienda-{pedido.codigo}")


def pedido_recibido_sin_pago(pedido, instrucciones: str) -> None:
    texto = (f"Hola {pedido.cliente.nombre.split()[0]},\n\nRegistramos tu pedido {pedido.codigo}.\n\n{_lineas(pedido)}\n\n"
             f"Total (IVA incluido): ${pedido.total:.2f}\n\n{instrucciones}\n\nVELA")
    enviar(pedido.cliente.correo, f"VELA: pedido {pedido.codigo} registrado", texto, f"registro-{pedido.codigo}")


def pedido_enviado(pedido) -> None:
    e = pedido.envio_datos
    texto = (f"Hola {pedido.cliente.nombre.split()[0]},\n\nTu pedido {pedido.codigo} ya está en camino con "
             f"{e.courier or 'el courier'}. Número de guía: {e.guia or 'pendiente'}.\n\n"
             f"Seguimiento: {get_settings().frontend_url}/seguimiento?codigo={pedido.codigo}\n\nVELA")
    enviar(pedido.cliente.correo, f"VELA: tu pedido {pedido.codigo} va en camino", texto, f"enviado-{pedido.codigo}")
