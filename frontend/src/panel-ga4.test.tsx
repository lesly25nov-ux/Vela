/** Panel visible de eventos GA4 del prototipo (VITE_DEMO=1). */
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => { vi.stubEnv("VITE_DEMO", "1"); vi.stubEnv("VITE_GA_ID", "G-NOSEUSA000"); });
afterAll(() => vi.unstubAllEnvs());

const { act, cleanup, fireEvent, render, screen, within } = await import("@testing-library/react");
const { MemoryRouter } = await import("react-router");
const { default: App } = await import("./App");
const { default: PanelGA4 } = await import("./demo/PanelGA4");
const { CarritoProvider } = await import("./features/cart/CarritoContext");
const { evento, guardarConsentimiento, itemGA, limpiarParametros } = await import("./lib/analytics");
const { productos } = await import("./lib/catalogo");

const gtag = vi.fn();
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); window.__velaEventos = []; gtag.mockClear();
  window.gtag = gtag; window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});
afterEach(() => cleanup());

const contador = () => screen.getByTestId("contador-ga4").textContent;

describe("panel de eventos GA4 (solo prototipo)", () => {
  it("existe en el prototipo: botón «GA4 · n» abajo a la izquierda", async () => {
    render(<MemoryRouter><CarritoProvider><App /></CarritoProvider></MemoryRouter>);
    const b = await screen.findByTestId("boton-ga4");
    expect(b.textContent).toMatch(/^GA4 · \d+$/);
    expect(b.className).toMatch(/fixed.*bottom-4.*left-4/);
  });

  it("sin consentimiento no registra nada y lo dice", async () => {
    render(<PanelGA4 />);
    expect(evento("view_item", { value: 30 })).toBe(false);
    expect(contador()).toBe("0");
    act(() => guardarConsentimiento(false));
    expect(evento("add_to_cart", { value: 30 })).toBe(false);
    fireEvent.click(screen.getByTestId("boton-ga4"));
    expect(screen.getByTestId("estado-ga4").textContent).toContain("Analítica: no (rechazada)");
    expect(screen.getByRole("status").textContent).toContain("rechazó las cookies de analítica: no se registra ningún evento");
    expect(screen.getByTestId("lista-ga4").textContent).toContain("Todavía no hay eventos");
    expect(window.__velaEventos).toEqual([]);
  });

  it("con consentimiento: el contador sube y el JSON es exactamente lo que se enviaría a GA4, sin enviar nada", () => {
    render(<PanelGA4 />);
    act(() => guardarConsentimiento(true));
    act(() => { (document.querySelector('[data-testid="boton-ga4"]') as HTMLElement).click(); });   // abrir y limpiar la vista inicial
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar panel de eventos" }));
    expect(contador()).toBe("0");
    const p = productos[0];
    const entrada = { value: p.precio, items: [itemGA(p, p.variantes[0])], correo: "valeria@example.com" };
    act(() => { evento("view_item", entrada); });
    expect(contador()).toBe("1");
    act(() => { evento("whatsapp_click", { ubicacion: "ficha", palabra: "TALLA" }); });
    act(() => { evento("page_view", { page_path: "/" }); });
    expect(contador()).toBe("3");

    fireEvent.click(screen.getByTestId("boton-ga4"));
    const panel = screen.getByRole("region", { name: "Eventos GA4 (solo prototipo)" });
    expect(within(panel).getByTestId("estado-ga4").textContent).toBe("Analítica: sí · Envío: simulado · Eventos: 3");
    expect(panel.textContent).toContain("ID de GA4 [Pendiente] (G-XXXXXXXXXX): en el prototipo no se envía nada a Google Analytics. Sin consentimiento no se registra ningún evento.");
    const json = within(panel).getAllByTestId("json-ga4").map((x) => x.textContent);
    // El más reciente arriba; el JSON coincide con gtag("event", "view_item", params) de la tienda real.
    expect(within(panel).getAllByRole("listitem").map((li) => li.textContent!.split(/\d{2}:\d{2}/)[0])).toEqual(["page_view", "whatsapp_click", "view_item"]);
    expect(json[2]).toBe(JSON.stringify(limpiarParametros("view_item", { currency: "USD", ...entrada }), null, 2));
    expect(JSON.parse(json[2]!)).toEqual(window.__velaEventos![0].params);
    expect(json[2]).not.toContain("valeria");
    expect(gtag).not.toHaveBeenCalled();                                  // en el prototipo nada sale hacia Google
  });

  it("cerrar (X y Esc), minimizar, limpiar y recordar el estado al cambiar de página", () => {
    const { unmount } = render(<PanelGA4 />);
    act(() => guardarConsentimiento(true));
    act(() => { evento("search", { search_term: "blusa" }); });
    fireEvent.click(screen.getByTestId("boton-ga4"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("panel-ga4")).toBeNull();
    fireEvent.click(screen.getByTestId("boton-ga4"));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar panel de eventos" }));
    expect(screen.queryByTestId("panel-ga4")).toBeNull();
    fireEvent.click(screen.getByTestId("boton-ga4"));
    fireEvent.click(screen.getByRole("button", { name: "Minimizar panel" }));
    expect(screen.getByRole("region", { name: /minimizado/ }).textContent).toContain("Eventos GA4 · 2");   // page_view al aceptar + search
    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    unmount();                                                            // cambio de página / recarga
    render(<PanelGA4 />);
    expect(screen.getByTestId("panel-ga4")).toBeTruthy();                 // sigue abierto
    expect(screen.getByTestId("lista-ga4").textContent).toContain("search");
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(screen.getByTestId("estado-ga4").textContent).toContain("Eventos: 0");
  });

  it("guía de eventos: explica cada evento para VELA, cómo probarlo y marca los ya vistos", async () => {
    const { GUIA_EVENTOS } = await import("./lib/guiaEventos");
    guardarConsentimiento(true);
    render(<MemoryRouter><PanelGA4 /></MemoryRouter>);
    act(() => { evento("select_size", { item_id: "P11", item_name: "Vestido Perla", item_variant: "M · Azul marino" }); });
    fireEvent.click(screen.getByTestId("boton-ga4"));
    expect(screen.getByTestId("lista-ga4").textContent).toContain("Elegir talla");
    fireEvent.click(screen.getByRole("tab", { name: /Guía de eventos/ }));
    const guia = screen.getByTestId("guia-ga4");
    for (const g of GUIA_EVENTOS) expect(guia.textContent).toContain(g.evento);
    const fila = within(guia).getByText("select_size").closest("li")!;
    expect(fila.textContent).toContain("✓ visto");
    expect(within(guia).getByText("purchase").closest("li")!.textContent).toContain("pendiente");
  });
});
