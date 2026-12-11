"""Compras por transferencia o efectivo hacia GA4 (Measurement Protocol).

- Con tarjeta, «purchase» lo envía el navegador en la página de confirmación, cuando el webhook firmado ya
  marcó el pedido como pagado. Con transferencia o efectivo el pago se confirma después, con
  `python manage.py confirmar-pago CODIGO`: por eso aquí lo envía el servidor.
- Solo si la clienta aceptó la analítica (el pedido trae su ga_client_id anónimo).
- Nunca viajan datos personales: ni nombre, ni correo, ni celular, ni cédula, ni dirección.
- Fuera de producción, o sin GA_MEASUREMENT_ID / GA_API_SECRET, no se envía nada: solo se registra en el log.
"""
from __future__ import annotations

import json
import logging
import urllib.parse
import urllib.request
from typing import Callable

from ..config import Settings, get_settings
from ..models import EstadoPedido, Pedido

log = logging.getLogger("vela.analitica")
URL_MP = "https://www.google-analytics.com/mp/collect"
ESTADOS_PAGADOS = (EstadoPedido.pagado, EstadoPedido.revision_stock)


def payload_compra(pedido: Pedido) -> dict:
    """Cuerpo del evento purchase. Solo el código del pedido (VEL-…), importes y prendas."""
    return {
        "client_id": pedido.ga_client_id,
        "non_personalized_ads": True,
        "events": [{
            "name": "purchase",
            "params": {
                "transaction_id": pedido.codigo,
                "currency": "USD",
                "value": float(pedido.total),
                "shipping": float(pedido.envio),
                "payment_type": pedido.metodo_pago,
                "items": [{
                    "item_id": i.sku, "item_name": i.nombre,
                    **({"item_variant": " · ".join(x for x in (i.talla, i.color) if x)} if i.talla else {}),
                    "price": float(i.precio_unitario), "quantity": i.cantidad,
                } for i in pedido.items],
            },
        }],
    }


def _enviar(url: str, cuerpo: dict) -> int:
    req = urllib.request.Request(url, data=json.dumps(cuerpo).encode(), headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=5) as r:   # noqa: S310 (URL fija de Google)
        return r.status


def registrar_compra(pedido: Pedido, ajustes: Settings | None = None,
                     enviar: Callable[[str, dict], int] = _enviar) -> str:
    """Devuelve qué pasó: enviado | simulado | sin_consentimiento | no_aplica | error."""
    s = ajustes or get_settings()
    if pedido.metodo_pago == "tarjeta" or pedido.estado not in ESTADOS_PAGADOS:
        return "no_aplica"
    if not pedido.ga_client_id:
        log.info("GA4: purchase de %s no se envía (la clienta no aceptó la analítica)", pedido.codigo)
        return "sin_consentimiento"
    if not (s.es_produccion and s.ga_measurement_id and s.ga_api_secret):
        log.info("GA4 simulado: purchase %s por $%s (%s)", pedido.codigo, pedido.total, pedido.metodo_pago)
        return "simulado"
    url = f"{URL_MP}?{urllib.parse.urlencode({'measurement_id': s.ga_measurement_id, 'api_secret': s.ga_api_secret})}"
    try:
        estado = enviar(url, payload_compra(pedido))
    except Exception as e:  # noqa: BLE001  (la analítica nunca debe romper la confirmación del pago)
        log.warning("GA4: no se pudo enviar purchase de %s (%s)", pedido.codigo, type(e).__name__)
        return "error"
    log.info("GA4: purchase de %s enviado (HTTP %s)", pedido.codigo, estado)
    return "enviado"
