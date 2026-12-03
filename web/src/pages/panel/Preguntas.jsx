import { Acciones, Cargando, EstadoVacio } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import CampoPregunta from "../../components/ui/CampoPregunta.jsx";
import { useExperimento } from "../../state/experimento.jsx";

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
  return (
    <form
      noValidate
      className="space-y-e2"
      onSubmit={(evento) => {
        evento.preventDefault();
        guardarRespuestas();
      }}
    >
      <div className="grid items-start gap-x-e2 gap-y-9 rounded-tarjeta border border-borde p-e2 tab:grid-cols-2 desk:p-8">
        {preguntas.map((pregunta) => (
          <CampoPregunta
            key={pregunta.key}
            pregunta={pregunta}
            valor={respuestas[pregunta.key]}
            onChange={(valor) => responder(pregunta.key, valor)}
          />
        ))}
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
