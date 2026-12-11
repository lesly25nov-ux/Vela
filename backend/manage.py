"""Herramienta de administración por línea de comandos (ver docs/guia-administracion.md).

  python manage.py sincronizar [--con-stock]        carga content/catalogo.json en la base de datos
  python manage.py stock SKU CANTIDAD               fija el stock de una variante
  python manage.py pedidos [--estado pagado]        lista pedidos recientes
  python manage.py confirmar-pago CODIGO            transferencia o efectivo verificados (descuenta stock)
  python manage.py enviado CODIGO GUIA              marca enviado y avisa a la clienta por correo
  python manage.py listo-retiro CODIGO              listo para retirar en el local
  python manage.py entregado CODIGO
  python manage.py cancelar CODIGO
  python manage.py cupon CODIGO porcentaje|monto VALOR [--usos N] [--minimo M]
"""
import argparse
import sys
from decimal import Decimal

from sqlalchemy import select

from app.config import get_settings
from app.db import SessionLocal, crear_tablas
from app.models import Cupon, EstadoPedido, Pedido, Variante
from app.repositories.productos import sincronizar_catalogo
from app.services import analitica, correo
from app.services.pedidos import _SinStock, confirmar_pago


def _pedido(db, codigo) -> Pedido:
    p = db.scalar(select(Pedido).where(Pedido.codigo == codigo.upper()))
    if not p:
        sys.exit(f"No existe el pedido {codigo}")
    return p


def main() -> None:
    ap = argparse.ArgumentParser(description="Administración de VELA")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("sincronizar"); s.add_argument("--con-stock", action="store_true")
    s = sub.add_parser("stock"); s.add_argument("sku"); s.add_argument("cantidad", type=int)
    s = sub.add_parser("pedidos"); s.add_argument("--estado")
    for n in ("confirmar-pago", "listo-retiro", "entregado", "cancelar"):
        sub.add_parser(n).add_argument("codigo")
    s = sub.add_parser("enviado"); s.add_argument("codigo"); s.add_argument("guia")
    s = sub.add_parser("cupon"); s.add_argument("codigo"); s.add_argument("tipo", choices=["porcentaje", "monto"])
    s.add_argument("valor", type=Decimal); s.add_argument("--usos", type=int); s.add_argument("--minimo", type=Decimal)
    a = ap.parse_args()

    crear_tablas()
    with SessionLocal() as db:
        if a.cmd == "sincronizar":
            r = sincronizar_catalogo(db, get_settings().content_dir / "catalogo.json", a.con_stock)
            print(f"Catálogo sincronizado: {r['productos']} productos, {r['variantes']} variantes")
        elif a.cmd == "stock":
            v = db.scalar(select(Variante).where(Variante.sku == a.sku)) or sys.exit("SKU no encontrado")
            v.stock = max(0, a.cantidad); db.commit(); print(f"{a.sku}: stock {v.stock}")
        elif a.cmd == "pedidos":
            q = select(Pedido).order_by(Pedido.creado.desc()).limit(50)
            if a.estado:
                q = q.where(Pedido.estado == EstadoPedido(a.estado))
            for p in db.scalars(q):
                print(f"{p.codigo}  {p.creado:%Y-%m-%d %H:%M}  {p.estado.value:15} {p.metodo_pago:15} ${p.total}")
        elif a.cmd == "confirmar-pago":
            p = _pedido(db, a.codigo)
            antes = p.estado
            try:
                confirmar_pago(db, p)
            except _SinStock:
                p.estado = EstadoPedido.revision_stock
            db.commit(); correo.confirmacion_pedido(p); print(f"{p.codigo}: {p.estado.value}")
            if antes != p.estado:   # solo la primera confirmación: no se duplica la compra en GA4
                print(f"GA4 purchase: {analitica.registrar_compra(p)}")
        elif a.cmd == "enviado":
            p = _pedido(db, a.codigo); p.estado = EstadoPedido.enviado; p.envio_datos.guia = a.guia
            db.commit(); correo.pedido_enviado(p); print(f"{p.codigo}: enviado, guía {a.guia}")
        elif a.cmd in ("listo-retiro", "entregado", "cancelar"):
            p = _pedido(db, a.codigo)
            p.estado = {"listo-retiro": EstadoPedido.listo_retiro, "entregado": EstadoPedido.entregado,
                        "cancelar": EstadoPedido.cancelado}[a.cmd]
            db.commit(); print(f"{p.codigo}: {p.estado.value}")
        elif a.cmd == "cupon":
            db.add(Cupon(codigo=a.codigo.upper(), tipo=a.tipo, valor=a.valor, usos_max=a.usos, minimo_compra=a.minimo))
            db.commit(); print(f"Cupón {a.codigo.upper()} creado")


if __name__ == "__main__":
    main()
