"""API JSON que expone el motor Python a la interfaz React."""

from __future__ import annotations

import base64
import io
import os
from collections import OrderedDict
from pathlib import Path
from threading import Lock
from typing import Any
from uuid import uuid4

import matplotlib

# Backend sin ventanas: en macOS el nativo falla fuera del hilo principal.
matplotlib.use("Agg")

import matplotlib.pyplot as plt
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from motor.algoritmos import ejecutar_experimento
from motor.comparador import comparar
from motor.experto import derivar
from motor.preguntas import construir_preguntas
from motor.validacion import analizar, cargar_json, construir_config
from motor.visualizacion import (
    figura_comparacion,
    figura_convergencia,
    figura_original,
    figura_paisaje,
    figura_resultado,
)

RAIZ = Path(__file__).resolve().parent
EJEMPLOS = RAIZ / "examples_json"
WEB = RAIZ / "web" / "dist"

# Límites para un servidor público; se ajustan con variables de entorno.
MAX_BYTES = int(os.environ.get("IAAPP_MAX_BYTES", 1_000_000))
MAX_ELEMENTOS = int(os.environ.get("IAAPP_MAX_ELEMENTOS", 1_000))
MAX_SESIONES = int(os.environ.get("IAAPP_MAX_SESIONES", 100))

