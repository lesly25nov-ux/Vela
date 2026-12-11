import { describe, expect, it, beforeEach } from "vitest";
import { renderToString } from "react-dom/server";
import { desdeAlmacen, reducir, unidades, MAX_POR_ITEM, type EstadoCarrito } from "./features/cart/carrito";
import { buscar, productos, categorias } from "./lib/catalogo";
import { evento, guardarConsentimiento } from "./lib/analytics";
import { ldProducto } from "./lib/seo";
import { render, rutas } from "./entry-server";

const vacio: EstadoCarrito = { id: "x", items: [] };

describe("carrito (solo SKU y cantidad)", () => {
  it("agrega, suma y limita a 10 unidades por prenda", () => {
    let e = reducir(vacio, { tipo: "agregar", sku: "P01-M", cantidad: 2 });
    e = reducir(e, { tipo: "agregar", sku: "P01-M", cantidad: 20 });
    expect(e.items).toEqual([{ sku: "P01-M", cantidad: MAX_POR_ITEM }]);
  });
  it("respeta el stock máximo y quita con cantidad 0", () => {
    let e = reducir(vacio, { tipo: "agregar", sku: "P02-S", cantidad: 5, max: 3 });
    expect(unidades(e)).toBe(3);
    e = reducir(e, { tipo: "cantidad", sku: "P02-S", cantidad: 0 });
    expect(e.items).toHaveLength(0);
  });
  it("descarta datos manipulados del almacenamiento local", () => {
    const e = desdeAlmacen(JSON.stringify({ id: "a", items: [{ sku: "P01-M", cantidad: 2, precio: 0.01 }, { sku: "<script>", cantidad: 1 }, { sku: "P03-L", cantidad: -4 }] }), () => "n");
    expect(e.items).toEqual([{ sku: "P01-M", cantidad: 2 }]);
    expect(desdeAlmacen("{no es json", () => "nuevo")).toEqual({ id: "nuevo", items: [] });
  });
});

describe("catálogo publicado", () => {
  it("solo trae productos activos con precio y tallas de la guía (S a XL)", () => {
    expect(productos.length).toBeGreaterThan(0);
    for (const p of productos) {
      expect(p.precio).toBeGreaterThan(0);
      expect([...new Set(p.variantes.map((v) => v.talla))]).toEqual(["S", "M", "L", "XL"]);
      expect(p.imagenes.every((i) => i.alt.length > 5)).toBe(true);
    }
  });
  it("busca sin importar tildes ni mayúsculas", () => {
    const p = productos[0];
    const palabra = p.nombre.split(" ")[0].toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    expect(buscar(palabra)).toContain(p);
    expect(buscar("zzzz-nada")).toEqual([]);
  });
});

describe("SEO", () => {
  it("JSON-LD de producto con Offer en USD", () => {
    const ld = ldProducto(productos[0]);
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers.priceCurrency).toBe("USD");
    expect(ld.offers.price).toBe(productos[0].precio.toFixed(2));
  });
  it("el prerender produce HTML con contenido y head propio por página", () => {
    const p = productos[0];
    const { html, head } = render(`/producto/${p.slug}`);
    expect(html).toContain(p.nombre);
    expect(head).toContain("<title>");
    expect(head).toContain('"@type":"Product"');
    expect(render("/").head).toContain("VELA");
    expect(rutas).toContain(`/categoria/${categorias[0].slug}`);
    expect(render("/no-existe").html).toContain("Esta página no existe");
  });
});

describe("analítica con consentimiento", () => {
  beforeEach(() => { localStorage.clear(); (window as { gtag?: unknown }).gtag = () => undefined; });
  it("no envía eventos sin consentimiento", () => {
    expect(evento("view_item", {})).toBe(false);
    guardarConsentimiento(false);
    expect(evento("view_item", {})).toBe(false);
  });
  it("envía eventos cuando la clienta acepta", () => {
    guardarConsentimiento(true);
    expect(evento("view_item", {})).toBe(true);
  });
});

it("renderToString disponible", () => expect(renderToString(<p>ok</p>)).toBe("<p>ok</p>"));
