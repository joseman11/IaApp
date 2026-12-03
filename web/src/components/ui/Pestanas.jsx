import { useId, useRef } from "react";

/** Pestañas accesibles: flechas, Inicio y Fin mueven la selección. */
export default function Pestanas({ etiqueta, nombres, activa, onChange, children }) {
  const id = useId();
  const refs = useRef([]);

  function mover(evento) {
    const total = nombres.length;
    const destino = {
      ArrowRight: (activa + 1) % total,
      ArrowLeft: (activa - 1 + total) % total,
      Home: 0,
      End: total - 1,
    }[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    onChange(destino);
    refs.current[destino]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={etiqueta} className="flex flex-wrap gap-2" onKeyDown={mover}>
        {nombres.map((nombre, indice) => (
          <button
            key={nombre}
            ref={(nodo) => {
              refs.current[indice] = nodo;
            }}
            type="button"
            role="tab"
            id={`${id}-t${indice}`}
            aria-controls={`${id}-p`}
            aria-selected={indice === activa}
            tabIndex={indice === activa ? 0 : -1}
            onClick={() => onChange(indice)}
            className={`min-h-12 rounded-full px-6 text-[18px] font-semibold transition-colors duration-150 ${
              indice === activa ? "bg-naranja text-negro" : "bg-borde text-negro hover:bg-negro hover:text-blanco"
            }`}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${activa}`} className="mt-e2">
        {children}
      </div>
    </div>
  );
}
