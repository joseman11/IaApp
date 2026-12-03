"""Implementaciones de los algoritmos con traza completa y verificable."""

from __future__ import annotations

import heapq
import math
import random
import time
from collections import deque
from dataclasses import asdict, dataclass, field
from typing import Any, Callable

Grafo = dict[str, list[tuple[str, float]]]


@dataclass
class ResultadoBusqueda:
    algoritmo: str
    exito: bool
    camino: list[str]
    costo: float | None
    pasos: int
    expandidos: list[str]
    frontera_max: int
    tiempo_ms: float
    terminacion: str
    traza: list[dict[str, Any]] = field(default_factory=list)
    notas: list[str] = field(default_factory=list)
    orden_reportado: str = "nodos expandidos"

    def como_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ResultadoOptimizacion:
    algoritmo: str
    mejor_estado: Any
    mejor_valor: float
    evaluaciones: int
    iteraciones: int
    generaciones: int
    reinicios: int
    convergencia: list[float]
    tiempo_ms: float
    terminacion: str
    traza: list[dict[str, Any]] = field(default_factory=list)
    notas: list[str] = field(default_factory=list)
    sentido: str = "max"

    def como_dict(self) -> dict[str, Any]:
        return asdict(self)


def _fmt_frontera(items: list[str], limite: int = 12) -> str:
    visible = items[:limite]
    texto = ", ".join(visible)
    if len(items) > limite:
        texto += f", … (+{len(items) - limite})"
    return "[" + texto + "]"


def _reconstruir(padres: dict[str, str | None], inicio: str, objetivo: str) -> list[str]:
    camino = [objetivo]
    while camino[-1] != inicio:
        anterior = padres.get(camino[-1])
        if anterior is None:
            return []
        camino.append(anterior)
    return list(reversed(camino))


def _costo_camino(grafo: Grafo, camino: list[str]) -> float:
    total = 0.0
    for u, v in zip(camino, camino[1:]):
        total += next((c for w, c in grafo.get(u, []) if w == v), math.inf)
    return total


def _resultado_vacio(nombre: str, inicio: str, objetivo: str, motivo: str) -> ResultadoBusqueda:
    return ResultadoBusqueda(
        algoritmo=nombre,
        exito=False,
        camino=[],
        costo=None,
        pasos=0,
        expandidos=[],
        frontera_max=0,
        tiempo_ms=0.0,
        terminacion=motivo,
        traza=[{"Paso": 0, "Nodo extraído": "-", "Frontera": "-", "Nodos expandidos": 0,
                "Visitados": "-", "Padre": "-", "Acción": motivo}],
        notas=[motivo],
    )


def bfs(grafo: Grafo, inicio: str, objetivo: str) -> ResultadoBusqueda:
    if inicio not in grafo or objetivo not in grafo:
        return _resultado_vacio("BFS", inicio, objetivo, "Inicio u objetivo ausente en el grafo")
    inicio_tiempo = time.perf_counter()
    frontera = deque([inicio])
    descubiertos = {inicio}
    padres: dict[str, str | None] = {inicio: None}
    expandidos: list[str] = []
    traza: list[dict[str, Any]] = []
    max_frontera = 1
    encontrado = False
    while frontera:
        max_frontera = max(max_frontera, len(frontera))
        nodo = frontera.popleft()
        expandidos.append(nodo)
        accion = "objetivo alcanzado" if nodo == objetivo else "expansión"
        traza.append({
            "Paso": len(expandidos),
            "Nodo extraído": nodo,
            "Frontera (cola)": _fmt_frontera(list(frontera)),
            "Nodos expandidos": len(expandidos),
            "Visitados": _fmt_frontera(sorted(descubiertos)),
            "Padre": padres[nodo] if padres[nodo] is not None else "-",
            "Acción": accion,
        })
        if nodo == objetivo:
            encontrado = True
            break
        for vecino, _ in grafo.get(nodo, []):
            if vecino not in descubiertos:
                descubiertos.add(vecino)
                padres[vecino] = nodo
                frontera.append(vecino)
    camino = _reconstruir(padres, inicio, objetivo) if encontrado else []
    return ResultadoBusqueda(
        algoritmo="BFS",
        exito=encontrado,
        camino=camino,
        costo=_costo_camino(grafo, camino) if camino else None,
        pasos=max(len(camino) - 1, 0),
        expandidos=expandidos,
        frontera_max=max_frontera,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion="objetivo alcanzado" if encontrado else "sin camino (frontera vacía)",
        traza=traza,
        notas=["Frontera tipo cola (FIFO); se registra después de extraer el nodo."],
    )


