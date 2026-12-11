import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import { CarritoProvider } from "./features/cart/CarritoContext";
import { iniciarConsentMode } from "./lib/analytics";
import "./estilos.css";

iniciarConsentMode();   // Consent Mode: todo denegado hasta que la clienta decida

const raiz = document.getElementById("app")!;
const arbol = (
  <StrictMode>
    <BrowserRouter>
      <CarritoProvider><App /></CarritoProvider>
    </BrowserRouter>
  </StrictMode>
);
// Se «hidrata» solo si el HTML prerenderizado es de esta misma ruta. Si el servidor entregó otra página
// (404.html, fallback) o una página que se arma en el navegador, se monta desde cero.
const sinBarra = (r: string) => (r.length > 1 ? r.replace(/\/$/, "") : r);
if (raiz.hasChildNodes() && sinBarra(raiz.dataset.ruta ?? "") === sinBarra(location.pathname)) hydrateRoot(raiz, arbol);
else { raiz.replaceChildren(); createRoot(raiz).render(arbol); }
