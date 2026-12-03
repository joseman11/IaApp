import { Acciones, Cargando, EstadoVacio, Lista, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import Figura from "../../components/ui/Figura.jsx";
import Tabla from "../../components/ui/Tabla.jsx";
import { useExperimento } from "../../state/experimento.jsx";

/** La conclusión llega como párrafos «Etiqueta → texto». */
function Conclusion({ texto }) {
  const partes = texto.split("\n\n").map((parrafo) => {
    const corte = parrafo.indexOf(" → ");
    return corte < 0 ? ["", parrafo] : [parrafo.slice(0, corte), parrafo.slice(corte + 3)];
  });
  return (
    <section className="rounded-bloque bg-naranja p-8 text-negro tab:p-e3">
      <h2 className="t-etiqueta">(CONCLUSIÓN)</h2>
      <dl className="mt-e2 space-y-8">
        {partes.map(([etiqueta, contenido], indice) => (
          <div key={indice}>
            {etiqueta && <dt className="t-etiqueta mb-1">{etiqueta}</dt>}
            <dd className={etiqueta === "Algoritmo favorecido" ? "t-grande" : "t-cuerpo"}>{contenido}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Por qué se eligió el algoritmo frente a cada uno de los demás. */
function Justificacion({ justificacion }) {
  const { elegido, comparaciones, no_ejecutados } = justificacion;
  return (
    <>
      {comparaciones.length > 0 && (
        <section>
          <h2 className="t-seccion mt-e3 mb-e2">Por qué {elegido} y no los demás</h2>
          <div className="grid items-start gap-e2 wide:grid-cols-2">
            {comparaciones.map(({ rival, diferencia, medicion, veredicto }) => (
              <Tarjeta key={rival} titulo={`${elegido} frente a ${rival}`}>
                <dl className="space-y-6">
                  {[
                    ["En qué se diferencian", diferencia],
                    ["Qué se midió", medicion],
                    [`Por qué se elige ${elegido}`, veredicto],
                  ].map(([etiqueta, contenido]) => (
                    <div key={etiqueta}>
                      <dt className="t-etiqueta mb-1 text-apagado-aa">{etiqueta}</dt>
                      <dd className="t-cuerpo">{contenido}</dd>
                    </div>
                  ))}
                </dl>
              </Tarjeta>
            ))}
          </div>
        </section>
      )}
      {no_ejecutados.length > 0 && (
        <Tarjeta titulo="Algoritmos que no se ejecutaron">
          <Tabla titulo="Algoritmos que no se ejecutaron" registros={no_ejecutados} />
        </Tarjeta>
      )}
    </>
  );
}

export default function Comparacion() {
  const { comparacion, ejecucion, descargarEvidencia, ocupado, ir } = useExperimento();

  if (!comparacion) {
    if (ocupado) return <Cargando>Comparando resultados…</Cargando>;
    return ejecucion ? (
      <EstadoVacio titulo="No se pudo comparar" accion="Reintentar" onAccion={() => ir(5)}>
        La ejecución existe, pero la API no devolvió la comparación. Si la API se reinició, vuelve a
        ejecutar el experimento en Inferencia.
      </EstadoVacio>
    ) : (
      <EstadoVacio titulo="Todavía no hay comparación" accion="Ir a Inferencia" onAccion={() => ir(3)}>
        Ejecuta primero un experimento.
      </EstadoVacio>
    );
  }
  return (
    <>
      <Tarjeta titulo="Condiciones experimentales registradas">
        <Tabla titulo="Condiciones experimentales" registros={comparacion.condiciones} />
      </Tarjeta>
      <Tarjeta titulo="Tabla comparativa">
        <Tabla titulo="Tabla comparativa" registros={comparacion.tabla} columnas={comparacion.columnas} />
      </Tarjeta>
      {comparacion.figura && <Figura base64={comparacion.figura} alt="Comparación de algoritmos" />}
      <Conclusion texto={comparacion.conclusion} />
      {comparacion.justificacion && <Justificacion justificacion={comparacion.justificacion} />}
      {comparacion.advertencias.length > 0 && (
        <Tarjeta titulo="Antes de interpretar">
          <Lista items={comparacion.advertencias} />
        </Tarjeta>
      )}
      <Acciones>
        <Boton onClick={() => ir(4)}>Volver a Trazas</Boton>
        <Boton variante="primario" onClick={descargarEvidencia}>
          Descargar evidencia JSON
        </Boton>
      </Acciones>
    </>
  );
}
