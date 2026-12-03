import { useState } from "react";
import { Acciones, EstadoVacio, Metricas, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import Figura from "../../components/ui/Figura.jsx";
import Pestanas from "../../components/ui/Pestanas.jsx";
import Tabla from "../../components/ui/Tabla.jsx";
import { valorTexto } from "../../lib/api.js";
import { useExperimento } from "../../state/experimento.jsx";

function metricasDe(resultado, optimizacion) {
  return optimizacion
    ? [
        { etiqueta: "Mejor valor", valor: resultado.mejor_valor },
        { etiqueta: "Evaluaciones de f", valor: resultado.evaluaciones },
        { etiqueta: "Iteraciones", valor: resultado.iteraciones || resultado.generaciones },
        { etiqueta: "Tiempo (ms)", valor: Number(resultado.tiempo_ms.toFixed(3)) },
      ]
    : [
        { etiqueta: "Éxito", valor: resultado.exito ? "sí" : "no" },
        { etiqueta: "Pasos", valor: resultado.pasos },
        { etiqueta: "Costo total", valor: resultado.costo },
        { etiqueta: "Nodos expandidos", valor: resultado.expandidos.length },
      ];
}

export default function Trazas() {
  const { ejecucion, compararExperimento, descargarTraza, ocupado, ir } = useExperimento();
  const [pestana, setPestana] = useState(0);

  if (!ejecucion) {
    return (
      <EstadoVacio titulo="Todavía no hay ejecuciones" accion="Ir a Inferencia" onAccion={() => ir(3)}>
        Ejecuta el experimento desde el módulo 4.
      </EstadoVacio>
    );
  }

  const resultado = ejecucion.resultados[pestana] || ejecucion.resultados[0];
  const optimizacion = resultado.mejor_valor !== undefined;
  const { paisaje, convergencia } = ejecucion.extras;
  return (
    <>
      <Pestanas
        etiqueta="Algoritmos ejecutados"
        nombres={ejecucion.resultados.map(({ algoritmo }) => algoritmo)}
        activa={pestana}
        onChange={setPestana}
      >
        <div className="space-y-e2">
          <Metricas items={metricasDe(resultado, optimizacion)} />
          <Tarjeta>
            <h2 className="t-seccion break-words">
              {optimizacion
                ? `Mejor solución: ${valorTexto(resultado.mejor_estado)} · Sentido: ${resultado.sentido}`
                : `Ruta objetivo: ${resultado.camino.length ? resultado.camino.join(" → ") : "sin camino"}`}
            </h2>
            <p className="t-cuerpo mt-3 text-apagado-aa">Terminación: {resultado.terminacion}</p>
          </Tarjeta>
          <Figura
            base64={ejecucion.figuras[resultado.algoritmo]}
            alt={`Evidencia de ${resultado.algoritmo}`}
          />
          {optimizacion && convergencia && (
            // En un grafo no hay paisaje que dibujar, solo convergencia.
            <div className={`grid gap-e2 ${paisaje ? "wide:grid-cols-2" : ""}`}>
              {paisaje && <Figura base64={paisaje} alt="Paisaje discreto" />}
              <Figura base64={convergencia} alt="Convergencia" />
            </div>
          )}
          <Tarjeta titulo="Tabla de iteraciones">
            <Tabla titulo={`Traza de ${resultado.algoritmo}`} registros={resultado.traza} />
            <Boton className="mt-e2" onClick={() => descargarTraza(resultado)}>
              Descargar traza CSV
            </Boton>
          </Tarjeta>
        </div>
      </Pestanas>
      <Acciones>
        <Boton onClick={() => ir(3)}>Volver a Inferencia</Boton>
        <Boton variante="primario" disabled={ocupado} onClick={compararExperimento}>
          {ocupado ? "Comparando…" : "Comparar resultados"}
        </Boton>
      </Acciones>
    </>
  );
}
