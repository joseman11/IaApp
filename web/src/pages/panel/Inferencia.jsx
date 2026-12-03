import { Acciones, Cargando, EstadoVacio, Lista, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import Tabla from "../../components/ui/Tabla.jsx";
import { useExperimento } from "../../state/experimento.jsx";

function Regla({ regla, directora }) {
  const { id, nombre, si, activada, motivo } = regla;
  return (
    <li
      className={`rounded-tarjeta p-e2 ${
        activada ? "bg-negro text-blanco" : "border border-borde text-apagado-aa"
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <span className={`t-seccion ${activada ? "text-naranja" : ""}`}>{id}</span>
        <span
          className={`rounded-full px-4 py-1.5 text-[14px] font-semibold ${
            activada ? "bg-naranja text-negro" : "bg-borde text-negro"
          }`}
        >
          {activada ? (directora ? "Activada · dirige" : "Activada") : "No activada"}
        </span>
      </div>
      <h3 className="mt-4 text-[20px] leading-tight font-semibold">{nombre}</h3>
      <p className="mt-2 text-[16px] leading-snug break-words">{si}</p>
      <p className="mt-3 text-[16px] leading-snug break-words">Evaluación: {motivo}</p>
    </li>
  );
}

function Dato({ etiqueta, children }) {
  return (
    <div>
      <dt className="t-etiqueta mb-1 text-sutil">{etiqueta}</dt>
      <dd className="t-cuerpo">{children}</dd>
    </div>
  );
}

export default function Inferencia() {
  const { config, plan, ocupado, ejecutarExperimento, ir } = useExperimento();

  if (!config) {
    return (
      <EstadoVacio titulo="Falta la configuración" accion="Ir a Preguntas" onAccion={() => ir(2)}>
        Completa las preguntas del módulo 3 para aplicar las reglas.
      </EstadoVacio>
    );
  }
  if (!plan) {
    return ocupado ? (
      <Cargando>Aplicando la base de conocimiento…</Cargando>
    ) : (
      <EstadoVacio titulo="No se calculó el plan" accion="Reintentar" onAccion={() => ir(3)}>
        La API no devolvió el diseño del experimento.
      </EstadoVacio>
    );
  }

  const experimento = plan.experimento;
  return (
    <>
      <section className="rounded-bloque bg-negro p-8 text-blanco tab:p-e3">
        <p className="t-etiqueta">(REGLA DIRECTORA {experimento.regla_id})</p>
        <h2 className="t-grande mt-3">{experimento.regla_nombre}</h2>
        <dl className="mt-e3 grid gap-8 wide:grid-cols-2">
          <Dato etiqueta="Pregunta">{experimento.pregunta}</Dato>
          <Dato etiqueta="Hipótesis">{experimento.hipotesis}</Dato>
          <Dato etiqueta="Algoritmos">
            <span className="text-naranja">{experimento.algoritmos.join(", ")}</span>
          </Dato>
          <Dato etiqueta="Métricas">{experimento.metricas.join(", ")}</Dato>
        </dl>
      </section>
      <div className="grid items-start gap-e2 wide:grid-cols-2">
        <Tarjeta titulo="Condiciones comunes">
          <Lista items={experimento.condiciones_comunes} />
        </Tarjeta>
        <Tarjeta titulo="Justificación del contraste">
          <p className="t-cuerpo">{experimento.justificacion}</p>
        </Tarjeta>
      </div>
      <section>
        <h2 className="t-seccion mt-e3 mb-e2">Base de conocimiento aplicada</h2>
        <ul className="grid items-stretch gap-3 tab:grid-cols-2">
          {plan.reglas.map((regla) => (
            <Regla key={regla.id} regla={regla} directora={regla.id === experimento.regla_id} />
          ))}
        </ul>
      </section>
      <div className="grid items-start gap-e2 wide:grid-cols-2">
        <Tarjeta titulo="Compatibilidad técnica">
          <Tabla titulo="Compatibilidad técnica" registros={experimento.compatibilidad} />
        </Tarjeta>
        <Tarjeta titulo="Descartes">
          <Tabla titulo="Descartes" registros={experimento.descartes} />
        </Tarjeta>
      </div>
      <Acciones>
        <Boton onClick={() => ir(2)}>Volver a Preguntas</Boton>
        <Boton variante="primario" disabled={ocupado} onClick={ejecutarExperimento}>
          {ocupado ? "Ejecutando…" : "Ejecutar experimento"}
        </Boton>
      </Acciones>
    </>
  );
}
