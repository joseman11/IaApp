import { Quaternion, Vector3 } from "three";

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const envolver = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/**
 * Tarjeta rígida colgada de un listón casi inextensible, resuelta por posiciones
 * (PBD). Unidad: alto de tarjeta. El listón son N+1 nudos; el primero está fijo
 * y el último coincide con la argolla de la tarjeta.
 */
export class Fisica {
  constructor(cfg, geometria, enganche) {
    this.cfg = cfg;
    this.N = cfg.segmentos;
    this.ancho = geometria.ancho;
    this.enganche = new Vector3(0, enganche, 0);
    this.nudos = Array.from({ length: this.N + 1 }, () => new Vector3());
    this.previos = this.nudos.map(() => new Vector3());
    this.velocidades = this.nudos.map(() => new Vector3());

    const { ancho: w, grosor: d } = geometria;
    // Inercia de una placa; el grosor se aumenta para que el canto no tiemble.
    const e = Math.max(d, 0.08);
    this.inversaInercia = new Vector3(12 / (1 + e * e), 12 / (w * w + e * e), 12 / (1 + w * w));

    this.ancla = new Vector3();
    this.centro = new Vector3();
    this.giro = new Quaternion();
    this.velocidad = new Vector3();
    this.angular = new Vector3();
    this.reposo = new Vector3();
    this.area = { x0: -1, x1: 1, y0: -1, y1: 1 };
    this.torsion = 0;
    this.extra = 0;
    this.velExtra = 0;
    this.agarre = null;
    this.objetivo = new Vector3();
    this.crudo = new Vector3();
    this.pendiente = 0;
    this.tiempo = 0;
    this.reducido = false;

    this._a = new Vector3();
    this._b = new Vector3();
    this._n = new Vector3();
    this._r = new Vector3();
    this._t = new Vector3();
    this._q = new Quaternion();
    this._qi = new Quaternion();
    this._previoCentro = new Vector3();
    this._previoGiro = new Quaternion();
  }

  /** Coloca la tarjeta en reposo; con `caida` empieza más arriba, con el listón flojo. */
  colocar({ ancla, reposo, area, caida }) {
    this.ancla.set(ancla[0], ancla[1], 0);
    this.reposo.set(reposo[0], reposo[1], 0);
    this.area = area;
    this.largo = ancla[1] - reposo[1] - this.enganche.y;
    this.giro.identity();
    this.velocidad.set(0, 0, 0);
    this.angular.set(0, 0, 0);
    this.centro.copy(this.reposo);
    this.torsion = 0;
    this.extra = 0;
    this.velExtra = 0;
    this.soltar();
    if (caida) {
      this.centro.y += this.largo * 0.8;
      this.centro.x += 0.12;
      this.angular.set(0.6, 2.4, 0.9);
    }
    const fin = this._a.copy(this.enganche).add(this.centro);
    this.nudos.forEach((nudo, i) => {
      const s = i / this.N;
      nudo.lerpVectors(this.ancla, fin, s);
      if (caida) nudo.z -= Math.sin(Math.PI * s) * this.largo * 0.45;
      this.previos[i].copy(nudo);
      this.velocidades[i].set(0, 0, 0);
    });
  }

  aMundo(local, destino) {
    return destino.copy(local).applyQuaternion(this.giro).add(this.centro);
  }

  agarrarTarjeta(puntoLocal, puntoMundo) {
    this.agarre = { tipo: "tarjeta", local: puntoLocal.clone() };
    this.objetivo.copy(puntoMundo);
    this.crudo.copy(puntoMundo);
  }

  agarrarListon(indice) {
    const i = limitar(indice, 1, this.N - 1);
    this.agarre = { tipo: "liston", i };
    this.objetivo.copy(this.nudos[i]);
    this.crudo.copy(this.nudos[i]);
  }

  soltar() {
    this.agarre = null;
  }

  avanzar(delta) {
    const { paso } = this.cfg;
    this.pendiente = Math.min(this.pendiente + delta, 0.05);
    while (this.pendiente >= paso) {
      this.simular(paso);
      this.pendiente -= paso;
    }
  }

  /** Corrige la tarjeta en un punto `r` (relativo al centro) a lo largo de `n`. */
  empujar(r, n, magnitud) {
    this._t.crossVectors(r, n).applyQuaternion(this._qi.copy(this.giro).invert());
    const I = this.inversaInercia;
    const t = this._t;
    const w = 1 + t.x * t.x * I.x + t.y * t.y * I.y + t.z * t.z * I.z;
    const lambda = magnitud / w;
    this.centro.addScaledVector(n, lambda);
    t.multiply(I).multiplyScalar(lambda).applyQuaternion(this.giro);
    this.rotar(t);
  }

