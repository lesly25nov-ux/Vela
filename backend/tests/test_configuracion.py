"""Configuración para publicar: modo pruebas, PostgreSQL de Railway e IP real para los límites."""
import pytest
from starlette.requests import Request

from app.config import Settings, get_settings
from app.seguridad import ip_cliente


def _crear(monkeypatch, **env):
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    get_settings.cache_clear()
    try:
        return get_settings()
    finally:
        get_settings.cache_clear()


def test_pruebas_exige_secreto_y_postgres(monkeypatch):
    monkeypatch.delenv("PAYMENT_WEBHOOK_SECRET", raising=False)
    with pytest.raises(RuntimeError, match="PAYMENT_WEBHOOK_SECRET.*DATABASE_URL"):
        _crear(monkeypatch, APP_ENV="pruebas", DATABASE_URL="sqlite:///x.db", PAYMENT_WEBHOOK_SECRET="")


def test_pruebas_permite_sandbox_pero_produccion_no(monkeypatch):
    base = dict(DATABASE_URL="postgresql://u:p@h:5432/db", PAYMENT_WEBHOOK_SECRET="s", PAYMENT_PROVIDER="sandbox")
    assert _crear(monkeypatch, APP_ENV="pruebas", **base).publicada
    with pytest.raises(RuntimeError, match="sandbox"):
        _crear(monkeypatch, APP_ENV="produccion", **base)
    with pytest.raises(RuntimeError, match="APP_ENV"):
        _crear(monkeypatch, APP_ENV="prod", **base)


@pytest.mark.parametrize("url", ["postgresql://u:p@h:5432/db", "postgres://u:p@h:5432/db"])
def test_url_de_railway_usa_psycopg(url):
    assert Settings(DATABASE_URL=url).url_bd == "postgresql+psycopg://u:p@h:5432/db"


def _req(headers):
    return Request({"type": "http", "headers": [(k.encode(), v.encode()) for k, v in headers.items()], "client": ("10.0.0.9", 1)})


def test_ip_no_se_puede_falsificar_sin_proxy(monkeypatch):
    monkeypatch.setenv("CLIENT_IP_HEADER", "")
    get_settings.cache_clear()
    assert ip_cliente(_req({"cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2"})) == "10.0.0.9"
    monkeypatch.setenv("CLIENT_IP_HEADER", "x-forwarded-for")
    get_settings.cache_clear()
    # la clienta puede inventar la primera; la última la pone el proxy de Railway
    assert ip_cliente(_req({"x-forwarded-for": "6.6.6.6, 190.1.2.3"})) == "190.1.2.3"
    get_settings.cache_clear()
