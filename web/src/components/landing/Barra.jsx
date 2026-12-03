import { Link } from "react-router-dom";
import qr from "../../assets/qr-repositorio.svg";
import { REPOSITORIO } from "../../config/content.js";

const TILE =
  "pointer-events-auto grid size-24 place-items-center bg-blanco text-[16px] tab:size-28 tab:rounded-tarjeta";

/** Navegación fija: dos tiles que solo se distinguen sobre los bloques de color. */
export default function Barra() {
  return (
    <nav
      aria-label="Principal"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-between tab:inset-x-e3 tab:top-e3"
    >
      <Link to="/" className={`${TILE} rounded-br-tarjeta hover:text-naranja-aa`}>
        INICIO
      </Link>
      <a href={REPOSITORIO} className={`${TILE} rounded-bl-tarjeta`}>
        <img src={qr} alt="Repositorio de IaApp en GitHub (código QR)" className="size-20" />
      </a>
    </nav>
  );
}
