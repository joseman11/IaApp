import { Link } from "react-router-dom";
import { HERO, REPOSITORIO } from "../../config/content.js";
import Marca from "./Marca.jsx";

/** Pie fijo detrás del contenido: se revela cuando este termina. */
export default function Pie() {
  return (
    <footer
      // Al llegar con el teclado, descubre el pie antes de que el foco quede tapado.
      onFocus={() => window.scrollTo(0, document.documentElement.scrollHeight)}
      className="fixed inset-x-0 bottom-0 z-0 flex h-svh flex-col justify-between gap-e2 overflow-clip bg-negro px-e2 pt-[128px] pb-e2 text-blanco tab:inset-x-e2 tab:bottom-e2 tab:h-[calc(100svh-48px)] tab:rounded-bloque tab:px-e3 tab:pt-[150px] tab:pb-e3 [@media(max-height:560px)]:pt-e3"
    >
      <div className="grid gap-e3 tab:grid-cols-[2fr_1fr] desk:px-e5 [@media(max-height:560px)]:px-[140px]">
        <div>
          <h2 className="t-etiqueta">(EMPIEZA)</h2>
          <ul className="t-grande mt-e2 space-y-3">
            <li>
              <Link to="/panel" className="hover:text-naranja focus-visible:outline-blanco">
                Abrir panel
              </Link>
            </li>
            <li>
              <a href={REPOSITORIO} className="hover:text-naranja focus-visible:outline-blanco">
                Ver repositorio
              </a>
            </li>
          </ul>
        </div>
        <div className="[@media(max-height:560px)]:hidden">
          <h2 className="t-etiqueta">(SECCIONES)</h2>
          <ul className="t-etiqueta mt-e2 space-y-1">
            {HERO.menu.map((item) => (
              <li key={item.texto}>
                <Link to={item.destino} className="inline-block py-1.5 hover:text-naranja focus-visible:outline-blanco">
                  {item.texto}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[min(100%,150svh)] text-naranja">
        <Marca texto={HERO.marca} />
      </div>
    </footer>
  );
}
