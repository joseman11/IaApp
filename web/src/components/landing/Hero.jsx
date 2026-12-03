import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HERO } from "../../config/content.js";
import { MEDIA, RESORTES } from "../../config/theme.js";
import { useMedia } from "../../lib/useMedia.js";
import Credencial from "../credential/Credencial.jsx";
import Rombo from "../ui/Rombo.jsx";
import Marca from "./Marca.jsx";

export default function Hero() {
  const seccion = useRef(null);
  const reducido = useReducedMotion();
  // En teléfono la credencial va en el flujo: con parallax, el texto la invadiría.
  const quieto = useMedia(MEDIA.telefono) || reducido;
  const { scrollYProgress } = useScroll({ target: seccion, offset: ["start start", "end start"] });
  // Menú y descripción se quedan atrás respecto al scroll; la marca, un poco más.
  const desfaseMenu = useTransform(scrollYProgress, [0, 1], ["0svh", quieto ? "0svh" : "38svh"]);
  const desfaseMarca = useTransform(scrollYProgress, [0, 1], ["0svh", quieto ? "0svh" : "56svh"]);

  const entrada = (desde, delay) => ({
    initial: reducido ? false : { y: desde, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { ...RESORTES.hero, delay },
  });

  return (
    <section
      ref={seccion}
      id="inicio"
      aria-labelledby="titulo-inicio"
      className="relative flex min-h-svh flex-col justify-between gap-e2 p-e2"
    >
      <h1 id="titulo-inicio" className="sr-only">
        {HERO.titulo}
      </h1>
      <motion.div
        style={{ y: desfaseMenu }}
        className="flex flex-col gap-e3 pt-e6 tab:px-e3 tab:pt-[160px] desk:gap-e2 desk:px-e6 desk:pt-[clamp(24px,9svh,151px)] wide:flex-row wide:justify-between wide:pr-e2"
      >
        <div>
          <ul className="t-principal leading-none">
            {HERO.menu.map((item, indice) => (
              <motion.li key={item.texto} {...entrada(-96, indice * 0.2)}>
                <Link to={item.destino} className="inline-block transition-colors duration-150 hover:text-naranja">
                  {item.texto}
                </Link>
              </motion.li>
            ))}
          </ul>
          <motion.div {...entrada(96, 0.8)} className="t-cuerpo mt-e2 flex flex-wrap gap-x-e2 gap-y-3">
            {HERO.enlaces.map((item) => (
              <Link
                key={item.texto}
                to={item.destino}
                className="py-1 text-naranja-aa underline-offset-4 hover:underline tab:text-naranja"
              >
                {item.texto}
              </Link>
            ))}
          </motion.div>
        </div>
        <motion.div
          {...entrada(96, 1)}
          className="flex items-end justify-between gap-e2 tab:max-w-[400px] wide:mt-[96px] wide:w-[232px] wide:flex-col wide:items-start"
        >
          <p className="t-cuerpo">{HERO.descripcion}</p>
          <Rombo tamano={48} className="m-2">
            <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-blanco stroke-2">
              <path d="m6 6 6 5 6-5M6 13l6 5 6-5" />
            </svg>
          </Rombo>
        </motion.div>
      </motion.div>
      <Credencial seccion={seccion} />
      <motion.div style={{ y: desfaseMarca }} className="text-naranja">
        <Marca texto={HERO.marca} animada />
      </motion.div>
    </section>
  );
}
