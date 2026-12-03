"""Métricas comparables, control de condiciones y conclusión automática."""

from __future__ import annotations

from typing import Any

import pandas as pd

from .validacion import _distancias_hacia, _hay_costos_negativos

TOLERANCIA = 1e-9


def _distancia_optima(config: dict[str, Any]) -> float | None:
    grafo = config.get("grafo")
    objetivo = config.get("objetivo")
    if not grafo or objetivo not in grafo or _hay_costos_negativos(grafo):
        return None
    distancias = _distancias_hacia(grafo, objetivo)
    valor = distancias.get(config.get("inicio"), None)
    return float(valor) if valor is not None and valor != float("inf") else None


def _tabla_busqueda(resultados: list[Any], config: dict[str, Any]) -> pd.DataFrame:
    optimo = _distancia_optima(config)
    filas = []
    for r in resultados:
        filas.append({
            "Algoritmo": r.algoritmo,
            "Éxito": "sí" if r.exito else "no",
            "Pasos": r.pasos if r.exito else None,
            "Costo total": round(r.costo, 4) if r.costo is not None and r.exito else None,
            "Costo óptimo (Dijkstra)": round(optimo, 4) if optimo is not None else None,
            "Nodos expandidos": len(r.expandidos),
            "Frontera máx.": r.frontera_max,
            "Tiempo (ms)": round(r.tiempo_ms, 3),
            "Terminación": r.terminacion,
        })
    return pd.DataFrame(filas)


def _tabla_optimizacion(resultados: list[Any]) -> pd.DataFrame:
    filas = []
    for r in resultados:
        filas.append({
            "Algoritmo": r.algoritmo,
            "Mejor valor objetivo": round(r.mejor_valor, 4),
            "Mejor solución": r.mejor_estado,
            "Evaluaciones de f": r.evaluaciones,
            "Iteraciones": r.iteraciones,
            "Generaciones": r.generaciones,
            "Reinicios": r.reinicios,
            "Tiempo (ms)": round(r.tiempo_ms, 3),
            "Terminación": r.terminacion,
        })
    return pd.DataFrame(filas)


def _condiciones(config: dict[str, Any], experimento: dict[str, Any]) -> pd.DataFrame:
    filas = [
        {"Condición": "Experimento", "Valor": experimento.get("regla_nombre", "-")},
        {"Condición": "Meta declarada", "Valor": str(config.get("objetivo_usuario", "-"))},
        {"Condición": "Criterio prioritario", "Valor": str(experimento.get("criterio", "-"))},
        {"Condición": "Firma de la instancia", "Valor": str(config.get("firma", "-"))[:90] + "…"},
    ]
    filas.extend(
        {"Condición": c.split(":")[0], "Valor": c.split(":", 1)[-1].strip()}
        for c in experimento.get("condiciones_comunes", [])
    )
    parametros = config.get("parametros", {})
    for clave in ("semilla", "poblacion", "generaciones", "mutacion", "elitismo", "permitir_laterales"):
        if clave in parametros:
            filas.append({"Condición": f"Parámetro {clave}", "Valor": str(parametros[clave])})
    return pd.DataFrame(filas)


def _mejores(columna: str, tabla: pd.DataFrame, sentido: str) -> tuple[list[str], float | None]:
    if columna not in tabla.columns or tabla.empty:
        return [], None
    datos = tabla[columna].dropna()
    if datos.empty:
        return [], None
    optimo = datos.max() if sentido == "max" else datos.min()
    ganadores = [
        str(fila["Algoritmo"])
        for _, fila in tabla.iterrows()
        if pd.notna(fila[columna]) and abs(float(fila[columna]) - float(optimo)) <= TOLERANCIA
    ]
    return ganadores, float(optimo)


