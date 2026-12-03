import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { MODULOS_LANDING } from "../../config/content.js";
import { MODULOS } from "../../config/modulos.js";
import { MEDIA, RESORTES } from "../../config/theme.js";
import { useMedia } from "../../lib/useMedia.js";
import Rombo from "../ui/Rombo.jsx";
import Etiqueta from "./Etiqueta.jsx";

function Numero({ valor, escala }) {
  return (
    <div aria-hidden="true" className="relative grid size-60 place-items-center">
      <motion.div style={{ scale: escala }} className="absolute">
        <Rombo tamano={160} lento />
      </motion.div>
      <span className="relative font-display text-[240px] leading-none font-medium text-blanco">{valor}</span>
    </div>
  );
}

export default function Modulos() {
  const seccion = useRef(null);
  const cajas = useRef([]);
  const [activo, setActivo] = useState(0);
  const telefono = useMedia(MEDIA.telefono);
  const reducido = useReducedMotion();
  const { scrollY } = useScroll();
  const { scrollYProgress } = useScroll({ target: seccion, offset: ["start center", "end center"] });
  const escala = useTransform(scrollYProgress, [0, 1], [1, reducido ? 1 : 0.8]);

  // El número es el del último módulo cuyo borde superior cruzó la mitad del viewport.
  useMotionValueEvent(scrollY, "change", () => {
    const mitad = window.innerHeight / 2;
    const cruzados = cajas.current.filter((caja) => caja && caja.getBoundingClientRect().top <= mitad);
    setActivo(Math.max(0, cruzados.length - 1));
  });

  return (
    <section
      ref={seccion}
      id="modulos"
      tabIndex={-1}
      className="px-e2 pt-e7 pb-e5 outline-none tab:px-e4 desk:px-[160px]"
    >
      <Etiqueta>MÓDULOS</Etiqueta>
      <div className="mt-e4 tab:flex tab:gap-e3 desk:gap-e6">
        {!telefono && (
          <div className="shrink-0">
            <div className="sticky top-[224px]">
              <Numero valor={activo + 1} escala={escala} />
            </div>
          </div>
        )}
        <ol className="min-w-0 flex-1 space-y-e4 tab:space-y-0">
          {MODULOS.map(({ nombre }, indice) => (
            <motion.li
              key={nombre}
              ref={(nodo) => {
                cajas.current[indice] = nodo;
              }}
              initial="fuera"
              whileInView="dentro"
              viewport={{ amount: 0.15 }}
              className="flex gap-e2 tab:block tab:min-h-svh"
            >
              {telefono && (
                <div aria-hidden="true" className="shrink-0">
                  <div className="sticky top-e5 mt-1 grid size-12 place-items-center">
                    <Rombo tamano={34} lento className="absolute" />
                    <span className="relative font-display text-[48px] leading-none font-medium">{indice + 1}</span>
                  </div>
                </div>
              )}
              <motion.div
                variants={{
                  fuera: reducido ? {} : { y: telefono ? 48 : 192, scale: 0.9 },
                  dentro: { y: 0, scale: 1 },
                }}
                transition={RESORTES.panel}
                className="max-w-[640px] tab:pt-10"
              >
                <h3 className="t-tarjeta">{nombre}</h3>
                <p className="t-cuerpo mt-e2">{MODULOS_LANDING[indice]}</p>
              </motion.div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
