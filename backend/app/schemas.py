"""Esquemas de entrada/salida. Toda entrada del navegador se valida aquí; nunca se acepta un precio del cliente."""
from __future__ import annotations

import re
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

SKU_RE = r"^[A-Z0-9][A-Z0-9\-]{1,39}$"


class _Base(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ItemCarrito(_Base):
    sku: str = Field(pattern=SKU_RE)
    cantidad: int = Field(ge=1, le=10)


class CarritoEntrada(_Base):
    items: list[ItemCarrito] = Field(min_length=1, max_length=30)
    zona_envio: Literal["retiro", "riobamba", "nacional"] | None = None
    provincia: str | None = Field(None, max_length=40)
    cupon: str | None = Field(None, max_length=30, pattern=r"^[A-Za-z0-9\-]+$")


class CarritoGuardar(_Base):
    items: list[ItemCarrito] = Field(max_length=30)


class LineaCotizada(BaseModel):
    sku: str
    nombre: str
    slug: str
    talla: str | None
    color: str | None
    precio_unitario: Decimal
    cantidad: int
    total: Decimal
    stock_disponible: int


class Cotizacion(BaseModel):
    lineas: list[LineaCotizada]
    subtotal: Decimal
    descuento: Decimal
    envio: Decimal | None
    zona_envio: str | None
    total: Decimal
    iva_incluido: Decimal
    moneda: str = "USD"
    avisos: list[str] = []


TEL_RE = re.compile(r"^(\+?593|0)9\d{8}$")


class DatosCliente(_Base):
    nombre: str = Field(min_length=3, max_length=120)
    correo: EmailStr
    telefono: str = Field(min_length=9, max_length=15)
    identificacion: str | None = Field(None, pattern=r"^\d{10}(\d{3})?$")
    acepta_terminos: bool
    acepta_marketing: bool = False

    @field_validator("telefono")
    @classmethod
    def _tel(cls, v: str) -> str:
        v = re.sub(r"[\s\-()]", "", v)
        if not TEL_RE.match(v):
            raise ValueError("Escribe un celular de Ecuador, por ejemplo 0991234567")
        return v

    @field_validator("acepta_terminos")
    @classmethod
    def _terminos(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Debes aceptar los términos y la política de privacidad")
        return v


class DatosEnvio(_Base):
    zona: Literal["retiro", "riobamba", "nacional"]
    provincia: str | None = Field(None, max_length=40)
    ciudad: str | None = Field(None, max_length=80)
    direccion: str | None = Field(None, max_length=250)
    referencia: str | None = Field(None, max_length=250)


class PedidoEntrada(_Base):
    items: list[ItemCarrito] = Field(min_length=1, max_length=30)
    cliente: DatosCliente
    envio: DatosEnvio
    metodo_pago: Literal["tarjeta", "transferencia", "efectivo_local"]
    cupon: str | None = Field(None, max_length=30, pattern=r"^[A-Za-z0-9\-]+$")
    # Identificador anónimo de GA4 (solo con consentimiento de analítica). Formato «números.números».
    ga_client_id: str | None = Field(None, max_length=41, pattern=r"^\d{1,20}\.\d{1,20}$")


class PedidoCreado(BaseModel):
    codigo: str
    estado: str
    total: Decimal
    url_pago: str | None
    instrucciones: str | None


class SeguimientoItem(BaseModel):
    nombre: str
    talla: str | None
    color: str | None
    cantidad: int
    precio_unitario: Decimal


class Seguimiento(BaseModel):
    codigo: str
    estado: str
    estado_texto: str
    creado: str
    total: Decimal
    envio: Decimal
    metodo_pago: str
    zona_envio: str
    courier: str | None
    guia: str | None
    items: list[SeguimientoItem]


class ContactoEntrada(_Base):
    nombre: str = Field(min_length=2, max_length=120)
    correo: EmailStr
    mensaje: str = Field(min_length=10, max_length=2000)
    acepta_privacidad: bool
    sitio_web: str | None = Field(None, max_length=0)   # trampa anti-bots: debe venir vacío

    @field_validator("acepta_privacidad")
    @classmethod
    def _priv(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Debes aceptar la política de privacidad")
        return v