def dfs(grafo: Grafo, inicio: str, objetivo: str) -> ResultadoBusqueda:
    if inicio not in grafo or objetivo not in grafo:
        return _resultado_vacio("DFS", inicio, objetivo, "Inicio u objetivo ausente en el grafo")
    inicio_tiempo = time.perf_counter()
    frontera: list[str] = [inicio]
    descubiertos = {inicio}
    padres: dict[str, str | None] = {inicio: None}
    expandidos: list[str] = []
    traza: list[dict[str, Any]] = []
    max_frontera = 1
    encontrado = False
    while frontera:
        max_frontera = max(max_frontera, len(frontera))
        nodo = frontera.pop()
        expandidos.append(nodo)
        accion = "objetivo alcanzado" if nodo == objetivo else "expansión"
        traza.append({
            "Paso": len(expandidos),
            "Nodo extraído": nodo,
            "Frontera (pila)": _fmt_frontera(frontera),
            "Nodos expandidos": len(expandidos),
            "Visitados": _fmt_frontera(sorted(descubiertos)),
            "Padre": padres[nodo] if padres[nodo] is not None else "-",
            "Acción": accion,
        })
        if nodo == objetivo:
            encontrado = True
            break
        for vecino, _ in grafo.get(nodo, []):
            if vecino not in descubiertos:
                descubiertos.add(vecino)
                padres[vecino] = nodo
                frontera.append(vecino)
    camino = _reconstruir(padres, inicio, objetivo) if encontrado else []
    return ResultadoBusqueda(
        algoritmo="DFS",
        exito=encontrado,
        camino=camino,
        costo=_costo_camino(grafo, camino) if camino else None,
        pasos=max(len(camino) - 1, 0),
        expandidos=expandidos,
        frontera_max=max_frontera,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion="objetivo alcanzado" if encontrado else "sin camino (frontera vacía)",
        traza=traza,
        notas=["Frontera tipo pila (LIFO); la pila se muestra con el tope al final."],
    )


def ucs(grafo: Grafo, inicio: str, objetivo: str) -> ResultadoBusqueda:
    if inicio not in grafo or objetivo not in grafo:
        return _resultado_vacio("UCS", inicio, objetivo, "Inicio u objetivo ausente en el grafo")
    inicio_tiempo = time.perf_counter()
    contador = 0
    frontera: list[tuple[float, int, str]] = [(0.0, 0, inicio)]
    mejor: dict[str, float] = {inicio: 0.0}
    padres: dict[str, str | None] = {inicio: None}
    cerrados: set[str] = set()
    expandidos: list[str] = []
    traza: list[dict[str, Any]] = []
    max_frontera = 1
    encontrado = False
    while frontera:
        max_frontera = max(max_frontera, len(frontera))
        g_actual, _, nodo = heapq.heappop(frontera)
        if nodo in cerrados or g_actual > mejor.get(nodo, math.inf) + 1e-12:
            continue
        cerrados.add(nodo)
        expandidos.append(nodo)
        actualizaciones: list[str] = []
        traza.append({
            "Paso": len(expandidos),
            "Nodo extraído": nodo,
            "Frontera (prioridades)": _fmt_frontera([f"{n}(g={g:g})" for g, _, n in sorted(frontera)]),
            "g(n)": round(g_actual, 4),
            "Actualización de costos y padres": "-",
            "Padre": padres[nodo] if padres[nodo] is not None else "-",
            "Acción": "objetivo alcanzado" if nodo == objetivo else "expansión",
        })
        if nodo == objetivo:
            encontrado = True
            break
        for vecino, costo in grafo.get(nodo, []):
            if vecino in cerrados:
                continue
            candidato = g_actual + costo
            if candidato < mejor.get(vecino, math.inf) - 1e-12:
                anterior = mejor.get(vecino)
                mejor[vecino] = candidato
                padres[vecino] = nodo
                contador += 1
                heapq.heappush(frontera, (candidato, contador, vecino))
                viejo = f"{anterior:g}" if anterior is not None else "∞"
                actualizaciones.append(f"{vecino}: {viejo} → {candidato:g} (padre {nodo})")
        traza[-1]["Actualización de costos y padres"] = "; ".join(actualizaciones) or "-"
    camino = _reconstruir(padres, inicio, objetivo) if encontrado else []
    return ResultadoBusqueda(
        algoritmo="UCS",
        exito=encontrado,
        camino=camino,
        costo=mejor.get(objetivo) if encontrado else None,
        pasos=max(len(camino) - 1, 0),
        expandidos=expandidos,
        frontera_max=max_frontera,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion="objetivo alcanzado" if encontrado else "sin camino (frontera vacía)",
        traza=traza,
        notas=["Ordena por g(n) acumulado; óptimo con costos no negativos."],
    )


