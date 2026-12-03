// Todo lo configurable de la credencial 3D. Unidad de longitud: 1 = alto de la tarjeta.

export const CREDENCIAL = {
  descripcion:
    "Credencial de IaApp colgada de un listón naranja: Búsqueda y Optimización, Inteligencia Artificial, UTEZ, 2026.",

  textos: {
    marca: "IaApp",
    anio: "2026",
    pildora: "SISTEMA EXPERTO",
    nombre: ["Búsqueda y", "Optimización"], // máximo dos líneas
    cargo: "INTELIGENCIA ARTIFICIAL",
    pie: "UTEZ",
    codigo: "IAAPP-2026", // genera las barras (decorativas)
    lema: ["Carga tu JSON.", "Compara con", "evidencia."],
    liston: "IAAPP",
  },

  // URL o import de una imagen que sustituye al grafo. null = grafo.
  imagen: null,

  // examples_json/grafo_con_heuristica.json y la ruta que A* devuelve (costo 9).
  grafo: {
    nodos: {
      S: [0.09, 0.5], A: [0.33, 0.17], B: [0.33, 0.8], C: [0.63, 0.1],
      D: [0.6, 0.48], E: [0.64, 0.88], H: [0.91, 0.5],
    },
    aristas: [
      ["S", "A", 2], ["S", "B", 4], ["A", "C", 2], ["A", "D", 5], ["B", "D", 1],
      ["B", "E", 5], ["C", "H", 8], ["D", "H", 4], ["E", "H", 2],
    ],
    ruta: ["S", "B", "D", "H"],
  },

  colores: {
    fondo: "#000000",
    forma: "#FF3C00",
    texto: "#FFFFFF",
    textoSobreForma: "#000000",
    liston: "#FF3C00",
    textoListon: "#FFFFFF",
    canto: "#262626",
    metal: "#D9DBDE",
  },

  geometria: {
    ancho: 0.72,
    grosor: 0.016,
    radio: 0.05,
    agujeroY: 0.062, // del borde superior al centro
    agujeroRadio: 0.026,
    liston: 0.1,
  },

  // Escala (px de alto) y posición del centro en reposo, como fracción del lienzo.
  // Se usa la primera entrada cuyo ancho mínimo de ventana se cumpla.
  posicion: [
    { desde: 1440, alto: (h) => Math.min(370, h * 0.4), x: 0.686, y: 0.335 },
    { desde: 1200, alto: (h) => Math.min(280, h * 0.36), x: 0.787, y: 0.38 },
    { desde: 810, alto: () => 250, x: 0.775, y: 0.3 },
    { desde: 0, alto: () => 310, x: 0.5, y: 0.56 },
  ],

  fisica: {
    segmentos: 14,
    paso: 1 / 180,
    iteraciones: 14,
    gravedad: 22,
    amortiguamientoLineal: 1.37,
    amortiguamientoAngularLibre: 0.9,
    amortiguamientoAngularArrastre: 5,
    torsion: 16, // rigidez que devuelve el frente
    torsionArrastre: 1.2,
    giroArrastre: 30, // cuánto tuerce la tarjeta un arrastre horizontal
    respuestaPuntero: 60, // 1/s
    jalon: 0.35, // listón extra que entra al jalar
    velocidadMaxima: 16,
    giroMaximo: 18,
    reposo: 0.05, // balanceo en reposo; 0 lo apaga
    caida: true, // caída de entrada
  },

  luz: {
    principal: { color: "#FFF1E0", intensidad: 11 },
    secundaria: { color: "#DCE8FF", intensidad: 2 },
    borde: { color: "#C8DCFF", intensidad: 1.8 },
    ambiente: 0.2,
    directa: 1.15,
  },

  material: { barniz: 0.65, rugosidadBarniz: 0.1, rugosidadMetal: 0.18, brillo: 1 },

  sombra: { opacidad: 0.17, pared: 0.32, suavidad: 14, difusion: 40 },

  calidad: {
    escritorio: { dpr: 2, textura: 2048, sombra: 1024, tramos: 64 },
    movil: { dpr: 1.5, textura: 1024, sombra: 512, tramos: 40 },
  },
};