def _conclusion(
    tabla: pd.DataFrame, criterio: str, config: dict[str, Any], ganadores: list[str], valor: float | None
) -> str:
    nombres = {
        "pasos": "menor número de pasos (aristas)",
        "costo": "menor costo total",
        "expandidos": "menor cantidad de nodos expandidos",
        "fitness": "mejor valor de la función objetivo",
    }
    columnas = {
        "pasos": "Pasos",
        "costo": "Costo total",
        "expandidos": "Nodos expandidos",
        "fitness": "Mejor valor objetivo",
    }
    criterio_texto = nombres.get(criterio, criterio)
    columna = columnas.get(criterio, "Nodos expandidos")
    mediciones = ", ".join(
        f"{fila['Algoritmo']}: {fila[columna]}"
        for _, fila in tabla.iterrows()
        if columna in fila and pd.notna(fila[columna])
    ) or "no hay valores medibles"
    if len(ganadores) == 1:
        favorecido = ganadores[0]
    elif len(ganadores) > 1:
        favorecido = "empate entre " + ", ".join(ganadores)
    else:
        favorecido = "sin ganador (sin ejecuciones válidas para el criterio)"

    if criterio == "fitness":
        justificacion = (
            "La comparación usa la misma función objetivo y codificación; la ventaja observada se debe a la "
            "política de búsqueda (vecindario local frente a población con variación), no a otra entrada."
        )
        limite = (
            "El mejor valor es el obtenido en esta ejecución, no una prueba de optimalidad global; "
            "depende de la semilla, los parámetros y el número de evaluaciones."
        )
    elif criterio == "costo":
        justificacion = (
            "UCS minimiza g(n); A* combina g(n)+h(n) y Greedy solo h(n). Por eso pueden coincidir en costo "
            "pero diferir en expansiones."
        )
        admisible = config.get("heuristica_admissible")
        limite = (
            "La optimalidad queda demostrada solo si la heurística es admisible/consistente y los costos son "
            "no negativos; estado verificado: "
            + ("sí" if admisible else "no/no verificada")
            + ". Los tiempos en instancias pequeñas pueden estar dominados por sobrecarga del entorno."
        )
    elif criterio == "expandidos":
        justificacion = (
            "El criterio mide esfuerzo de búsqueda; un algoritmo puede expandir menos y, aun así, obtener "
            "peor calidad de ruta, por lo que se revisa también el costo."
        )
        limite = (
            "Menos expansiones no implica mejor solución: es necesario leer la columna de costo/pasos. "
            "Los tiempos se interpretan con cautela en problemas pequeños."
        )
    else:
        justificacion = (
            "BFS explora por niveles y minimiza aristas con costo unitario; DFS depende del orden de vecinos. "
            "El criterio es longitud, no costo acumulado."
        )
        limite = (
            "Si los pesos son heterogéneos, menos pasos no significa menor costo. "
            "Los tiempos se interpretan con cautela en problemas pequeños."
        )

    return (
        f"Criterio prioritario → {criterio_texto}.\n\n"
        f"Resultados medidos → {mediciones}. Mejor valor observado: {valor if valor is not None else 'n/d'}.\n\n"
        f"Algoritmo favorecido → {favorecido}.\n\n"
        f"Justificación → {justificacion}\n\n"
        f"Limitaciones del hallazgo → {limite}"
    )


def comparar(
    resultados: list[Any], config: dict[str, Any], experimento: dict[str, Any], firma_ejecucion: str | None = None
) -> dict[str, Any]:
    """Construye tablas, verifica condiciones y redacta la conclusión."""
    advertencias: list[str] = []
    if firma_ejecucion is not None and firma_ejecucion != config.get("firma"):
        advertencias.append(
            "La configuración actual difiere de la usada en la ejecución; vuelva a ejecutar antes de comparar."
        )
    if len({type(r).__name__ for r in resultados}) > 1:
        advertencias.append(
            "Se mezclaron resultados de búsqueda y optimización: sus métricas no son directamente comparables."
        )
    if not resultados:
        return {
            "tabla": pd.DataFrame(),
            "condiciones": _condiciones(config, experimento),
            "criterio": experimento.get("criterio", "-"),
            "ganadores": [],
            "mejor_valor": None,
            "conclusion": "No hay ejecuciones disponibles para comparar.",
            "advertencias": advertencias or ["No se ejecutó ningún algoritmo."],
        }

    es_optimizacion = hasattr(resultados[0], "mejor_valor")
    tabla = _tabla_optimizacion(resultados) if es_optimizacion else _tabla_busqueda(resultados, config)
    criterio = experimento.get("criterio", "fitness" if es_optimizacion else "pasos")
    sentido = "max" if config.get("sentido", "max") == "max" else "min"
    if criterio in ("pasos", "costo", "expandidos"):
        sentido = "min"
    columna = {
        "pasos": "Pasos",
        "costo": "Costo total",
        "expandidos": "Nodos expandidos",
        "fitness": "Mejor valor objetivo",
    }.get(criterio, "Nodos expandidos")
    if not es_optimizacion:
        exitosos = tabla[tabla["Éxito"] == "sí"]
        if exitosos.empty:
            advertencias.append(
                "Ningún algoritmo encontró camino: no se puede comparar calidad de ruta; solo esfuerzo computacional."
            )
        tabla_para_ganador = exitosos
    else:
        tabla_para_ganador = tabla
    ganadores, valor = _mejores(columna, tabla_para_ganador, sentido)
    if len(ganadores) > 1:
        advertencias.append("Hay empate según el criterio prioritario: no existe un ganador único.")
    if "Tiempo (ms)" in tabla.columns:
        advertencias.append(
            "Tiempo de ejecución: métrica obligatoria pero sensible a factores externos en problemas pequeños."
        )
    if not es_optimizacion and "Costo óptimo (Dijkstra)" in tabla.columns:
        optimo = tabla["Costo óptimo (Dijkstra)"].dropna()
        if not optimo.empty and "Costo total" in tabla.columns:
            if any(abs(float(c) - float(optimo.iloc[0])) <= TOLERANCIA
                   for c in tabla["Costo total"].dropna()):
                advertencias.append(
                    "Al menos una ruta alcanza el costo óptimo calculado por Dijkstra; eso demuestra optimalidad "
                    "de esa ruta, no de todos los algoritmos."
                )
    return {
        "tabla": tabla,
        "condiciones": _condiciones(config, experimento),
        "criterio": criterio,
        "ganadores": ganadores,
        "mejor_valor": valor,
        "conclusion": _conclusion(tabla, criterio, config, ganadores, valor),
        "advertencias": advertencias,
    }
