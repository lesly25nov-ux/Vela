"""purchase hacia GA4 desde el servidor (transferencia y efectivo), sin datos personales."""
import json

from sqlalchemy import select

from app.config import Settings
from app.models import EstadoPedido, Pedido
from app.services import analitica
from app.services.pedidos import confirmar_pago

from .conftest import datos_pedido

GA = "1234567890.1700000000"
PERSONALES = ("Valeria", "valeria@example.com", "0991234567", "Siempre Viva", "Quito")


def _pedido(cliente, db, **extra) -> Pedido:
    r = cliente.post("/api/v1/pedidos", json=datos_pedido(metodo_pago="transferencia", **extra))
    assert r.status_code == 201, r.text
    return db.scalar(select(Pedido).where(Pedido.codigo == r.json()["codigo"]))


def _prod(**c) -> Settings:
    return Settings(APP_ENV="produccion", GA_MEASUREMENT_ID="G-PRUEBA123", GA_API_SECRET="secreto-ga", **c)


def test_ga_client_id_valida_formato(cliente):
    for malo in ("valeria@example.com", "0991234567", "abc.def", "1.2.3"):
        r = cliente.post("/api/v1/pedidos", json=datos_pedido(metodo_pago="transferencia", ga_client_id=malo))
        assert r.status_code == 422, malo


def test_purchase_al_confirmar_transferencia_sin_datos_personales(cliente, db):
    p = _pedido(cliente, db, ga_client_id=GA)
    assert p.ga_client_id == GA
    assert analitica.registrar_compra(p, _prod()) == "no_aplica"          # aún no está pagado
    confirmar_pago(db, p); db.commit()
    enviados = []
    r = analitica.registrar_compra(p, _prod(), enviar=lambda url, cuerpo: enviados.append((url, cuerpo)) or 204)
    assert r == "enviado"
    url, cuerpo = enviados[0]
    assert url.startswith("https://www.google-analytics.com/mp/collect?measurement_id=G-PRUEBA123&api_secret=")
    ev = cuerpo["events"][0]
    assert cuerpo["client_id"] == GA and ev["name"] == "purchase"
    assert ev["params"]["transaction_id"] == p.codigo and ev["params"]["currency"] == "USD"
    assert ev["params"]["value"] == float(p.total) and ev["params"]["payment_type"] == "transferencia"
    assert ev["params"]["items"][0]["item_id"] == "P01-M-BEI" and ev["params"]["items"][0]["quantity"] == 2
    texto = json.dumps(cuerpo)
    assert not any(x in texto for x in PERSONALES)


def test_sin_consentimiento_no_se_envia(cliente, db):
    p = _pedido(cliente, db)                      # el navegador no mandó ga_client_id
    confirmar_pago(db, p); db.commit()
    assert analitica.registrar_compra(p, _prod(), enviar=lambda *a: 1 / 0) == "sin_consentimiento"


def test_fuera_de_produccion_o_sin_claves_solo_se_registra_en_el_log(cliente, db, caplog):
    p = _pedido(cliente, db, ga_client_id=GA)
    confirmar_pago(db, p); db.commit()
    falla = lambda *a: 1 / 0  # noqa: E731  (si se intentara enviar, la prueba fallaría)
    assert analitica.registrar_compra(p, Settings(APP_ENV="pruebas", GA_MEASUREMENT_ID="G-X", GA_API_SECRET="s"), enviar=falla) == "simulado"
    assert analitica.registrar_compra(p, Settings(APP_ENV="produccion", GA_MEASUREMENT_ID="", GA_API_SECRET=""), enviar=falla) == "simulado"
    assert "GA4 simulado" in caplog.text
    assert not any(x in caplog.text for x in PERSONALES)


def test_tarjeta_no_se_envia_desde_el_servidor(cliente, db):
    r = cliente.post("/api/v1/pedidos", json=datos_pedido(ga_client_id=GA))   # tarjeta: lo envía el navegador
    p = db.scalar(select(Pedido).where(Pedido.codigo == r.json()["codigo"]))
    p.estado = EstadoPedido.pagado
    assert analitica.registrar_compra(p, _prod(), enviar=lambda *a: 1 / 0) == "no_aplica"


def test_error_de_red_no_rompe_la_confirmacion(cliente, db, caplog):
    p = _pedido(cliente, db, ga_client_id=GA)
    confirmar_pago(db, p); db.commit()
    def caida(*a):
        raise OSError("sin red")
    assert analitica.registrar_compra(p, _prod(), enviar=caida) == "error"
    assert "secreto-ga" not in caplog.text            # el secreto nunca aparece en los logs
