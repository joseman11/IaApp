import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { CREDENCIAL } from "../../config/credential.js";
import { MEDIA } from "../../config/theme.js";
import { useMedia } from "../../lib/useMedia.js";
import { dibujarFrente, dibujarListon, dibujarReverso } from "./arte.js";

// three.js solo se descarga aquí: el panel nunca lo carga.
const Escena = lazy(() => import("./Escena.jsx"));

function hayWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

class Barrera extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  render() {
    return this.state.fallo ? this.props.respaldo : this.props.children;
  }
}

/** Misma credencial, plana: sin WebGL o si la escena falla. */
function Estatica({ frente }) {
  const caja = useRef(null);
  const [medida, setMedida] = useState(null);

  useEffect(() => {
    const medir = () => {
      const { clientWidth: w, clientHeight: h } = caja.current;
      const regla = CREDENCIAL.posicion.find(({ desde }) => window.innerWidth >= desde);
      setMedida({ alto: regla.alto(h), x: regla.x * w, y: regla.y * h });
    };
    const observador = new ResizeObserver(medir);
    observador.observe(caja.current);
    return () => observador.disconnect();
  }, []);

  const { geometria: g, colores } = CREDENCIAL;
  return (
    <div ref={caja} data-credencial="estatica" className="absolute inset-0">
      {medida && frente && (
        <>
          <div
            className="absolute top-0"
            style={{
              left: medida.x,
              width: medida.alto * g.liston,
              height: medida.y - medida.alto * (0.5 - g.agujeroY),
              background: colores.liston,
              transform: "translateX(-50%)",
            }}
          />
          <img
            src={frente}
            alt=""
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: medida.x,
              top: medida.y,
              height: medida.alto,
              maxWidth: "none",
              borderRadius: medida.alto * g.radio,
            }}
          />
        </>
      )}
    </div>
  );
}

export default function Credencial({ seccion }) {
  const contenedor = useRef(null);
  const reducido = useReducedMotion();
  const movil = useMedia(MEDIA.telefono);
  const [webgl, setWebgl] = useState(hayWebGL);
  const [arte, setArte] = useState(null);
  const [visible, setVisible] = useState(false);
  const calidad = CREDENCIAL.calidad[movil ? "movil" : "escritorio"];

  useEffect(() => {
    let vigente = true;
    Promise.all([dibujarFrente(calidad.textura), dibujarReverso(calidad.textura), dibujarListon()]).then(
      ([frente, reverso, liston]) => {
        if (vigente) setArte({ frente, reverso, liston, imagen: webgl ? null : frente.toDataURL() });
      },
    );
    return () => {
      vigente = false;
    };
  }, [calidad, webgl]);

  // La escena se detiene fuera de pantalla o con la pestaña oculta.
  useEffect(() => {
    let dentro = true;
    const actualizar = () => setVisible(dentro && !document.hidden);
    const observador = new IntersectionObserver(([entrada]) => {
      dentro = entrada.isIntersecting;
      actualizar();
    });
    observador.observe(contenedor.current);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      observador.disconnect();
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, []);

  const fallar = () => setWebgl(false);
  const estatica = <Estatica frente={arte?.imagen ?? arte?.frente.toDataURL()} />;
  return (
    <div
      ref={contenedor}
      role="img"
      aria-label={CREDENCIAL.descripcion}
      // En teléfono ocupa su propio espacio; desde tableta cuelga sobre todo el hero.
      className="pointer-events-none relative -mx-e2 h-[440px] tab:absolute tab:inset-0 tab:mx-0 tab:h-auto"
    >
      {webgl ? (
        <Barrera respaldo={estatica}>
          <Suspense fallback={null}>
            {arte && (
              <Escena
                arte={arte}
                calidad={calidad}
                activa={visible}
                reducido={Boolean(reducido)}
                seccion={seccion}
                onFallo={fallar}
              />
            )}
          </Suspense>
        </Barrera>
      ) : (
        estatica
      )}
    </div>
  );
}