def greedy(grafo: Grafo, inicio: str, objetivo: str, heuristica: dict[str, float]) -> ResultadoBusqueda:
    if inicio not in grafo or objetivo not in grafo:
        return _resultado_vacio("Greedy", inicio, objetivo, "Inicio u objetivo ausente en el grafo")
    if set(grafo) - set(heuristica):
        return _resultado_vacio("Greedy", inicio, objetivo, "h(n) incompleta: no se puede ejecutar Greedy")
    inicio_tiempo = time.perf_counter()
    contador = 0
    frontera: list[tuple[float, int, str]] = [(heuristica[inicio], 0, inicio)]
    padres: dict[str, str | None] = {inicio: None}
    descubiertos = {inicio}
    expandidos: list[str] = []
    traza: list[dict[str, Any]] = []
    max_frontera = 1
    encontrado = False
    while frontera:
        max_frontera = max(max_frontera, len(frontera))
        h_actual, _, nodo = heapq.heappop(frontera)
        expandidos.append(nodo)
        traza.append({
            "Paso": len(expandidos),
            "Nodo expandido": nodo,
            "Frontera priorizada": _fmt_frontera([f"{n}(h={h:g})" for h, _, n in sorted(frontera)]),
            "h(n)": round(h_actual, 4),
            "Padre": padres[nodo] if padres[nodo] is not None else "-",
            "Acción": "objetivo alcanzado" if nodo == objetivo else "expansión",
        })
        if nodo == objetivo:
            encontrado = True
            break
        for vecino, _ in grafo.get(nodo, []):
            if vecino not in descubiertos:
                descubiertos.add(vecino)
                padres[vecino] = nodo
                contador += 1
                heapq.heappush(frontera, (heuristica[vecino], contador, vecino))
    camino = _reconstruir(padres, inicio, objetivo) if encontrado else []
    return ResultadoBusqueda(
        algoritmo="Greedy",
        exito=encontrado,
        camino=camino,
        costo=_costo_camino(grafo, camino) if camino else None,
        pasos=max(len(camino) - 1, 0),
        expandidos=expandidos,
        frontera_max=max_frontera,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion="objetivo alcanzado" if encontrado else "sin camino (frontera vacía)",
        traza=traza,
        notas=["Prioriza solo h(n): no garantiza el menor costo."],
    )


