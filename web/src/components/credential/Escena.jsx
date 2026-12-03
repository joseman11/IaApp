import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CREDENCIAL } from "../../config/credential.js";
import { crearEntorno } from "./estudio.js";
import { Fisica } from "./fisica.js";
import { AGUJERO_Y, ARGOLLA, Cinta, crearTarjeta, ENGANCHE } from "./geometria.js";
import { useAgarre } from "./useAgarre.js";
import { desdeCanvas, grano, tejido } from "./texturas.js";

const { geometria: G, colores, material: M, sombra: S, fisica: F, luz: L } = CREDENCIAL;
const FOV = 30;

/** Ajusta cámara y física al tamaño real del lienzo: 1 unidad = `alto` píxeles. */
function useEncuadre(fisica, reducido) {
  const { camera, size } = useThree();
  const primera = useRef(true);
  useEffect(() => {
    const regla = CREDENCIAL.posicion.find(({ desde }) => window.innerWidth >= desde);
    const alto = regla.alto(size.height);
    const [w, h] = [size.width / alto, size.height / alto];
    camera.fov = FOV;
    camera.aspect = size.width / size.height;
    camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.near = 0.1;
    camera.far = 60;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const x = (regla.x - 0.5) * w;
    const y = (0.5 - regla.y) * h;
    const margen = Math.min(G.ancho / 2 + 0.06, w / 2);
    fisica.reducido = reducido;
    fisica.colocar({
      ancla: [x, h / 2 + 0.3],
      reposo: [x, y],
      area: { x0: -w / 2 + margen, x1: w / 2 - margen, y0: -h / 2 + 0.45, y1: h / 2 - 0.4 },
      caida: F.caida && !reducido && primera.current,
    });
    primera.current = false;
  }, [camera, size.width, size.height, fisica, reducido]);
}

