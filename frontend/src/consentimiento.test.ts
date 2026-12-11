/** Consent Mode con un ID de GA4 ficticio (solo en esta prueba; el real sigue [PENDIENTE]). */
import { afterAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => { vi.stubEnv("VITE_GA_ID", "G-PRUEBA0000"); vi.stubEnv("VITE_DEMO", "0"); vi.stubEnv("VITE_MODO_PRUEBAS", "0"); });
afterAll(() => vi.unstubAllEnvs());

const { iniciarConsentMode, guardarConsentimiento, evento } = await import("./lib/analytics");
const scriptGA = () => document.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]');
const capa = () => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>));

describe("Consent Mode", () => {
  it("todo denegado por defecto y GA4 no se descarga antes de aceptar", () => {
    localStorage.clear();
    iniciarConsentMode();
    expect(capa()[0]).toEqual(["consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", wait_for_update: 500 }]);
    expect(scriptGA()).toHaveLength(0);
    expect(evento("view_item", { value: 1 })).toBe(false);
    expect(capa().some((c) => c[0] === "event")).toBe(false);
  });
  it("al rechazar se actualiza a denegado y sigue sin descargarse", () => {
    guardarConsentimiento(false);
    expect(capa().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }]);
    expect(scriptGA()).toHaveLength(0);
  });
  it("al aceptar se concede la analítica, se descarga GA4 una vez y salen los eventos", () => {
    guardarConsentimiento(true);
    guardarConsentimiento(true);
    expect(capa()).toContainEqual(["consent", "update", { analytics_storage: "granted" }]);
    expect(capa()).toContainEqual(["config", "G-PRUEBA0000", { send_page_view: false }]);
    expect(scriptGA()).toHaveLength(1);
    expect(evento("view_item", { value: 1 })).toBe(true);
    expect(capa().at(-1)).toEqual(["event", "view_item", { currency: "USD", value: 1 }]);
  });
});
