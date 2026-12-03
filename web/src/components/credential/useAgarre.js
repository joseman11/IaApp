import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CREDENCIAL } from "../../config/credential.js";

const { ancho, grosor, liston } = CREDENCIAL.geometria;

/**
 * Agarre con puntero. El lienzo no recibe eventos: se escucha en window, se
 * lanza un rayo y solo se captura el gesto si toca la tarjeta o el listón.
 */
export function useAgarre(fisica, seccion) {
  const { camera, gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const raiz = document.documentElement;
    const rayo = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plano = new THREE.Plane();
    const punto = new THREE.Vector3();
    const local = new THREE.Vector3();
    const inversa = new THREE.Matrix4();
    const matriz = new THREE.Matrix4();
    const uno = new THREE.Vector3(1, 1, 1);
    const normal = new THREE.Vector3();
    const rayoLocal = new THREE.Ray();
    let puntero = null;

    function apuntar(evento) {
      const caja = canvas.getBoundingClientRect();
      ndc.set(
        ((evento.clientX - caja.left) / caja.width) * 2 - 1,
        1 - ((evento.clientY - caja.top) / caja.height) * 2,
      );
      rayo.setFromCamera(ndc, camera);
      return Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
    }

    /** Qué hay bajo el puntero: la tarjeta (con su punto local) o un nudo del listón. */
    function buscar(evento) {
      // Un bloque que tape la credencial (paneles, navegación) tiene prioridad.
      if (!(evento.target instanceof Node) || !seccion.current?.contains(evento.target)) return null;
      if (!apuntar(evento)) return null;
      const holgura = evento.pointerType === "touch" ? 0.04 : 0.005;
      matriz.compose(fisica.centro, fisica.giro, uno);
      rayoLocal.copy(rayo.ray).applyMatrix4(inversa.copy(matriz).invert());
      const caja = new THREE.Box3(
        new THREE.Vector3(-ancho / 2 - holgura, -0.5 - holgura, -grosor / 2 - holgura),
        new THREE.Vector3(ancho / 2 + holgura, 0.5 + holgura, grosor / 2 + holgura),
      );
      if (rayoLocal.intersectBox(caja, local)) {
        return { tipo: "tarjeta", local: local.clone(), mundo: local.clone().applyMatrix4(matriz) };
      }
      const alcance = (liston / 2 + holgura) ** 2;
      let mejor = null;
      for (let i = 0; i < fisica.N; i += 1) {
        const d = rayo.ray.distanceSqToSegment(fisica.nudos[i], fisica.nudos[i + 1], null, punto);
        if (d < alcance && (!mejor || d < mejor.d)) {
          const cerca = punto.distanceTo(fisica.nudos[i]) < punto.distanceTo(fisica.nudos[i + 1]) ? i : i + 1;
          mejor = { tipo: "liston", i: cerca, d };
        }
      }
      return mejor;
    }

    function cursor(clase) {
      raiz.classList.toggle("credencial-grab", clase === "grab");
      raiz.classList.toggle("credencial-grabbing", clase === "grabbing");
    }

    function bajar(evento) {
      if (puntero !== null || evento.button !== 0) return;
      const toque = buscar(evento);
      if (!toque) return;
      if (toque.tipo === "tarjeta") fisica.agarrarTarjeta(toque.local, toque.mundo);
      else fisica.agarrarListon(toque.i);
      // Plano de cara a la cámara que pasa por el punto agarrado.
      camera.getWorldDirection(normal).negate();
      plano.setFromNormalAndCoplanarPoint(normal, toque.mundo ?? fisica.nudos[fisica.agarre.i]);
      puntero = evento.pointerId;
      try {
        canvas.setPointerCapture(puntero);
      } catch {
        // Sin captura, los listeners de window siguen el gesto igualmente.
      }
      cursor("grabbing");
      evento.preventDefault();
    }

    function mover(evento) {
      if (puntero === null) {
        if (evento.pointerType === "mouse") cursor(buscar(evento) ? "grab" : null);
        return;
      }
      if (evento.pointerId !== puntero) return;
      apuntar(evento);
      if (rayo.ray.intersectPlane(plano, punto)) fisica.crudo.copy(punto);
    }

    function soltar(evento) {
      if (puntero === null || (evento?.pointerId !== undefined && evento.pointerId !== puntero)) return;
      fisica.soltar();
      if (canvas.hasPointerCapture?.(puntero)) canvas.releasePointerCapture(puntero);
      puntero = null;
      cursor(null);
      // El arrastre pudo terminar sobre un enlace: ese clic no cuenta.
      const anular = (clic) => {
        clic.preventDefault();
        clic.stopPropagation();
      };
      window.addEventListener("click", anular, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", anular, { capture: true }), 60);
    }

    // Si el gesto empezó sobre la credencial no debe desplazar la página ni seleccionar texto.
    const retener = (evento) => {
      if (puntero !== null && evento.cancelable) evento.preventDefault();
    };
    const ocultar = () => document.hidden && soltar();

    const activos = { passive: false };
    const lista = [
      [window, "pointerdown", bajar, activos],
      [window, "pointermove", mover],
      [window, "pointerup", soltar],
      [window, "pointercancel", soltar],
      [window, "blur", () => soltar()],
      [window, "touchstart", retener, activos],
      [window, "touchmove", retener, activos],
      [window, "mousedown", retener, activos],
      [window, "dragstart", retener, activos],
      [document, "visibilitychange", ocultar],
    ];
    lista.forEach(([donde, tipo, fn, opciones]) => donde.addEventListener(tipo, fn, opciones));
    return () => {
      lista.forEach(([donde, tipo, fn, opciones]) => donde.removeEventListener(tipo, fn, opciones));
      fisica.soltar();
      cursor(null);
    };
  }, [camera, gl, fisica, seccion]);
}