function Herraje({ metal, broche }) {
  const { radio, alambre, separacion, giro, y } = ARGOLLA;
  return (
    <>
      {[1, -1].map((lado) => (
        <mesh key={lado} position={[0, AGUJERO_Y, (lado * G.grosor) / 2]} material={metal} castShadow>
          <torusGeometry args={[G.agujeroRadio + 0.003, 0.0055, 12, 40]} />
        </mesh>
      ))}
      <mesh position={[0, AGUJERO_Y, 0]} rotation={[Math.PI / 2, 0, 0]} material={metal}>
        <cylinderGeometry args={[G.agujeroRadio, G.agujeroRadio, G.grosor, 32, 1, true]} />
      </mesh>
      <group position={[0, y, 0]} rotation={[0, giro, 0]}>
        {[1, -1].map((lado) => (
          <mesh key={lado} position={[0, 0, lado * separacion]} material={metal} castShadow>
            <torusGeometry args={[radio, alambre, 12, 56]} />
          </mesh>
        ))}
      </group>
      <group ref={broche}>
        {/* Ojo que abraza la argolla, cuello y pieza engarzada con estrías. */}
        <mesh position={[0, 0.004, 0]} rotation={[0, giro + Math.PI / 2, 0]} material={metal} castShadow>
          <torusGeometry args={[0.017, 0.0052, 12, 28]} />
        </mesh>
        <mesh position={[0, 0.028, 0]} material={metal} castShadow>
          <cylinderGeometry args={[0.013, 0.009, 0.02, 20]} />
        </mesh>
        <mesh position={[0, 0.068, 0]} material={metal} castShadow>
          <boxGeometry args={[G.liston + 0.012, 0.064, 0.02]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0.044 + i * 0.012, 0]} rotation={[0, 0, Math.PI / 2]} material={metal}>
            <capsuleGeometry args={[0.0125, G.liston - 0.008, 4, 14]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Conjunto({ arte, calidad, reducido, seccion }) {
  const gl = useThree((estado) => estado.gl);
  const scene = useThree((estado) => estado.scene);
  const tarjeta = useRef(null);
  const broche = useRef(null);
  const luz = useRef(null);
  const pared = useRef(null);
  const fisica = useMemo(() => new Fisica(F, G, ENGANCHE), []);

  const recursos = useMemo(() => {
    const frente = desdeCanvas(arte.frente);
    const reverso = desdeCanvas(arte.reverso);
    const estampado = desdeCanvas(arte.liston, true);
    const normales = tejido();
    // Cuatro repeticiones de trama por ancho, proporcionales a lo largo.
    normales.repeat.set(3, 12);
    const rugosidad = grano();
    const plastico = (mapa) =>
      new THREE.MeshPhysicalMaterial({
        map: mapa,
        // Parte del arte se emite para que el texto se lea en cualquier orientación.
        emissive: "#ffffff",
        emissiveMap: mapa,
        emissiveIntensity: 0.34,
        roughness: 0.55,
        roughnessMap: rugosidad,
        metalness: 0,
        ior: 1.5,
        clearcoat: M.barniz,
        clearcoatRoughness: M.rugosidadBarniz,
        envMapIntensity: M.brillo,
      });
    const canto = new THREE.MeshPhysicalMaterial({
      color: colores.canto,
      roughness: 0.4,
      clearcoat: 0.4,
      envMapIntensity: M.brillo,
    });
    const metal = new THREE.MeshStandardMaterial({
      color: colores.metal,
      metalness: 1,
      roughness: M.rugosidadMetal,
      envMapIntensity: 2.6,
    });
    const tela = new THREE.MeshPhysicalMaterial({
      map: estampado,
      normalMap: normales,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.85,
      emissive: "#ffffff",
      emissiveMap: estampado,
      emissiveIntensity: 0.25,
      sheen: 0.5,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color("#ffb08a"),
      side: THREE.DoubleSide,
      shadowSide: THREE.DoubleSide,
    });
    return {
      placa: crearTarjeta(),
      cinta: new Cinta(calidad.tramos),
      materiales: [plastico(frente), plastico(reverso), canto],
      metal,
      tela,
      texturas: [frente, reverso, estampado, normales, rugosidad],
    };
  }, [arte, calidad]);

  useEffect(
    () => () => {
      recursos.placa.dispose();
      recursos.cinta.geometria.dispose();
      [...recursos.materiales, recursos.metal, recursos.tela, ...recursos.texturas].forEach((r) => r.dispose());
    },
    [recursos],
  );

  useEffect(() => {
    const entorno = crearEntorno(gl);
    scene.environment = entorno.texture;
    return () => {
      scene.environment = null;
      entorno.dispose();
    };
  }, [gl, scene]);

  useEncuadre(fisica, reducido);
  useAgarre(fisica, seccion);

  useFrame((_, delta) => {
    fisica.avanzar(delta);
    const { centro, giro, nudos, N } = fisica;
    tarjeta.current.position.copy(centro);
    tarjeta.current.quaternion.copy(giro);
    recursos.cinta.actualizar(fisica);

    // El broche cuelga de la tela: sigue su tangente y su lado, en el punto de la argolla.
    const { lado, tangente } = recursos.cinta;
    const y = tangente.clone().negate();
    const base = new THREE.Matrix4().makeBasis(lado, y, new THREE.Vector3().crossVectors(lado, y));
    broche.current.quaternion.setFromRotationMatrix(base).premultiply(giro.clone().invert());
    broche.current.position.copy(nudos[N]).sub(centro).applyQuaternion(giro.clone().invert());

    // La sombra acompaña a la tarjeta y se difumina al separarse de la pared.
    luz.current.position.set(centro.x - 1.5, centro.y + 2.1, 4.2);
    luz.current.target.position.set(centro.x, centro.y, 0);
    luz.current.target.updateMatrixWorld();
    pared.current.position.set(centro.x, centro.y + 0.45, -S.pared);
    luz.current.shadow.radius = S.suavidad + S.difusion * Math.max(0, centro.z + S.pared - 0.2);
  });

  return (
    <>
      <directionalLight
        ref={luz}
        color={L.principal.color}
        intensity={L.directa}
        castShadow
        shadow-mapSize={[calidad.sombra, calidad.sombra]}
        shadow-camera-left={-2.1}
        shadow-camera-right={2.1}
        shadow-camera-top={2.9}
        shadow-camera-bottom={-2.1}
        shadow-camera-near={0.5}
        shadow-camera-far={9}
        shadow-blurSamples={25}
        shadow-bias={-0.0005}
      />
      {/* Menor que el encuadre de la luz: así no se ve el borde del mapa de sombras. */}
      <mesh ref={pared} receiveShadow>
        <planeGeometry args={[3.1, 3.9]} />
        <shadowMaterial transparent opacity={S.opacidad} />
      </mesh>
      <mesh geometry={recursos.cinta.geometria} material={recursos.tela} frustumCulled={false} castShadow />
      <group ref={tarjeta}>
        <mesh geometry={recursos.placa} material={recursos.materiales} castShadow />
        <Herraje metal={recursos.metal} broche={broche} />
      </group>
    </>
  );
}

export default function Escena({ arte, calidad, activa, reducido, seccion, onFallo }) {
  return (
    <Canvas
      aria-hidden="true"
      shadows="variance"
      dpr={[1, calidad.dpr]}
      frameloop={activa ? "always" : "never"}
      camera={{ fov: FOV, position: [0, 0, 5] }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.domElement.addEventListener("webglcontextlost", onFallo, { once: true });
      }}
    >
      <Conjunto arte={arte} calidad={calidad} reducido={reducido} seccion={seccion} />
    </Canvas>
  );
}
