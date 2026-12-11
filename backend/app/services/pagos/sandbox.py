"""Pasarela de PRUEBAS. Imita el flujo de una pasarela real:
1) el servidor crea un checkout y redirige a la clienta a una página alojada (aquí, /api/v1/pagos/sandbox/{ref});
2) la pasarela envía un webhook firmado con HMAC-SHA256 en la cabecera X-Firma;
3) el servidor verifica la firma y solo entonces confirma el pago.
Está bloqueada en producción (ver config.get_settings)."""
import hashlib
import hmac
import json
import secrets
import time
from decimal import Decimal

from ...config import get_settings
from .base import CheckoutCreado, EventoPago, FirmaInvalida

TOLERANCIA_SEG = 300


def firmar(cuerpo: bytes, marca_tiempo: str, secreto: str) -> str:
    return hmac.new(secreto.encode(), marca_tiempo.encode() + b"." + cuerpo, hashlib.sha256).hexdigest()


class PasarelaSandbox:
    nombre = "sandbox"

    def crear_checkout(self, codigo_pedido: str, monto: Decimal, descripcion: str) -> CheckoutCreado:
        ref = "sbx_" + secrets.token_urlsafe(16)
        return CheckoutCreado(referencia=ref, url=f"{get_settings().api_url}/api/v1/pagos/sandbox/{ref}")

    def construir_webhook(self, referencia: str, estado: str, monto: Decimal) -> tuple[dict[str, str], bytes]:
        cuerpo = json.dumps({"id": "evt_" + secrets.token_hex(8), "referencia": referencia, "estado": estado,
                             "monto": str(monto), "moneda": "USD"}).encode()
        ts = str(int(time.time()))
        return {"x-firma": firmar(cuerpo, ts, get_settings().pago_webhook_secreto), "x-marca-tiempo": ts}, cuerpo

    def verificar_webhook(self, cabeceras: dict[str, str], cuerpo: bytes) -> EventoPago:
        firma, ts = cabeceras.get("x-firma", ""), cabeceras.get("x-marca-tiempo", "")
        if not firma or not ts.isdigit() or abs(time.time() - int(ts)) > TOLERANCIA_SEG:
            raise FirmaInvalida("Firma o marca de tiempo ausente o vencida")
        esperado = firmar(cuerpo, ts, get_settings().pago_webhook_secreto)
        if not hmac.compare_digest(esperado, firma):
            raise FirmaInvalida("Firma inválida")
        d = json.loads(cuerpo)
        if d.get("estado") not in ("aprobado", "rechazado"):
            raise FirmaInvalida("Estado desconocido")
        return EventoPago(id_evento=d["id"], referencia=d["referencia"], estado=d["estado"],
                          monto=Decimal(d["monto"]), moneda=d.get("moneda", "USD"))


def obtener_pasarela(nombre: str | None = None):
    nombre = nombre or get_settings().pago_proveedor
    if nombre == "sandbox":
        return PasarelaSandbox()
    raise RuntimeError(f"Pasarela '{nombre}' no implementada. Ver docs/arquitectura.md, sección Pagos.")
