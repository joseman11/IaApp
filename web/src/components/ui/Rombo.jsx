import { motion } from "motion/react";

/**
 * Rombo decorativo. La entrada (motion) y el giro continuo (CSS) van en
 * elementos distintos para que sus transformaciones no se pisen.
 */
export default function Rombo({
  tamano = 24,
  color = "bg-naranja",
  className = "",
  lento = false,
  children,
  ...entrada
}) {
  return (
    <motion.span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: tamano, height: tamano, ...entrada.style }}
      {...entrada}
    >
      <span
        className={`grid size-full place-items-center ${color} ${lento ? "animate-giro-lento" : "animate-giro"}`}
      >
        {children}
      </span>
    </motion.span>
  );
}
