import { useRef } from "react";
import Boton from "./Boton.jsx";

/** Figura en base64 que se amplía en un diálogo nativo (Escape y foco incluidos). */
export default function Figura({ base64, alt }) {
  const dialogo = useRef(null);
  const src = `data:image/png;base64,${base64}`;
  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current.showModal()}
        aria-label={`Ampliar figura: ${alt}`}
        className="group block w-full overflow-hidden rounded-tarjeta border border-borde bg-blanco"
      >
        <img src={src} alt={alt} className="mx-auto max-h-[560px] w-full object-contain p-3" />
        <span
          aria-hidden="true"
          className="block border-t border-borde py-3.5 text-[16px] font-semibold group-hover:bg-negro group-hover:text-blanco"
        >
          Ampliar figura
        </span>
      </button>
      <dialog
        ref={dialogo}
        aria-label={alt}
        onClick={(evento) => evento.target === dialogo.current && dialogo.current.close()}
        className="m-auto max-h-[94svh] w-[min(1400px,94vw)] max-w-none rounded-tarjeta bg-blanco p-e2 backdrop:bg-negro/80"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="t-cuerpo">{alt}</p>
          <Boton variante="primario" onClick={() => dialogo.current.close()}>
            Cerrar
          </Boton>
        </div>
        <img src={src} alt="" className="mx-auto max-h-[76svh] max-w-full object-contain" />
      </dialog>
    </>
  );
}
