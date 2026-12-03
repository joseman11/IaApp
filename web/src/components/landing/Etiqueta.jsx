import { motion, useReducedMotion } from "motion/react";
import { RESORTES } from "../../config/theme.js";

/** Encabezado de sección entre paréntesis. El contenedor decide si es sticky. */
export default function Etiqueta({ children }) {
  const reducido = useReducedMotion();
  return (
    <motion.h2
      initial={reducido ? false : { y: 24 }}
      whileInView={{ y: 0 }}
      transition={RESORTES.etiqueta}
      className="t-etiqueta whitespace-nowrap"
    >
      ({children})
    </motion.h2>
  );
}