def a_estrella(grafo: Grafo, inicio: str, objetivo: str, heuristica: dict[str, float]) -> ResultadoBusqueda:
    if inicio not in grafo or objetivo not in grafo:
        return _resultado_vacio("A*", inicio, objetivo, "Inicio u objetivo ausente en el grafo")
    if set(grafo) - set(heuristica):
        return _resultado_vacio("A*", inicio, objetivo, "h(n) incompleta: no se puede ejecutar A*")
    inicio_tiempo = time.perf_counter()
    contador = 0
    g_inicio = 0.0
    frontera: list[tuple[float, int, str, float]] = [
        (heuristica[inicio], 0, inicio, g_inicio)
    ]
    mejor_g: dict[str, float] = {inicio: g_inicio}
    padres: dict[str, str | None] = {inicio: None}
    expandidos: list[str] = []
    expandidos_con_g: set[tuple[str, float]] = set()
    traza: list[dict[str, Any]] = []
    max_frontera = 1
    encontrado = False
    while frontera:
        max_frontera = max(max_frontera, len(frontera))
        f_actual, _, nodo, g_actual = heapq.heappop(frontera)
        if g_actual > mejor_g.get(nodo, math.inf) + 1e-12:
            continue
        clave = (nodo, round(g_actual, 9))
        if clave in expandidos_con_g:
            continue
        expandidos_con_g.add(clave)
        expandidos.append(nodo)
        h_actual = heuristica[nodo]
        actualizaciones: list[str] = []
        traza.append({
            "Paso": len(expandidos),
            "Nodo expandido": nodo,
            "Frontera": _fmt_frontera([f"{n}(f={f:g})" for f, _, n, _ in sorted(frontera)]),
            "g(n)": round(g_actual, 4),
            "h(n)": round(h_actual, 4),
            "f(n)": round(f_actual, 4),
            "Actualización de padres": "-",
            "Acción": "objetivo alcanzado" if nodo == objetivo else "expansión",
        })
        if nodo == objetivo:
            encontrado = True
            break
        for vecino, costo in grafo.get(nodo, []):
            candidato = g_actual + costo
            if candidato < mejor_g.get(vecino, math.inf) - 1e-12:
                anterior = mejor_g.get(vecino)
                mejor_g[vecino] = candidato
                padres[vecino] = nodo
                contador += 1
                heapq.heappush(frontera, (candidato + heuristica[vecino], contador, vecino, candidato))
                viejo = f"{anterior:g}" if anterior is not None else "∞"
                actualizaciones.append(f"{vecino}: g {viejo} → {candidato:g}, padre {nodo}")
        traza[-1]["Actualización de padres"] = "; ".join(actualizaciones) or "-"
    camino = _reconstruir(padres, inicio, objetivo) if encontrado else []
    return ResultadoBusqueda(
        algoritmo="A*",
        exito=encontrado,
        camino=camino,
        costo=mejor_g.get(objetivo) if encontrado else None,
        pasos=max(len(camino) - 1, 0),
        expandidos=expandidos,
        frontera_max=max_frontera,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion="objetivo alcanzado" if encontrado else "sin camino (frontera vacía)",
        traza=traza,
        notas=[
            "Ordena por f(n)=g(n)+h(n); se permiten reaperturas si la heurística es admisible pero no consistente."
        ],
    )


