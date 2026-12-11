"""Modelo de datos mínimo: Categoría, Producto, Variante, Imagen, Carrito, Pedido, ItemPedido,
Pago, Envío, Cliente y Cupón. El dinero se guarda como Numeric(10,2) y se opera con Decimal."""
from __future__ import annotations

import enum
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def ahora() -> datetime:
    return datetime.now(timezone.utc)


Dinero = Numeric(10, 2)


class Categoria(Base):
    __tablename__ = "categorias"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True)
    nombre: Mapped[str] = mapped_column(String(80))
    descripcion: Mapped[str | None] = mapped_column(Text)
    orden: Mapped[int] = mapped_column(Integer, default=99)


class Producto(Base):
    __tablename__ = "productos"
    id: Mapped[int] = mapped_column(primary_key=True)
    codigo: Mapped[str] = mapped_column(String(10), unique=True)        # P01...
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    nombre: Mapped[str] = mapped_column(String(70))
    categoria_id: Mapped[int | None] = mapped_column(ForeignKey("categorias.id"))
    precio: Mapped[Decimal | None] = mapped_column(Dinero)               # con IVA incluido
    precio_anterior: Mapped[Decimal | None] = mapped_column(Dinero)
    peso_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 3))
    estado: Mapped[str] = mapped_column(String(10), default="borrador")  # activo | borrador
    destacado: Mapped[bool] = mapped_column(Boolean, default=False)
    datos: Mapped[dict] = mapped_column(JSON, default=dict)              # textos, SEO, imágenes (del catálogo)
    actualizado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora, onupdate=ahora)

    categoria: Mapped[Categoria | None] = relationship()
    variantes: Mapped[list[Variante]] = relationship(back_populates="producto", cascade="all, delete-orphan")
    imagenes: Mapped[list[Imagen]] = relationship(cascade="all, delete-orphan", order_by="Imagen.orden")


class Variante(Base):
    __tablename__ = "variantes"
    id: Mapped[int] = mapped_column(primary_key=True)
    sku: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"))
    talla: Mapped[str | None] = mapped_column(String(10))
    color: Mapped[str | None] = mapped_column(String(40))
    precio: Mapped[Decimal | None] = mapped_column(Dinero)               # None = precio del producto
    stock: Mapped[int] = mapped_column(Integer, default=0)
    producto: Mapped[Producto] = relationship(back_populates="variantes")

    @property
    def precio_efectivo(self) -> Decimal | None:
        return self.precio if self.precio is not None else self.producto.precio


class Imagen(Base):
    __tablename__ = "imagenes"
    id: Mapped[int] = mapped_column(primary_key=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"))
    base: Mapped[str] = mapped_column(String(200))
    alt: Mapped[str] = mapped_column(String(125))
    orden: Mapped[int] = mapped_column(Integer, default=1)


class Carrito(Base):
    """Copia anónima del carrito del navegador (sin datos personales). Sirve para recuperar el carrito
    entre dispositivos con el mismo enlace y, a futuro, medir carritos abandonados."""
    __tablename__ = "carritos"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)          # uuid generado en el navegador
    items: Mapped[list] = mapped_column(JSON, default=list)                  # [{sku, cantidad}]
    actualizado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora, onupdate=ahora)


class Cliente(Base):
    __tablename__ = "clientes"
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(120))
    correo: Mapped[str] = mapped_column(String(254), index=True)
    telefono: Mapped[str] = mapped_column(String(20))
    identificacion: Mapped[str | None] = mapped_column(String(13))          # cédula/RUC para la factura (opcional)
    acepta_terminos: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    acepta_marketing: Mapped[bool] = mapped_column(Boolean, default=False)
    creado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)


class Cupon(Base):
    __tablename__ = "cupones"
    id: Mapped[int] = mapped_column(primary_key=True)
    codigo: Mapped[str] = mapped_column(String(30), unique=True)
    tipo: Mapped[str] = mapped_column(String(10))                           # porcentaje | monto
    valor: Mapped[Decimal] = mapped_column(Dinero)
    activo: Mapped[bool] = mapped_column(Boolean, default=True)
    vence: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    usos_max: Mapped[int | None] = mapped_column(Integer)
    usos: Mapped[int] = mapped_column(Integer, default=0)
    minimo_compra: Mapped[Decimal | None] = mapped_column(Dinero)


