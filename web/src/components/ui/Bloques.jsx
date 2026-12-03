import { valorTexto } from "../../lib/api.js";
import Boton from "./Boton.jsx";
import Rombo from "./Rombo.jsx";

export function Tarjeta({ titulo, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-tarjeta border border-borde p-e2 desk:p-8 ${className}`}>
      {titulo && <h3 className="t-seccion mb-e2">{titulo}</h3>}
      {children}
    </section>
  );
}

export function Metricas({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-3 wide:grid-cols-4">
      {items.map((item, indice) => (
        <div
          key={item.etiqueta}
          className={`flex min-h-36 min-w-0 flex-col justify-between gap-e2 rounded-tarjeta p-4 tab:p-e2 ${
            indice === 0 ? "bg-naranja text-negro" : "bg-negro text-blanco"
          }`}
        >
          <dt className="t-etiqueta">{item.etiqueta}</dt>
          <dd className="t-seccion break-words tabular-nums">{valorTexto(item.valor)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Lista({ items }) {
  return (
    <ul className="t-cuerpo space-y-4">
      {items.map((item, indice) => (
        <li key={indice} className="flex gap-4">
          <span aria-hidden="true" className="mt-[0.35em] size-2.5 shrink-0 rotate-45 bg-naranja" />
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Aviso({ tipo = "info", children }) {
  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      className={`flex gap-4 rounded-tarjeta p-e2 text-[18px] leading-snug ${
        tipo === "error" ? "bg-naranja text-negro" : "bg-negro text-blanco"
      }`}
    >
      <strong className="shrink-0">{tipo === "error" ? "Error" : "Aviso"}</strong>
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function EstadoVacio({ titulo, children, accion, onAccion }) {
  return (
    <section className="flex min-h-80 flex-col items-start justify-between gap-e3 rounded-bloque border border-borde p-e2 tab:p-e3">
      <Rombo tamano={48} />
      <div>
        <h3 className="t-seccion">{titulo}</h3>
        <p className="t-cuerpo mt-3 max-w-[560px] text-apagado-aa">{children}</p>
        <Boton variante="primario" className="mt-e2" onClick={onAccion}>
          {accion}
        </Boton>
      </div>
    </section>
  );
}

export function Cargando({ children }) {
  return (
    <div role="status" className="flex items-center gap-e2 rounded-tarjeta border border-borde p-8">
      <Rombo tamano={28} />
      <p className="t-cuerpo">{children}</p>
    </div>
  );
}

export function Acciones({ children }) {
  return <div className="flex flex-col gap-3 tab:flex-row tab:justify-between">{children}</div>;
}
