import { ALGORITMOS } from "../../config/content.js";
import Rombo from "../ui/Rombo.jsx";
import Etiqueta from "./Etiqueta.jsx";

export default function Algoritmos() {
  return (
    <section
      id="algoritmos"
      tabIndex={-1}
      className="px-e2 pt-e7 pb-e6 outline-none tab:px-e4 desk:flex desk:flex-row-reverse desk:gap-e3 desk:px-[160px] desk:pr-e3"
    >
      <div className="mb-e3 desk:mb-0 desk:w-28 desk:shrink-0">
        <div className="desk:sticky desk:top-e7">
          <Etiqueta>ALGORITMOS</Etiqueta>
        </div>
      </div>
      <ul className="min-w-0 desk:flex-1">
        {ALGORITMOS.map(({ nombre, tipo, criterio }) => (
          <li
            key={nombre}
            className="relative grid gap-4 border-b-2 border-negro py-e3 first:pt-0 tab:grid-cols-[1fr_1.1fr_1.5fr_48px] tab:items-start tab:gap-e2"
          >
            <p className="t-etiqueta pt-1 tab:order-first">{tipo}</p>
            <h3 className="t-seccion order-first tab:order-none">{nombre}</h3>
            <p className="pr-e4 text-[18px] leading-snug tab:pr-0">{criterio}</p>
            <Rombo tamano={18} className="absolute right-1 bottom-e3 tab:static tab:mt-2 tab:justify-self-end" />
          </li>
        ))}
      </ul>
    </section>
  );
}
