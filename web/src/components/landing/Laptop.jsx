/** Laptop dibujada en CSS alrededor de una captura real del panel. */
export default function Laptop({ imagen, alt }) {
  return (
    <div className="w-full">
      <div className="mx-[7%] rounded-t-[2.6%_4%] bg-oscuro p-[1.6%] pb-[2%] ring-1 ring-apagado">
        <img
          src={imagen}
          alt={alt}
          width="1600"
          height="1000"
          loading="lazy"
          className="block aspect-[16/10] w-full rounded-[6px] object-cover"
        />
      </div>
      <div className="relative h-[clamp(8px,1.4vw,18px)] rounded-b-[40%_100%] bg-borde">
        <div className="absolute inset-x-0 top-0 mx-auto h-[40%] w-[14%] rounded-b-full bg-sutil" />
      </div>
    </div>
  );
}
