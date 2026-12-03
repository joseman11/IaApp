"""API JSON que expone el motor Python a la interfaz React."""

from __future__ import annotations

import base64
import io
from pathlib import Path
from typing import Any
from uuid import uuid4

import matplotlib

# Backend sin ventanas: en macOS el nativo falla fuera del hilo principal.
matplotlib.use("Agg")

import matplotlib.pyplot as plt
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from motor.algoritmos import ejecutar_experimento
from motor.comparador import _conclusion, _condiciones, _tabla_busqueda, comparar
from motor.experto import derivar
from motor.preguntas import construir_preguntas
from motor.validacion import analizar, cargar_json, construir_config
from motor.visualizacion import (
    figura_comparacion,
    figura_convergencia,
    figura_paisaje,
    figura_resultado,
)

RAIZ = Path(__file__).resolve().parent
EJEMPLOS = RAIZ / "examples_json"

app = FastAPI(title="Sistema experto · API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
SESIONES: dict[str, dict[str, Any]] = {}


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


def comparar_sin_camino(
    resultados: list[Any], config: dict[str, Any], experimento: dict[str, Any]
) -> dict[str, Any]:
    """Comparación cuando ningún algoritmo de búsqueda halló camino.

    ``motor.comparador.comparar`` falla en este caso (``tabla_para_ganador`` queda
    sin asignar). Se arma aquí la misma respuesta, sin ganadores, hasta corregirlo allí.
    """
    tabla = _tabla_busqueda(resultados, config)
    criterio = experimento.get("criterio", "pasos")
    return {
        "tabla": tabla,
        "condiciones": _condiciones(config, experimento),
        "criterio": criterio,
        "ganadores": [],
        "mejor_valor": None,
        "conclusion": _conclusion(tabla, criterio, config, [], None),
        "advertencias": [
            "Ningún algoritmo encontró camino: no se puede comparar calidad de ruta; "
            "solo esfuerzo computacional.",
            "Tiempo de ejecución: métrica obligatoria pero sensible a factores externos "
            "en problemas pequeños.",
        ],
    }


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
    return {"error": None, "analisis": analizar(datos)}


@app.post("/api/questions")
def preguntas(body: AnalisisBody) -> dict[str, Any]:
    if not body.analisis.get("valido"):
        raise HTTPException(status_code=400, detail="El análisis no es válido.")
    return {"preguntas": construir_preguntas(body.analisis, body.respuestas)}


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
    try:
        resultados = ejecutar_experimento(body.algoritmos, body.config)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    figuras = {
        resultado.algoritmo: imagen_base64(figura_de(resultado, body.config))
        for resultado in resultados
    }
    extras: dict[str, str] = {}
    if any(hasattr(resultado, "mejor_valor") for resultado in resultados):
        extras["paisaje"] = imagen_base64(figura_paisaje(body.config, resultados))
        extras["convergencia"] = imagen_base64(figura_convergencia(resultados))
    identificador = uuid4().hex
    SESIONES[identificador] = {
        "config": body.config,
        "resultados": resultados,
        "figuras": figuras,
        "extras": extras,
    }
    return {
        "id": identificador,
        "resultados": [resultado.como_dict() for resultado in resultados],
        "figuras": figuras,
        "extras": extras,
    }


@app.post("/api/comparar")
def comparar_resultados(body: CompararBody) -> dict[str, Any]:
    sesion = SESIONES.get(body.id)
    if sesion is None:
        raise HTTPException(status_code=404, detail="Ejecución no encontrada.")
    config = sesion["config"]
    plan = derivar(config)
    resultados = sesion["resultados"]
    if resultados and all(getattr(r, "exito", None) is False for r in resultados):
        resultado = comparar_sin_camino(resultados, config, plan["experimento"])
    else:
        resultado = comparar(resultados, config, plan["experimento"], config.get("firma"))
    tabla = resultado["tabla"]
    condiciones = resultado["condiciones"]
    figura = figura_comparacion(tabla, plan["experimento"].get("criterio", ""))
    return {
        "tabla": tabla.to_dict(orient="records"),
        "columnas": list(tabla.columns),
        "condiciones": condiciones.to_dict(orient="records"),
        "criterio": resultado["criterio"],
        "ganadores": resultado["ganadores"],
        "mejor_valor": resultado["mejor_valor"],
        "conclusion": resultado["conclusion"],
        "advertencias": resultado["advertencias"],
        "figura": imagen_base64(figura) if figura is not None else None,
    }
