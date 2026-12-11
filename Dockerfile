# Servidor (API) de VELA para Railway. Railway detecta este archivo solo.
# La web (frontend) NO va aquí: se publica en Cloudflare Pages.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app/backend

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

# El catálogo (/content) viaja con el servidor: de ahí salen productos, precios y stock inicial.
COPY content /app/content
COPY backend /app/backend

# Usuario sin privilegios (si alguien lograra entrar, no tendría permisos de administrador).
RUN useradd --create-home vela && mkdir -p var && chown -R vela var
USER vela

# Al arrancar: crea las tablas que falten, carga productos nuevos (sin tocar el stock existente) y abre la API.
CMD ["sh", "-c", "python manage.py sincronizar && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --no-server-header --no-access-log"]