def hill_climbing(
    estados: list[Any],
    vecinos_fn: Callable[[Any], list[Any]],
    valor_inicial_fn: Callable[[Any], float],
    valor_movimiento_fn: Callable[[Any, Any], float],
    inicio: Any,
    sentido: str,
    permitir_laterales: bool,
    max_iter: int,
    reinicios: int,
    semilla: int,
    nota_evaluacion: str,
) -> ResultadoOptimizacion:
    """Búsqueda local con evaluaciones locales, laterales y reinicios."""
    inicio_tiempo = time.perf_counter()
    rng = random.Random(semilla)
    mejor_estado = inicio
    mejor_valor = valor_inicial_fn(inicio)
    evaluaciones = 0
    iteraciones = 0
    reinicios_realizados = 0
    traza: list[dict[str, Any]] = []
    convergencia: list[float] = [mejor_valor]
    usados: list[Any] = [inicio]
    mejor_es = (lambda a, b: a > b) if sentido == "max" else (lambda a, b: a < b)
    motivo_final = "límite de iteraciones"
    estado = inicio
    valor_actual = valor_inicial_fn(inicio)

    while True:
        visitados_run = {estado}
        motivo_run = "límite de iteraciones"
        for _ in range(max(1, max_iter)):
            iteraciones += 1
            candidatos = [v for v in vecinos_fn(estado) if v not in visitados_run]
            pares = [(v, valor_movimiento_fn(estado, v)) for v in candidatos]
            evaluaciones += len(pares)
            if not pares:
                motivo_run = "meseta: no hay vecinos nuevos"
                break
            elegido, valor_elegido = max(pares, key=lambda p: p[1]) if sentido == "max" else min(pares, key=lambda p: p[1])
            if mejor_es(valor_elegido, mejor_valor):
                mejor_valor = valor_elegido
                mejor_estado = elegido
            convergencia.append(mejor_valor)
            if mejor_es(valor_elegido, valor_actual):
                tipo = "mejora"
            elif abs(valor_elegido - valor_actual) < 1e-12 and permitir_laterales:
                tipo = "movimiento lateral"
            else:
                motivo_run = "óptimo local / meseta (ningún vecino mejora)"
                traza.append({
                    "Paso": iteraciones,
                    "Estado": str(estado),
                    "Vecinos evaluados": "; ".join(f"{v}={val:g}" for v, val in pares) or "-",
                    "Movimiento elegido": "-",
                    "Tipo": motivo_run,
                    "Mejor valor conocido": round(mejor_valor, 4),
                    "Sentido": sentido,
                    "Evaluaciones acumuladas": evaluaciones,
                })
                break
            traza.append({
                "Paso": iteraciones,
                "Estado": str(estado),
                "Vecinos evaluados": "; ".join(f"{v}={val:g}" for v, val in pares) or "-",
                "Movimiento elegido": str(elegido),
                "Tipo": tipo,
                "Mejor valor conocido": round(mejor_valor, 4),
                "Sentido": sentido,
                "Evaluaciones acumuladas": evaluaciones,
            })
            estado = elegido
            valor_actual = valor_elegido
            visitados_run.add(estado)
        else:
            motivo_run = "límite de iteraciones"

        if reinicios_realizados >= reinicios:
            motivo_final = motivo_run + "; reinicios agotados"
            break
        disponibles = [e for e in estados if e not in usados]
        if not disponibles:
            motivo_final = motivo_run + "; no hay estados nuevos para reiniciar"
            break
        estado = rng.choice(disponibles)
        usados.append(estado)
        valor_actual = valor_inicial_fn(estado)
        reinicios_realizados += 1
        if mejor_es(valor_actual, mejor_valor):
            mejor_valor = valor_actual
            mejor_estado = estado
        convergencia.append(mejor_valor)
        traza.append({
            "Paso": iteraciones,
            "Estado": str(estado),
            "Vecinos evaluados": "-",
            "Movimiento elegido": str(estado),
            "Tipo": "reinicio",
            "Mejor valor conocido": round(mejor_valor, 4),
            "Sentido": sentido,
            "Evaluaciones acumuladas": evaluaciones,
        })

    return ResultadoOptimizacion(
        algoritmo="Hill Climbing",
        mejor_estado=mejor_estado,
        mejor_valor=mejor_valor,
        evaluaciones=evaluaciones,
        iteraciones=iteraciones,
        generaciones=0,
        reinicios=reinicios_realizados,
        convergencia=convergencia,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion=motivo_final,
        traza=traza,
        notas=[
            nota_evaluacion,
            "El mejor valor es local: la técnica no demuestra optimalidad global.",
        ],
        sentido=sentido,
    )


