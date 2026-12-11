import json
from decimal import Decimal

from sqlalchemy import select

from app.models import EstadoPedido, Pedido, Variante
from app.services.pagos.sandbox import PasarelaSandbox, firmar

from .conftest import datos_pedido


def stock(db, sku):
    db.expire_all()
    return db.scalar(select(Variante.stock).where(Variante.sku == sku))


# ---------- Catálogo ----------
def test_solo_se_publican_productos_activos_y_completos(cliente):
    r = cliente.get("/api/v1/productos")
    codigos = {p["codigo"] for p in r.json()}
    assert r.status_code == 200
    assert len(codigos) == 19
    assert "P20" not in codigos          # borrador (simulado en conftest)


def test_producto_en_borrador_no_tiene_ficha(cliente):
    assert cliente.get("/api/v1/productos/enterizo-lezly/stock").status_code == 404


# ---------- Cotización en servidor ----------
def test_cotizacion_usa_precio_del_servidor_y_desglosa_iva(cliente):
    r = cliente.post("/api/v1/carrito/cotizar",
                     json={"items": [{"sku": "P01-M-BEI", "cantidad": 2}], "zona_envio": "nacional", "provincia": "Pichincha"})
    c = r.json()
    assert r.status_code == 200
    assert Decimal(c["subtotal"]) == Decimal("50.00")      # P01 a $25 (precio fijado en conftest) x 2
    assert Decimal(c["envio"]) == Decimal("8.00")
    assert Decimal(c["total"]) == Decimal("58.00")
    assert Decimal(c["iva_incluido"]) == Decimal("7.57")   # 58 - 58/1.15


def test_no_acepta_precios_enviados_por_el_navegador(cliente):
    r = cliente.post("/api/v1/carrito/cotizar", json={"items": [{"sku": "P01-M-BEI", "cantidad": 1, "precio": 0.01}]})
    assert r.status_code == 422


def test_envio_en_chimborazo_y_retiro(cliente):
    base = {"items": [{"sku": "P02-S-FRO", "cantidad": 1}]}
    r1 = cliente.post("/api/v1/carrito/cotizar", json={**base, "zona_envio": "nacional", "provincia": "Chimborazo"}).json()
    r2 = cliente.post("/api/v1/carrito/cotizar", json={**base, "zona_envio": "retiro"}).json()
    assert (Decimal(r1["envio"]), r1["zona_envio"]) == (Decimal("5.00"), "riobamba")
    assert Decimal(r2["envio"]) == Decimal("0.00")


def test_aviso_si_no_hay_stock(cliente):
    c = cliente.post("/api/v1/carrito/cotizar", json={"items": [{"sku": "P01-M-BEI", "cantidad": 9}]}).json()
    assert any("Solo quedan 4" in a for a in c["avisos"])


# ---------- Pedidos y pagos ----------
def test_pedido_rechaza_stock_insuficiente(cliente):
    r = cliente.post("/api/v1/pedidos", json=datos_pedido(items=[{"sku": "P01-M-BEI", "cantidad": 5}]))
    assert r.status_code == 422


def test_pedido_valida_telefono_y_terminos(cliente):
    d = datos_pedido()
    d["cliente"] = {**d["cliente"], "telefono": "123", "acepta_terminos": False}
    r = cliente.post("/api/v1/pedidos", json=d)
    campos = {e["campo"] for e in r.json()["errores"]}
    assert r.status_code == 422 and {"cliente.telefono", "cliente.acepta_terminos"} <= campos


