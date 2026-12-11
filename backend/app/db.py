from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings


class Base(DeclarativeBase):
    pass


def crear_engine(url: str):
    if url.startswith("sqlite:///"):
        ruta = url.removeprefix("sqlite:///")
        if ruta not in ("", ":memory:"):
            Path(ruta).parent.mkdir(parents=True, exist_ok=True)
        engine = create_engine(url, connect_args={"check_same_thread": False})

        @event.listens_for(engine, "connect")
        def _pragma(dbapi_conn, _):
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.execute("PRAGMA journal_mode=WAL")
            cur.close()

        return engine
    return create_engine(url, pool_pre_ping=True)


engine = crear_engine(get_settings().url_bd)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def crear_tablas() -> None:
    from . import models  # noqa: F401  (registra los modelos)
    Base.metadata.create_all(engine)
    _agregar_columnas_nuevas()


def _agregar_columnas_nuevas() -> None:
    """Columnas añadidas después de crear la base (no hay migraciones): se agregan si faltan."""
    from sqlalchemy import inspect, text
    cols = {c["name"] for c in inspect(engine).get_columns("pedidos")}
    if "ga_client_id" not in cols:
        with engine.begin() as con:
            con.execute(text("ALTER TABLE pedidos ADD COLUMN ga_client_id VARCHAR(41)"))
