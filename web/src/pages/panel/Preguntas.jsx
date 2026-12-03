import { useEffect, useState } from "react";
import { Acciones, Cargando, EstadoVacio, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import CampoPregunta from "../../components/ui/CampoPregunta.jsx";
import Figura from "../../components/ui/Figura.jsx";
import { post } from "../../lib/api.js";
import { useExperimento } from "../../state/experimento.jsx";

/** El problema sin ruta, a la vista mientras se eligen inicio y destino. */
function Original({ analisis }) {
  const [figura, setFigura] = useState(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const nombre = analisis.kind === "laberinto" ? "laberinto" : "grafo";

  useEffect(() => {
    let vigente = true;
    setFigura(null);
    setError("");
    post("/api/original", { analisis })
      .then((datos) => vigente && setFigura(datos.figura))
      .catch((exc) => vigente && setError(exc.message));
    return () => {
      vigente = false;
    };
  }, [analisis, intento]);

  return (
    <Tarjeta titulo={`Tu ${nombre} original`} className="wide:sticky wide:top-e2">
      <p className="t-cuerpo -mt-3 mb-e2 text-apagado-aa">
        Míralo antes de elegir dónde empezar y dónde terminar. Todavía no hay ninguna ruta calculada.
      </p>
      {error ? (
        <div role="alert" className="t-cuerpo">
          <p className="mb-4">No se pudo dibujar el {nombre}. {error}</p>
          <Boton onClick={() => setIntento((n) => n + 1)}>Reintentar</Boton>
        </div>
      ) : figura ? (
        <Figura base64={figura} alt={`${nombre === "grafo" ? "Grafo" : "Laberinto"} original, sin ruta`} />
      ) : (
        <Cargando>Dibujando el {nombre}…</Cargando>
      )}
    </Tarjeta>
  );
}

export default function Preguntas() {
  const { analisis, preguntas, respuestas, responder, guardarRespuestas, ocupado, ir } = useExperimento();

  if (!analisis?.valido) {
    return (
      <EstadoVacio titulo="Faltan datos válidos" accion="Ir a Carga" onAccion={() => ir(0)}>
        Carga un archivo válido antes de responder preguntas.
      </EstadoVacio>
    );
  }
  if (preguntas.length === 0) {
    return ocupado ? (
      <Cargando>Preparando las preguntas…</Cargando>
    ) : (
      <EstadoVacio titulo="No se cargaron las preguntas" accion="Reintentar" onAccion={() => ir(2)}>
        La API no devolvió preguntas para este archivo.
      </EstadoVacio>
    );
  }
  const conOriginal = analisis.kind !== "optimizacion";
  return (
    <form
      noValidate
      className="space-y-e2"
      onSubmit={(evento) => {
        evento.preventDefault();
        guardarRespuestas();
      }}
    >
      <div className={`grid items-start gap-e2 ${conOriginal ? "wide:grid-cols-2" : ""}`}>
        {conOriginal && <Original analisis={analisis} />}
        <div
          className={`grid min-w-0 items-start gap-x-e2 gap-y-9 rounded-tarjeta border border-borde p-e2 tab:grid-cols-2 desk:p-8 ${
            conOriginal ? "wide:grid-cols-1" : ""
          }`}
        >
          {preguntas.map((pregunta) => (
            <CampoPregunta
              key={pregunta.key}
              pregunta={pregunta}
              valor={respuestas[pregunta.key]}
              onChange={(valor) => responder(pregunta.key, valor)}
            />
          ))}
        </div>
      </div>
      <p className="t-etiqueta max-w-[720px] text-apagado-aa">
        Las preguntas son progresivas: cambia la meta y guarda para ver solo los parámetros que
        corresponden a la nueva selección.
      </p>
      <Acciones>
        <Boton onClick={() => ir(1)}>Volver a Validación</Boton>
        <Boton type="submit" variante="primario" disabled={ocupado}>
          {ocupado ? "Guardando…" : "Guardar y continuar"}
        </Boton>
      </Acciones>
    </form>
  );
}
