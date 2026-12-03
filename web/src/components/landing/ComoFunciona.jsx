import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { COMO_FUNCIONA } from "../../config/content.js";
import { MEDIA } from "../../config/theme.js";
import { useMedia } from "../../lib/useMedia.js";
import Rombo from "../ui/Rombo.jsx";
import Etiqueta from "./Etiqueta.jsx";

function Parrafo({ children }) {
  // La caja medida nunca se transforma: si lo hiciera, alteraría su propio progreso.
  const caja = useRef(null);
  const telefono = useMedia(MEDIA.telefono);
  const reducido = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: caja, offset: ["start end", "end end"] });
  const escala = useTransform(scrollYProgress, [0, 1], [0.1, 1]);
  const opacidad = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const subida = useTransform(scrollYProgress, [0, 1], [telefono ? 240 : 480, 0]);

  return (
    <div
      ref={caja}
      className="flex flex-col gap-e3 tab:flex-row-reverse tab:items-start tab:justify-between"
    >
      <motion.p
        style={reducido ? undefined : { scale: escala, opacity: opacidad }}
        className="t-entradilla tab:w-[80%] desk:w-[70%]"
      >
        {children}
      </motion.p>
      <Rombo tamano={24} style={{ width: 24, height: 24, ...(reducido ? {} : { y: subida, scale: escala }) }} />
    </div>
  );
}

export default function ComoFunciona() {
  return (
    <section
      id="como-funciona"
      tabIndex={-1}
      className="relative px-e2 pt-e7 pb-e6 outline-none tab:px-e4 desk:px-[160px]"
    >
      <div className="pointer-events-none z-10 tab:sticky tab:top-e7">
        <Etiqueta>CÓMO FUNCIONA</Etiqueta>
      </div>
      <div className="mt-e6 space-y-e7">
        {COMO_FUNCIONA.map((texto) => (
          <Parrafo key={texto}>{texto}</Parrafo>
        ))}
      </div>
    </section>
  );
}
