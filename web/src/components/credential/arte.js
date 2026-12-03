import { CREDENCIAL as C } from "../../config/credential.js";

// Se dibuja en una cuadrícula de 2048 x 2844 y se escala a la textura pedida.
const W = 2048;
const H = 2844;
const DISPLAY = '"Inter Variable", Inter, sans-serif';
const TIGHT = '"Inter Tight Variable", "Inter Tight", sans-serif';

async function fuentesListas() {
  await Promise.all([
    document.fonts.load(`800 100px ${DISPLAY}`),
    document.fonts.load(`600 100px ${TIGHT}`),
  ]).catch(() => {});
  await document.fonts.ready;
}

function lienzo(ancho) {
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = Math.round((ancho * H) / W);
  const ctx = canvas.getContext("2d");
  ctx.scale(ancho / W, ancho / W);
  ctx.fillStyle = C.colores.fondo;
  ctx.fillRect(0, 0, W, H);
  return [canvas, ctx];
}

function texto(ctx, cadena, x, y, { cuerpo, peso = 800, fuente = DISPLAY, alinear = "left", color = C.colores.texto, espacio = 0, max }) {
  ctx.font = `${peso} ${cuerpo}px ${fuente}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espacio}px`;
  const ancho = ctx.measureText(cadena).width;
  if (max && ancho > max) ctx.font = `${peso} ${(cuerpo * max) / ancho}px ${fuente}`;
  ctx.textAlign = alinear;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(cadena, x, y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function barras(ctx, cadena, x, y, ancho, alto) {
  const modulos = [];
  for (const letra of cadena) {
    const n = letra.charCodeAt(0);
    for (let bit = 0; bit < 7; bit += 1) modulos.push((n >> bit) & 1 ? 2 : 1, 1 + ((n >> (6 - bit)) & 1));
  }
  const total = modulos.reduce((a, b) => a + b, 0);
  let cursor = x;
  ctx.fillStyle = C.colores.texto;
  modulos.forEach((modulo, indice) => {
    const paso = (modulo * ancho) / total;
    if (indice % 2 === 0) ctx.fillRect(cursor, y, paso, alto);
    cursor += paso;
  });
}

function formaFrente(ctx) {
  ctx.fillStyle = C.colores.forma;
  ctx.beginPath();
  ctx.moveTo(W, 380);
  ctx.bezierCurveTo(1560, 300, 1420, 560, 980, 500);
  ctx.bezierCurveTo(520, 440, 330, 420, 0, 700);
  ctx.lineTo(0, 1490);
  ctx.bezierCurveTo(260, 1860, 620, 1560, 1010, 1680);
  ctx.bezierCurveTo(1420, 1810, 1600, 1900, W, 1600);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 2080);
  ctx.bezierCurveTo(1800, 2090, 1690, 2200, 1770, 2330);
  ctx.bezierCurveTo(1840, 2440, 1960, 2400, W, 2420);
  ctx.closePath();
  ctx.fill();
}

function grafo(ctx, x, y, ancho, alto) {
  const { nodos, aristas, ruta } = C.grafo;
  const punto = (n) => [x + nodos[n][0] * ancho, y + nodos[n][1] * alto];
  const enRuta = (a, b) => ruta.some((n, i) => n === a && ruta[i + 1] === b);
  const linea = (a, b) => {
    ctx.beginPath();
    ctx.moveTo(...punto(a));
    ctx.lineTo(...punto(b));
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.strokeStyle = C.colores.textoSobreForma;
  ctx.lineWidth = 9;
  aristas.filter(([a, b]) => !enRuta(a, b)).forEach(([a, b]) => linea(a, b));
  ctx.strokeStyle = C.colores.texto;
  ctx.lineWidth = 34;
  aristas.filter(([a, b]) => enRuta(a, b)).forEach(([a, b]) => linea(a, b));
  for (const nombre of Object.keys(nodos)) {
    const activo = ruta.includes(nombre);
    const [px, py] = punto(nombre);
    ctx.beginPath();
    ctx.arc(px, py, activo ? 98 : 74, 0, Math.PI * 2);
    ctx.fillStyle = activo ? C.colores.texto : C.colores.textoSobreForma;
    ctx.fill();
    const cuerpo = activo ? 108 : 78;
    texto(ctx, nombre, px, py + cuerpo * 0.36, {
      cuerpo,
      alinear: "center",
      color: activo ? C.colores.textoSobreForma : C.colores.texto,
    });
  }
}

async function retrato(ctx) {
  const zona = [150, 660, W - 300, 860];
  if (C.imagen) {
    try {
      const imagen = new Image();
      imagen.crossOrigin = "anonymous";
      imagen.src = C.imagen;
      await imagen.decode();
      const [x, y, w, h] = [0, 440, W, 1280];
      const escala = Math.max(w / imagen.width, h / imagen.height);
      const [iw, ih] = [w / escala, h / escala];
      ctx.drawImage(imagen, (imagen.width - iw) / 2, (imagen.height - ih) / 2, iw, ih, x, y, w, h);
      return;
    } catch {
      // Sin imagen utilizable se conserva el grafo.
    }
  }
  grafo(ctx, ...zona);
}

function pie(ctx) {
  const { pie: institucion, codigo } = C.textos;
  ctx.fillStyle = C.colores.texto;
  for (let x = 140; x <= W - 140; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 2500, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  texto(ctx, institucion, 136, 2706, { cuerpo: 140 });
  barras(ctx, codigo, W - 140 - 780, 2586, 780, 124);
}

export async function dibujarFrente(ancho) {
  await fuentesListas();
  const [canvas, ctx] = lienzo(ancho);
  const t = C.textos;
  formaFrente(ctx);
  await retrato(ctx);
  texto(ctx, t.marca, 136, 280, { cuerpo: 170, espacio: -6 });
  texto(ctx, t.anio, W - 140, 280, { cuerpo: 170, alinear: "right", espacio: -6 });

  ctx.font = `600 62px ${TIGHT}`;
  const anchoPildora = ctx.measureText(t.pildora).width + 100;
  ctx.fillStyle = C.colores.texto;
  ctx.beginPath();
  ctx.roundRect(140, 1856, anchoPildora, 112, 56);
  ctx.fill();
  texto(ctx, t.pildora, 190, 1934, { cuerpo: 62, peso: 600, fuente: TIGHT, color: C.colores.fondo });

  t.nombre.slice(0, 2).forEach((linea, indice) => {
    texto(ctx, linea, 130, 2136 + indice * 182, { cuerpo: 196, espacio: -3, max: 1560 });
  });
  texto(ctx, t.cargo, 140, 2444, { cuerpo: 66, peso: 600, fuente: TIGHT });
  pie(ctx);
  return canvas;
}

export async function dibujarReverso(ancho) {
  await fuentesListas();
  const [canvas, ctx] = lienzo(ancho);
  const t = C.textos;
  ctx.fillStyle = C.colores.forma;
  ctx.beginPath();
  ctx.moveTo(0, 1500);
  ctx.bezierCurveTo(420, 1180, 700, 1620, 1120, 1440);
  ctx.bezierCurveTo(1520, 1270, 1700, 1180, W, 1330);
  ctx.lineTo(W, 2190);
  ctx.bezierCurveTo(1640, 2470, 1400, 2180, 960, 2300);
  ctx.bezierCurveTo(540, 2410, 300, 2380, 0, 2160);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(W / 2, 560);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-90, -90, 180, 180);
  ctx.restore();
  texto(ctx, t.marca, W / 2, 1040, { cuerpo: 400, alinear: "center", espacio: -18 });
  t.lema.forEach((linea, indice) => {
    texto(ctx, linea, W / 2, 1720 + indice * 180, {
      cuerpo: 176,
      alinear: "center",
      color: C.colores.textoSobreForma,
      espacio: -6,
      max: 1700,
    });
  });
  pie(ctx);
  return canvas;
}

/** Un tramo repetible del listón: base, orillas oscuras y la marca a lo largo. */
export async function dibujarListon() {
  await fuentesListas();
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = C.colores.liston;
  ctx.fillRect(0, 0, 256, 2048);
  ctx.save();
  ctx.translate(128, 1024);
  ctx.rotate(-Math.PI / 2);
  for (const x of [-512, 512]) {
    texto(ctx, C.textos.liston, x, 48, {
      cuerpo: 134,
      alinear: "center",
      color: C.colores.textoListon,
      espacio: 4,
    });
  }
  ctx.restore();
  for (const [x0, x1] of [[0, 30], [256, 226]]) {
    const orilla = ctx.createLinearGradient(x0, 0, x1, 0);
    orilla.addColorStop(0, "rgba(60,8,0,.55)");
    orilla.addColorStop(1, "rgba(60,8,0,0)");
    ctx.fillStyle = orilla;
    ctx.fillRect(Math.min(x0, x1), 0, 30, 2048);
  }
  return canvas;
}
