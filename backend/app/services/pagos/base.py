"""Interfaz de pasarela de pago.

Reglas:
- La tarjeta se ingresa SOLO en el checkout alojado de la pasarela; nunca pasa por este servidor.
- Un pedido se confirma ÚNICAMENTE con un webhook cuya firma se verificó.
"""
from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol


class FirmaInvalida(Exception):
    pass


@dataclass
class EventoPago:
    id_evento: str
    referencia: str
    estado: str          # aprobado | rechazado
    monto: Decimal
    moneda: str


@dataclass
class CheckoutCreado:
    referencia: str
    url: str


class Pasarela(Protocol):
    nombre: str

    def crear_checkout(self, codigo_pedido: str, monto: Decimal, descripcion: str) -> CheckoutCreado: ...

    def verificar_webhook(self, cabeceras: dict[str, str], cuerpo: bytes) -> EventoPago:
        """Verifica la firma y devuelve el evento. Lanza FirmaInvalida si no es auténtico."""
        ...
