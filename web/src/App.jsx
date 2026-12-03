import { useEffect, useState } from "react";

const PASOS = [
  "Carga de JSON",
  "Validación",
  "Preguntas",
  "Inferencia",
  "Trazas",
  "Comparación",
];

const PASOS_CORTOS = ["Carga", "Validación", "Preguntas", "Reglas", "Trazas", "Evidencia"];

const TIPOS = {
  grafo_simple: "Grafo/árbol sin costos",
  grafo_ponderado: "Grafo/árbol ponderado",
  laberinto: "Laberinto en matriz",
  optimizacion: "Optimización discreta",
};

async function post(ruta, cuerpo) {
  const respuesta = await fetch(`/api${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.detail || "No se pudo completar la solicitud.");
  }
  return datos;
}

function descargar(nombre, contenido, tipo) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

function csvDe(registros) {
  const columnas = Object.keys(registros[0] || {});
  const filas = registros.map((registro) =>
    columnas
      .map((columna) => `"${String(registro[columna] ?? "").replaceAll('"', '""')}"`)
      .join(","),
  );
  return [columnas.join(","), ...filas].join("\n");
}

function valorTexto(valor) {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (typeof valor === "boolean") return valor ? "sí" : "no";
  return String(valor);
}

function Tabla({ registros, columnas }) {
  if (!registros || registros.length === 0) {
    return <p className="section-desc">Sin datos para mostrar.</p>;
  }
  const cabeceras = columnas?.length ? columnas : Object.keys(registros[0]);
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cabeceras.map((cabecera) => (
              <th key={cabecera}>{cabecera}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {registros.map((registro, indice) => (
            <tr key={indice}>
              {cabeceras.map((cabecera) => (
                <td key={cabecera}>{valorTexto(registro[cabecera])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Panel({ titulo, children, plain = false }) {
  return (
    <section className={plain ? "panel plain" : "panel"}>
      {titulo && <h3>{titulo}</h3>}
      {children}
    </section>
  );
}

function Seccion({ numero, titulo, descripcion, children }) {
  return (
    <>
      <header className="section-head">
        <div className="section-num">{numero}</div>
        <div>
          <div className="section-kicker">Sección {numero} / 06</div>
          <div className="section-title">{titulo}</div>
          <div className="section-desc">{descripcion}</div>
        </div>
      </header>
      {children}
    </>
  );
}

function Metricas({ items }) {
  return (
    <div className="grid four">
      {items.map((item) => (
        <div className="metric" key={item.etiqueta}>
          <span className="label-mono">{item.etiqueta}</span>
          <div className="value">{valorTexto(item.valor)}</div>
        </div>
      ))}
    </div>
  );
}

function CampoPregunta({ pregunta, valor, onChange }) {
  const valorActual =
    valor === undefined || valor === null
      ? pregunta.defecto ?? (pregunta.tipo === "check" ? false : pregunta.tipo === "number" ? 0 : "")
      : valor;

  if (pregunta.tipo === "select") {
    return (
      <div className="field">
        <label>{pregunta.etiqueta}</label>
        <select value={valorActual} onChange={(evento) => onChange(evento.target.value)}>
          {pregunta.opciones.map((opcion) => (
            <option key={String(opcion[1])} value={opcion[1]}>
              {opcion[0]}
            </option>
          ))}
        </select>
        {pregunta.ayuda && <small>{pregunta.ayuda}</small>}
      </div>
    );
  }

  if (pregunta.tipo === "number") {
    return (
      <div className="field">
        <label>{pregunta.etiqueta}</label>
        <input
          type="number"
          value={valorActual}
          step="any"
          onChange={(evento) => onChange(Number(evento.target.value))}
        />
        {pregunta.ayuda && <small>{pregunta.ayuda}</small>}
      </div>
    );
  }

  if (pregunta.tipo === "check") {
    return (
      <div className="field check">
        <input
          type="checkbox"
          checked={Boolean(valorActual)}
          onChange={(evento) => onChange(evento.target.checked)}
        />
        <div>
          <label>{pregunta.etiqueta}</label>
          {pregunta.ayuda && <small>{pregunta.ayuda}</small>}
        </div>
      </div>
    );
  }

  if (pregunta.tipo === "textarea") {
    return (
      <div className="field">
        <label>{pregunta.etiqueta}</label>
        <textarea
          value={valorActual}
          placeholder={pregunta.placeholder || ""}
          onChange={(evento) => onChange(evento.target.value)}
        />
        {pregunta.ayuda && <small>{pregunta.ayuda}</small>}
      </div>
    );
  }

  return (
    <div className="field">
      <label>{pregunta.etiqueta}</label>
      <input
        type="text"
        value={valorActual}
        placeholder={pregunta.placeholder || ""}
        onChange={(evento) => onChange(evento.target.value)}
      />
      {pregunta.ayuda && <small>{pregunta.ayuda}</small>}
    </div>
  );
}

function Pestañas({ nombres, activa, onChange, children }) {
  return (
    <>
      <div className="tabs">
        {nombres.map((nombre, indice) => (
          <button
            key={nombre}
            className={indice === activa ? "tab active" : "tab"}
            onClick={() => onChange(indice)}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div style={{ marginTop: "1rem" }}>{children}</div>
    </>
  );
}

export default function App() {
  const [paso, setPaso] = useState(0);
  const [ejemplos, setEjemplos] = useState([]);
  const [nombreArchivo, setNombreArchivo] = useState(null);
  const [texto, setTexto] = useState("");
  const [analisis, setAnalisis] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [preguntas, setPreguntas] = useState([]);
  const [config, setConfig] = useState(null);
  const [plan, setPlan] = useState(null);
  const [ejecucion, setEjecucion] = useState(null);
  const [comparacion, setComparacion] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [ejemplo, setEjemplo] = useState("— seleccionar —");
  const [pestana, setPestana] = useState(0);

  useEffect(() => {
    fetch("/api/examples")
      .then((respuesta) => respuesta.json())
      .then(setEjemplos)
      .catch(() => setError("No se pudo cargar el catálogo de ejemplos."));
  }, []);

  function aplicarDefectos(lista, base) {
    const siguiente = { ...base };
    lista.forEach((pregunta) => {
      const valor = siguiente[pregunta.key];
      if (valor === undefined || valor === null || valor === "") {
        siguiente[pregunta.key] =
          pregunta.defecto ??
          (pregunta.tipo === "check" ? false : pregunta.tipo === "number" ? 0 : "");
      }
    });
    return siguiente;
  }

  async function cargarPreguntas(base = respuestas) {
    if (!analisis) return [];
    const datos = await post("/api/questions", { analisis, respuestas: base });
    setPreguntas(datos.preguntas);
    setRespuestas((anterior) => aplicarDefectos(datos.preguntas, anterior));
    return datos.preguntas;
  }

  async function cargarPlan(configNuevo) {
    const datos = await post("/api/inferir", { config: configNuevo });
    setPlan(datos.plan);
  }

  async function cargarComparacion(identificador) {
    const datos = await post("/api/comparar", { id: identificador });
    setComparacion(datos);
  }

  function ir(destino) {
    setPaso(destino);
    setMensaje("");
    setError("");
  }

  async function usarTexto(contenido, nombre) {
    setTexto(contenido);
    setNombreArchivo(nombre);
    setAnalisis(null);
    setConfig(null);
    setPlan(null);
    setEjecucion(null);
    setComparacion(null);
    setRespuestas({});
    setPreguntas([]);
    setError("");
    setMensaje("");
  }

  async function analizarTexto() {
    setOcupado(true);
    setError("");
    try {
      const datos = await post("/api/analyze", { texto });
      if (datos.error) {
        setAnalisis(null);
        setError(datos.error);
        return;
      }
      setAnalisis(datos.analisis);
      setRespuestas({});
      if (!datos.analisis.valido) {
        setMensaje("El archivo se leyó, pero contiene errores de estructura.");
        return;
      }
      ir(1);
    } catch (exc) {
      setError(exc.message);
    } finally {
      setOcupado(false);
    }
  }

  async function guardarRespuestas() {
    setOcupado(true);
    setError("");
    try {
      const datos = await post("/api/config", { analisis, respuestas });
      if (datos.error) {
        setError(datos.error);
        return;
      }
      const actualizadas = await post("/api/questions", { analisis, respuestas });
      const antes = preguntas.map((pregunta) => pregunta.key).sort().join(",");
      const despues = actualizadas.preguntas.map((pregunta) => pregunta.key).sort().join(",");
      if (antes !== despues) {
        setPreguntas(actualizadas.preguntas);
        setRespuestas((anterior) => aplicarDefectos(actualizadas.preguntas, anterior));
        setMensaje("La meta elegida añadió nuevas preguntas. Revísalas y guarda otra vez.");
        return;
      }
      setConfig(datos.config);
      await cargarPlan(datos.config);
      ir(3);
    } catch (exc) {
      setError(exc.message);
    } finally {
      setOcupado(false);
    }
  }

  async function ejecutarExperimento() {
    setOcupado(true);
    setError("");
    try {
      const datos = await post("/api/ejecutar", {
        config,
        algoritmos: plan.experimento.algoritmos,
      });
      setEjecucion(datos);
      setComparacion(null);
      setPestana(0);
      ir(4);
    } catch (exc) {
      setError(exc.message);
    } finally {
      setOcupado(false);
    }
  }

  async function compararExperimento() {
    setOcupado(true);
    setError("");
    try {
      await cargarComparacion(ejecucion.id);
      ir(5);
    } catch (exc) {
      setError(exc.message);
    } finally {
      setOcupado(false);
    }
  }

  function reiniciar() {
    setPaso(0);
    setNombreArchivo(null);
    setTexto("");
    setAnalisis(null);
    setRespuestas({});
    setPreguntas([]);
    setConfig(null);
    setPlan(null);
    setEjecucion(null);
    setComparacion(null);
    setMensaje("");
    setError("");
    setEjemplo("— seleccionar —");
  }

  const pasos = PASOS_CORTOS.map((nombre, indice) => (
    <div
      key={nombre}
      className={indice === paso ? "step active" : indice < paso ? "step" : "step"}
    >
      {String(indice + 1).padStart(2, "0")} {nombre}
    </div>
  ));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="side-index">
          <div className="eyebrow">Índice de trabajo</div>
          <div className="name">
            Sistema
            <br />
            experto
          </div>
        </div>
        {PASOS.map((nombre, indice) => (
          <button
            key={nombre}
            className={indice === paso ? "nav-item active" : "nav-item"}
            onClick={() => {
              if (indice === 2 && analisis) cargarPreguntas();
              if (indice === 3 && config && !plan) cargarPlan(config);
              if (indice === 5 && ejecucion && !comparacion) cargarComparacion(ejecucion.id);
              ir(indice);
            }}
          >
            {String(indice + 1).padStart(2, "0")} · {nombre}
          </button>
        ))}
        <div className="sidebar-meta">
          Archivo activo
          <strong>{nombreArchivo || "Ninguno"}</strong>
          {analisis?.kind && <span>{TIPOS[analisis.kind] || analisis.kind}</span>}
        </div>
        <div className="sidebar-meta">
          <button onClick={reiniciar}>Reiniciar proceso</button>
          <p>Los datos se procesan en el servidor local; no se envían a servicios externos.</p>
        </div>
      </aside>

      <main className="content">
        <header className="masthead">
          <div className="eyebrow">Proyecto integrador / flujo de seis módulos / edición React 01</div>
          <h1>Sistema experto de búsqueda y optimización</h1>
          <p>JSON → validación → preguntas → reglas IF–THEN → trazas → evidencia</p>
          <div className="stepper">{pasos}</div>
        </header>

        {error && <div className="notice error" style={{ marginTop: "1.2rem" }}>{error}</div>}
        {mensaje && <div className="notice" style={{ marginTop: "1.2rem" }}>{mensaje}</div>}

        {paso === 0 && (
          <Seccion
            numero="01"
            titulo="Carga de archivos JSON"
            descripcion="Selecciona un caso de ejemplo o sube tu propio .json."
          >
            <div className="grid two">
              <Panel titulo="Archivo local">
                <div className="field">
                  <label>Sube un archivo .json</label>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={async (evento) => {
                      const archivo = evento.target.files?.[0];
                      if (archivo) await usarTexto(await archivo.text(), archivo.name);
                    }}
                  />
                </div>
                <pre>{texto || "// El contenido del archivo aparecerá aquí."}</pre>
              </Panel>
              <Panel titulo="Casos preparados">
                <div className="field">
                  <label>Cargar un ejemplo</label>
                  <select
                    value={ejemplo}
                    onChange={(evento) => {
                      const seleccionado = evento.target.value;
                      setEjemplo(seleccionado);
                      const caso = ejemplos.find((item) => item.nombre === seleccionado);
                      if (caso) usarTexto(caso.contenido, caso.nombre);
                    }}
                  >
                    <option value="— seleccionar —">— seleccionar —</option>
                    {ejemplos.map((caso) => (
                      <option key={caso.nombre} value={caso.nombre}>
                        {caso.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="section-desc">
                  Incluye grafos, árboles, laberintos, optimización y casos inválidos.
                </p>
              </Panel>
            </div>
            <div className="actions">
              <button className="primary" disabled={!texto || ocupado} onClick={analizarTexto}>
                {ocupado ? "Analizando…" : "Analizar y validar"}
              </button>
            </div>
          </Seccion>
        )}

        {paso === 1 && (
          <Seccion
            numero="02"
            titulo="Identificación y validación"
            descripcion="Hechos detectados, estructura normalizada y advertencias."
          >
            {!analisis ? (
              <Panel titulo="Sin análisis">
                <p className="section-desc">Primero carga y analiza un archivo JSON.</p>
                <div className="actions">
                  <button onClick={() => ir(0)}>Volver a carga</button>
                </div>
              </Panel>
            ) : (
              <>
                <Metricas
                  items={[
                    { etiqueta: "Estructura", valor: TIPOS[analisis.kind] || "-" },
                    {
                      etiqueta: "Nodos/celdas",
                      valor:
                        analisis.grafo
                          ? Object.keys(analisis.grafo).length
                          : analisis.laberinto
                            ? analisis.laberinto.length * (analisis.laberinto[0]?.length || 0)
                            : (analisis.valores_objetivo || []).length,
                    },
                    { etiqueta: "Heurística", valor: analisis.heuristica ? "disponible" : "ausente" },
                    { etiqueta: "Estado", valor: analisis.valido ? "válido" : "inválido" },
                  ]}
                />
                <div style={{ marginTop: "1.4rem" }}>
                  <Pestañas nombres={["Hechos", "Datos", "Advertencias"]} activa={pestana} onChange={setPestana}>
                    {pestana === 0 && (
                      <Panel plain>
                        <ul className="list">
                          {(analisis.hechos || []).map((hecho, indice) => (
                            <li key={indice}>{hecho}</li>
                          ))}
                        </ul>
                      </Panel>
                    )}
                    {pestana === 1 && (
                      <Panel titulo="Aristas, heurística y matriz">
                        {analisis.grafo && (
                          <Tabla
                            registros={Object.entries(analisis.grafo).flatMap(([desde, aristas]) =>
                              aristas.map(([hacia, costo]) => ({
                                Desde: desde,
                                Hacia: hacia,
                                "Valor/costo": costo,
                              })),
                            )}
                          />
                        )}
                        {analisis.heuristica_cruda && (
                          <div style={{ marginTop: "1rem" }}>
                            <h3>Heurística por nodo</h3>
                            <Tabla
                              registros={Object.entries(analisis.heuristica_cruda).map(([nodo, h]) => ({
                                Nodo: nodo,
                                "h(n)": h,
                              }))}
                            />
                          </div>
                        )}
                        {analisis.laberinto && (
                          <div style={{ marginTop: "1rem" }}>
                            <h3>Matriz (0 libre, 1 obstáculo)</h3>
                            <Tabla
                              registros={analisis.laberinto.map((fila, indice) => ({
                                Fila: indice,
                                ...Object.fromEntries(fila.map((valor, columna) => [columna, valor])),
                              }))}
                            />
                          </div>
                        )}
                        {analisis.valores_objetivo && (
                          <div style={{ marginTop: "1rem" }}>
                            <h3>Función objetivo</h3>
                            <Tabla
                              registros={analisis.valores_objetivo.map((valor, indice) => ({
                                Índice: indice,
                                Valor: valor,
                              }))}
                            />
                          </div>
                        )}
                      </Panel>
                    )}
                    {pestana === 2 && (
                      <Panel plain>
                        {(analisis.advertencias || []).length === 0 ? (
                          <div className="notice">No hay advertencias sobre la estructura detectada.</div>
                        ) : (
                          <ul className="list">
                            {analisis.advertencias.map((aviso, indice) => (
                              <li key={indice}>{aviso}</li>
                            ))}
                          </ul>
                        )}
                        {(analisis.errores || []).map((mensajeError, indice) => (
                          <div className="notice error" key={indice}>{mensajeError}</div>
                        ))}
                      </Panel>
                    )}
                  </Pestañas>
                </div>
                <div className="actions">
                  <button onClick={() => ir(0)}>Volver a carga</button>
                  <button
                    className="primary"
                    disabled={!analisis.valido}
                    onClick={() => {
                      cargarPreguntas();
                      ir(2);
                    }}
                  >
                    Continuar a preguntas
                  </button>
                </div>
              </>
            )}
          </Seccion>
        )}

        {paso === 2 && (
          <Seccion
            numero="03"
            titulo="Preguntas contextuales"
            descripcion="Solo los parámetros que faltan según la meta declarada."
          >
            {!analisis?.valido ? (
              <Panel titulo="Sin datos válidos">
                <p className="section-desc">Carga un archivo válido antes de responder preguntas.</p>
              </Panel>
            ) : (
              <Panel titulo="Parámetros de la instancia">
                <div className="grid two">
                  {preguntas.map((pregunta) => (
                    <CampoPregunta
                      key={pregunta.key}
                      pregunta={pregunta}
                      valor={respuestas[pregunta.key]}
                      onChange={(valor) =>
                        setRespuestas((anterior) => ({ ...anterior, [pregunta.key]: valor }))
                      }
                    />
                  ))}
                </div>
                <p className="section-desc">
                  Las preguntas son progresivas: cambia la meta y guarda para ver solo los parámetros
                  que corresponden a la nueva selección.
                </p>
                <div className="actions">
                  <button onClick={() => ir(1)}>Volver a validación</button>
                  <button className="primary" disabled={ocupado} onClick={guardarRespuestas}>
                    {ocupado ? "Guardando…" : "Guardar y continuar"}
                  </button>
                </div>
              </Panel>
            )}
          </Seccion>
        )}

        {paso === 3 && (
          <Seccion
            numero="04"
            titulo="Inferencia simbólica"
            descripcion="Reglas activadas, descartes y diseño del experimento."
          >
            {!config ? (
              <Panel titulo="Sin configuración">
                <p className="section-desc">Completa las preguntas del módulo 3.</p>
              </Panel>
            ) : !plan ? (
              <Panel titulo="Calculando plan">
                <p className="section-desc">Aplicando la base de conocimiento…</p>
              </Panel>
            ) : (
              <>
                <Panel titulo="Base de conocimiento aplicada">
                  <Tabla
                    registros={plan.reglas}
                    columnas={["id", "nombre", "si", "activada", "motivo"]}
                  />
                </Panel>
                <div style={{ marginTop: "1rem" }}>
                  <Panel titulo="Compatibilidad técnica">
                    <Tabla registros={plan.experimento.compatibilidad} />
                  </Panel>
                </div>
                <div style={{ marginTop: "1rem" }}>
                  <Panel titulo={`Regla director ${plan.experimento.regla_id}`}>
                    <p><strong>{plan.experimento.regla_nombre}</strong></p>
                    <p><span className="label-mono">Pregunta</span> {plan.experimento.pregunta}</p>
                    <p><span className="label-mono">Hipótesis</span> {plan.experimento.hipotesis}</p>
                    <p><span className="label-mono">Algoritmos</span> {plan.experimento.algoritmos.join(", ")}</p>
                    <p><span className="label-mono">Métricas</span> {plan.experimento.metricas.join(", ")}</p>
                    <h3>Condiciones comunes</h3>
                    <ul className="list">
                      {plan.experimento.condiciones_comunes.map((condicion, indice) => (
                        <li key={indice}>{condicion}</li>
                      ))}
                    </ul>
                    <h3>Justificación del contraste</h3>
                    <p className="section-desc">{plan.experimento.justificacion}</p>
                    <h3>Descartes</h3>
                    <Tabla registros={plan.experimento.descartes} />
                  </Panel>
                </div>
                <div className="actions">
                  <button onClick={() => ir(2)}>Volver a preguntas</button>
                  <button className="primary" disabled={ocupado} onClick={ejecutarExperimento}>
                    {ocupado ? "Ejecutando…" : "Ejecutar experimento"}
                  </button>
                </div>
              </>
            )}
          </Seccion>
        )}

        {paso === 4 && (
          <Seccion
            numero="05"
            titulo="Ejecución y trazas"
            descripcion="Resultado por algoritmo con figura, métricas e iteraciones reales."
          >
            {!ejecucion ? (
              <Panel titulo="Sin ejecuciones">
                <p className="section-desc">Vuelve al módulo 4 y ejecuta el experimento.</p>
              </Panel>
            ) : (
              <>
                <Pestañas
                  nombres={ejecucion.resultados.map((resultado) => resultado.algoritmo)}
                  activa={pestana}
                  onChange={setPestana}
                >
                  {(() => {
                    const resultado = ejecucion.resultados[pestana] || ejecucion.resultados[0];
                    const optimizacion = resultado.mejor_valor !== undefined;
                    return (
                      <Panel titulo={`Resultado · ${resultado.algoritmo}`}>
                        <Metricas
                          items={
                            optimizacion
                              ? [
                                  { etiqueta: "Mejor valor", valor: resultado.mejor_valor },
                                  { etiqueta: "Evaluaciones de f", valor: resultado.evaluaciones },
                                  {
                                    etiqueta: "Iteraciones",
                                    valor: resultado.iteraciones || resultado.generaciones,
                                  },
                                  { etiqueta: "Tiempo (ms)", valor: resultado.tiempo_ms },
                                ]
                              : [
                                  { etiqueta: "Éxito", valor: resultado.exito ? "sí" : "no" },
                                  { etiqueta: "Pasos", valor: resultado.pasos },
                                  { etiqueta: "Costo total", valor: resultado.costo },
                                  { etiqueta: "Nodos expandidos", valor: resultado.expandidos.length },
                                ]
                          }
                        />
                        <p className="section-desc" style={{ marginTop: "1rem" }}>
                          {optimizacion
                            ? `Mejor solución: ${valorTexto(resultado.mejor_estado)} · Sentido: ${resultado.sentido}`
                            : `Ruta objetivo: ${resultado.camino.length ? resultado.camino.join(" → ") : "sin camino"}`}
                        </p>
                        <p className="section-desc">Terminación: {resultado.terminacion}</p>
                        <img
                          className="figure"
                          style={{ marginTop: "1rem" }}
                          src={`data:image/png;base64,${ejecucion.figuras[resultado.algoritmo]}`}
                          alt={`Evidencia de ${resultado.algoritmo}`}
                        />
                        {optimizacion && ejecucion.extras.paisaje && (
                          <div style={{ marginTop: "1rem" }}>
                            <img
                              className="figure"
                              src={`data:image/png;base64,${ejecucion.extras.paisaje}`}
                              alt="Paisaje discreto"
                            />
                            <img
                              className="figure"
                              style={{ marginTop: "1rem" }}
                              src={`data:image/png;base64,${ejecucion.extras.convergencia}`}
                              alt="Convergencia"
                            />
                          </div>
                        )}
                        <h3 style={{ marginTop: "1.4rem" }}>Tabla de iteraciones</h3>
                        <Tabla registros={resultado.traza} />
                        <div className="actions">
                          <button
                            onClick={() =>
                              descargar(
                                `traza_${resultado.algoritmo.replace(/[*/ ]/g, "_")}.csv`,
                                csvDe(resultado.traza),
                                "text/csv",
                              )
                            }
                          >
                            Descargar traza CSV
                          </button>
                        </div>
                      </Panel>
                    );
                  })()}
                </Pestañas>
                <div className="actions">
                  <button onClick={() => ir(3)}>Volver a inferencia</button>
                  <button className="primary" disabled={ocupado} onClick={compararExperimento}>
                    {ocupado ? "Comparando…" : "Comparar resultados"}
                  </button>
                </div>
              </>
            )}
          </Seccion>
        )}

        {paso === 5 && (
          <Seccion
            numero="06"
            titulo="Comparación basada en evidencias"
            descripcion="Condiciones, métricas homogéneas y conclusión automatizada."
          >
            {!comparacion ? (
              <Panel titulo="Sin comparación">
                <p className="section-desc">Ejecuta primero un experimento.</p>
              </Panel>
            ) : (
              <>
                <Panel titulo="Condiciones experimentales registradas">
                  <Tabla registros={comparacion.condiciones} />
                </Panel>
                <div style={{ marginTop: "1rem" }}>
                  <Panel titulo="Tabla comparativa">
                    <Tabla registros={comparacion.tabla} columnas={comparacion.columnas} />
                    {comparacion.figura && (
                      <img
                        className="figure"
                        style={{ marginTop: "1rem" }}
                        src={`data:image/png;base64,${comparacion.figura}`}
                        alt="Comparación de algoritmos"
                      />
                    )}
                  </Panel>
                </div>
                <div style={{ marginTop: "1rem" }}>
                  <Panel titulo="Conclusión">
                    <p className="conclusion">{comparacion.conclusion}</p>
                    <ul className="list">
                      {comparacion.advertencias.map((aviso, indice) => (
                        <li key={indice}>{aviso}</li>
                      ))}
                    </ul>
                  </Panel>
                </div>
                <div className="actions">
                  <button onClick={() => ir(4)}>Volver a trazas</button>
                  <button
                    className="primary"
                    onClick={() =>
                      descargar(
                        "evidencia.json",
                        JSON.stringify(
                          {
                            generado: new Date().toISOString(),
                            archivo: nombreArchivo,
                            analisis,
                            configuracion: config,
                            plan,
                            resultados: ejecucion?.resultados,
                            comparacion,
                          },
                          null,
                          2,
                        ),
                        "application/json",
                      )
                    }
                  >
                    Descargar evidencia JSON
                  </button>
                </div>
              </>
            )}
          </Seccion>
        )}
      </main>
    </div>
  );
}
