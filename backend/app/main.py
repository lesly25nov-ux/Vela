import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.v1.rutas import router
from .config import get_settings
from .db import crear_tablas
from .seguridad import CabecerasSeguridad

# Formato de log sin datos personales: solo ruta y estado, nunca cuerpos ni correos.
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


def crear_app() -> FastAPI:
    s = get_settings()
    @asynccontextmanager
    async def ciclo(_app):
        crear_tablas()
        yield

    app = FastAPI(lifespan=ciclo, title="VELA API", version="1.0.0",
                  docs_url=None if s.publicada else "/docs", redoc_url=None, openapi_url=None if s.publicada else "/openapi.json")
    app.add_middleware(CabecerasSeguridad, hsts=s.publicada, frontend_url=s.frontend_url)
    app.add_middleware(CORSMiddleware, allow_origins=[s.frontend_url], allow_methods=["GET", "POST", "PUT"],
                       allow_headers=["Content-Type"], max_age=600)

    @app.exception_handler(RequestValidationError)
    async def _validacion(request: Request, exc: RequestValidationError):
        # Devuelve mensajes claros sin repetir lo que envió el usuario (evita reflejar datos personales).
        errores = [{"campo": ".".join(str(x) for x in e["loc"][1:]), "mensaje": e["msg"].removeprefix("Value error, ")}
                   for e in exc.errors()]
        return JSONResponse({"detail": "Revisa los datos del formulario.", "errores": errores}, status_code=422)

    app.include_router(router)

    return app


app = crear_app()