def test_flujo_completo_tarjeta_descuenta_stock_solo_al_pagar(cliente, db, correos):
    r = cliente.post("/api/v1/pedidos", json=datos_pedido())
    assert r.status_code == 201
    pedido = r.json()
    assert pedido["url_pago"].startswith("http://api.test/api/v1/pagos/sandbox/")
    assert stock(db, "P01-M-BEI") == 4                         # aún no se descuenta

    ref = pedido["url_pago"].rsplit("/", 1)[1]
    assert "Simular pago aprobado" in cliente.get(f"/api/v1/pagos/sandbox/{ref}").text
    r = cliente.post(f"/api/v1/pagos/sandbox/{ref}/simular", data={"resultado": "aprobado"}, follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"].endswith(pedido["codigo"])
    assert stock(db, "P01-M-BEI") == 2                         # descontado tras el webhook firmado
    assert db.scalar(select(Pedido.estado).where(Pedido.codigo == pedido["codigo"])) == EstadoPedido.pagado
    assert any(pedido["codigo"] in f.name for f in correos.iterdir())   # correo de confirmación

    seg = cliente.get("/api/v1/seguimiento", params={"codigo": pedido["codigo"], "correo": "VALERIA@example.com"})
    assert seg.status_code == 200 and seg.json()["estado"] == "pagado"


def test_pago_rechazado_no_descuenta_stock(cliente, db):
    p = cliente.post("/api/v1/pedidos", json=datos_pedido()).json()
    ref = p["url_pago"].rsplit("/", 1)[1]
    cliente.post(f"/api/v1/pagos/sandbox/{ref}/simular", data={"resultado": "rechazado"}, follow_redirects=False)
    assert stock(db, "P01-M-BEI") == 4
    assert db.scalar(select(Pedido.estado).where(Pedido.codigo == p["codigo"])) == EstadoPedido.pago_rechazado


def _webhook(cliente, ref, monto, secreto=None, ts=None, evento="evt_1"):
    import time
    cuerpo = json.dumps({"id": evento, "referencia": ref, "estado": "aprobado", "monto": monto, "moneda": "USD"}).encode()
    ts = ts or str(int(time.time()))
    firma = firmar(cuerpo, ts, secreto or "secreto-de-prueba")
    return cliente.post("/api/v1/webhooks/pagos/sandbox", content=cuerpo,
                        headers={"x-firma": firma, "x-marca-tiempo": ts, "content-type": "application/json"})


def test_webhook_con_firma_falsa_es_rechazado(cliente, db):
    p = cliente.post("/api/v1/pedidos", json=datos_pedido()).json()
    ref = p["url_pago"].rsplit("/", 1)[1]
    assert _webhook(cliente, ref, p["total"], secreto="otro-secreto").status_code == 400
    assert _webhook(cliente, ref, p["total"], ts="1000").status_code == 400       # marca de tiempo vencida
    assert stock(db, "P01-M-BEI") == 4


def test_webhook_es_idempotente_y_valida_monto(cliente, db):
    p = cliente.post("/api/v1/pedidos", json=datos_pedido()).json()
    ref = p["url_pago"].rsplit("/", 1)[1]
    assert _webhook(cliente, ref, "1.00", evento="evt_a").json()["resultado"] == "monto_invalido"
    assert stock(db, "P01-M-BEI") == 4
    assert _webhook(cliente, ref, p["total"], evento="evt_b").json()["resultado"] == "pagado"
    assert _webhook(cliente, ref, p["total"], evento="evt_b").json()["resultado"] == "duplicado"
    assert stock(db, "P01-M-BEI") == 2


def test_pago_sin_stock_pasa_a_revision_sin_stock_negativo(cliente, db):
    p1 = cliente.post("/api/v1/pedidos", json=datos_pedido(items=[{"sku": "P01-M-BEI", "cantidad": 3}])).json()
    p2 = cliente.post("/api/v1/pedidos", json=datos_pedido(items=[{"sku": "P02-M-FRO", "cantidad": 1},
                                                                  {"sku": "P01-M-BEI", "cantidad": 3}])).json()
    for p in (p1, p2):
        ref = p["url_pago"].rsplit("/", 1)[1]
        cliente.post(f"/api/v1/pagos/sandbox/{ref}/simular", data={"resultado": "aprobado"}, follow_redirects=False)
    assert stock(db, "P01-M-BEI") == 1
    assert stock(db, "P02-M-FRO") == 4      # compensado: no se descuenta parcialmente
    assert db.scalar(select(Pedido.estado).where(Pedido.codigo == p2["codigo"])) == EstadoPedido.revision_stock


def test_efectivo_solo_con_retiro_y_transferencia_sin_descuento(cliente, db):
    r = cliente.post("/api/v1/pedidos", json=datos_pedido(metodo_pago="efectivo_local"))
    assert r.status_code == 422
    r = cliente.post("/api/v1/pedidos", json=datos_pedido(metodo_pago="transferencia"))
    assert r.status_code == 201 and r.json()["url_pago"] is None and "[PENDIENTE]" in r.json()["instrucciones"]
    assert stock(db, "P01-M-BEI") == 4


def test_seguimiento_no_revela_pedidos_con_otro_correo(cliente):
    p = cliente.post("/api/v1/pedidos", json=datos_pedido()).json()
    r = cliente.get("/api/v1/seguimiento", params={"codigo": p["codigo"], "correo": "otra@example.com"})
    assert r.status_code == 404


# ---------- Seguridad ----------
def test_cabeceras_de_seguridad(cliente):
    h = cliente.get("/api/v1/salud").headers
    assert "default-src 'none'" in h["content-security-policy"]
    assert h["x-content-type-options"] == "nosniff" and h["x-frame-options"] == "DENY"


def test_limite_de_tasa_en_contacto(cliente):
    msg = {"nombre": "Ana", "correo": "ana@example.com", "mensaje": "Hola, quiero saber de tallas.", "acepta_privacidad": True}
    codigos = [cliente.post("/api/v1/contacto", json=msg).status_code for _ in range(6)]
    assert codigos[:5] == [202] * 5 and codigos[5] == 429


def test_contacto_trampa_antibots(cliente):
    msg = {"nombre": "Bot", "correo": "b@example.com", "mensaje": "spam spam spam", "acepta_privacidad": True, "sitio_web": "x"}
    assert cliente.post("/api/v1/contacto", json=msg).status_code == 422


def test_logs_sin_datos_personales(cliente, caplog):
    with caplog.at_level("INFO"):
        p = cliente.post("/api/v1/pedidos", json=datos_pedido()).json()
        ref = p["url_pago"].rsplit("/", 1)[1]
        cliente.post(f"/api/v1/pagos/sandbox/{ref}/simular", data={"resultado": "aprobado"}, follow_redirects=False)
    texto = caplog.text.lower()
    assert "valeria" not in texto and "0991234567" not in texto and "siempre viva" not in texto


def test_cupon_se_aplica_en_servidor(cliente, db):
    from app.models import Cupon
    db.add(Cupon(codigo="NAVIDAD10", tipo="porcentaje", valor=Decimal("10"))); db.commit()
    c = cliente.post("/api/v1/carrito/cotizar", json={"items": [{"sku": "P01-M-BEI", "cantidad": 2}], "cupon": "navidad10"}).json()
    assert Decimal(c["descuento"]) == Decimal("5.00") and Decimal(c["total"]) == Decimal("45.00")
    c = cliente.post("/api/v1/carrito/cotizar", json={"items": [{"sku": "P01-M-BEI", "cantidad": 1}], "cupon": "FALSO"}).json()
    assert Decimal(c["descuento"]) == 0 and c["avisos"]


def test_envio_sin_tarifa_definida_no_se_suma(cliente, monkeypatch):
    """VELA aún no define tarifas (costo null en negocio.json): el envío va «por confirmar» y suma 0."""
    from app.services import precios
    original = precios.neg.zona
    monkeypatch.setattr(precios.neg, "zona", lambda zid: {**original(zid), "costo": None} if original(zid) else None)
    c = cliente.post("/api/v1/carrito/cotizar", json={"items": [{"sku": "P01-M-BEI", "cantidad": 1}],
                                                      "zona_envio": "nacional", "provincia": "Pichincha"}).json()
    assert Decimal(c["envio"]) == Decimal("0.00") and Decimal(c["total"]) == Decimal("25.00")
