import * as THREE from "three";
import { CREDENCIAL } from "../../config/credential.js";

const G = CREDENCIAL.geometria;
export const AGUJERO_Y = 0.5 - G.agujeroY;

export const ARGOLLA = { radio: 0.05, alambre: 0.0055, separacion: 0.0065, giro: 0.95 };
// La argolla cuelga el borde superior del agujero; el listón tira de su punto más alto.
ARGOLLA.y = AGUJERO_Y + G.agujeroRadio - ARGOLLA.alambre * 1.6 + ARGOLLA.radio;
export const ENGANCHE = ARGOLLA.y + ARGOLLA.radio;

/** Placa con canto biselado. Grupos: 0 frente, 1 reverso, 2 canto. */
export function crearTarjeta() {
  const { ancho: w, radio: r, grosor } = G;
  const forma = new THREE.Shape();
  const x = -w / 2;
  const y = -0.5;
  forma.moveTo(x + r, y);
  forma.lineTo(x + w - r, y);
  forma.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  forma.lineTo(x + w, y + 1 - r);
  forma.absarc(x + w - r, y + 1 - r, r, 0, Math.PI / 2);
  forma.lineTo(x + r, y + 1);
  forma.absarc(x + r, y + 1 - r, r, Math.PI / 2, Math.PI);
  forma.lineTo(x, y + r);
  forma.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const agujero = new THREE.Path();
  agujero.absarc(0, AGUJERO_Y, G.agujeroRadio, 0, Math.PI * 2, true);
  forma.holes.push(agujero);

  const bisel = 0.0025;
  const geometria = new THREE.ExtrudeGeometry(forma, {
    depth: grosor - bisel * 2,
    bevelEnabled: true,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelOffset: -bisel,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geometria.translate(0, 0, -(grosor / 2) + bisel);

  // ExtrudeGeometry mezcla ambas tapas en un grupo: se separan por su normal.
  const pos = geometria.getAttribute("position");
  const nor = geometria.getAttribute("normal");
  const caras = [[], [], []];
  for (let i = 0; i < pos.count; i += 3) {
    const nz = nor.getZ(i);
    const plana = Math.abs(nz) > 0.999 && Math.abs(Math.abs(pos.getZ(i)) - grosor / 2) < 1e-5;
    caras[plana ? (nz > 0 ? 0 : 1) : 2].push(i, i + 1, i + 2);
  }
  const uv = geometria.getAttribute("uv");
  for (let i = 0; i < pos.count; i += 1) {
    const u = (pos.getX(i) + w / 2) / w;
    uv.setXY(i, nor.getZ(i) < -0.5 ? 1 - u : u, pos.getY(i) + 0.5);
  }
  geometria.setIndex(caras.flat());
  geometria.clearGroups();
  let inicio = 0;
  caras.forEach((cara, material) => {
    geometria.addGroup(inicio, cara.length, material);
    inicio += cara.length;
  });
  return geometria;
}

const COLUMNAS = 5;
const PERIODO = 0.8; // longitud de tela que ocupa un tramo de la textura
const OCULTO = 0.045; // final del listón que queda dentro del broche

/** Cinta con torsión que sigue la curva de los nudos. */
export class Cinta {
  constructor(tramos) {
    this.tramos = tramos;
    const vertices = (tramos + 1) * COLUMNAS;
    this.geometria = new THREE.BufferGeometry();
    for (const [nombre, n] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const atributo = new THREE.BufferAttribute(new Float32Array(vertices * n), n);
      atributo.setUsage(THREE.DynamicDrawUsage);
      this.geometria.setAttribute(nombre, atributo);
    }
    const indices = [];
    for (let i = 0; i < tramos; i += 1) {
      for (let j = 0; j < COLUMNAS - 1; j += 1) {
        const a = i * COLUMNAS + j;
        const b = a + COLUMNAS;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    this.geometria.setIndex(indices);
    this.puntos = Array.from({ length: tramos + 1 }, () => new THREE.Vector3());
    this.tangentes = this.puntos.map(() => new THREE.Vector3());
    this.lados = this.puntos.map(() => new THREE.Vector3());
    this.arcos = new Float32Array(tramos + 1);
    this.lado = new THREE.Vector3();
    this.tangente = new THREE.Vector3();
    this._v = new THREE.Vector3();
    this._w = new THREE.Vector3();
  }

  actualizar(fisica) {
    const { nudos, N, torsion, giro } = fisica;
    const { tramos, puntos, tangentes, lados, arcos, _v: v, _w: w } = this;

    // Curva Catmull-Rom por los nudos.
    for (let i = 0; i <= tramos; i += 1) {
      const t = (i / tramos) * N;
      const k = Math.min(Math.floor(t), N - 1);
      const f = t - k;
      const [a, b, c, d] = [nudos[Math.max(k - 1, 0)], nudos[k], nudos[k + 1], nudos[Math.min(k + 2, N)]];
      for (const eje of ["x", "y", "z"]) {
        const [p, q, r, s] = [a[eje], b[eje], c[eje], d[eje]];
        puntos[i][eje] = 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f * f * f);
      }
    }
    for (let i = 0; i <= tramos; i += 1) {
      tangentes[i].subVectors(puntos[Math.min(i + 1, tramos)], puntos[Math.max(i - 1, 0)]);
      if (tangentes[i].lengthSq() < 1e-12) tangentes[i].set(0, -1, 0);
      tangentes[i].normalize();
    }
    arcos[tramos] = 0;
    for (let i = tramos - 1; i >= 0; i -= 1) arcos[i] = arcos[i + 1] + puntos[i].distanceTo(puntos[i + 1]);

    // Marco sin torsión propia, transportado desde el anclaje.
    v.set(1, 0, 0);
    for (let i = 0; i <= tramos; i += 1) {
      v.addScaledVector(tangentes[i], -v.dot(tangentes[i]));
      if (v.lengthSq() < 1e-8) v.set(0, 0, 1).addScaledVector(tangentes[i], -tangentes[i].z);
      lados[i].copy(v.normalize());
    }
    // Giro que hace coincidir el final con la tarjeta, en la vuelta que marca la torsión.
    const fin = tangentes[tramos];
    v.set(1, 0, 0).applyQuaternion(giro);
    v.addScaledVector(fin, -v.dot(fin)).normalize();
    const angulo = Math.atan2(w.crossVectors(lados[tramos], v).dot(fin), lados[tramos].dot(v));
    const vuelta = Math.PI * 2;
    const total = angulo + vuelta * Math.round((-torsion - angulo) / vuelta);

    const pos = this.geometria.getAttribute("position");
    const nor = this.geometria.getAttribute("normal");
    const uv = this.geometria.getAttribute("uv");
    const medio = G.liston / 2;
    for (let i = 0; i <= tramos; i += 1) {
      const t = tangentes[i];
      const lado = lados[i].applyAxisAngle(t, total * (i / tramos));
      const n = w.crossVectors(t, lado);
      const p = puntos[i];
      for (let j = 0; j < COLUMNAS; j += 1) {
        const s = (j / (COLUMNAS - 1)) * 2 - 1;
        const comba = (1 - s * s) * 0.004;
        const k = i * COLUMNAS + j;
        pos.setXYZ(
          k,
          p.x + lado.x * s * medio + n.x * comba,
          p.y + lado.y * s * medio + n.y * comba,
          p.z + lado.z * s * medio + n.z * comba,
        );
        v.copy(n).addScaledVector(lado, s * 0.16).normalize();
        nor.setXYZ(k, v.x, v.y, v.z);
        // La tela se mide desde el broche: el estampado viaja con ella y no se estira.
        uv.setXY(k, (s + 1) / 2, arcos[i] / PERIODO);
      }
    }
    // El extremo se recoge dentro del broche.
    for (let i = tramos; i >= 0 && arcos[i] < OCULTO; i -= 1) {
      for (let j = 0; j < COLUMNAS; j += 1) {
        const k = i * COLUMNAS + j;
        const q = OCULTO - arcos[i];
        pos.setXYZ(k, pos.getX(k) - fin.x * q, pos.getY(k) - fin.y * q, pos.getZ(k) - fin.z * q);
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    uv.needsUpdate = true;
    this.lado.copy(lados[tramos]);
    this.tangente.copy(fin);
  }
}
