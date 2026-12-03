import * as THREE from "three";
import { CREDENCIAL } from "../../config/credential.js";

function softbox(escena, { color, intensidad }, [ancho, alto], direccion, distancia) {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  material.color.set(color).multiplyScalar(intensidad);
  const caja = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
  caja.position.set(...direccion).normalize().multiplyScalar(distancia);
  caja.lookAt(0, 0, 0);
  escena.add(caja);
}

/**
 * Estudio fijo: dos softbox rectangulares, un borde frío y ambiente contenido.
 * Como no se mueve, los reflejos solo cambian con la orientación y la vista.
 */
export function crearEntorno(gl) {
  const { luz } = CREDENCIAL;
  const escena = new THREE.Scene();
  const cuarto = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide }),
  );
  cuarto.material.color.setScalar(luz.ambiente);
  escena.add(cuarto);
  softbox(escena, luz.principal, [1.9, 1.2], [-0.62, 0.62, 0.62], 3.6);
  softbox(escena, luz.secundaria, [3.6, 1.0], [0.3, 0.95, 0.15], 3.6);
  softbox(escena, luz.borde, [0.35, 2.6], [0.95, 0, -0.25], 3.6);

  const generador = new THREE.PMREMGenerator(gl);
  const destino = generador.fromScene(escena, 0.015, 0.1, 50);
  generador.dispose();
  escena.traverse((objeto) => {
    objeto.geometry?.dispose();
    objeto.material?.dispose();
  });
  return destino;
}
