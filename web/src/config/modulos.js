/** Los seis pasos: un solo nombre para la navegación, los encabezados y la landing. */
export const MODULOS = [
  {
    nombre: "Carga",
    titulo: "Carga tu problema",
    descripcion: "Elige un caso preparado o sube tu propio archivo .json.",
  },
  {
    nombre: "Validación",
    titulo: "Qué se detectó",
    descripcion: "Hechos detectados, estructura normalizada y advertencias.",
  },
  {
    nombre: "Preguntas",
    titulo: "Completa lo que falta",
    descripcion: "Solo los parámetros que faltan según la meta declarada.",
  },
  {
    nombre: "Inferencia",
    titulo: "Reglas y experimento",
    descripcion: "Reglas activadas, descartes y diseño del experimento.",
  },
  {
    nombre: "Trazas",
    titulo: "Ejecución paso a paso",
    descripcion: "Resultado por algoritmo con figura, métricas e iteraciones reales.",
  },
  {
    nombre: "Comparación",
    titulo: "Conclusión con evidencia",
    descripcion: "Condiciones, métricas homogéneas y conclusión automatizada.",
  },
];

export const TIPOS = {
  grafo_simple: "Grafo/árbol sin costos",
  grafo_ponderado: "Grafo/árbol ponderado",
  laberinto: "Laberinto en matriz",
  optimizacion: "Optimización discreta",
};

/** Agrupa los casos de examples_json por el prefijo de su nombre. */
export const GRUPOS_EJEMPLOS = [
  { titulo: "Grafos", prefijo: "grafo" },
  { titulo: "Árboles", prefijo: "arbol" },
  { titulo: "Laberintos", prefijo: "laberinto" },
  { titulo: "Optimización", prefijo: "optimizacion" },
  { titulo: "Casos inválidos", prefijo: "caso" },
];