def algoritmo_genetico(
    valores: list[float],
    dominio: dict[str, float],
    sentido: str,
    poblacion: int,
    generaciones: int,
    mutacion: float,
    elitismo: int,
    semilla: int,
) -> ResultadoOptimizacion:
    inicio_tiempo = time.perf_counter()
    rng = random.Random(semilla)
    n = len(valores)
    poblacion = max(2, min(int(poblacion), 200))
    generaciones = max(1, min(int(generaciones), 500))
    elitismo = max(0, min(int(elitismo), poblacion - 1))
    mejor_es = (lambda a, b: a > b) if sentido == "max" else (lambda a, b: a < b)
    individuos = [rng.randrange(n) for _ in range(poblacion)]
    evaluaciones = 0
    mejor_indice = individuos[0]
    mejor_valor = valores[mejor_indice]
    convergencia: list[float] = []
    traza: list[dict[str, Any]] = []
    sin_mejora = 0
    motivo = f"límite de {generaciones} generaciones"

    def fitness(indice: int) -> float:
        return valores[indice]

    for generacion in range(1, generaciones + 1):
        puntajes = [(i, fitness(i)) for i in individuos]
        evaluaciones += len(puntajes)
        mejor_gen, valor_gen = max(puntajes, key=lambda p: p[1]) if sentido == "max" else min(puntajes, key=lambda p: p[1])
        promedio = sum(v for _, v in puntajes) / len(puntajes)
        if mejor_es(valor_gen, mejor_valor):
            mejor_valor = valor_gen
            mejor_indice = mejor_gen
            sin_mejora = 0
        else:
            sin_mejora += 1
        convergencia.append(mejor_valor)
        traza.append({
            "Generación": generacion,
            "Mejor fitness": round(valor_gen, 4),
            "Fitness promedio": round(promedio, 4),
            "Tamaño de población": len(individuos),
            "Evaluaciones acumuladas": evaluaciones,
            "Mejor solución (valor del dominio)": round(dominio["min"] + mejor_gen * dominio["paso"], 4),
        })
        if sin_mejora >= 8 and generacion >= 8:
            motivo = "convergencia (8 generaciones sin mejora)"
            break
        ordenados = sorted(puntajes, key=lambda p: p[1], reverse=sentido == "max")
        siguiente = [i for i, _ in ordenados[:elitismo]]
        while len(siguiente) < poblacion:
            padres = [rng.choice(individuos) for _ in range(3)]
            p1 = padres[0]
            p2 = max(padres, key=lambda i: valores[i]) if sentido == "max" else min(padres, key=lambda i: valores[i])
            hijo = int(round((p1 + p2) / 2))
            if rng.random() < mutacion:
                hijo += rng.choice([-1, 1])
            hijo = max(0, min(n - 1, hijo))
            siguiente.append(hijo)
        individuos = siguiente

    mejor_valor_final = valores[mejor_indice]
    return ResultadoOptimizacion(
        algoritmo="Genético",
        mejor_estado=dominio["min"] + mejor_indice * dominio["paso"],
        mejor_valor=mejor_valor_final,
        evaluaciones=evaluaciones,
        iteraciones=0,
        generaciones=len(convergencia),
        reinicios=0,
        convergencia=convergencia,
        tiempo_ms=(time.perf_counter() - inicio_tiempo) * 1000,
        terminacion=motivo,
        traza=traza,
        notas=[
            "Codificación: cada individuo es un valor del dominio (índice en valores_objetivo).",
            "Cada hijo promedia un individuo al azar con el mejor de tres elegidos al azar (torneo).",
            f"Mutación ±paso con probabilidad {mutacion:g}.",
            f"Elitismo: {elitismo} individuos; semilla {semilla}.",
        ],
        sentido=sentido,
    )


def _hill_graph(config: dict[str, Any], parametros: dict[str, Any]) -> ResultadoOptimizacion:
    grafo: Grafo = config["grafo"]
    estados = list(grafo)
    inicio = str(parametros.get("inicio_hc", parametros.get("inicio", estados[0])))
    if inicio not in grafo:
        inicio = estados[0]

    def valor_inicial(estado: Any) -> float:
        return 0.0

    def valor_movimiento(origen: Any, destino: Any) -> float:
        return next((c for v, c in grafo.get(origen, []) if v == destino), 0.0)

    return hill_climbing(
        estados=estados,
        vecinos_fn=lambda n: [v for v, _ in grafo.get(n, [])],
        valor_inicial_fn=valor_inicial,
        valor_movimiento_fn=valor_movimiento,
        inicio=inicio,
        sentido=config.get("sentido", "max"),
        permitir_laterales=bool(parametros.get("permitir_laterales", False)),
        max_iter=int(parametros.get("max_iter", 30)),
        reinicios=int(parametros.get("reinicios", 2)),
        semilla=int(parametros.get("semilla", 42)),
        nota_evaluacion=(
            "Cada arista u→v aporta una evaluación local f(u,v); el estado inicial vale 0. "
            "No se acumula g(n)."
        ),
    )


