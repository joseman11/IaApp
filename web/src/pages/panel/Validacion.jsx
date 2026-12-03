import { useState } from "react";
import { Acciones, Aviso, EstadoVacio, Lista, Metricas, Tarjeta } from "../../components/ui/Bloques.jsx";
import Boton from "../../components/ui/Boton.jsx";
import Pestanas from "../../components/ui/Pestanas.jsx";
import Tabla from "../../components/ui/Tabla.jsx";
import { TIPOS } from "../../config/modulos.js";
import { useExperimento } from "../../state/experimento.jsx";

function contarNodos({ grafo, laberinto, valores_objetivo }) {
  if (grafo) return Object.keys(grafo).length;
  if (laberinto) return laberinto.length * (laberinto[0]?.length || 0);
  return (valores_objetivo || []).length;
}

function Datos({ analisis }) {
  const tablas = [];
  if (analisis.grafo) {
    tablas.push([
      "Aristas",
      Object.entries(analisis.grafo).flatMap(([desde, aristas]) =>
        aristas.map(([hacia, costo]) => ({ Desde: desde, Hacia: hacia, "Valor/costo": costo })),
      ),
    ]);
  }
  if (analisis.heuristica_cruda) {
    tablas.push([
      "Heurística por nodo",
      Object.entries(analisis.heuristica_cruda).map(([nodo, h]) => ({ Nodo: nodo, "h(n)": h })),
    ]);
  }
  if (analisis.laberinto) {
    const ancho = Math.max(...analisis.laberinto.map((fila) => fila.length));
    tablas.push([
      "Matriz (0 libre, 1 obstáculo)",
      analisis.laberinto.map((fila, indice) => ({
        Fila: indice,
        ...Object.fromEntries(fila.map((valor, columna) => [columna, valor])),
      })),
      ["Fila", ...Array.from({ length: ancho }, (_, columna) => String(columna))],
    ]);
  }
  if (analisis.valores_objetivo) {
    tablas.push([
      "Función objetivo",
      analisis.valores_objetivo.map((valor, indice) => ({ Índice: indice, Valor: valor })),
    ]);
  }
  if (tablas.length === 0) {
    return <p className="t-cuerpo text-apagado-aa">No se pudo normalizar ningún dato del archivo.</p>;
  }
  return (
    <div className="grid items-start gap-e2 wide:grid-cols-2">
      {tablas.map(([titulo, registros, columnas]) => (
        <Tarjeta key={titulo} titulo={titulo}>
          <Tabla titulo={titulo} registros={registros} columnas={columnas} />
        </Tarjeta>
      ))}
    </div>
  );
}

export default function Validacion() {
  const { analisis, ir } = useExperimento();
  // Si el archivo es inválido, lo primero que interesa son los errores.
  const [pestana, setPestana] = useState(analisis && !analisis.valido ? 2 : 0);

  if (!analisis) {
    return (
      <EstadoVacio titulo="Todavía no hay análisis" accion="Ir a Carga" onAccion={() => ir(0)}>
        Primero carga y analiza un archivo JSON.
      </EstadoVacio>
    );
  }

  const errores = analisis.errores || [];
  const advertencias = analisis.advertencias || [];
  return (
    <>
      <Metricas
        items={[
          { etiqueta: "Estado", valor: analisis.valido ? "válido" : "inválido" },
          { etiqueta: "Estructura", valor: TIPOS[analisis.kind] || "-" },
          { etiqueta: "Nodos/celdas", valor: contarNodos(analisis) },
          { etiqueta: "Heurística", valor: analisis.heuristica ? "disponible" : "ausente" },
        ]}
      />
      <Pestanas
        etiqueta="Resultado de la validación"
        nombres={["Hechos", "Datos", "Advertencias"]}
        activa={pestana}
        onChange={setPestana}
      >
        {pestana === 0 && (
          <Tarjeta>
            {analisis.hechos?.length ? (
              <Lista items={analisis.hechos} />
            ) : (
              <p className="t-cuerpo text-apagado-aa">No se registraron hechos.</p>
            )}
          </Tarjeta>
        )}
        {pestana === 1 && <Datos analisis={analisis} />}
        {pestana === 2 && (
          <div className="space-y-3">
            {errores.map((texto, indice) => (
              <Aviso tipo="error" key={indice}>
                {texto}
              </Aviso>
            ))}
            {advertencias.length > 0 && (
              <Tarjeta>
                <Lista items={advertencias} />
              </Tarjeta>
            )}
            {advertencias.length === 0 && (
              <Tarjeta>
                <p className="t-cuerpo">No hay advertencias sobre la estructura detectada.</p>
              </Tarjeta>
            )}
          </div>
        )}
      </Pestanas>
      <Acciones>
        <Boton onClick={() => ir(0)}>Volver a Carga</Boton>
        <Boton variante="primario" disabled={!analisis.valido} onClick={() => ir(2)}>
          Continuar a Preguntas
        </Boton>
      </Acciones>
    </>
  );
}