class EstadoPedido(str, enum.Enum):
    pendiente_pago = "pendiente_pago"
    pagado = "pagado"
    pago_rechazado = "pago_rechazado"
    revision_stock = "revision_stock"   # pagado pero sin stock suficiente: requiere gestión manual
    enviado = "enviado"
    listo_retiro = "listo_retiro"
    entregado = "entregado"
    cancelado = "cancelado"


class Pedido(Base):
    __tablename__ = "pedidos"
    id: Mapped[int] = mapped_column(primary_key=True)
    codigo: Mapped[str] = mapped_column(String(16), unique=True, index=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("clientes.id"))
    estado: Mapped[EstadoPedido] = mapped_column(Enum(EstadoPedido), default=EstadoPedido.pendiente_pago)
    metodo_pago: Mapped[str] = mapped_column(String(20))                    # tarjeta | transferencia | efectivo_local
    subtotal: Mapped[Decimal] = mapped_column(Dinero)
    descuento: Mapped[Decimal] = mapped_column(Dinero, default=Decimal("0"))
    envio: Mapped[Decimal] = mapped_column(Dinero)
    total: Mapped[Decimal] = mapped_column(Dinero)
    iva_incluido: Mapped[Decimal] = mapped_column(Dinero)
    cupon_codigo: Mapped[str | None] = mapped_column(String(30))
    # Identificador anónimo de Google Analytics (solo si la clienta aceptó la analítica). No es un dato personal
    # de contacto: sirve para atribuir la compra por transferencia o efectivo al confirmarse el pago.
    ga_client_id: Mapped[str | None] = mapped_column(String(41))
    creado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)
    actualizado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora, onupdate=ahora)

    cliente: Mapped[Cliente] = relationship()
    items: Mapped[list[ItemPedido]] = relationship(cascade="all, delete-orphan")
    pagos: Mapped[list[Pago]] = relationship(cascade="all, delete-orphan")
    envio_datos: Mapped[Envio] = relationship(uselist=False, cascade="all, delete-orphan")


class ItemPedido(Base):
    __tablename__ = "items_pedido"
    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"))
    sku: Mapped[str] = mapped_column(String(40))
    nombre: Mapped[str] = mapped_column(String(120))
    talla: Mapped[str | None] = mapped_column(String(10))
    color: Mapped[str | None] = mapped_column(String(40))
    precio_unitario: Mapped[Decimal] = mapped_column(Dinero)
    cantidad: Mapped[int] = mapped_column(Integer)


class Pago(Base):
    __tablename__ = "pagos"
    __table_args__ = (UniqueConstraint("proveedor", "referencia"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"))
    proveedor: Mapped[str] = mapped_column(String(20))
    referencia: Mapped[str] = mapped_column(String(80))
    estado: Mapped[str] = mapped_column(String(20), default="creado")       # creado | aprobado | rechazado
    monto: Mapped[Decimal] = mapped_column(Dinero)
    eventos: Mapped[list] = mapped_column(JSON, default=list)               # ids de eventos de webhook ya procesados
    creado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)
    actualizado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora, onupdate=ahora)


class Envio(Base):
    __tablename__ = "envios"
    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), unique=True)
    zona: Mapped[str] = mapped_column(String(20))
    destinatario: Mapped[str | None] = mapped_column(String(120))
    telefono: Mapped[str | None] = mapped_column(String(20))
    provincia: Mapped[str | None] = mapped_column(String(40))
    ciudad: Mapped[str | None] = mapped_column(String(80))
    direccion: Mapped[str | None] = mapped_column(String(250))
    referencia: Mapped[str | None] = mapped_column(String(250))
    costo: Mapped[Decimal] = mapped_column(Dinero)
    courier: Mapped[str | None] = mapped_column(String(40))
    guia: Mapped[str | None] = mapped_column(String(60))
