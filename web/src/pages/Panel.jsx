import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Aviso } from "../components/ui/Bloques.jsx";
import Boton from "../components/ui/Boton.jsx";
import Rombo from "../components/ui/Rombo.jsx";
import { MODULOS, TIPOS } from "../config/modulos.js";
import { RESORTES } from "../config/theme.js";
import { useExperimento } from "../state/experimento.jsx";
import Carga from "./panel/Carga.jsx";
import Comparacion from "./panel/Comparacion.jsx";
import Inferencia from "./panel/Inferencia.jsx";
import Preguntas from "./panel/Preguntas.jsx";
import Trazas from "./panel/Trazas.jsx";
import Validacion from "./panel/Validacion.jsx";

const VISTAS = [Carga, Validacion, Preguntas, Inferencia, Trazas, Comparacion];
const ESTADOS = { listo: "Listo", error: "Con errores", pendiente: "Pendiente", bloqueado: "Bloqueado" };

function Navegacion() {
  const { paso, estados, bloqueos, ir } = useExperimento();
  const lista = useRef(null);

  // En móvil la lista se desplaza en horizontal: mantiene a la vista el paso actual.
  useEffect(() => {
    const contenedor = lista.current;
    const activo = contenedor.children[paso];
    contenedor.scrollTo({ left: activo.offsetLeft - contenedor.offsetLeft - 16 });
  }, [paso]);

  return (
    <nav aria-label="Módulos" className="min-w-0 desk:mt-e2">
      <ol
        ref={lista}
        className="relative flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] desk:flex-col desk:gap-1"
      >
        {MODULOS.map(({ nombre }, indice) => {
          const actual = indice === paso;
          return (
            <li key={nombre} className="shrink-0">
              <button
                type="button"
                aria-current={actual ? "step" : undefined}
                // Sigue siendo enfocable: al pulsarlo se explica qué falta.
                aria-disabled={bloqueos[indice] ? true : undefined}
                title={bloqueos[indice] ?? undefined}
                onClick={() => ir(indice)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-full px-4 text-left whitespace-nowrap transition-colors duration-150 focus-visible:outline-blanco focus-visible:shadow-none desk:min-h-15 desk:px-5 ${
                  actual
                    ? "bg-naranja text-negro"
                    : bloqueos[indice]
                      ? "cursor-not-allowed text-sutil"
                      : "text-blanco hover:bg-oscuro"
                }`}
              >
                <span className="w-4 text-[16px] tabular-nums">{indice + 1}</span>
                <span className="text-[18px] leading-tight font-semibold desk:text-[20px]">{nombre}</span>
                <span className={`ml-auto text-[14px] ${actual ? "" : "text-sutil"}`}>
                  {ESTADOS[estados[indice]]}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Lateral() {
  const { nombreArchivo, analisis, reiniciar } = useExperimento();
  return (
    <header className="sticky top-0 z-20 bg-negro p-3 text-blanco tab:top-e2 tab:mx-e2 tab:mt-e2 tab:rounded-[36px] desk:m-e2 desk:flex desk:h-[calc(100svh-48px)] desk:w-[320px] desk:shrink-0 desk:flex-col desk:overflow-y-auto desk:rounded-bloque desk:p-6 desk:pt-9">
      <div className="mb-1 flex items-center justify-between gap-4 px-3 desk:mb-0 desk:px-5">
        <Link
          to="/"
          aria-label="IaApp, volver al inicio"
          className="font-display text-[24px] font-bold tracking-tight focus-visible:outline-blanco focus-visible:shadow-none desk:text-[36px]"
        >
          IaApp
        </Link>
        <Link to="/" className="text-[16px] underline underline-offset-4 hover:text-naranja focus-visible:outline-blanco focus-visible:shadow-none">
          Inicio
        </Link>
      </div>
      <Navegacion />
      <div className="mt-2 flex items-center justify-between gap-4 px-4 text-[16px] desk:mt-auto desk:block desk:px-5 desk:pt-e2 desk:pb-4">
        <div className="min-w-0">
          <p className="hidden text-sutil desk:block">Archivo activo</p>
          <p className="truncate font-semibold desk:break-words desk:whitespace-normal">
            {nombreArchivo || "Ningún archivo"}
          </p>
          {analisis?.kind && (
            <p className="hidden text-sutil desk:block">{TIPOS[analisis.kind] || analisis.kind}</p>
          )}
        </div>
        <button
          type="button"
          onClick={reiniciar}
          className="min-h-11 shrink-0 underline underline-offset-4 hover:text-naranja focus-visible:outline-blanco focus-visible:shadow-none desk:mt-3"
        >
          Reiniciar proceso
        </button>
        <p className="mt-3 hidden text-[14px] leading-snug text-sutil desk:block">
          Los datos se procesan en el servidor local; no se envían a servicios externos.
        </p>
      </div>
    </header>
  );
}

function Encabezado({ paso }) {
  const { titulo, descripcion } = MODULOS[paso];
  const titular = useRef(null);
  const primera = useRef(true);

  // Al cambiar de módulo, la lectura empieza en su título.
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    window.scrollTo(0, 0);
    titular.current.focus({ preventScroll: true });
  }, [paso]);

  return (
    <div className="flex items-start gap-e2 tab:gap-e3">
      <div className="relative mt-2 grid size-16 shrink-0 place-items-center tab:size-24">
        <Rombo tamano="70%" className="absolute" />
        <span aria-hidden="true" className="relative font-display text-[40px] font-bold text-negro tab:text-[60px]">
          {paso + 1}
        </span>
      </div>
      <div className="min-w-0">
        <p className="t-etiqueta">(SECCIÓN 0{paso + 1} / 06)</p>
        <h1 ref={titular} tabIndex={-1} className="t-grande mt-2 outline-none focus-visible:shadow-none">
          {titulo}
        </h1>
        <p className="t-cuerpo mt-3 text-apagado-aa">{descripcion}</p>
      </div>
    </div>
  );
}

export default function Panel() {
  const { paso, error, mensaje, reintentable, ir } = useExperimento();
  const reducido = useReducedMotion();
  const Vista = VISTAS[paso];

  useEffect(() => {
    document.title = `${MODULOS[paso].nombre} · IaApp`;
  }, [paso]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-svh desk:flex desk:items-start">
      <div className="contents desk:sticky desk:top-0 desk:block">
        <Lateral />
      </div>
      <main className="mx-auto w-full max-w-[1400px] min-w-0 space-y-e3 px-e2 pt-e3 pb-e5 desk:px-e3">
        <Encabezado paso={paso} />
        {(error || mensaje) && (
          <div className="space-y-3">
            {error && (
              <Aviso tipo="error" enfocar key={error}>
                {error}
                {reintentable && (
                  <div className="mt-4">
                    <Boton variante="claro" onClick={() => ir(paso)}>
                      Reintentar
                    </Boton>
                  </div>
                )}
              </Aviso>
            )}
            {mensaje && (
              <Aviso enfocar={mensaje.enfocar && mensaje} key={mensaje.texto}>
                {mensaje.texto}
              </Aviso>
            )}
          </div>
        )}
        <motion.div
          key={paso}
          initial={reducido ? false : { y: 24 }}
          animate={{ y: 0 }}
          transition={RESORTES.interfaz}
          className="space-y-e2"
        >
          <Vista />
        </motion.div>
      </main>
    </div>
  );
}
