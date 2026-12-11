"""Acceso a datos de catálogo y sincronización desde content/catalogo.json."""
import json
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..models import Categoria, Imagen, Producto, Variante


def variantes_por_sku(db: Session, skus: list[str]) -> dict[str, Variante]:
    q = (select(Variante).where(Variante.sku.in_(skus))
         .options(selectinload(Variante.producto).selectinload(Producto.imagenes)))
    return {v.sku: v for v in db.scalars(q)}


def productos_activos(db: Session) -> list[Producto]:
    q = (select(Producto).where(Producto.estado == "activo")
         .options(selectinload(Producto.variantes), selectinload(Producto.categoria)).order_by(Producto.codigo))
    return list(db.scalars(q))


def producto_por_slug(db: Session, slug: str) -> Producto | None:
    q = (select(Producto).where(Producto.slug == slug, Producto.estado == "activo")
         .options(selectinload(Producto.variantes)))
    return db.scalar(q)


def _dec(v) -> Decimal | None:
    return None if v is None else Decimal(str(v))


def sincronizar_catalogo(db: Session, ruta: Path, actualizar_stock: bool = False) -> dict:
    """Crea o actualiza categorías, productos, variantes e imágenes.
    El stock solo se copia del catálogo para variantes nuevas, o si actualizar_stock=True
    (así una nueva importación no borra las ventas ya descontadas)."""
    data = json.loads(ruta.read_text(encoding="utf-8"))
    cats = {}
    for c in data["categorias"]:
        cat = db.scalar(select(Categoria).where(Categoria.slug == c["slug"])) or Categoria(slug=c["slug"])
        cat.nombre, cat.descripcion, cat.orden = c["nombre"], c["descripcion"], c["orden"]
        db.add(cat)
        cats[c["slug"]] = cat
    db.flush()
    n_prod = n_var = 0
    for p in data["productos"]:
        prod = db.scalar(select(Producto).where(Producto.codigo == p["id"])) or Producto(codigo=p["id"])
        prod.slug, prod.nombre = p["slug"], p["nombre"]
        prod.categoria = cats.get(p["categoria"])
        prod.precio, prod.precio_anterior = _dec(p["precio"]), _dec(p["precio_anterior"])
        prod.peso_kg, prod.estado, prod.destacado = _dec(p["peso_kg"]), p["estado"], p["destacado"]
        prod.datos = {k: p[k] for k in ("descripcion_corta", "seo_titulo", "pendientes")}
        db.add(prod)
        db.flush()
        existentes = {v.sku: v for v in prod.variantes}
        for v in p["variantes"]:
            var = existentes.pop(v["sku"], None)
            if var is None:
                var = Variante(sku=v["sku"], producto=prod, stock=v["stock"] or 0)
            elif actualizar_stock:
                var.stock = v["stock"] or 0
            var.talla, var.color, var.precio = v["talla"], v["color"], _dec(v["precio"])
            db.add(var)
            n_var += 1
        for sobrante in existentes.values():      # variantes que ya no están en el catálogo
            sobrante.stock = 0
        prod.imagenes = [Imagen(base=i["base"], alt=i["alt"], orden=i["orden"]) for i in p["imagenes"] if i.get("base")]
        n_prod += 1
    db.commit()
    return {"productos": n_prod, "variantes": n_var}