  rotar(v) {
    const q = this._q.set(v.x, v.y, v.z, 0).multiply(this.giro);
    this.giro.set(
      this.giro.x + q.x * 0.5,
      this.giro.y + q.y * 0.5,
      this.giro.z + q.z * 0.5,
      this.giro.w + q.w * 0.5,
    );
    this.giro.normalize();
  }

  /** Acerca el objetivo al puntero y lo lleva a una posición que el listón permita. */
  moverObjetivo(dt) {
    const { cfg, agarre } = this;
    const antes = this.objetivo.x;
    this.objetivo.lerp(this.crudo, 1 - Math.exp(-cfg.respuestaPuntero * dt));

    if (agarre.tipo === "liston") {
      const alcance = ((this.largo + this.extra) * agarre.i) / this.N;
      const d = this._a.subVectors(this.objetivo, this.ancla);
      d.clampLength(0, alcance * 0.995);
      this.objetivo.copy(this.ancla).add(d);
      return 0;
    }

    const palanca = this._r.copy(agarre.local).applyQuaternion(this.giro);
    // El límite se aplica al centro de la tarjeta, no a cada esquina.
    const c = this._a.subVectors(this.objetivo, palanca);
    const { x0, x1, y0, y1 } = this.area;
    this.objetivo.x += limitar(c.x, x0, x1) - c.x;
    this.objetivo.y += limitar(c.y, y0, y1) - c.y;

    const argolla = this._b.copy(this.enganche).applyQuaternion(this.giro);
    const d = this._a.subVectors(this.objetivo, palanca).add(argolla).sub(this.ancla);
    const largo = d.length();
    const maximo = this.largo + cfg.jalon;
    if (largo > maximo) this.objetivo.addScaledVector(d, maximo / largo - 1);
    this.velObjetivo = (this.objetivo.x - antes) / dt;
    return limitar(Math.min(largo, maximo) - this.largo, 0, cfg.jalon);
  }

  simular(dt) {
    const { cfg, nudos, previos, velocidades, N, agarre, reducido } = this;
    this.tiempo += dt;

    // Listón extra: entra al jalar y se retrae con un rebote amortiguado.
    const deseado = agarre ? this.moverObjetivo(dt) : 0;
    const [k, c] = agarre ? [420, 38] : reducido ? [140, 26] : [150, 7.5];
    this.velExtra += (k * (deseado - this.extra) - c * this.velExtra) * dt;
    this.extra = limitar(this.extra + this.velExtra * dt, -0.05, cfg.jalon);
    const total = this.largo + this.extra;
    const tramo = total / N;

    // Predicción.
    const freno = Math.exp(-(reducido && !agarre ? 9 : cfg.amortiguamientoLineal) * dt);
    for (let i = 1; i <= N; i += 1) {
      previos[i].copy(nudos[i]);
      velocidades[i].y -= cfg.gravedad * dt;
      velocidades[i].multiplyScalar(freno * 0.998);
      nudos[i].addScaledVector(velocidades[i], dt);
    }
    nudos[0].copy(this.ancla);

    this._previoCentro.copy(this.centro);
    this._previoGiro.copy(this.giro);
    this.velocidad.y -= cfg.gravedad * dt;
    this.velocidad.multiplyScalar(freno);

    // Torsión: ángulo acumulado alrededor del eje vertical de la tarjeta.
    const frente = this._a.set(0, 0, 1).applyQuaternion(this.giro);
    const arriba = this._b.set(0, 1, 0).applyQuaternion(this.giro);
    if (arriba.y > 0.35) {
      this.torsion += envolver(Math.atan2(frente.x, frente.z) - this.torsion);
      const rigidez = agarre ? cfg.torsionArrastre : cfg.torsion;
      this.angular.addScaledVector(arriba, -rigidez * this.torsion * dt);
      if (agarre?.tipo === "tarjeta") {
        const borde = 0.25 + (0.75 * Math.abs(agarre.local.x)) / (this.ancho / 2);
        this.angular.addScaledVector(arriba, cfg.giroArrastre * borde * this.velObjetivo * dt);
      }
      if (!agarre && !reducido && cfg.reposo) {
        this.angular.addScaledVector(arriba, cfg.reposo * 14 * Math.sin(this.tiempo * 0.9) * dt);
        this.velocidad.x += cfg.reposo * 3 * Math.sin(this.tiempo * 0.63 + 1) * dt;
      }
    }
    const frenoGiro = agarre
      ? cfg.amortiguamientoAngularArrastre
      : reducido
        ? 10
        : cfg.amortiguamientoAngularLibre;
    this.angular.multiplyScalar(Math.exp(-frenoGiro * dt));

    // Fuera del área, una fuerza suave la devuelve.
    const { x0, x1 } = this.area;
    const fuera = this.centro.x - limitar(this.centro.x, x0, x1);
    if (fuera) this.velocidad.x -= (fuera * 160 + this.velocidad.x * 4) * dt;

    this.velocidad.clampLength(0, cfg.velocidadMaxima);
    this.angular.clampLength(0, cfg.giroMaximo);
    this.centro.addScaledVector(this.velocidad, dt);
    this.rotar(this._t.copy(this.angular).multiplyScalar(dt));

    this.apartarListon();
    for (let i = 0; i < cfg.iteraciones; i += 1) this.restringir(tramo, total);
    const corte = agarre?.tipo === "liston" ? agarre.i : 0;
    if (corte) this.tensar(0, corte, tramo);
    this.tensar(corte, N, tramo);

    // Velocidades a partir de lo que de verdad se movió.
    for (let i = 1; i <= N; i += 1) {
      velocidades[i]
        .subVectors(nudos[i], previos[i])
        .divideScalar(dt)
        .clampLength(0, cfg.velocidadMaxima * 1.5);
    }
    this.velocidad.subVectors(this.centro, this._previoCentro).divideScalar(dt);
    const dq = this._q.copy(this.giro).multiply(this._previoGiro.invert());
    this.angular.set(dq.x, dq.y, dq.z).multiplyScalar(((dq.w < 0 ? -2 : 2) / dt));
  }