def _hill_paisaje(config: dict[str, Any], parametros: dict[str, Any]) -> ResultadoOptimizacion:
    dominio = config["dominio"]
    valores = config["valores_objetivo"]
    paso = dominio["paso"]

    def indice(valor: Any) -> int:
        return max(0, min(len(valores) - 1, int(round((float(valor) - dominio["min"]) / paso))))

    inicio = parametros.get("inicio_hc", dominio["min"])
    inicio = dominio["min"] + indice(inicio) * paso

    def vecinos(valor: Any) -> list[Any]:
        resultado = []
        for delta in (-paso, paso):
            candidato = round(float(valor) + delta, 10)
            if dominio["min"] - 1e-9 <= candidato <= dominio["max"] + 1e-9:
                resultado.append(candidato)
        return resultado

    def inicial(valor: Any) -> float:
        return valores[indice(valor)]

    def movimiento(_origen: Any, destino: Any) -> float:
        return valores[indice(destino)]

    return hill_climbing(
        estados=[dominio["min"] + i * paso for i in range(len(valores))],
        vecinos_fn=vecinos,
        valor_inicial_fn=inicial,
        valor_movimiento_fn=movimiento,
        inicio=inicio,
        sentido=config.get("sentido", "max"),
        permitir_laterales=bool(parametros.get("permitir_laterales", False)),
        max_iter=int(parametros.get("max_iter", 30)),
        reinicios=int(parametros.get("reinicios", 2)),
        semilla=int(parametros.get("semilla", 42)),
        nota_evaluacion="Un estado es un valor del dominio; su evaluación es valores_objetivo[índice].",
    )


def ejecutar_busqueda(nombre: str, config: dict[str, Any]) -> ResultadoBusqueda:
    grafo: Grafo = config["grafo"]
    inicio, objetivo = config["inicio"], config["objetivo"]
    if nombre == "BFS":
        return bfs(grafo, inicio, objetivo)
    if nombre == "DFS":
        return dfs(grafo, inicio, objetivo)
    if nombre == "UCS":
        return ucs(grafo, inicio, objetivo)
    if nombre == "Greedy":
        return greedy(grafo, inicio, objetivo, config.get("heuristica") or {})
    if nombre == "A*":
        return a_estrella(grafo, inicio, objetivo, config.get("heuristica") or {})
    raise ValueError(f"Algoritmo de búsqueda desconocido: {nombre}")


def ejecutar_optimizacion(nombre: str, config: dict[str, Any]) -> ResultadoOptimizacion:
    parametros = config.get("parametros", {})
    if nombre == "Hill Climbing":
        if config["kind"] == "grafo_ponderado":
            return _hill_graph(config, parametros)
        return _hill_paisaje(config, parametros)
    if nombre == "Genético":
        return algoritmo_genetico(
            valores=config["valores_objetivo"],
            dominio=config["dominio"],
            sentido=config.get("sentido", "max"),
            poblacion=int(parametros.get("poblacion", 10)),
            generaciones=int(parametros.get("generaciones", 20)),
            mutacion=float(parametros.get("mutacion", 0.2)),
            elitismo=int(parametros.get("elitismo", 1)),
            semilla=int(parametros.get("semilla", 42)),
        )
    raise ValueError(f"Algoritmo de optimización desconocido: {nombre}")


def ejecutar_experimento(algoritmos: list[str], config: dict[str, Any]) -> list[Any]:
    """Ejecuta los algoritmos del plan y devuelve resultados individuales."""
    resultados = []
    for nombre in algoritmos:
        if nombre in ("BFS", "DFS", "UCS", "Greedy", "A*"):
            resultados.append(ejecutar_busqueda(nombre, config))
        else:
            resultados.append(ejecutar_optimizacion(nombre, config))
    return resultados
