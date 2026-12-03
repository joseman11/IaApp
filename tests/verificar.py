"""Verificación rápida de los casos de aceptación sin depender de Streamlit."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import matplotlib  # noqa: E402

matplotlib.use("Agg")

import matplotlib.pyplot as plt  # noqa: E402

from motor.algoritmos import ejecutar_experimento  # noqa: E402
from motor.comparador import comparar  # noqa: E402
from motor.experto import derivar  # noqa: E402
from motor.preguntas import construir_preguntas  # noqa: E402
from motor.validacion import analizar, cargar_json, construir_config  # noqa: E402
from motor.visualizacion import figura_original, figura_resultado  # noqa: E402

EJEMPLOS = ROOT / "examples_json"


def caso(nombre: str) -> dict:
    datos, error = cargar_json((EJEMPLOS / nombre).read_text(encoding="utf-8"))
    assert error is None, (nombre, error)
    return analizar(datos)


def verificar(nombre: str, meta: str, **respuestas) -> tuple[dict, dict, list]:
    analisis = caso(nombre)
    assert analisis["valido"], (nombre, analisis["errores"])
    config = construir_config(analisis, {"meta": meta, **respuestas})
    plan = derivar(config)
    resultados = ejecutar_experimento(plan["experimento"]["algoritmos"], config)
    return config, plan, resultados


def main() -> None:
    simple = verificar(
        "grafo_sin_costos_no_dirigido.json", "pocos_pasos", inicio="A", objetivo="D"
    )
    bfs, dfs = simple[2]
    assert bfs.exito and bfs.pasos == 2, bfs
    assert dfs.exito, dfs
    assert simple[1]["experimento"]["algoritmos"] == ["BFS", "DFS"]

    ponderado = verificar(
        "grafo_ponderado_no_dirigido.json", "costo_minimo", inicio="A", objetivo="D"
    )
    nombres = [r.algoritmo for r in ponderado[2]]
    assert nombres == ["UCS", "BFS", "DFS"], nombres
    assert ponderado[2][0].costo == 5, ponderado[2][0]

    heuristica = verificar("grafo_con_heuristica.json", "costo_minimo")
    assert [r.algoritmo for r in heuristica[2]] == ["A*", "UCS", "Greedy"]
    assert heuristica[2][0].costo == 9, heuristica[2][0]
    assert heuristica[2][2].costo > 9, heuristica[2][2]

    laberinto = verificar("laberinto_con_salida.json", "pocos_pasos")
    assert laberinto[2][0].exito, laberinto[2][0]
    sin_salida = verificar("laberinto_sin_salida.json", "pocos_pasos")
    assert all(not r.exito for r in sin_salida[2]), [r.terminacion for r in sin_salida[2]]

    heuristico = verificar("laberinto_con_salida.json", "evaluar_heuristicas")
    assert [r.algoritmo for r in heuristico[2]] == ["Greedy", "A*", "UCS"]
    assert heuristico[2][1].costo >= heuristico[2][2].costo

    local = verificar(
        "grafo_ponderado_no_dirigido.json", "optimizar_local",
        inicio_hc="A", sentido="max", permitir_laterales=True, max_iter=20, reinicios=2, semilla=7,
    )
    assert local[1]["experimento"]["algoritmos"] == ["Hill Climbing"]
    assert local[2][0].evaluaciones > 0 and local[2][0].traza

    evolutivo = verificar(
        "optimizacion_landscape.json", "optimizar_poblacional",
        sentido="max", poblacion=10, generaciones=25, mutacion=0.2, elitismo=1, semilla=42,
    )
    assert [r.algoritmo for r in evolutivo[2]] == ["Genético", "Hill Climbing"]
    assert evolutivo[2][0].mejor_valor == 12, evolutivo[2][0]
    assert evolutivo[2][0].traza[0]["Generación"] == 1

    arbol = verificar("arbol_dirigido.json", "optimizar_local", sentido="min", reinicios=1)
    assert arbol[0]["dirigido"] is True and arbol[2][0].traza

    for nombre in ("caso_invalido.json", "caso_json_malformado.json"):
        analisis = caso(nombre)
        assert not analisis["valido"] and analisis["errores"], (nombre, analisis)
    _, error = cargar_json((EJEMPLOS / "caso_json_sintaxis.json").read_text(encoding="utf-8"))
    assert error is not None and "JSON mal formado" in error

    comparacion = comparar(evolutivo[2], evolutivo[0], evolutivo[1]["experimento"], evolutivo[0]["firma"])
    assert not comparacion["tabla"].empty
    assert "Criterio prioritario →" in comparacion["conclusion"]

    # Con otro destino, la heurística del archivo deja de ser admisible y se declara así.
    otro = verificar("grafo_con_heuristica.json", "costo_minimo", objetivo="D")
    assert otro[0]["heuristica_admissible"] is False, otro[0]["notas"]
    assert "Admisibilidad: NO cumplida" in " ".join(otro[1]["experimento"]["condiciones_comunes"])
    assert heuristica[0]["heuristica_admissible"] is True

    # En laberintos la respuesta manda sobre el archivo, y el archivo sobre los valores fijos.
    ocho = caso("laberinto_8_direcciones.json")
    assert construir_config(ocho, {})["movimientos"] == "8_dir"
    assert construir_config(ocho, {"movimientos": "4_dir"})["movimientos"] == "4_dir"
    declarado = analizar({
        "laberinto": [[0, 0, 0], [0, 0, 0]], "inicio": [1, 0], "objetivo": [0, 2], "costo_movimiento": 3,
    })
    defectos = {p["key"]: p["defecto"] for p in construir_preguntas(declarado, {})}
    assert (defectos["inicio"], defectos["objetivo"], defectos["costo_movimiento"]) == ("1,0", "0,2", 3)
    assert construir_config(declarado, {})["costo_movimiento"] == 3

    # Hill Climbing sobre un paisaje pregunta sus parámetros y los usa.
    paisaje = caso("optimizacion_landscape.json")
    for meta in ("optimizar_local", "optimizar_poblacional"):
        pedidas = {p["key"] for p in construir_preguntas(paisaje, {"meta": meta})}
        assert {"inicio_hc", "permitir_laterales", "max_iter", "reinicios"} <= pedidas, (meta, pedidas)
    desde_siete = verificar("optimizacion_landscape.json", "optimizar_local", inicio_hc=7, reinicios=0)
    assert desde_siete[2][0].mejor_valor == 12, desde_siete[2][0]

    # Un parámetro vacío o fuera de rango se explica en vez de romper la ejecución.
    for malas in ({"poblacion": None}, {"mutacion": 2}, {"max_iter": 2.5}, {"inicio_hc": 11}, {"inicio_hc": 0.5}):
        try:
            construir_config(paisaje, {"meta": "optimizar_poblacional", **malas})
        except ValueError:
            continue
        raise AssertionError(f"Se aceptó {malas}")

    # caso_invalido.json tiene tres problemas y se explican los tres.
    errores = " ".join(caso("caso_invalido.json")["errores"])
    for esperado in ("Formatos mezclados", "A -> 'Z'", "Vecino inválido en D: 3"):
        assert esperado in errores, (esperado, errores)
    for roto in ({"A": 5}, {"A": [["B", "x"]], "B": ["A"]}, {"A": [None, {}]}, {"A": ["A", 1]}, {"grafo": {"A": "B"}}):
        assert analizar(roto)["errores"], roto

    # Comparar sin que nadie encuentre camino: no hay ganador, pero sí conclusión.
    for meta in ("pocos_pasos", "evaluar_heuristicas"):
        config, plan, resultados = verificar("laberinto_sin_salida.json", meta)
        vacia = comparar(resultados, config, plan["experimento"], config["firma"])
        assert vacia["ganadores"] == [] and vacia["mejor_valor"] is None, vacia
        assert "sin ganador" in vacia["conclusion"] and "Ningún algoritmo" in vacia["advertencias"][0]

    # La heurística propia de un laberinto también se comprueba.
    mapa = {"laberinto": [[0, 0]], "inicio": [0, 0], "objetivo": [0, 1], "heuristica": {"0,0": 9, "0,1": 0}}
    propia = construir_config(analizar(mapa), {"heuristica_auto": False})
    assert propia["heuristica_admissible"] is False, propia
    try:
        construir_config(analizar({**mapa, "heuristica": {"0,0": "x"}}), {"heuristica_auto": False})
        raise AssertionError("Se aceptó una heurística incompleta")
    except ValueError:
        pass

    # Un ciclo de costo negativo no cuelga ni el análisis ni la comparación.
    ciclo = {
        "grafo": {"A": {"B": -2}, "B": {"A": -1, "C": 1}, "C": {}},
        "heuristica": {"A": 1, "B": 1, "C": 0}, "objetivo": "C",
    }
    config = construir_config(analizar(ciclo), {"meta": "costo_minimo"})
    plan = derivar(config)["experimento"]
    assert not {"A*", "UCS"} & set(plan["algoritmos"]), plan["algoritmos"]
    assert comparar(ejecutar_experimento(plan["algoritmos"], config), config, plan)["conclusion"]

    # Hill Climbing sobre un grafo también tiene figura.
    plt.close(figura_resultado(local[2][0], local[0]))

    # La justificación compara al elegido con cada rival usando lo medido en esta ejecución.
    def justificacion(caso_ejecutado: tuple) -> dict:
        config, plan, resultados = caso_ejecutado
        return comparar(resultados, config, plan["experimento"])["justificacion"]

    por_costo = justificacion(ponderado)
    assert por_costo["elegido"] == "UCS", por_costo
    assert [c["rival"] for c in por_costo["comparaciones"]] == ["BFS", "DFS"], por_costo
    empate = justificacion(heuristica)
    frente_a = {c["rival"]: c for c in empate["comparaciones"]}
    assert empate["elegido"] == "A*" and "menos nodos expandidos" in frente_a["UCS"]["veredicto"], empate
    assert "Costo total: A* 9, Greedy 11." in frente_a["Greedy"]["medicion"], empate
    # Si h(n) no es admisible, no se le atribuye a A* una garantía que no tiene.
    assert "A* garantiza" not in str(justificacion(otro)), justificacion(otro)
    assert justificacion(sin_salida)["elegido"] is None
    assert len(por_costo["no_ejecutados"]) == 4 and len(empate["no_ejecutados"]) == 4

    # Antes de elegir inicio y destino se dibuja el problema original, si tiene dibujo.
    for ruta in EJEMPLOS.glob("*.json"):
        if ruta.name.startswith("caso_"):
            continue
        figura = figura_original(caso(ruta.name))
        assert (figura is None) == ruta.name.startswith("optimizacion"), ruta.name
        plt.close(figura)

    print("OK: verificaciones de carga, reglas, algoritmos, trazas y comparación.")


if __name__ == "__main__":
    main()