  restringir(tramo, total) {
    const { nudos, N, agarre } = this;
    const n = this._n;
    const fijo = agarre?.tipo === "liston" ? agarre.i : -1;

    if (agarre?.tipo === "tarjeta") {
      const r = this._r.copy(agarre.local).applyQuaternion(this.giro);
      n.copy(this.objetivo).sub(this.centro).sub(r);
      n.z *= 0.12; // deja que la tarjeta salga del plano y se tuerza
      const error = n.length();
      if (error > 1e-7) this.empujar(r, n.divideScalar(error), error * 0.45);
    } else if (fijo > 0) {
      nudos[fijo].copy(this.objetivo);
    }

    // La tarjeta pesa ~80 veces más que un nudo: el listón la limita por su longitud
    // total y después se acomoda entre sus dos extremos. Así no se estira.
    const desde = fijo > 0 ? nudos[fijo] : nudos[0];
    const alcance = fijo > 0 ? tramo * (N - fijo) : total;
    const r = this._r.copy(this.enganche).applyQuaternion(this.giro);
    n.copy(this.centro).add(r).sub(desde);
    const lejos = n.length();
    if (lejos > alcance) this.empujar(r, n.divideScalar(lejos), alcance - lejos);
    nudos[N].copy(this.enganche).applyQuaternion(this.giro).add(this.centro);

    for (let i = 0; i < N; i += 1) this.unir(i, tramo, fijo);
    for (let i = N - 1; i >= 0; i -= 1) this.unir(i, tramo, fijo);
  }

  unir(i, tramo, fijo) {
    const a = this.nudos[i];
    const b = this.nudos[i + 1];
    const wa = i === 0 || i === fijo ? 0 : 1;
    const wb = i + 1 === this.N || i + 1 === fijo ? 0 : 1;
    if (wa + wb === 0) return;
    const d = this._n.subVectors(b, a);
    const largo = d.length() || 1e-9;
    d.multiplyScalar((largo - tramo) / largo / (wa + wb));
    a.addScaledVector(d, wa);
    b.addScaledVector(d, -wb);
  }

  /** Un tramo tenso es recto: corrige el pandeo que deja el solucionador. */
  tensar(desde, hasta, tramo) {
    const a = this.nudos[desde];
    const b = this.nudos[hasta];
    const tension = limitar((a.distanceTo(b) / (tramo * (hasta - desde)) - 0.97) / 0.03, 0, 1);
    if (tension === 0) return;
    for (let i = desde + 1; i < hasta; i += 1) {
      this._a.lerpVectors(a, b, (i - desde) / (hasta - desde));
      this.nudos[i].lerp(this._a, tension * 0.3);
    }
  }

  /** Evita que el listón flojo atraviese la tarjeta: lo saca por el lado más cercano. */
  apartarListon() {
    const inversa = this._qi.copy(this.giro).invert();
    const margen = 0.035;
    for (let i = 1; i < this.N; i += 1) {
      const l = this._a.subVectors(this.nudos[i], this.centro).applyQuaternion(inversa);
      if (Math.abs(l.x) > this.ancho / 2 + 0.05 || Math.abs(l.y) > 0.5 || Math.abs(l.z) > margen) continue;
      l.z = l.z > 0.004 ? margen : -margen;
      this.nudos[i].copy(l.applyQuaternion(this.giro).add(this.centro));
    }
  }
}
