import { createContext, useContext, useEffect, useRef, useState } from "react";
import { MODULOS } from "../config/modulos.js";
import { csvDe, descargar, obtenerEjemplos, post } from "../lib/api.js";

const Contexto = createContext(null);

function defectoDe(pregunta) {
  return (
    pregunta.defecto ?? (pregunta.tipo === "check" ? false : pregunta.tipo === "number" ? 0 : "")
  );
}

export function valorPregunta(pregunta, valor) {
  return valor === undefined || valor === null ? defectoDe(pregunta) : valor;
}

function aplicarDefectos(lista, base) {
  const siguiente = { ...base };
  lista.forEach((pregunta) => {
    const valor = siguiente[pregunta.key];
    if (valor === undefined || valor === null || valor === "") {
      siguiente[pregunta.key] = defectoDe(pregunta);
    }
  });
  return siguiente;
}

/** Qué falta para entrar a cada paso; null si ya se puede. */
function calcularBloqueos({ analisis, config, ejecucion }) {
  const archivo = !analisis
    ? "Primero analiza un archivo en Carga."
    : analisis.valido
      ? null
      : "El archivo tiene errores: corrígelo o elige otro en Carga.";
  const respuestas = archivo ?? (config ? null : "Primero guarda tus respuestas en Preguntas.");
  const resultados = respuestas ?? (ejecucion ? null : "Primero ejecuta el experimento en Inferencia.");
  return [null, analisis ? null : archivo, archivo, respuestas, resultados, resultados];
}

const claves = (lista) =>
  lista
    .map((pregunta) => pregunta.key)
    .sort()
    .join(",");

