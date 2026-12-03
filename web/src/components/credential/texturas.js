import * as THREE from "three";

/** Mapa de normales a partir de una función de altura repetible en [0,1)². */
function normales(lado, altura, fuerza) {
  const datos = new Uint8Array(lado * lado * 4);
  const h = (x, y) => altura(((x + lado) % lado) / lado, ((y + lado) % lado) / lado);
  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * fuerza;
      const dy = (h(x, y - 1) - h(x, y + 1)) * fuerza;
      const largo = Math.hypot(dx, dy, 1);
      const i = (y * lado + x) * 4;
      datos[i] = ((dx / largo) * 0.5 + 0.5) * 255;
      datos[i + 1] = ((dy / largo) * 0.5 + 0.5) * 255;
      datos[i + 2] = ((1 / largo) * 0.5 + 0.5) * 255;
      datos[i + 3] = 255;
    }
  }
  return terminar(new THREE.DataTexture(datos, lado, lado));
}

function terminar(textura) {
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 8;
  textura.needsUpdate = true;
  return textura;
}

/** Costillas a lo largo del listón cruzadas por la trama, alternando por encima y por debajo. */
export function tejido() {
  const tau = Math.PI * 2;
  return normales(
    128,
    (u, v) => {
      const costilla = Math.abs(Math.sin(tau * u * 2));
      const trama = Math.sin(tau * (v * 4 + (Math.floor(u * 4) % 2) * 0.5));
      return costilla * 0.65 + trama * 0.35 * costilla;
    },
    3.2,
  );
}

/** Grano de impresión: variación mínima de rugosidad bajo el barniz. */
export function grano() {
  const lado = 256;
  const datos = new Uint8Array(lado * lado * 4);
  let semilla = 7;
  for (let i = 0; i < datos.length; i += 4) {
    semilla = (semilla * 16807) % 2147483647;
    const v = 205 + (semilla % 50);
    datos.set([v, v, v, 255], i);
  }
  const textura = terminar(new THREE.DataTexture(datos, lado, lado));
  textura.repeat.set(4, 5.5);
  return textura;
}

export function desdeCanvas(canvas, repetir = false) {
  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 12;
  if (repetir) {
    textura.wrapT = THREE.RepeatWrapping;
  }
  return textura;
}
