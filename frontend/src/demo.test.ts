import { beforeEach, describe, expect, it } from "vitest";
import { cotizar, crearPedido, seguimiento, simularPago } from "./lib/demo";
import { productos } from "./lib/catalogo";

const v = productos[0].variantes[1];
const precio = productos[0].precio;

describe("prototipo sin servidor (mismas reglas que la API)", () => {
  beforeEach(() => localStorage.clear());
  it("envío sin tarifa confirmada: no se suma (por confirmar) e IVA incluido como el servidor", () => {
    const chimborazo = cotizar({ items: [{ sku: v.sku, cantidad: 1 }], zona_envio: "nacional", provincia: "Chimborazo" });
    expect(chimborazo.zona_envio).toBe("riobamba");
    expect(chimborazo.envio).toBe("0.00");
    expect(chimborazo.total).toBe(precio.toFixed(2));
    expect(chimborazo.iva_incluido).toBe((Math.round((precio - precio / 1.15) * 100) / 100).toFixed(2));
    expect(cotizar({ items: [{ sku: v.sku, cantidad: 1 }], zona_envio: "nacional", provincia: "Pichincha" }).zona_envio).toBe("nacional");
    expect(cotizar({ items: [{ sku: v.sku, cantidad: 1 }], zona_envio: "retiro" }).envio).toBe("0.00");
  });
  it("crea el pedido, simula el pago y permite seguirlo solo con código + correo", () => {
    const r = crearPedido({ items: [{ sku: v.sku, cantidad: 1 }], cliente: { nombre: "Ana", correo: "Ana@Example.com", telefono: "0991234567" },
      envio: { zona: "retiro" }, metodo_pago: "tarjeta" });
    expect(r.codigo).toMatch(/^VEL-[A-Z0-9]{8}$/);
    expect(r.url_pago).toContain("/pedido/pago-demo");
    expect(seguimiento(r.codigo, "ana@example.com").estado).toBe("pendiente_pago");
    simularPago(r.codigo, true);
    expect(seguimiento(r.codigo, "ana@example.com").estado).toBe("pagado");
    expect(() => seguimiento(r.codigo, "otra@example.com")).toThrow();
  });
  it("no acepta efectivo con envío a domicilio", () => {
    expect(() => crearPedido({ items: [{ sku: v.sku, cantidad: 1 }], cliente: { nombre: "A", correo: "a@b.co", telefono: "0991234567" },
      envio: { zona: "nacional", provincia: "Azuay" }, metodo_pago: "efectivo_local" })).toThrow(/efectivo/);
  });
});