/** Estado del experimento. Vive por encima del router: sobrevive al ir y volver de la landing. */
export function ProveedorExperimento({ children }) {
  const [paso, setPaso] = useState(0);
  const [ejemplos, setEjemplos] = useState([]);
  const [estadoEjemplos, setEstadoEjemplos] = useState("cargando");
  const [nombreArchivo, setNombreArchivo] = useState(null);
  const [texto, setTexto] = useState("");
  const [analisis, setAnalisis] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [preguntas, setPreguntas] = useState([]);
  const [config, setConfig] = useState(null);
  const [plan, setPlan] = useState(null);
  const [ejecucion, setEjecucion] = useState(null);
  const [comparacion, setComparacion] = useState(null);
  // { texto, enfocar }: un objeto nuevo en cada aviso permite volver a llevarlo a la vista.
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState("");
  const [reintentable, setReintentable] = useState(false);
  const [pendientes, setPendientes] = useState(0);
  const ocupado = pendientes > 0;
  const bloqueos = calcularBloqueos({ analisis, config, ejecucion });

  async function cargarEjemplos() {
    setEstadoEjemplos("cargando");
    try {
      setEjemplos(await obtenerEjemplos());
      setEstadoEjemplos("listo");
    } catch {
      setEstadoEjemplos("error");
    }
  }

  useEffect(() => {
    cargarEjemplos();
  }, []);

  // Cambia cuando cambian los datos de entrada: lo que se pidió antes ya no vale.
  const version = useRef(0);
  const enCurso = useRef(new Set());

  /**
   * Ejecuta una operación mostrando carga y error. Le pasa `vigente()`, que es falso
   * si el archivo o las respuestas cambiaron mientras la API contestaba. Si la misma
   * operación ya está en curso, no la repite.
   */
  async function conEstado(nombre, operacion, { reintentar = false } = {}) {
    const inicial = version.current;
    const vigente = () => version.current === inicial;
    const clave = `${inicial}:${nombre}`;
    if (enCurso.current.has(clave)) return;
    enCurso.current.add(clave);
    setPendientes((n) => n + 1);
    setError("");
    setReintentable(false);
    try {
      await operacion(vigente);
    } catch (exc) {
      if (vigente()) {
        setError(exc.message);
        setReintentable(reintentar);
      }
    } finally {
      enCurso.current.delete(clave);
      setPendientes((n) => n - 1);
    }
  }

  /** Descarta todo lo que se calculó con las respuestas anteriores. */
  function invalidar() {
    version.current += 1;
    setConfig(null);
    setPlan(null);
    setEjecucion(null);
    setComparacion(null);
  }

  function responder(clave, dato) {
    setRespuestas((anterior) => ({ ...anterior, [clave]: dato }));
    if (ejecucion) {
      // Sin enfocar: no debe mover la página mientras se responde.
      setMensaje({
        texto: "Cambiaste una respuesta: se descartaron los resultados anteriores. Guarda y vuelve a ejecutar.",
      });
    }
    invalidar();
  }

  async function cargarPreguntas(vigente) {
    if (!analisis?.valido) return;
    const datos = await post("/api/questions", { analisis, respuestas });
    if (!vigente()) return;
    setPreguntas(datos.preguntas);
    setRespuestas((anterior) => aplicarDefectos(datos.preguntas, anterior));
  }

  async function cargarPlan(vigente, configNuevo) {
    const datos = await post("/api/inferir", { config: configNuevo });
    if (vigente()) setPlan(datos.plan);
  }

  async function cargarComparacion(vigente) {
    const datos = await post("/api/comparar", { id: ejecucion.id });
    if (vigente()) setComparacion(datos);
  }

  function mostrar(destino) {
    setPaso(destino);
    setMensaje(null);
    setError("");
  }

  /** Navega a un módulo y pide lo que le falte; si está bloqueado, explica por qué. */
  function ir(destino) {
    if (bloqueos[destino]) {
      setMensaje({
        texto: `${MODULOS[destino].nombre} está bloqueado. ${bloqueos[destino]}`,
        enfocar: true,
      });
      return;
    }
    mostrar(destino);
    if (destino === 2 && analisis?.valido) {
      // Sin preguntas previas, la propia vista vacía ofrece reintentar.
      conEstado("preguntas", cargarPreguntas, { reintentar: preguntas.length > 0 });
    }
    if (destino === 3 && config && !plan) conEstado("plan", (vigente) => cargarPlan(vigente, config));
    if (destino === 5 && ejecucion && !comparacion) conEstado("comparacion", cargarComparacion);
  }

  function limpiarResultados() {
    invalidar();
    setAnalisis(null);
    setRespuestas({});
    setPreguntas([]);
    setMensaje(null);
    setError("");
  }

  function usarTexto(contenido, nombre) {
    limpiarResultados();
    setTexto(contenido);
    setNombreArchivo(nombre);
  }

  function reiniciar() {
    limpiarResultados();
    setPaso(0);
    setTexto("");
    setNombreArchivo(null);
  }

  const analizarTexto = () =>
    conEstado("analisis", async (vigente) => {
      const datos = await post("/api/analyze", { texto });
      if (!vigente()) return;
      // Analizar de nuevo borra las respuestas, y con ellas lo que dependía de ellas.
      limpiarResultados();
      if (datos.error) {
        setError(datos.error);
        return;
      }
      setAnalisis(datos.analisis);
      // Si la estructura es inválida, Carga muestra los errores junto al botón.
      if (datos.analisis.valido) mostrar(1);
    });

  const guardarRespuestas = () =>
    conEstado("guardar", async (vigente) => {
      // Cualquier cambio anula la configuración: si sigue ahí, no hay nada que recalcular.
      if (config && plan) {
        mostrar(3);
        return;
      }
      const datos = await post("/api/config", { analisis, respuestas });
      if (!vigente()) return;
      if (datos.error) {
        setError(datos.error);
        return;
      }
      const actualizadas = await post("/api/questions", { analisis, respuestas });
      if (!vigente()) return;
      if (claves(preguntas) !== claves(actualizadas.preguntas)) {
        setPreguntas(actualizadas.preguntas);
        setRespuestas((anterior) => aplicarDefectos(actualizadas.preguntas, anterior));
        setMensaje({
          texto: "La meta elegida añadió nuevas preguntas. Revísalas y guarda otra vez.",
          enfocar: true,
        });
        return;
      }
      setConfig(datos.config);
      await cargarPlan(vigente, datos.config);
      if (vigente()) mostrar(3);
    });

  const ejecutarExperimento = () =>
    conEstado("ejecucion", async (vigente) => {
      const datos = await post("/api/ejecutar", {
        config,
        algoritmos: plan.experimento.algoritmos,
      });
      if (!vigente()) return;
      setEjecucion(datos);
      setComparacion(null);
      mostrar(4);
    });

  const compararExperimento = () =>
    conEstado("comparacion", async (vigente) => {
      await cargarComparacion(vigente);
      if (vigente()) mostrar(5);
    });

  function descargarTraza(resultado) {
    descargar(
      `traza_${resultado.algoritmo.replace(/[*/ ]/g, "_")}.csv`,
      csvDe(resultado.traza),
      "text/csv",
    );
  }

  function descargarEvidencia() {
    descargar(
      "evidencia.json",
      JSON.stringify(
        {
          generado: new Date().toISOString(),
          archivo: nombreArchivo,
          analisis,
          configuracion: config,
          plan,
          resultados: ejecucion?.resultados,
          comparacion,
        },
        null,
        2,
      ),
      "application/json",
    );
  }

  // Estado de cada paso para la navegación: "listo", "error", "pendiente" o "bloqueado".
  const estados = [
    analisis ? "listo" : "pendiente",
    analisis ? (analisis.valido ? "listo" : "error") : "pendiente",
    config ? "listo" : "pendiente",
    plan ? "listo" : "pendiente",
    ejecucion ? "listo" : "pendiente",
    comparacion ? "listo" : "pendiente",
  ].map((estado, indice) => (bloqueos[indice] ? "bloqueado" : estado));

  const valor = {
    paso, ejemplos, estadoEjemplos, reintentable, nombreArchivo, texto, analisis, respuestas, preguntas, config, plan,
    ejecucion, comparacion, mensaje, error, ocupado, estados, bloqueos,
    ir, usarTexto, reiniciar, analizarTexto, guardarRespuestas, ejecutarExperimento,
    compararExperimento, descargarTraza, descargarEvidencia, cargarEjemplos,
    responder, avisarError: setError,
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useExperimento = () => useContext(Contexto);
