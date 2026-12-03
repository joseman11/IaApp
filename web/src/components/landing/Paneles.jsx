import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { PROBLEMAS } from "../../config/content.js";
import { MEDIA, RESORTES } from "../../config/theme.js";
import { useMedia } from "../../lib/useMedia.js";
import Rombo from "../ui/Rombo.jsx";
import Laptop from "./Laptop.jsx";

/* Cada hoja es sticky dentro del mismo contenedor: la siguiente cubre a la
   anterior. En pantallas muy bajas se desactiva para no recortar contenido. */
const HOJA = "sticky top-0 min-h-svh tab:p-e2 [@media(max-height:640px)]:relative";

function Problema({ nombre, fondo, imagen, alt, datos }) {
  const escritorio = useMedia(MEDIA.escritorio);
  const reducido = useReducedMotion();
  const naranja = fondo === "naranja";

  const pieza = (desde) => ({
    variants: {
      fuera: reducido ? {} : escritorio ? desde : { scale: 0.9 },
      dentro: { x: 0, y: 0, scale: 1 },
    },
    transition: RESORTES.panel,
  });

  return (
    <motion.article
      initial="fuera"
      whileInView="dentro"
      viewport={{ once: true, amount: 0.35 }}
      className={HOJA}
    >
      <div
        className={`flex min-h-svh flex-col justify-center gap-e3 overflow-clip px-e2 pt-[128px] pb-e2 tab:min-h-[calc(100svh-48px)] tab:rounded-bloque tab:px-e3 tab:pt-[160px] tab:pb-e3 desk:flex-row desk:items-center desk:justify-between desk:gap-e4 desk:py-e5 desk:pr-e3 desk:pl-e6 ${
          naranja ? "bg-naranja text-negro" : "bg-negro text-blanco"
        }`}
      >
        <div className="w-full desk:max-w-[420px]">
          <motion.div {...pieza({ x: -192, scale: 0.9 })}>
            <p className="t-etiqueta">(PROBLEMA)</p>
            <h2 className={`t-grande mt-4 ${naranja ? "text-blanco" : ""}`}>{nombre}</h2>
          </motion.div>
          <div className="mt-e2 flex items-center justify-between tab:mt-e3 desk:mt-e4">
            <Rombo tamano={24} color="bg-blanco" {...pieza({ x: 96, scale: 0.1 })} />
            <motion.div {...pieza({ x: -96, scale: 0.9 })}>
              <Link
                to="/panel"
                aria-label={`Probar ${nombre.toLowerCase()} en el panel`}
                className="t-cuerpo inline-block py-2 underline decoration-2 underline-offset-8 hover:no-underline focus-visible:outline-blanco"
              >
                Probar en el panel
              </Link>
            </motion.div>
          </div>
          <motion.dl {...pieza({ x: -96, scale: 0.9 })} className="t-etiqueta mt-e2 space-y-4 tab:mt-e3 desk:mt-e4">
            {datos.map(([dato, valor]) => (
              <div key={dato} className="flex justify-between gap-e2">
                <dt>{dato}:</dt>
                <dd className="text-right">{valor}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
        <motion.div
          {...pieza({ x: 196, y: 24, scale: 0.9 })}
          className="mx-auto w-full max-w-[min(680px,70svh)] desk:mx-0 desk:max-w-[min(760px,100svh)] desk:flex-1"
        >
          <Laptop imagen={imagen} alt={alt} />
        </motion.div>
      </div>
    </motion.article>
  );
}

export default function Paneles() {
  return (
    <section aria-label="Problemas que resuelve">
      {PROBLEMAS.map((problema) => (
        <Problema key={problema.nombre} {...problema} />
      ))}
      <div className={HOJA}>
        <Link
          to="/panel"
          className="group flex min-h-svh items-center justify-center bg-naranja p-e2 focus-visible:outline-offset-[-12px] tab:min-h-[calc(100svh-48px)] tab:rounded-bloque"
        >
          <span className="t-cta rounded-full border-2 border-transparent px-e3 py-e3 text-center text-blanco transition-colors duration-200 group-hover:border-negro group-hover:bg-negro tab:px-e6 tab:py-e4">
            Abrir panel
          </span>
        </Link>
      </div>
    </section>
  );
}
