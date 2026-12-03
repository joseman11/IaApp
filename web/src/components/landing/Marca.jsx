import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/** Palabra ajustada al ancho exacto de su contenedor, en una sola línea. */
export default function Marca({ texto, animada = false, className = "" }) {
  const caja = useRef(null);
  const linea = useRef(null);
  const [cuerpo, setCuerpo] = useState(null);
  const reducido = useReducedMotion();

  useLayoutEffect(() => {
    let vivo = true;
    const medir = () => {
      if (!vivo || !linea.current) return;
      const actual = parseFloat(getComputedStyle(linea.current).fontSize);
      const ancho = linea.current.offsetWidth;
      if (ancho) setCuerpo((actual * caja.current.clientWidth) / ancho);
    };
    medir();
    document.fonts.ready.then(medir);
    const observador = new ResizeObserver(medir);
    observador.observe(caja.current);
    return () => {
      vivo = false;
      observador.disconnect();
    };
  }, []);

  return (
    <div ref={caja} aria-hidden="true" className={`pointer-events-none w-full select-none ${className}`}>
      <span
        ref={linea}
        className="block w-max font-display leading-[0.74] font-extrabold tracking-[-0.045em] whitespace-nowrap"
        style={{ fontSize: cuerpo ?? "26vw" }}
      >
        {[...texto].map((letra, indice) => (
          <motion.span
            key={indice}
            className="inline-block"
            initial={animada && !reducido ? { y: "60%", opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: indice * 0.04 }}
          >
            {letra}
          </motion.span>
        ))}
      </span>
    </div>
  );
}
