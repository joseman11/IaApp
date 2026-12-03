// Textos de la landing. Todo lo que se afirma aquí sale del código del repositorio.
import grafos from "../assets/grafos.webp";
import laberintos from "../assets/laberintos.webp";
import optimizacion from "../assets/optimizacion.webp";

export const REPOSITORIO = "https://github.com/joseman11/IaApp";

export const HERO = {
  marca: "IAAPP",
  titulo: "IaApp: sistema experto de búsqueda y optimización",
  menu: [
    { texto: "ALGORITMOS", destino: "/#algoritmos" },
    { texto: "MÓDULOS", destino: "/#modulos" },
    { texto: "CÓMO FUNCIONA", destino: "/#como-funciona" },
    { texto: "PANEL", destino: "/panel" },
  ],
  enlaces: [
    { texto: "ENTRAR AL PANEL", destino: "/panel" },
    { texto: "VER EJEMPLOS", destino: "/panel" },
  ],
  descripcion: "Describe tu problema en JSON. El sistema elige los algoritmos, los ejecuta y los compara.",
};

export const PROBLEMAS = [
  {
    nombre: "Grafos y árboles",
    fondo: "negro",
    imagen: grafos,
    alt: "Panel de IaApp con la ruta que A* encontró en un grafo con heurística",
    datos: [
      ["Entrada", "Lista simple o ponderada"],
      ["Algoritmos", "BFS, DFS, UCS, Greedy, A*"],
      ["Métricas", "Pasos, costo, expansiones"],
    ],
  },
  {
    nombre: "Laberintos",
    fondo: "naranja",
    imagen: laberintos,
    alt: "Panel de IaApp con el recorrido de A* sobre un laberinto",
    datos: [
      ["Entrada", "Matriz de 0 y 1"],
      ["Algoritmos", "BFS, DFS, UCS, Greedy, A*"],
      ["Métricas", "Pasos, costo, expansiones"],
    ],
  },
  {
    nombre: "Optimización",
    fondo: "negro",
    imagen: optimizacion,
    alt: "Panel de IaApp con el mejor valor hallado por el algoritmo genético",
    datos: [
      ["Entrada", "Dominio y función objetivo"],
      ["Algoritmos", "Hill Climbing, Genético"],
      ["Métricas", "Mejor valor, evaluaciones"],
    ],
  },
];

export const COMO_FUNCIONA = [
  "Subes un JSON con un grafo, un árbol, un laberinto o una función por optimizar. El sistema reconoce la estructura, revisa que sea válida y explica cada problema que encuentra.",
  "Después pregunta solo lo que falta: la meta, el inicio, el destino o los parámetros. Con tus respuestas evalúa diez reglas IF–THEN y diseña el experimento.",
  "Ejecuta los algoritmos elegidos y guarda cada iteración. Al final compara sus métricas y redacta una conclusión que también dice cuáles son sus límites.",
];

export const ALGORITMOS = [
  {
    nombre: "BFS",
    tipo: "Búsqueda no informada",
    criterio: "Explora por niveles con una cola. Encuentra la ruta con menos aristas.",
  },
  {
    nombre: "DFS",
    tipo: "Búsqueda no informada",
    criterio: "Profundiza con una pila. La ruta depende del orden de los vecinos.",
  },
  {
    nombre: "UCS",
    tipo: "Búsqueda por costo",
    criterio: "Ordena por g(n), el costo acumulado. Es óptimo con costos no negativos.",
  },
  {
    nombre: "Greedy",
    tipo: "Búsqueda informada",
    criterio: "Ordena solo por h(n). No garantiza el menor costo.",
  },
  {
    nombre: "A*",
    tipo: "Búsqueda informada",
    criterio: "Ordena por f(n) = g(n) + h(n). Es óptimo si h(n) es admisible y no hay costos negativos.",
  },
  {
    nombre: "Hill Climbing",
    tipo: "Optimización local",
    criterio: "Avanza al mejor vecino mientras mejore. Admite movimientos laterales y reinicios.",
  },
  {
    nombre: "Genético",
    tipo: "Optimización poblacional",
    criterio: "Evoluciona una población con selección, cruce, mutación y elitismo.",
  },
];

export const MODULOS_LANDING = [
  "Sube tu archivo .json o elige uno de los ejemplos incluidos. Antes de analizarlo puedes leer su contenido completo.",
  "Identifica el tipo de problema, la dirección, los costos y la heurística. Si algo está mal, te dice qué es y la sesión sigue abierta.",
  "Pide solo los datos que faltan según tu meta. Si cambias de meta, aparecen las preguntas que le corresponden.",
  "Muestra las diez reglas, cuáles se activaron y por qué. De ahí salen la hipótesis, los algoritmos y los descartes.",
  "Una pestaña por algoritmo con métricas, figura y tabla de iteraciones. Cada traza se descarga en CSV.",
  "Reúne condiciones, métricas y gráficas en una conclusión automática. Toda la evidencia se exporta en JSON.",
];
