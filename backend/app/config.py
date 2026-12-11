"""Configuración leída SOLO de variables de entorno (ver .env.example). Ningún secreto en el código."""
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

RAIZ_PROYECTO = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # desarrollo: tu computadora · pruebas: publicada pero con pagos simulados (sandbox) · produccion: cobros reales
    entorno: str = Field("desarrollo", alias="APP_ENV")
    database_url: str = Field("sqlite:///./var/vela.db", alias="DATABASE_URL")
    frontend_url: str = Field("http://localhost:5173", alias="FRONTEND_URL")
    api_url: str = Field("http://localhost:8000", alias="API_URL")
    content_dir: Path = Field(RAIZ_PROYECTO / "content", alias="CONTENT_DIR")

    # Pasarela: 'sandbox' simula un checkout alojado + webhook firmado. En producción se reemplaza
    # por el adaptador de la pasarela contratada (Datafast, PayPhone, Kushki...).
    pago_proveedor: str = Field("sandbox", alias="PAYMENT_PROVIDER")
    pago_webhook_secreto: str = Field("", alias="PAYMENT_WEBHOOK_SECRET")

    # Correo transaccional: 'archivo' guarda .eml en var/correos (desarrollo); 'smtp' envía.
    correo_backend: str = Field("archivo", alias="EMAIL_BACKEND")
    correo_remitente: str = Field("pedidos@vela.ec", alias="EMAIL_FROM")
    correo_tienda: str = Field("", alias="EMAIL_STORE_NOTIFY")
    smtp_host: str = Field("", alias="SMTP_HOST")
    smtp_port: int = Field(587, alias="SMTP_PORT")
    smtp_usuario: str = Field("", alias="SMTP_USER")
    smtp_clave: str = Field("", alias="SMTP_PASSWORD")

    # Límites de tasa (peticiones por minuto y por IP)
    limite_pedidos_min: int = Field(10, alias="RATE_LIMIT_ORDERS")
    limite_contacto_min: int = Field(5, alias="RATE_LIMIT_CONTACT")
    limite_seguimiento_min: int = Field(20, alias="RATE_LIMIT_TRACKING")
    # De dónde sale la IP real de la clienta (para los límites): "" = conexión directa,
    # "x-forwarded-for" = detrás del proxy de Railway, "cf-connecting-ip" = detrás del proxy de Cloudflare.
    ip_cabecera: str = Field("", alias="CLIENT_IP_HEADER")

    # Google Analytics 4 · Measurement Protocol: registra «purchase» cuando la tienda confirma una
    # transferencia o un pago en efectivo. [PENDIENTE] Ambos valores los crea el equipo en GA4.
    # GA_API_SECRET es un secreto: solo en las variables del servidor (Railway), nunca en el repositorio.
    ga_measurement_id: str = Field("", alias="GA_MEASUREMENT_ID")
    ga_api_secret: str = Field("", alias="GA_API_SECRET")

    @property
    def es_produccion(self) -> bool:
        return self.entorno == "produccion"

    @property
    def publicada(self) -> bool:
        """Pruebas y producción están en internet: mismas protecciones (HSTS, sin /docs, secreto obligatorio)."""
        return self.entorno in ("pruebas", "produccion")

    @property
    def url_bd(self) -> str:
        """Railway entrega postgresql://...; SQLAlchemy necesita indicar el controlador psycopg."""
        u = self.database_url
        for viejo in ("postgres://", "postgresql://"):
            if u.startswith(viejo):
                return "postgresql+psycopg://" + u[len(viejo):]
        return u


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if s.entorno not in ("desarrollo", "pruebas", "produccion"):
        raise RuntimeError("APP_ENV debe ser desarrollo, pruebas o produccion")
    if s.publicada:
        faltan = [n for n, v in (("PAYMENT_WEBHOOK_SECRET", s.pago_webhook_secreto),) if not v]
        if s.database_url.startswith("sqlite"):
            faltan.append("DATABASE_URL (en internet se usa PostgreSQL)")
        if s.es_produccion and s.pago_proveedor == "sandbox":
            faltan.append("PAYMENT_PROVIDER (no puede ser 'sandbox' en producción)")
        if faltan:
            raise RuntimeError(f"Configuración incompleta para {s.entorno}: " + ", ".join(faltan))
    if not s.pago_webhook_secreto:
        s.pago_webhook_secreto = "solo-desarrollo-no-usar-en-produccion"
    return s
