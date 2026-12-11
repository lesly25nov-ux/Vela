import os
import tempfile
from pathlib import Path

_tmp = tempfile.mkdtemp()

# Contenido de prueba: copia del catálogo y del negocio reales de VELA con valores fijos, para que las
# pruebas no dependan de datos que la marca aún no confirma (tarifas de envío, stock real).
import json  # noqa: E402

_raiz = Path(__file__).resolve().parents[2] / "content"
_contenido = Path(_tmp) / "content"
_contenido.mkdir()
_cat = json.loads((_raiz / "catalogo.json").read_text(encoding="utf-8"))
for _p in _cat["productos"]:
    for _v in _p["variantes"]:
        _v["stock"] = 4
    if _p["id"] == "P01":
        _p["precio"] = 25.0
    if _p["id"] == "P20":
        _p["estado"] = "borrador"          # simula una prenda sin publicar
_neg = json.loads((_raiz / "negocio.json").read_text(encoding="utf-8"))
_costos = {"retiro": 0, "riobamba": 5, "nacional": 8}
for _z in _neg["envios"]["zonas"]:
    _z["costo"] = _costos[_z["id"]]
(_contenido / "catalogo.json").write_text(json.dumps(_cat, ensure_ascii=False), encoding="utf-8")
(_contenido / "negocio.json").write_text(json.dumps(_neg, ensure_ascii=False), encoding="utf-8")
os.environ["CONTENT_DIR"] = str(_contenido)
# TEST_DATABASE_URL permite correr las mismas pruebas contra PostgreSQL
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", f"sqlite:///{_tmp}/test.db")
os.environ["PAYMENT_WEBHOOK_SECRET"] = "secreto-de-prueba"
os.environ["FRONTEND_URL"] = "http://front.test"
os.environ["API_URL"] = "http://api.test"
os.chdir(_tmp)   # los correos de prueba se guardan en un directorio temporal

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.repositories.productos import sincronizar_catalogo  # noqa: E402
from app.seguridad import limitador  # noqa: E402


@pytest.fixture(autouse=True)
def base_limpia():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        sincronizar_catalogo(db, get_settings().content_dir / "catalogo.json")
    limitador.reset()
    yield


@pytest.fixture
def cliente():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def db():
    with SessionLocal() as s:
        yield s


@pytest.fixture
def correos() -> Path:
    return Path("var/correos")


def datos_pedido(**cambios):
    base = {
        "items": [{"sku": "P01-M-BEI", "cantidad": 2}],
        "cliente": {"nombre": "Valeria Prueba", "correo": "valeria@example.com", "telefono": "0991234567",
                    "acepta_terminos": True},
        "envio": {"zona": "nacional", "provincia": "Pichincha", "ciudad": "Quito", "direccion": "Av. Siempre Viva 123"},
        "metodo_pago": "tarjeta",
    }
    base.update(cambios)
    return base
