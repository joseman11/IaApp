async function leer(respuesta) {
  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = JSON.parse(texto);
  } catch {
    // Un 500 o un proxy sin API responden texto plano: no es JSON que mostrar.
  }
  if (!respuesta.ok || datos === null) {
    const detalle = datos?.detail;
    throw new Error(
      typeof detalle === "string"
        ? detalle
        : `La API no pudo completar la solicitud (HTTP ${respuesta.status}). Comprueba que siga en marcha.`,
    );
  }
  return datos;
}

async function pedir(ruta, opciones) {
  let respuesta;
  try {
    respuesta = await fetch(ruta, opciones);
  } catch {
    throw new Error("No hay conexión con la API. Comprueba que esté en marcha e inténtalo de nuevo.");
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
