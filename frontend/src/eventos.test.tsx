/** Eventos GA4 y ventanas emergentes (tienda real: sin VITE_DEMO). gtag se reemplaza por un espía:
 *  así se ve exactamente qué se enviaría a Google, y que sin consentimiento no se envía nada. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { useState } from "react";
import App from "./App";
import { Dialogo } from "./components/Dialogo";
import { PromoTemporada, temporadaVigente } from "./components/PromoTemporada";
import { Rejilla } from "./components/TarjetaProducto";
import { AsesoriaFlotante, BotonWhatsApp } from "./components/WhatsApp";
import { CarritoProvider } from "./features/cart/CarritoContext";
import { limpiarParametros, varianteGA, vistaDePagina } from "./lib/analytics";
import { categorias, negocio, productos, productosDeCategoria } from "./lib/catalogo";

const gtag = vi.fn();
const enviados = (nombre: string) => gtag.mock.calls.filter((c) => c[0] === "event" && c[1] === nombre).map((c) => c[2] as Record<string, unknown>);
const todosLosEnviados = () => gtag.mock.calls.filter((c) => c[0] === "event");
const aceptar = () => localStorage.setItem("vela-consentimiento", JSON.stringify({ analitica: true, fecha: "2026-12-08" }));
const rechazar = () => localStorage.setItem("vela-consentimiento", JSON.stringify({ analitica: false, fecha: "2026-12-08" }));
const PERSONALES = /valeria|@|0991234567|1712345678|VEL-/i;

const SEG = { codigo: "VEL-ABCDEFGH", estado: "pagado", estado_texto: "Pago confirmado", creado: "2026-12-01T10:00:00Z", total: "30.00", envio: "0.00",
  metodo_pago: "transferencia", zona_envio: "retiro", courier: null, guia: null, items: [] };
const respuesta = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
const fetchFalso = vi.fn(async (url: string) => {
  if (url.includes("/contacto")) return respuesta({ estado: "recibido" });
  if (url.includes("/seguimiento")) return url.includes("VEL-ABCDEFGH") ? respuesta(SEG) : respuesta({ detail: "No encontramos un pedido con ese código y correo." }, 404);
  throw new TypeError("sin servidor en las pruebas");
});

const prenda = productos.find((p) => p.variantes.some((v) => (v.stock ?? 0) > 0))!;
const variante = prenda.variantes.find((v) => (v.stock ?? 0) > 0)!;
const cat = categorias.find((c) => new Set(productosDeCategoria(c.slug).map((p) => p.precio)).size > 1)!;   // con precios distintos

function montar(ruta: string) {
  return render(<MemoryRouter initialEntries={[ruta]}><CarritoProvider><App /></CarritoProvider></MemoryRouter>);
}

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); gtag.mockClear();
  window.gtag = gtag;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.stubGlobal("fetch", fetchFalso);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

// ------------------------------------------------------------------ eventos
describe("eventos GA4 con consentimiento: se disparan con los parámetros correctos", () => {
  beforeEach(aceptar);

  it("select_item: clic en una prenda de un listado", () => {
    render(<MemoryRouter><Rejilla productos={productos.slice(0, 3)} lista="Relacionados" /></MemoryRouter>);
    fireEvent.click(screen.getAllByRole("link")[1]);
    const [p] = enviados("select_item");
    expect(p.item_list_name).toBe("Relacionados");
    expect(p.currency).toBe("USD");
    expect(p.items).toEqual([expect.objectContaining({ item_id: productos[1].id, item_name: productos[1].nombre, item_list_name: "Relacionados", index: 1 })]);
  });

  it("view_cart: visita a /carrito con valor y prendas", async () => {
    localStorage.setItem("vela-carrito", JSON.stringify({ id: "c1", items: [{ sku: variante.sku, cantidad: 2 }] }));
    montar("/carrito");
    await waitFor(() => expect(enviados("view_cart")).toHaveLength(1));
    const [p] = enviados("view_cart");
    expect(p).toMatchObject({ currency: "USD", value: (variante.precio ?? prenda.precio) * 2 });
    expect(p.items).toEqual([expect.objectContaining({ item_id: variante.sku, item_variant: varianteGA(variante), quantity: 2 })]);
  });

  it("search: búsqueda en /buscar", async () => {
    montar("/buscar?q=blusa");
    await waitFor(() => expect(enviados("search")).toEqual([{ search_term: "blusa" }]));
  });

  it("select_size, size_guide_view y panel «Agregado al carrito» con view_cart al pulsar «Ver carrito»", async () => {
    montar(`/producto/${prenda.slug}`);
    fireEvent.click(screen.getByRole("radio", { name: variante.talla! }));
    expect(enviados("select_size")).toEqual([{ item_id: prenda.id, item_name: prenda.nombre, item_variant: varianteGA(variante) }]);

    fireEvent.click(screen.getByRole("button", { name: "Guía de tallas" }));
    expect(enviados("size_guide_view")).toEqual([{ item_id: prenda.id, item_name: prenda.nombre, pagina_origen: `/producto/${prenda.slug}` }]);
    fireEvent.keyDown(document, { key: "Escape" });

    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    const panel = await screen.findByRole("dialog", { name: "Agregado al carrito" });
    expect(panel.textContent).toContain(prenda.nombre);
    expect(panel.textContent).toContain(`Talla ${variante.talla}`);
    expect(panel.textContent).toContain("IVA incluido");
    fireEvent.click(within(panel).getByRole("button", { name: "Ver carrito" }));
    await screen.findByRole("heading", { name: "Tu carrito" });
    await new Promise((r) => setTimeout(r, 50));
    expect(enviados("view_cart")).toHaveLength(1);               // no se duplica al llegar a /carrito
    expect(enviados("view_cart")[0].items).toEqual([expect.objectContaining({ item_id: variante.sku, quantity: 1 })]);
  });

  it("filter_apply (talla y precio) y sort_apply en la categoría", async () => {
    montar(`/categoria/${cat.slug}`);
    fireEvent.click(screen.getByRole("button", { name: "M" }));
    expect(enviados("filter_apply")).toEqual([{ tipo_filtro: "talla", valor: "M", item_list_name: cat.nombre }]);
    const deslizador = screen.getByLabelText(/Precio hasta/);
    fireEvent.change(deslizador, { target: { value: deslizador.getAttribute("min") } });
    await waitFor(() => expect(enviados("filter_apply")).toHaveLength(2), { timeout: 2000 });
    expect(enviados("filter_apply")[1]).toEqual({ tipo_filtro: "precio", valor: `hasta_${deslizador.getAttribute("min")}`, item_list_name: cat.nombre });
    fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: "precio-asc" } });
    fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: "precio-desc" } });
    expect(enviados("sort_apply")).toEqual([{ orden: "precio_asc", item_list_name: cat.nombre }, { orden: "precio_desc", item_list_name: cat.nombre }]);
  });

  it("generate_lead: envío correcto del formulario de contacto, sin datos personales", async () => {
    montar("/contacto");
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Valeria Prueba" } });
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "valeria@example.com" } });
    fireEvent.change(screen.getByLabelText("Mensaje"), { target: { value: "Quiero saber si tienen talla M del conjunto." } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Enviar mensaje" }));
    await waitFor(() => expect(enviados("generate_lead")).toEqual([{ formulario: "contacto" }]));
  });

  it("order_tracking: solo el resultado, nunca el código ni el correo", async () => {
    montar("/seguimiento");
    const consultar = async (codigo: string) => {
      fireEvent.change(screen.getByLabelText("Código de pedido"), { target: { value: codigo } });
      fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "valeria@example.com" } });
      fireEvent.click(screen.getByRole("button", { name: "Consultar" }));
      await waitFor(() => expect((screen.getByRole("button", { name: "Consultar" }) as HTMLButtonElement).disabled).toBe(false));
    };
    await consultar("VEL-ZZZZZZZZ");
    await consultar("VEL-ABCDEFGH");
    expect(enviados("order_tracking")).toEqual([{ resultado: "no_encontrado" }, { resultado: "encontrado" }]);
  });

  it("page_not_found y page_view (solo la ruta, sin parámetros de búsqueda)", async () => {
    montar("/esta-pagina-no-existe");
    expect(enviados("page_not_found")).toEqual([{ page_path: "/esta-pagina-no-existe" }]);
    await waitFor(() => expect(enviados("page_view")).toHaveLength(1));
    expect(enviados("page_view")[0]).toMatchObject({ page_path: "/esta-pagina-no-existe" });
    gtag.mockClear();
    vistaDePagina("/seguimiento", "Seguimiento");
    expect(JSON.stringify(enviados("page_view"))).not.toMatch(/\?/);
  });

  it("whatsapp_click: ubicación y palabra (con un número de prueba; el real sigue pendiente)", () => {
    const original = negocio.telefono_whatsapp;
    negocio.telefono_whatsapp = "0990000000";
    try {
      render(<MemoryRouter><BotonWhatsApp ubicacion="ficha" palabra="TALLA">Pedir asesoría de talla</BotonWhatsApp></MemoryRouter>);
      const a = screen.getByRole("link", { name: /Pedir asesoría de talla/ });
      expect(a.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/0990000000\?text=.*TALLA/);
      fireEvent.click(a);
      cleanup();
      render(<MemoryRouter><AsesoriaFlotante /></MemoryRouter>);
      fireEvent.click(screen.getByTestId("whatsapp-flotante"));
      fireEvent.click(screen.getByRole("link", { name: /ESTILO/ }));
      expect(enviados("whatsapp_click")).toEqual([{ ubicacion: "ficha", palabra: "TALLA" }, { ubicacion: "flotante", palabra: "ESTILO" }]);
    } finally { negocio.telefono_whatsapp = original; }
  });

  it("view_promotion y select_promotion en la oferta de temporada", async () => {
    const config = { ...negocio.temporada, activa: true, desde: "2026-12-01", hasta: "2027-01-02" };
    render(<MemoryRouter><PromoTemporada config={config} hoy="2026-12-08" retraso={0} /></MemoryRouter>);
    const d = await screen.findByRole("dialog", { name: "Vestidos para cada celebración" });
    const esperado = { promotion_id: config.id, promotion_name: "Vestidos para cada celebración", creative_slot: "popup_temporada" };
    expect(enviados("view_promotion")).toEqual([esperado]);
    fireEvent.click(within(d).getByRole("link", { name: config.boton }));
    expect(enviados("select_promotion")).toEqual([esperado]);
  });
});

describe("sin consentimiento no se envía ningún evento", () => {
  it.each([["sin decidir", () => undefined], ["rechazado", rechazar]])("%s", async (_n, preparar) => {
    preparar();
    localStorage.setItem("vela-carrito", JSON.stringify({ id: "c1", items: [{ sku: variante.sku, cantidad: 1 }] }));
    const { unmount } = montar(`/producto/${prenda.slug}`);
    fireEvent.click(screen.getByRole("radio", { name: variante.talla! }));
    fireEvent.click(screen.getByRole("button", { name: "Guía de tallas" }));
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Agregado al carrito" })).getByRole("button", { name: "Ver carrito" }));
    unmount();
    montar(`/categoria/${cat.slug}`); fireEvent.click(screen.getByRole("button", { name: "M" }));
    fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: "precio-asc" } });
    cleanup();
    montar("/buscar?q=blusa"); cleanup();
    montar("/no-existe");
    await new Promise((r) => setTimeout(r, 30));
    expect(todosLosEnviados()).toEqual([]);
  });
});

describe("filtro de datos personales", () => {
  it("elimina nombre, correo, celular, cédula, RUC y códigos de pedido", () => {
    const limpio = limpiarParametros("search", {
      search_term: "valeria@example.com", nombre_cliente: "Valeria", customer_email: "x", telefono: "0991234567", cedula: "1712345678",
      ruc: "1712345678001", texto: "llámame al 0991234567", codigo: "VEL-ABCDEFGH", item_name: "Blusa Miranda", item_list_name: "Destacados", instrucciones: "ok",
    });
    expect(limpio).toEqual({ item_name: "Blusa Miranda", item_list_name: "Destacados", instrucciones: "ok" });
    expect(JSON.stringify(limpio)).not.toMatch(PERSONALES);
    expect(limpiarParametros("purchase", { transaction_id: "VEL-ABCDEFGH" })).toEqual({ transaction_id: "VEL-ABCDEFGH" });
  });
});

// ------------------------------------------------------------------ ventanas emergentes
function DialogoDePrueba() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>Abrir</button>
      <Dialogo abierto={abierto} alCerrar={() => setAbierto(false)} titulo="Prueba">
        <a href="#uno">Uno</a>
        <button type="button">Último</button>
      </Dialogo>
    </>
  );
}

describe("ventana emergente accesible (Dialogo)", () => {
  it("abre, enfoca dentro, atrapa el foco, cierra con Esc y devuelve el foco", () => {
    render(<DialogoDePrueba />);
    const abrir = screen.getByRole("button", { name: "Abrir" });
    abrir.focus(); fireEvent.click(abrir);
    const d = screen.getByRole("dialog", { name: "Prueba" });
    expect(d.getAttribute("aria-modal")).toBe("true");
    const cerrar = within(d).getByRole("button", { name: "Cerrar" });
    expect(document.activeElement).toBe(cerrar);
    within(d).getByRole("button", { name: "Último" }).focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(cerrar);                       // del último vuelve al primero
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(within(d).getByRole("button", { name: "Último" }));   // y al revés
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });
  it("cierra con el botón visible y tocando fuera", () => {
    render(<DialogoDePrueba />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    fireEvent.click(screen.getByTestId("fondo-dialogo"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("queda debajo del aviso de cookies (z-40 < z-50)", () => {
    render(<DialogoDePrueba />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.getByRole("dialog").parentElement!.className).toContain("z-40");
  });
});

describe("pop-ups de la tienda", () => {
  beforeEach(aceptar);

  it("aviso de cookies: «Rechazar» igual que «Aceptar», oculta el botón flotante y se reabre desde el pie", async () => {
    localStorage.clear();
    montar("/");
    const aviso = await screen.findByRole("region", { name: "Aviso de cookies" });
    const [rech, acep] = [within(aviso).getByRole("button", { name: "Rechazar" }), within(aviso).getByRole("button", { name: "Aceptar" })];
    expect(rech.className).toBe(acep.className);
    expect(screen.queryByTestId("whatsapp-flotante")).toBeNull();      // no se encima al aviso
    fireEvent.click(rech);
    expect(screen.queryByRole("region", { name: "Aviso de cookies" })).toBeNull();
    expect(await screen.findByTestId("whatsapp-flotante")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Configurar cookies" }));
    expect(await screen.findByRole("region", { name: "Aviso de cookies" })).toBeTruthy();
  });

  it("guía de tallas: tabla S, M, L con [Pendiente] y asesoría por WhatsApp; Esc cierra", () => {
    montar(`/producto/${prenda.slug}`);
    const boton = screen.getByRole("button", { name: "Guía de tallas" });
    boton.focus(); fireEvent.click(boton);                             // en el navegador, tocar el botón lo enfoca
    const d = screen.getByRole("dialog", { name: "Guía de tallas" });
    for (const t of ["Busto", "Cintura", "Cadera", "Largo"]) expect(within(d).getByRole("columnheader", { name: new RegExp(t, "i") })).toBeTruthy();
    for (const t of ["S", "M", "L"]) expect(within(d).getByRole("rowheader", { name: t })).toBeTruthy();
    expect(d.textContent).toMatch(/\[Pendiente: medidas en cm/);
    expect(d.textContent).toMatch(/Pedir asesoría de talla: \[Pendiente: número de WhatsApp\]/);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(boton);
  });

  it("asesoría flotante: TALLA, ESTILO y LOOK; sin número muestra [Pendiente] y no abre enlaces", () => {
    render(<MemoryRouter><AsesoriaFlotante /></MemoryRouter>);
    fireEvent.click(screen.getByTestId("whatsapp-flotante"));
    const d = screen.getByRole("dialog", { name: "¿En qué te ayudamos?" });
    for (const w of ["TALLA", "ESTILO", "LOOK"]) expect(d.textContent).toContain(w);
    expect(d.textContent).toContain("[Pendiente: número de WhatsApp]");
    expect(d.querySelectorAll('a[href*="wa.me"]')).toHaveLength(0);
    expect(enviados("whatsapp_click")).toHaveLength(0);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("el botón flotante no aparece en carrito ni checkout (no tapa el pago)", async () => {
    for (const r of ["/carrito", "/checkout"]) {
      render(<MemoryRouter initialEntries={[r]}><AsesoriaFlotante /></MemoryRouter>);
      await new Promise((x) => setTimeout(x, 10));
      expect(screen.queryByTestId("whatsapp-flotante")).toBeNull();
      cleanup();
    }
  });

  it("panel «Agregado al carrito»: «Seguir comprando» cierra", async () => {
    montar(`/producto/${prenda.slug}`);
    fireEvent.click(screen.getByRole("radio", { name: variante.talla! }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    const d = await screen.findByRole("dialog", { name: "Agregado al carrito" });
    expect(document.activeElement).toBe(within(d).getByRole("button", { name: "Ver carrito" }));
    fireEvent.click(within(d).getByRole("button", { name: "Seguir comprando" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("oferta de temporada: apagada por defecto, solo en fechas, una vez por sesión, sin presión ni descuento inventado", async () => {
    expect(negocio.temporada.activa).toBe(false);
    expect(temporadaVigente(negocio.temporada)).toBe(false);
    const config = { ...negocio.temporada, activa: true, desde: "2026-12-01", hasta: "2027-01-02" };
    expect(temporadaVigente(config, "2026-11-30")).toBe(false);
    expect(temporadaVigente(config, "2027-01-02")).toBe(true);
    const ver = (ruta = "/", hoy = "2026-12-08") => render(<MemoryRouter initialEntries={[ruta]}><PromoTemporada config={config} hoy={hoy} retraso={0} /></MemoryRouter>);

    ver("/checkout"); await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("dialog")).toBeNull(); cleanup();

    ver();
    const d = await screen.findByRole("dialog", { name: "Vestidos para cada celebración" });
    expect(d.textContent).toContain("[Pendiente: porcentaje o precio de la oferta]");
    expect(d.textContent).not.toMatch(/últimas|quedan|termina en|\d+\s*%/i);
    fireEvent.click(within(d).getByRole("button", { name: "Ahora no" }));
    cleanup();

    ver(); await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("dialog")).toBeNull();                    // ya se mostró en esta sesión
  });

  it("la oferta espera a que la clienta decida sobre las cookies (no se encima al aviso)", async () => {
    localStorage.clear();
    const config = { ...negocio.temporada, activa: true, desde: "2026-12-01", hasta: "2027-01-02" };
    render(<MemoryRouter><PromoTemporada config={config} hoy="2026-12-08" retraso={0} /></MemoryRouter>);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => { rechazar(); window.dispatchEvent(new Event("vela-consentimiento")); });
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });

  it("el panel de eventos GA4 del prototipo no existe en la tienda real", async () => {
    montar("/");
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId("boton-ga4")).toBeNull();
    expect(screen.queryByText(/Eventos GA4/)).toBeNull();
  });
});
