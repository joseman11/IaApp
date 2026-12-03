import { useEffect } from "react";
import Algoritmos from "../components/landing/Algoritmos.jsx";
import Barra from "../components/landing/Barra.jsx";
import ComoFunciona from "../components/landing/ComoFunciona.jsx";
import Hero from "../components/landing/Hero.jsx";
import Modulos from "../components/landing/Modulos.jsx";
import Paneles from "../components/landing/Paneles.jsx";
import Pie from "../components/landing/Pie.jsx";
import { useScrollRuta } from "../lib/useScrollRuta.js";

export default function Landing() {
  useScrollRuta();
  useEffect(() => {
    document.title = "IaApp · Sistema experto de búsqueda y optimización";
  }, []);

  return (
    <>
      <Barra />
      {/* Opaco y por encima del pie; el margen inferior es el hueco que lo revela. */}
      <main className="relative z-10 mb-[100svh] bg-blanco">
        <Hero />
        <Paneles />
        <ComoFunciona />
        <Algoritmos />
        <Modulos />
      </main>
      <Pie />
    </>
  );
}
