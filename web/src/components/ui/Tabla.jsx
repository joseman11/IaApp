import { valorTexto } from "../../lib/api.js";

/** Tabla con scroll propio y encabezado fijo. */
export default function Tabla({ registros, columnas, titulo, alto = "max-h-[560px]" }) {
  if (!registros || registros.length === 0) {
    return <p className="t-etiqueta text-apagado-aa">Sin datos para mostrar.</p>;
  }
  const cabeceras = columnas?.length ? columnas : Object.keys(registros[0]);
  return (
    <div
      role="region"
      aria-label={titulo}
      tabIndex={0}
      className={`${alto} overflow-auto rounded-tarjeta border border-borde`}
    >
      <table className="w-full border-collapse text-left text-[16px] leading-snug">
        <thead>
          <tr>
            {cabeceras.map((cabecera) => (
              <th
                key={cabecera}
                scope="col"
                className="sticky top-0 bg-negro px-5 py-4 font-semibold whitespace-nowrap text-blanco"
              >
                {cabecera}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {registros.map((registro, indice) => (
            <tr key={indice} className="border-t border-borde first:border-t-0">
              {cabeceras.map((cabecera) => (
                <td key={cabecera} className="max-w-[420px] min-w-[72px] px-5 py-3.5 align-top tabular-nums">
                  {valorTexto(registro[cabecera])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
