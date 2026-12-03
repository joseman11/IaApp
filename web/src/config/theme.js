// Valores que necesita JavaScript (animación, three.js, medidas).
// Los tokens de CSS equivalentes viven en el bloque @theme de src/index.css.

export const COLORES = {
  blanco: "#FFFFFF",
  negro: "#000000",
  naranja: "#FF3C00",
  oscuro: "#1A1A1A",
  apagado: "#808080",
  sutil: "#999999",
  borde: "#E6E6E6",
};

export const CORTES = { tableta: 810, escritorio: 1200 };

export const MEDIA = {
  telefono: `(max-width: ${CORTES.tableta - 0.02}px)`,
  escritorio: `(min-width: ${CORTES.escritorio}px)`,
};

export const RESORTES = {
  hero: { type: "spring", stiffness: 100, damping: 30, mass: 1 },
  panel: { type: "spring", stiffness: 200, damping: 30, mass: 1 },
  interfaz: { type: "spring", stiffness: 500, damping: 60, mass: 1 },
  etiqueta: { type: "spring", duration: 0.4, bounce: 0.2 },
  menu: { type: "spring", duration: 1, bounce: 0 },
};

// Segundos por vuelta de los rombos.
export const GIRO = { rombo: 15, numero: 25 };
