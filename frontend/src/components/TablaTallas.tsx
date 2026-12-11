import { negocio } from "../lib/catalogo";
import { Pendiente } from "./Ui";

const MEDIDAS = ["busto", "cintura", "cadera", "largo"] as const;

/** Tabla de medidas por talla. Las medidas salen de content/negocio.json → guia_tallas.medidas.
 *  Mientras el equipo no las entregue, la tabla muestra «—» y un recuadro [Pendiente]. */
export function TablaTallas() {
  const { unidad, medidas, tallas: TALLAS } = negocio.guia_tallas;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Medidas por talla en {unidad}</caption>
          <thead>
            <tr className="border-b border-noche">
              <th scope="col" className="py-2 pr-2 font-medium">Talla</th>
              {MEDIDAS.map((m) => <th key={m} scope="col" className="px-2 py-2 font-medium capitalize">{m}<span className="sr-only"> en {unidad}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {TALLAS.map((t) => (
              <tr key={t} className="border-b border-linea">
                <th scope="row" className="py-3 pr-2 font-serif text-xl font-normal">{t}</th>
                {MEDIDAS.map((m) => <td key={m} className="px-2 py-3 text-humo">{medidas ? medidas[t][m] : <span aria-label="pendiente">—</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!medidas && (
        <p className="mt-4 border border-dashed border-oro-oscuro p-3 text-sm text-humo">
          <Pendiente>medidas en {unidad} de busto, cintura, cadera y largo para {TALLAS.join(", ")}</Pendiente>{" "}
          Mientras tanto, te ayudamos a elegir tu talla por WhatsApp.
        </p>
      )}
    </div>
  );
}
