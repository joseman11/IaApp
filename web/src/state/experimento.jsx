import { createContext, useContext, useEffect, useState } from "react";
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

const claves = (lista) =>
  lista
    .map((pregunta) => pregunta.key)
    .sort()
    .join(",");

/** Estado del experimento. Vive por encima del router: sobrevive al ir y volver de la landing. */
export function ProveedorExperimento({ children }) {
  const [paso, setPaso] = useState(0);
  const [ejemplos, setEjemplos] = useState([]);
  const [nombreArchivo, setNombreArchivo] = useState(null);
  const [texto, setTexto] = useState("");
  const [analisis, setAnalisis] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [preguntas, setPreguntas] = useState([]);
  const [config, setConfig] = useState(null);
  const [plan, setPlan] = useState(null);
  const [ejecucion, setEjecucion] = useState(null);
  const [comparacion, setComparacion] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  function cargarEjemplos() {
    return obtenerEjemplos()
      .then(setEjemplos)
      .catch(() => setError("No se pudo cargar el catálogo de ejemplos."));
  }

  useEffect(() => {
    cargarEjemplos();
  }, []);

  /** Ejecuta una operación mostrando carga y error. */
  async function conEstado(operacion) {
    setOcupado(true);
    setError("");
    try {
      await operacion();
    } catch (exc) {
      setError(exc.message);
    } finally {
      setOcupado(false);
    }
  }

  async function cargarPreguntas() {
    if (!analisis?.valido) return;
    const datos = await post("/api/questions", { analisis, respuestas });
    setPreguntas(datos.preguntas);
    setRespuestas((anterior) => aplicarDefectos(datos.preguntas, anterior));
  }

  async function cargarPlan(configNuevo) {
    const datos = await post("/api/inferir", { config: configNuevo });
    setPlan(datos.plan);
  }

  async function cargarComparacion(identificador) {
    setComparacion(await post("/api/comparar", { id: identificador }));
  }

  function mostrar(destino) {
    setPaso(destino);
    setMensaje("");
    setError("");
  }

  /** Navega a un módulo y pide lo que le falte. */
  function ir(destino) {
    mostrar(destino);
    if (destino === 2 && analisis?.valido) conEstado(cargarPreguntas);
    if (destino === 3 && config && !plan) conEstado(() => cargarPlan(config));
    if (destino === 5 && ejecucion && !comparacion) {
      conEstado(() => cargarComparacion(ejecucion.id));
    }
  }

  function limpiarResultados() {
    setAnalisis(null);
    setRespuestas({});
    setPreguntas([]);
    setConfig(null);
    setPlan(null);
    setEjecucion(null);
    setComparacion(null);
    setMensaje("");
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
    conEstado(async () => {
      const datos = await post("/api/analyze", { texto });
      if (datos.error) {
        setAnalisis(null);
        setError(datos.error);
        return;
      }
      setAnalisis(datos.analisis);
      setRespuestas({});
      if (!datos.analisis.valido) {
        setMensaje("El archivo se leyó, pero contiene errores de estructura.");
        return;
      }
      mostrar(1);
    });

  const guardarRespuestas = () =>
    conEstado(async () => {
      const datos = await post("/api/config", { analisis, respuestas });
      if (datos.error) {
        setError(datos.error);
        return;
      }
      const actualizadas = await post("/api/questions", { analisis, respuestas });
      if (claves(preguntas) !== claves(actualizadas.preguntas)) {
        setPreguntas(actualizadas.preguntas);
        setRespuestas((anterior) => aplicarDefectos(actualizadas.preguntas, anterior));
        setMensaje("La meta elegida añadió nuevas preguntas. Revísalas y guarda otra vez.");
        return;
      }
      setConfig(datos.config);
      await cargarPlan(datos.config);
      mostrar(3);
    });

  const ejecutarExperimento = () =>
    conEstado(async () => {
      const datos = await post("/api/ejecutar", {
        config,
        algoritmos: plan.experimento.algoritmos,
      });
      setEjecucion(datos);
      setComparacion(null);
      mostrar(4);
    });

  const compararExperimento = () =>
    conEstado(async () => {
      await cargarComparacion(ejecucion.id);
      mostrar(5);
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

  // Estado de cada paso para la navegación: "listo", "error" o "pendiente".
  const estados = [
    analisis ? "listo" : "pendiente",
    analisis ? (analisis.valido ? "listo" : "error") : "pendiente",
    config ? "listo" : "pendiente",
    plan ? "listo" : "pendiente",
    ejecucion ? "listo" : "pendiente",
    comparacion ? "listo" : "pendiente",
  ];

  const valor = {
    paso, ejemplos, nombreArchivo, texto, analisis, respuestas, preguntas, config, plan,
    ejecucion, comparacion, mensaje, error, ocupado, estados,
    ir, usarTexto, reiniciar, analizarTexto, guardarRespuestas, ejecutarExperimento,
    compararExperimento, descargarTraza, descargarEvidencia, cargarEjemplos,
    responder: (clave, dato) => setRespuestas((anterior) => ({ ...anterior, [clave]: dato })),
    avisarError: setError,
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useExperimento = () => useContext(Contexto);
