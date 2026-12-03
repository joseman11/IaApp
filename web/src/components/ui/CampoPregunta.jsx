import { useId } from "react";
import { valorPregunta } from "../../state/experimento.jsx";

const CONTROL =
  "w-full min-w-0 rounded-tarjeta border-2 border-borde bg-blanco px-5 text-[18px] font-medium transition-colors hover:border-negro";

export default function CampoPregunta({ pregunta, valor, onChange }) {
  const id = useId();
  const actual = valorPregunta(pregunta, valor);
  const comunes = { id, "aria-describedby": pregunta.ayuda ? `${id}-a` : undefined };
  const ayuda = pregunta.ayuda && (
    <p id={`${id}-a`} className="text-[16px] leading-snug text-apagado-aa">
      {pregunta.ayuda}
    </p>
  );

  if (pregunta.tipo === "check") {
    return (
      <div className="flex gap-4 rounded-tarjeta border-2 border-borde p-5">
        <input
          {...comunes}
          type="checkbox"
          className="mt-0.5 size-7 shrink-0 accent-naranja"
          checked={Boolean(actual)}
          onChange={(evento) => onChange(evento.target.checked)}
        />
        <div className="space-y-2">
          <label htmlFor={id} className="block text-[20px] leading-tight font-semibold">
            {pregunta.etiqueta}
          </label>
          {ayuda}
        </div>
      </div>
    );
  }

  let control;
  if (pregunta.tipo === "select") {
    control = (
      <div className="relative">
        <select
          {...comunes}
          className={`${CONTROL} h-16 appearance-none truncate pr-14`}
          value={actual}
          onChange={(evento) => onChange(evento.target.value)}
        >
          {pregunta.opciones.map(([texto, dato]) => (
            <option key={String(dato)} value={dato}>
              {texto}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 10"
          className="pointer-events-none absolute top-1/2 right-5 w-4 -translate-y-1/2 fill-none stroke-current stroke-2"
        >
          <path d="m1 1 7 7 7-7" />
        </svg>
      </div>
    );
  } else if (pregunta.tipo === "number") {
    control = (
      <input
        {...comunes}
        type="number"
        step="any"
        className={`${CONTROL} h-16 tabular-nums`}
        value={actual}
        onChange={(evento) => onChange(Number(evento.target.value))}
      />
    );
  } else if (pregunta.tipo === "textarea") {
    control = (
      <textarea
        {...comunes}
        className={`${CONTROL} min-h-40 py-4`}
        value={actual}
        placeholder={pregunta.placeholder || ""}
        onChange={(evento) => onChange(evento.target.value)}
      />
    );
  } else {
    control = (
      <input
        {...comunes}
        type="text"
        className={`${CONTROL} h-16`}
        value={actual}
        placeholder={pregunta.placeholder || ""}
        onChange={(evento) => onChange(evento.target.value)}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      <label htmlFor={id} className="block text-[20px] leading-tight font-semibold">
        {pregunta.etiqueta}
      </label>
      {control}
      {ayuda}
    </div>
  );
}
