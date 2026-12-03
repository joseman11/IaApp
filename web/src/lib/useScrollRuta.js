import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const clave = (key) => `iaapp:scroll:${key}`;

/**
 * Anclas y atrás/adelante en la landing. Al volver restaura la posición;
 * al seguir un ancla se desplaza hasta la sección.
 */
export function useScrollRuta() {
  const { key, hash } = useLocation();
  const tipo = useNavigationType();

  useEffect(() => {
    const previo = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = previo;
    };
  }, []);

  useLayoutEffect(() => {
    const guardada = tipo === "POP" ? sessionStorage.getItem(clave(key)) : null;
    const destino = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (guardada !== null) {
      window.scrollTo(0, Number(guardada));
    } else if (destino) {
      const suave = tipo !== "POP" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      destino.scrollIntoView({ behavior: suave ? "smooth" : "auto" });
      destino.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
    }

    const guardar = () => sessionStorage.setItem(clave(key), String(window.scrollY));
    window.addEventListener("scroll", guardar, { passive: true });
    return () => window.removeEventListener("scroll", guardar);
  }, [key, hash, tipo]);
}
