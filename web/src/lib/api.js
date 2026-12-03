const SIN_API = "No hay conexión con la API. Comprueba que esté en marcha e inténtalo de nuevo.";

async function leer(respuesta) {
  const { ok, status } = respuesta;
  const texto = await respuesta.text();
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    // Con la API apagada, el proxy de Vite contesta un 500 vacío; otros usan 502, 503 o 504.
    if ([502, 503, 504].includes(status) || (status === 500 && !texto)) throw new Error(SIN_API);
    throw new Error(
      ok
        ? "La dirección /api no respondió con datos de la API. Revisa que el servidor web la reenvíe a la API."
        : `La API falló al procesar la solicitud (error ${status}). Revisa su terminal para ver la causa.`,
    );
  }
  if (!ok) {
    const { detail } = datos ?? {};
    // FastAPI devuelve una lista cuando los datos enviados no tienen la forma esperada.
    const motivo = Array.isArray(detail) ? detail.map(({ msg }) => msg).join("; ") : detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `La API rechazó la solicitud (error ${status})${motivo ? `: ${motivo}` : ""}.`,
    );
  }
  return datos;
}

async function pedir(ruta, opciones) {
  let respuesta;
  try {
    respuesta = await fetch(ruta, opciones);
  } catch {
    throw new Error(SIN_API);
  }
  return leer(respuesta);
}

export function post(ruta, cuerpo) {
  return pedir(ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

export const obtenerEjemplos = () => pedir("/api/examples");

export function descargar(nombre, contenido, tipo) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

export function csvDe(registros) {
  const columnas = Object.keys(registros[0] || {});
  const filas = registros.map((registro) =>
    columnas
      .map((columna) => `"${String(registro[columna] ?? "").replaceAll('"', '""')}"`)
      .join(","),
  );
  return [columnas.join(","), ...filas].join("\n");
}

export function valorTexto(valor) {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (typeof valor === "boolean") return valor ? "sí" : "no";
  return String(valor);
}
