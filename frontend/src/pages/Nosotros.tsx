import { Link } from "react-router";
import { Encabezado, FotoSitio, Icono, Migas, type NombreIcono } from "../components/Ui";
import { negocio } from "../lib/catalogo";
import { Seo, ldMigas } from "../lib/seo";

/** Textos tomados del sitio en PDF entregado por el equipo de VELA. */
const VALORES: { nombre: string; icono: NombreIcono; texto: string }[] = [
  { nombre: "Elegancia", icono: "chispa", texto: "Diseños sencillos y bien pensados que elevan cualquier momento del día." },
  { nombre: "Feminidad", icono: "corazon", texto: "Siluetas, colores y detalles que celebran la forma de ser de cada mujer." },
  { nombre: "Comodidad", icono: "sol", texto: "Telas frescas y cortes que acompañan tu ritmo, de la mañana a la noche." },
  { nombre: "Confianza", icono: "escudo", texto: "Una compra clara y cercana, con asesoría de talla cuando la necesites." },
];

export default function Nosotros() {
  return (
    <>
      <Seo titulo="Nosotros | VELA, vestidos casuales para mujer" ruta="/nosotros"
        descripcion="VELA es una propuesta de moda femenina de vestidos casuales que combinan comodidad, versatilidad y elegancia para la mujer ecuatoriana."
        jsonLd={[ldMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Nosotros", ruta: "/nosotros" }])]} />
      <div className="contenedor">
        <Migas items={[{ nombre: "Inicio", ruta: "/" }, { nombre: "Nosotros" }]} />
        <section className="grid items-center gap-12 pb-20 md:grid-cols-2">
          <div>
            <Encabezado sobre="Sobre VELA" titulo="Moda que acompaña tu esencia" />
            <div className="space-y-5 text-lg leading-relaxed text-humo">
              <p>VELA es una propuesta de moda femenina enfocada en ofrecer vestidos casuales que permitan a cada mujer expresar su personalidad a través de su estilo. Nuestra colección reúne diferentes diseños, colores y siluetas que combinan comodidad, versatilidad y elegancia para acompañar a las mujeres en sus actividades cotidianas y ocasiones especiales.</p>
              <p>Nuestra finalidad es brindar una experiencia de compra sencilla, cercana y agradable, ayudando a cada clienta a encontrar un vestido con el que se sienta cómoda y segura.</p>
            </div>
            <Link to="/vestidos" className="boton mt-9">Ver la colección</Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FotoSitio nombre="nosotros-1" alt="Mujer con vestido casual de tono claro" ancho={266} alto={352} className="aspect-[3/4] w-full rounded-t-full rounded-b-3xl object-cover" />
            <FotoSitio nombre="nosotros-2" alt="Mujer con vestido de verano en exterior" ancho={260} alto={352} className="mt-10 aspect-[3/4] w-full rounded-3xl object-cover" />
            <FotoSitio nombre="nosotros-3" alt="Detalle de vestidos de la colección VELA" ancho={556} alto={228} className="col-span-2 aspect-[5/2] w-full rounded-3xl object-cover" />
          </div>
        </section>
      </div>

      <section className="bg-lino/70 py-20" aria-labelledby="titulo-valores">
        <div className="contenedor">
          <p className="sobretitulo mb-4">Lo que nos mueve</p>
          <h2 id="titulo-valores" className="text-5xl sm:text-6xl">Nuestros <em>valores</em></h2>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALORES.map((v) => (
              <li key={v.nombre} className="tarjeta">
                <span className="grid size-12 place-items-center rounded-full bg-rosa text-vino"><Icono nombre={v.icono} /></span>
                <h3 className="mt-5 font-serif text-3xl">{v.nombre}</h3>
                <p className="mt-2 text-sm leading-relaxed text-humo">{v.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="contenedor py-20">
        <div className="rounded-[2.5rem] bg-vino px-6 py-16 text-center text-perla sm:px-12">
          <h2 className="mx-auto max-w-2xl text-4xl sm:text-5xl">Cada vestido {negocio.nombre} busca que te sientas <em className="!text-oro">cómoda y segura</em>, en tu día y en tu momento.</h2>
          <Link to="/vestidos" className="boton-perla mt-9">Encontrar mi vestido</Link>
        </div>
      </section>
    </>
  );
}
