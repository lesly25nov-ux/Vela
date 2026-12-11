"""Lee content/negocio.json (fuente única de datos del negocio)."""
import json
from decimal import Decimal
from functools import lru_cache

from .config import get_settings


@lru_cache
def negocio() -> dict:
    return json.loads((get_settings().content_dir / "negocio.json").read_text(encoding="utf-8"))


def zona(zona_id: str) -> dict | None:
    return next((z for z in negocio()["envios"]["zonas"] if z["id"] == zona_id), None)


def zona_para_provincia(provincia: str | None) -> str:
    """Asigna la zona de envío según la provincia ('*' = resto del país)."""
    for z in negocio()["envios"]["zonas"]:
        if provincia and provincia in z["provincias"]:
            return z["id"]
    return next(z["id"] for z in negocio()["envios"]["zonas"] if "*" in z["provincias"])


def tasa_iva() -> Decimal:
    return Decimal(str(negocio()["iva"]["tasa"]))
