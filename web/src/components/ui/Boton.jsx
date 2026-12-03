const ESTILOS = {
  primario: "bg-negro text-blanco hover:bg-naranja hover:text-negro",
  secundario: "border-2 border-negro bg-blanco text-negro hover:bg-negro hover:text-blanco",
  claro: "bg-blanco text-negro hover:bg-negro hover:text-blanco",
  oscuro: "bg-oscuro text-blanco hover:bg-blanco hover:text-negro",
};

export const claseBoton = (variante = "secundario") =>
  `inline-flex min-h-14 items-center justify-center rounded-full px-7 py-3 text-center text-[18px] leading-tight font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-borde disabled:text-apagado-aa disabled:border-transparent ${ESTILOS[variante]}`;

export default function Boton({ variante, className = "", ...resto }) {
  return <button type="button" className={`${claseBoton(variante)} ${className}`} {...resto} />;
}
