"""Verificación de extremo a extremo de la API con la instancia en marcha."""

from __future__ import annotations

import json
import os
from urllib.request import Request, urlopen

BASE = os.environ.get("API_BASE", "http://127.0.0.1:8000")


def post(ruta: str, cuerpo: dict) -> dict:
    peticion = Request(
        BASE + ruta,
        data=json.dumps(cuerpo).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(peticion) as respuesta:
        return json.load(respuesta)


def main() -> None:
    ejemplos = json.load(urlopen(BASE + "/api/examples"))
    caso = next(e for e in ejemplos if e["nombre"] == "grafo_ponderado_no_dirigido.json")
    analizado = post("/api/analyze", {"texto": caso["contenido"]})
    assert analizado["error"] is None and analizado["analisis"]["valido"], analizado

    respuestas = {"meta": "costo_minimo", "inicio": "A", "objetivo": "D"}
    preguntas = post("/api/questions", {"analisis": analizado["analisis"], "respuestas": respuestas})
    assert preguntas["preguntas"], preguntas

    original = post("/api/original", {"analisis": analizado["analisis"]})
    assert original["figura"], original

    configurado = post("/api/config", {"analisis": analizado["analisis"], "respuestas": respuestas})
    assert configurado["config"], configurado

    plan = post("/api/inferir", {"config": configurado["config"]})["plan"]
    assert plan["experimento"]["algoritmos"], plan

    ejecucion = post("/api/ejecutar", {
        "config": configurado["config"],
        "algoritmos": plan["experimento"]["algoritmos"],
    })
    assert ejecucion["resultados"] and ejecucion["figuras"], ejecucion.keys()

    comparacion = post("/api/comparar", {"id": ejecucion["id"]})
    assert comparacion["tabla"] and comparacion["conclusion"], comparacion
    assert comparacion["justificacion"]["comparaciones"], comparacion
    print(
        f"OK: API {len(ejecucion['resultados'])} algoritmos, "
        f"{len(comparacion['tabla'])} filas comparadas."
    )


if __name__ == "__main__":
    main()