app = FastAPI(title="Sistema experto · API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Ejecuciones recientes, para compararlas. Viven en este proceso: la API debe
# desplegarse con un solo worker. Al llenarse se descarta la más antigua.
SESIONES: OrderedDict[str, dict[str, Any]] = OrderedDict()
CERROJO_SESIONES = Lock()
# pyplot guarda estado global y FastAPI atiende en varios hilos.
CERROJO_FIGURAS = Lock()


@app.middleware("http")
async def limitar_y_cachear(request: Request, siguiente: Any) -> Any:
    if request.method == "POST":
        largo = request.headers.get("content-length", "")
        if not largo.isdigit():
            return JSONResponse({"detail": "Falta el tamaño de la solicitud."}, status_code=411)
        if int(largo) > MAX_BYTES:
            # Se termina de leer, sin guardarlo, para que el navegador reciba la respuesta.
            async for _ in request.stream():
                pass
            return JSONResponse(
                {"detail": f"El archivo es demasiado grande (máximo {MAX_BYTES // 1000} KB)."}, status_code=413
            )
    respuesta = await siguiente(request)
    # Los archivos de /assets llevan un hash en el nombre; el HTML debe revisarse siempre.
    if request.url.path.startswith("/assets/") and respuesta.status_code == 200:
        respuesta.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif respuesta.headers.get("content-type", "").startswith("text/html"):
        respuesta.headers["Cache-Control"] = "no-cache"
    return respuesta


def exceso(datos: Any) -> str | None:
    """Mensaje si el problema es mayor de lo que el servidor acepta resolver."""
    if not isinstance(datos, dict):
        return None
    grafo, laberinto, valores = (datos.get(k) for k in ("grafo", "laberinto", "valores_objetivo"))
    if isinstance(laberinto, list):
        total = sum(len(fila) for fila in laberinto if isinstance(fila, list))
    elif isinstance(valores, list):
        total = len(valores)
    else:
        # Las conexiones pesan tanto como los nodos al dibujar la figura.
        nodos = grafo if isinstance(grafo, dict) else datos
        total = len(nodos) + sum(len(v) for v in nodos.values() if isinstance(v, (list, dict)))
    if total <= MAX_ELEMENTOS:
        return None
    return (
        f"El problema es demasiado grande: suma {total} elementos (nodos y conexiones, celdas o "
        f"candidatos) y el máximo es {MAX_ELEMENTOS}."
    )


class TextoBody(BaseModel):
    texto: str


class AnalisisBody(BaseModel):
    analisis: dict[str, Any]
    respuestas: dict[str, Any] = {}


class ConfigBody(BaseModel):
    config: dict[str, Any]


class EjecutarBody(BaseModel):
    config: dict[str, Any]
    algoritmos: list[str]


class CompararBody(BaseModel):
    id: str


def imagen_base64(figura: Any) -> str:
    buffer = io.BytesIO()
    figura.savefig(buffer, format="png", dpi=150, bbox_inches="tight")
    plt.close(figura)
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def figura_de(resultado: Any, config: dict[str, Any]) -> Any:
    """Figura por algoritmo; sin grafo (optimización) se dibuja sobre el paisaje."""
    if config.get("grafo") is None and config.get("valores_objetivo") is not None:
        return figura_paisaje(config, [resultado])
    return figura_resultado(resultado, config)


@app.get("/api/health")
def salud() -> dict[str, str]:
    return {"estado": "ok"}


@app.get("/api/examples")
def ejemplos() -> list[dict[str, str]]:
    return [
        {"nombre": ruta.name, "contenido": ruta.read_text(encoding="utf-8")}
        for ruta in sorted(EJEMPLOS.glob("*.json"))
    ]


@app.post("/api/analyze")
def analizar_texto(body: TextoBody) -> dict[str, Any]:
    datos, error = cargar_json(body.texto)
    if error:
        return {"error": error, "analisis": None}
    if aviso := exceso(datos):
        return {"error": aviso, "analisis": None}
    return {"error": None, "analisis": analizar(datos)}


@app.post("/api/questions")
def preguntas(body: AnalisisBody) -> dict[str, Any]:
    if not body.analisis.get("valido"):
        raise HTTPException(status_code=400, detail="El análisis no es válido.")
    return {"preguntas": construir_preguntas(body.analisis, body.respuestas)}


@app.post("/api/original")
def original(body: AnalisisBody) -> dict[str, Any]:
    """Figura del grafo o laberinto sin ruta, para elegir inicio y destino viéndolo."""
    if not body.analisis.get("valido"):
        raise HTTPException(status_code=400, detail="El análisis no es válido.")
    if aviso := exceso(body.analisis):
        raise HTTPException(status_code=400, detail=aviso)
    with CERROJO_FIGURAS:
        figura = figura_original(body.analisis)
        return {"figura": imagen_base64(figura) if figura is not None else None}


@app.post("/api/config")
def configurar(body: AnalisisBody) -> dict[str, Any]:
    try:
        return {"config": construir_config(body.analisis, body.respuestas), "error": None}
    except ValueError as exc:
        return {"config": None, "error": str(exc)}


@app.post("/api/inferir")
def inferir(body: ConfigBody) -> dict[str, Any]:
    return {"plan": derivar(body.config)}


@app.post("/api/ejecutar")
def ejecutar(body: EjecutarBody) -> dict[str, Any]:
    if aviso := exceso(body.config):
        raise HTTPException(status_code=400, detail=aviso)
    try:
        # Con costos negativos A* y UCS pueden no terminar: solo corre lo compatible.
        tabla = derivar(body.config)["experimento"]["compatibilidad"]
        compatibles = {fila["Algoritmo"] for fila in tabla if fila["Estado"] == "Compatible"}
        if ajenos := [a for a in body.algoritmos if a not in compatibles]:
            raise ValueError("No se puede ejecutar con estos datos: " + ", ".join(ajenos) + ".")
        resultados = ejecutar_experimento(body.algoritmos, body.config)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    extras: dict[str, str] = {}
    with CERROJO_FIGURAS:
        figuras = {
            resultado.algoritmo: imagen_base64(figura_de(resultado, body.config))
            for resultado in resultados
        }
        if any(hasattr(resultado, "mejor_valor") for resultado in resultados):
            if body.config.get("valores_objetivo") is not None:
                extras["paisaje"] = imagen_base64(figura_paisaje(body.config, resultados))
            extras["convergencia"] = imagen_base64(figura_convergencia(resultados))
    identificador = uuid4().hex
    with CERROJO_SESIONES:
        SESIONES[identificador] = {"config": body.config, "resultados": resultados}
        while len(SESIONES) > MAX_SESIONES:
            SESIONES.popitem(last=False)
    return {
        "id": identificador,
        "resultados": [resultado.como_dict() for resultado in resultados],
        "figuras": figuras,
        "extras": extras,
    }


@app.post("/api/comparar")
def comparar_resultados(body: CompararBody) -> dict[str, Any]:
    with CERROJO_SESIONES:
        sesion = SESIONES.get(body.id)
        if sesion is not None:
            SESIONES.move_to_end(body.id)
    if sesion is None:
        raise HTTPException(
            status_code=404,
            detail="La ejecución ya no está en el servidor. Vuelve a ejecutar el experimento en Inferencia.",
        )
    config = sesion["config"]
    plan = derivar(config)
    resultado = comparar(
        sesion["resultados"], config, plan["experimento"], config.get("firma")
    )
    tabla = resultado["tabla"]
    condiciones = resultado["condiciones"]
    with CERROJO_FIGURAS:
        figura = figura_comparacion(tabla, plan["experimento"].get("criterio", ""))
        imagen = imagen_base64(figura) if figura is not None else None
    # JSON no admite NaN: aparece cuando solo algunos algoritmos tienen la métrica.
    tabla = tabla.astype(object).where(tabla.notna(), None)
    return {
        "tabla": tabla.to_dict(orient="records"),
        "columnas": list(tabla.columns),
        "condiciones": condiciones.to_dict(orient="records"),
        "criterio": resultado["criterio"],
        "ganadores": resultado["ganadores"],
        "mejor_valor": resultado["mejor_valor"],
        "conclusion": resultado["conclusion"],
        "justificacion": resultado["justificacion"],
        "advertencias": resultado["advertencias"],
        "figura": imagen,
    }


# La web compilada se sirve desde aquí: en producción basta un proceso y un dominio.
if WEB.is_dir():

    @app.get("/panel", include_in_schema=False)
    def panel() -> FileResponse:
        return FileResponse(WEB / "index.html")

    app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
