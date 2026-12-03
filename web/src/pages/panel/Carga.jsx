import { useState } from "react";
import { Aviso, Cargando, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import { GRUPOS_EJEMPLOS } from "../../config/modulos.js";
import { useExperimento } from "../../state/experimento.jsx";

function ZonaArchivo() {
  const { usarTexto, avisarError } = useExperimento();
  const [encima, setEncima] = useState(false);

  async function leer(archivo) {
    if (!archivo) return;
    if (!/\.json$/i.test(archivo.name) && archivo.type !== "application/json") {
      avisarError(`«${archivo.name}» no es un archivo .json.`);
      return;
    }
    usarTexto(await archivo.text(), archivo.name);
  }

  return (
    <label
      onDragOver={(evento) => {
        evento.preventDefault();
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={(evento) => {
        evento.preventDefault();
        setEncima(false);
        leer(evento.dataTransfer.files?.[0]);
      }}
      className={`flex min-h-64 cursor-pointer flex-col justify-between gap-e2 rounded-bloque p-8 transition-colors duration-150 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-negro tab:p-e3 ${
        encima ? "bg-negro text-blanco" : "bg-naranja text-negro hover:bg-negro hover:text-blanco"
      }`}
    >
      <input
        type="file"
        accept=".json,application/json"
        className="sr-only"
        onChange={(evento) => {
          leer(evento.target.files?.[0]);
          evento.target.value = ""; // permite volver a elegir el mismo archivo
        }}
      />
      <span className="t-etiqueta">(ARCHIVO LOCAL)</span>
      <span>
        <span className="t-grande block">{encima ? "Suéltalo aquí" : "Arrastra tu .json"}</span>
        <span className="t-cuerpo mt-3 block">o haz clic para elegirlo en tu equipo</span>
      </span>
    </label>
  );
}

export default function Carga() {
  const { ejemplos, nombreArchivo, texto, usarTexto, analizarTexto, analisis, ir, ocupado, estadoEjemplos, cargarEjemplos } =
    useExperimento();
  const grupos = GRUPOS_EJEMPLOS.map((grupo) => ({
    ...grupo,
    casos: ejemplos.filter((caso) => caso.nombre.startsWith(grupo.prefijo)),
  }));
  const agrupados = new Set(grupos.flatMap((grupo) => grupo.casos));
  grupos.push({ titulo: "Otros", casos: ejemplos.filter((caso) => !agrupados.has(caso)) });

  return (
    <>
      <div className="grid items-start gap-e2 wide:grid-cols-2">
        <div className="min-w-0 space-y-e2">
          <ZonaArchivo />
          <Tarjeta titulo="Casos preparados">
            {estadoEjemplos === "cargando" && <Cargando>Cargando ejemplos…</Cargando>}
            {estadoEjemplos === "error" && (
              <div className="space-y-3">
                <Aviso tipo="error">No se pudo cargar el catálogo de ejemplos. Comprueba que la API esté en marcha.</Aviso>
                <Boton onClick={cargarEjemplos}>Reintentar</Boton>
              </div>
            )}
            <div className="space-y-e2">
              {grupos
                .filter((grupo) => grupo.casos.length > 0)
                .map((grupo) => (
                  <div key={grupo.titulo} role="group" aria-label={grupo.titulo}>
                    <p className="t-etiqueta mb-3 text-apagado-aa">{grupo.titulo}</p>
                    <div className="flex flex-wrap gap-2">
                      {grupo.casos.map((caso) => (
                        <button
                          key={caso.nombre}
                          type="button"
                          aria-pressed={caso.nombre === nombreArchivo}
                          onClick={() => usarTexto(caso.contenido, caso.nombre)}
                          className={`min-h-11 max-w-full rounded-full px-5 py-2 text-[16px] font-semibold break-all transition-colors duration-150 ${
                            caso.nombre === nombreArchivo
                              ? "bg-naranja text-negro"
                              : "bg-borde text-negro hover:bg-negro hover:text-blanco"
                          }`}
                        >
                          {caso.nombre}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </Tarjeta>
        </div>
        <div className="min-w-0 space-y-3 wide:sticky wide:top-e2">
          <section aria-label="Contenido del JSON" className="rounded-tarjeta bg-oscuro p-e2 text-blanco">
            <p className="t-etiqueta mb-4 break-all text-sutil">{nombreArchivo || "Sin archivo"}</p>
            <pre
              tabIndex={0}
              aria-label="Vista del archivo"
              className="h-[420px] overflow-auto font-mono text-[15px] leading-relaxed focus-visible:outline-blanco wide:h-[clamp(240px,calc(100svh-420px),620px)]"
            >
              {texto || "// El contenido del archivo aparecerá aquí."}
            </pre>
          </section>
          <Boton variante="primario" className="w-full" disabled={!texto || ocupado} onClick={analizarTexto}>
            {ocupado ? "Analizando…" : "Analizar y validar"}
          </Boton>
          {analisis && !analisis.valido && (
            <>
              <Aviso tipo="error" enfocar>
                <p>El archivo se leyó, pero su estructura no es válida:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {analisis.errores.map((texto) => (
                    <li key={texto}>{texto}</li>
                  ))}
                </ul>
              </Aviso>
              <Boton className="w-full" onClick={() => ir(1)}>
                Ver el detalle en Validación
              </Boton>
            </>
          )}
        </div>
      </div>
    </>
  );
}
