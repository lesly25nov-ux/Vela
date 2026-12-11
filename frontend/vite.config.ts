/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const CONTENT = resolve(import.meta.dirname, "../content");

/** Expone el catálogo como módulo virtual con SOLO los productos activos y completos
 *  (los borradores nunca llegan al navegador ni a los buscadores). */
function catalogo(): Plugin {
  const id = "virtual:catalogo";
  return {
    name: "vela-catalogo",
    resolveId: (s) => (s === id ? "\0" + id : undefined),
    load(s) {
      if (s !== "\0" + id) return;
      this.addWatchFile(resolve(CONTENT, "catalogo.json"));
      this.addWatchFile(resolve(CONTENT, "negocio.json"));
      const cat = JSON.parse(readFileSync(resolve(CONTENT, "catalogo.json"), "utf-8"));
      const negocio = JSON.parse(readFileSync(resolve(CONTENT, "negocio.json"), "utf-8"));
      const productos = cat.productos
        .filter((p: { estado: string; pendientes: string[] }) => p.estado === "activo" && p.pendientes.length === 0)
        .map(({ pendientes: _p, boceto_pendientes: _b, ...p }: Record<string, unknown>) => p);
      const usadas = new Set(productos.map((p: { categoria: string }) => p.categoria));
      const categorias = cat.categorias.filter((c: { slug: string }) => usadas.has(c.slug));
      return `export const productos = ${JSON.stringify(productos)};
export const categorias = ${JSON.stringify(categorias)};
export const negocio = ${JSON.stringify(negocio)};`;
    },
  };
}

export default defineConfig({
  plugins: [catalogo(), react(), tailwind()],
  server: { port: 5173 },
  build: { target: "es2022", cssCodeSplit: true },
  test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"] },
});
