"""Convierte el Excel del catálogo en la fuente única de datos de la tienda.

Uso (desde la raíz del proyecto):
    python scripts/importar_catalogo.py [ruta/al/Catalogo.xlsx]            tienda real
    python scripts/importar_catalogo.py --boceto [ruta/al/Catalogo.xlsx]   prototipo para presentar

Modo --boceto (solo para el prototipo de presentación de VELA):
    publica productos a los que SOLO les falta stock, peso o derechos de fotos.
    El stock que falta se reemplaza por un stock de DEMOSTRACIÓN (marcado con "stock_demo": true) para que el
    carrito funcione; el Excel no se modifica y validacion.txt sigue listando esos datos como pendientes.

Genera:
    content/catalogo.json      productos, variantes, imágenes, categorías y preguntas
    content/catalogo.csv       una fila por variante (UTF-8, separador coma)
    frontend/public/img/p/...  fotos en AVIF y WebP en 3 tamaños + JPG de respaldo
    content/validacion.txt     informe de productos completos e incompletos

Nunca inventa datos: lo que falta queda en 'pendientes' y el producto sigue en borrador.
"""
from __future__ import annotations

import csv
import json
import re
import sys
import unicodedata
from pathlib import Path

import openpyxl
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
BOCETO = "--boceto" in sys.argv
PERMITIDO_EN_BOCETO = {"stock", "peso", "derechos de fotos"}
STOCK_DEMO = 5
EXCEL = Path(ARGS[0]) if ARGS else RAIZ / "catalogo" / "Catalogo-tienda-completo.xlsx"
CARPETA_FOTOS = EXCEL.parent / "imagenes"
SALIDA_IMG = RAIZ / "frontend" / "public" / "img" / "p"
ANCHOS = (480, 800, 1200)


