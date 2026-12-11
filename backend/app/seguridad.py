"""Cabeceras de seguridad y límites de tasa."""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request
from starlette.middleware.base import BaseHTTPMiddleware

CSP_API = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
# La página de pago de PRUEBAS es HTML propio sin scripts: solo estilos en línea y formularios a la misma API.
# form-action también debe permitir la tienda, porque el envío del formulario redirige a la página de confirmación.
CSP_SANDBOX = "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' {frontend}; frame-ancestors 'none'; base-uri 'none'"


class CabecerasSeguridad(BaseHTTPMiddleware):
    def __init__(self, app, hsts: bool, frontend_url: str = ""):
        super().__init__(app)
        self.hsts = hsts
        self.csp_sandbox = CSP_SANDBOX.format(frontend=frontend_url.rstrip("/")).replace("'self' ;", "'self';")

    async def dispatch(self, request: Request, call_next):
        resp = await call_next(request)
        sandbox = request.url.path.startswith("/api/v1/pagos/sandbox/")
        resp.headers.setdefault("Content-Security-Policy", self.csp_sandbox if sandbox else CSP_API)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        resp.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        resp.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        if self.hsts:
            resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
        if request.url.path.startswith("/api/v1/pedidos") or request.url.path.startswith("/api/v1/seguimiento"):
            resp.headers["Cache-Control"] = "no-store"
        return resp


def ip_cliente(request: Request) -> str:
    """IP de la clienta. Solo se confía en una cabecera si la configuración dice que hay un proxy delante;
    si no, cualquiera podría inventarse una IP distinta en cada intento y saltarse los límites."""
    from .config import get_settings
    cab = get_settings().ip_cabecera.lower()
    if cab == "cf-connecting-ip" and request.headers.get(cab):
        return request.headers[cab].strip()
    if cab == "x-forwarded-for" and request.headers.get(cab):
        return request.headers[cab].split(",")[-1].strip()  # la última la agrega el proxy de confianza
    return request.client.host if request.client else "desconocida"


class LimiteTasa:
    """Ventana deslizante en memoria por IP. Con varias instancias del backend, reemplazar por Redis."""

    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque] = defaultdict(deque)

    def reset(self) -> None:
        self._hits.clear()

    def verificar(self, request: Request, grupo: str, por_minuto: int) -> None:
        ip = ip_cliente(request)
        ahora = time.monotonic()
        q = self._hits[(grupo, ip)]
        while q and ahora - q[0] > 60:
            q.popleft()
        if len(q) >= por_minuto:
            raise HTTPException(429, "Demasiadas solicitudes. Intenta de nuevo en un minuto.")
        q.append(ahora)


limitador = LimiteTasa()