def slug(texto: str) -> str:
    t = unicodedata.normalize("NFKD", texto.lower().strip()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def limpio(v):
    if v is None:
        return None
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


def si(v) -> bool:
    return str(v or "").strip().lower() in ("sí", "si", "yes", "true", "1")


def filas(ws, desde=2):
    cab = [c.value for c in ws[1]]
    for row in ws.iter_rows(min_row=desde, values_only=True):
        yield dict(zip(cab, row))


def col(d: dict, prefijo: str):
    for k, v in d.items():
        if k and str(k).startswith(prefijo):
            return limpio(v)
    return None


def procesar_foto(origen: Path, base: str) -> dict:
    """Crea AVIF/WebP responsivos y un JPG de respaldo. Devuelve metadatos."""
    SALIDA_IMG.mkdir(parents=True, exist_ok=True)
    im = Image.open(origen).convert("RGB")
    anchos = [w for w in ANCHOS if w <= max(800, im.width)]  # no se agranda una foto pequeña a 1200 px
    for w in anchos:
        destino_webp = SALIDA_IMG / f"{base}-{w}.webp"
        if destino_webp.exists() and destino_webp.stat().st_mtime > origen.stat().st_mtime:
            continue
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(destino_webp, "WEBP", quality=80, method=6)
        r.save(SALIDA_IMG / f"{base}-{w}.avif", "AVIF", quality=60)
        if w == 800:
            r.save(SALIDA_IMG / f"{base}-{w}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
    return {"base": f"/img/p/{base}", "anchos": anchos, "ancho": im.width, "alto": im.height}


def main() -> None:
    wb = openpyxl.load_workbook(EXCEL, data_only=False)

    # --- Categorías ---
    categorias = []
    for d in filas(wb["Categorias"], 3):
        nombre = col(d, "Nombre")
        if not nombre:
            continue
        categorias.append({
            "id": col(d, "ID"), "nombre": nombre, "slug": slug(nombre),
            "descripcion": col(d, "Descripción"), "orden": int(col(d, "Orden") or 99),
        })
    categorias.sort(key=lambda c: c["orden"])
    cat_por_nombre = {c["nombre"]: c for c in categorias}

    # --- Variantes, imágenes y preguntas por producto ---
    variantes: dict[str, list] = {}
    for d in filas(wb["Variantes"], 3):
        sku, pid = col(d, "SKU"), col(d, "ID producto")
        if not sku or not pid:
            continue
        stock = col(d, "Stock")
        variantes.setdefault(pid, []).append({
            "sku": sku,
            "talla": col(d, "Valor 1") if (col(d, "Atributo 1") or "").lower() == "talla" else None,
            "color": col(d, "Valor 2") if (col(d, "Atributo 2") or "").lower() == "color" else None,
            "precio": float(col(d, "Precio")) if col(d, "Precio") is not None else None,
            "stock": int(stock) if stock is not None else None,
        })
    imagenes: dict[str, list] = {}
    for d in filas(wb["Imagenes"], 3):
        pid, archivo = col(d, "ID producto"), col(d, "Nombre del archivo")
        if not pid or not archivo:
            continue
        imagenes.setdefault(pid, []).append({
            "archivo": archivo, "orden": int(col(d, "Orden") or 1), "tipo": col(d, "Tipo"),
            "alt": col(d, "Texto alternativo"), "derechos": si(col(d, "¿Derechos")),
            "autor": col(d, "Autor"),
        })
    preguntas: dict[str, list] = {}
    for d in filas(wb["Preguntas"], 3):
        pid, p, r = col(d, "ID producto"), col(d, "Pregunta"), col(d, "Respuesta")
        if pid and p and r:
            preguntas.setdefault(pid, []).append({"pregunta": p, "respuesta": r})

    iva = float(wb["Configuracion"]["B4"].value or 0.15)

    # --- Productos ---
    productos, informe = [], []
    for d in filas(wb["Productos"], 3):
        pid, nombre = col(d, "ID"), col(d, "Nombre")
        if not pid or not nombre or not str(pid).startswith("P"):
            continue
        precio = col(d, "Precio USD")
        incluye_iva = si(col(d, "¿El precio incluye IVA"))
        precio_final = None
        if precio is not None:
            precio_final = round(float(precio) if incluye_iva else float(precio) * (1 + iva), 2)
        vars_ = variantes.get(pid, [])
        for v in vars_:
            if v["precio"] is not None and not incluye_iva:
                v["precio"] = round(v["precio"] * (1 + iva), 2)
        imgs = sorted(imagenes.get(pid, []), key=lambda i: i["orden"])
        s = slug(nombre)
        for n, im in enumerate(imgs, 1):
            origen = CARPETA_FOTOS / pid / im["archivo"]
            if origen.exists():
                im.update(procesar_foto(origen, f"{s}-{n:02d}"))
            else:
                im["falta_archivo"] = True
        peso = col(d, "Peso")
        cat = cat_por_nombre.get(col(d, "Categoría") or "")
        prod = {
            "id": pid, "nombre": nombre, "slug": s,
            "categoria": cat["slug"] if cat else None, "categoria_nombre": cat["nombre"] if cat else None,
            "descripcion_corta": col(d, "Descripción corta"), "descripcion_larga": col(d, "Descripción larga"),
            "precio": precio_final, "precio_anterior": col(d, "Precio anterior"), "precio_incluye_iva": True,
            "moneda": "USD",
            "especificaciones": [x.strip() for x in (col(d, "Especificaciones") or "").split(";") if x.strip()],
            "peso_kg": float(peso) if peso is not None else None,
            "dimensiones_cm": [col(d, "Largo"), col(d, "Ancho"), col(d, "Alto")],
            "cuidados": col(d, "Garantía"),
            "etiquetas": [x.strip() for x in (col(d, "Etiquetas") or "").split(",") if x.strip()],
            "seo_titulo": col(d, "Título SEO"), "seo_descripcion": col(d, "Descripción SEO"),
            "destacado": si(col(d, "¿Destacado")), "estado": col(d, "Estado") or "borrador",
            "variantes": vars_, "imagenes": imgs, "preguntas": preguntas.get(pid, []),
        }
        # --- Validación (mismas reglas que la hoja «Validacion» del Excel) ---
        falta = []
        if not prod["categoria"]: falta.append("categoría")
        if not prod["descripcion_corta"]: falta.append("descripción corta")
        elif not 120 <= len(prod["descripcion_corta"]) <= 160: falta.append("descripción corta fuera de 120-160")
        if not prod["descripcion_larga"]: falta.append("descripción larga")
        if prod["precio"] in (None, 0): falta.append("precio")
        if not vars_: falta.append("variantes")
        if any(v["stock"] is None for v in vars_) or sum(v["stock"] or 0 for v in vars_) <= 0: falta.append("stock")
        if prod["peso_kg"] is None: falta.append("peso")
        if not imgs or any(i.get("falta_archivo") for i in imgs): falta.append("fotos")
        if any(not i["alt"] for i in imgs): falta.append("texto alternativo")
        if any(not i["derechos"] for i in imgs): falta.append("derechos de fotos")
        if prod["seo_titulo"] and len(prod["seo_titulo"]) > 60: falta.append("título SEO > 60")
        if prod["seo_descripcion"] and len(prod["seo_descripcion"]) > 155: falta.append("descripción SEO > 155")
        prod["pendientes"] = falta
        if BOCETO and falta and set(falta) <= PERMITIDO_EN_BOCETO:
            prod["boceto_pendientes"] = falta
            prod["pendientes"] = []
            for v in vars_:
                if v["stock"] is None:
                    v["stock"], v["stock_demo"] = STOCK_DEMO, True
        if prod["pendientes"] and prod["estado"] == "activo":
            prod["estado"] = "borrador"   # nunca se publica un producto incompleto
        productos.append(prod)
        nota = " (publicado en el BOCETO con stock de demostración)" if prod.get("boceto_pendientes") and prod["estado"] == "activo" else ""
        informe.append(f"{pid} {nombre}: " + ("completo" if not falta else "FALTA " + ", ".join(falta)) + f" [{prod['estado']}]{nota}")

    # --- Duplicados ---
    slugs = [p["slug"] for p in productos]
    skus = [v["sku"] for p in productos for v in p["variantes"]]
    dup_slug = sorted({x for x in slugs if slugs.count(x) > 1})
    dup_sku = sorted({x for x in skus if skus.count(x) > 1})
    desc = [p["descripcion_corta"] for p in productos if p["descripcion_corta"]]
    dup_desc = len(desc) - len(set(desc))
    if dup_slug or dup_sku:
        sys.exit(f"ERROR: slugs repetidos {dup_slug} / SKU repetidos {dup_sku}")

    (RAIZ / "content").mkdir(exist_ok=True)
    salida = {"generado_desde": EXCEL.name, "boceto": BOCETO, "iva": iva, "categorias": categorias, "productos": productos}
    (RAIZ / "content" / "catalogo.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")

    campos = ["id_producto", "sku", "nombre", "slug", "categoria", "talla", "color", "precio_con_iva", "precio_anterior",
              "stock", "peso_kg", "descripcion_corta", "descripcion_larga", "especificaciones", "cuidados", "etiquetas",
              "seo_titulo", "seo_descripcion", "imagen_principal", "alt_imagen", "destacado", "estado", "pendientes"]
    with open(RAIZ / "content" / "catalogo.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        for p in productos:
            img = p["imagenes"][0] if p["imagenes"] else {}
            for v in p["variantes"] or [{}]:
                w.writerow({
                    "id_producto": p["id"], "sku": v.get("sku"), "nombre": p["nombre"], "slug": p["slug"],
                    "categoria": p["categoria_nombre"], "talla": v.get("talla"), "color": v.get("color"),
                    "precio_con_iva": v.get("precio") or p["precio"], "precio_anterior": p["precio_anterior"],
                    "stock": v.get("stock"), "peso_kg": p["peso_kg"], "descripcion_corta": p["descripcion_corta"],
                    "descripcion_larga": p["descripcion_larga"], "especificaciones": "; ".join(p["especificaciones"]),
                    "cuidados": p["cuidados"], "etiquetas": ", ".join(p["etiquetas"]), "seo_titulo": p["seo_titulo"],
                    "seo_descripcion": p["seo_descripcion"], "imagen_principal": img.get("archivo"),
                    "alt_imagen": img.get("alt"), "destacado": "sí" if p["destacado"] else "no",
                    "estado": p["estado"], "pendientes": "; ".join(p["pendientes"]),
                })

    activos = [p for p in productos if p["estado"] == "activo"]
    resumen = [
        *(["MODO BOCETO: stock de demostración en productos sin stock real. NO usar para la tienda real."] if BOCETO else []),
        f"Productos: {len(productos)} | activos y completos: {len(activos)} | borrador: {len(productos) - len(activos)}",
        f"Slugs repetidos: {len(dup_slug)} | SKU repetidos: {len(dup_sku)} | descripciones cortas repetidas: {dup_desc}",
        "", *informe,
    ]
    (RAIZ / "content" / "validacion.txt").write_text("\n".join(resumen) + "\n", encoding="utf-8")
    print("\n".join(resumen[:3]))


if __name__ == "__main__":
    main()
