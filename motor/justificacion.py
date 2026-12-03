"""Por qué se elige un algoritmo frente a cada uno de los demás, con los datos medidos."""

from __future__ import annotations

from typing import Any

from .validacion import _hay_costos_negativos

RUTAS = ("BFS", "DFS", "UCS", "Greedy", "A*")
TODOS = (*RUTAS, "Hill Climbing", "Genético")

CRITERIOS = {
    "pasos": "menor número de pasos (aristas)",
    "costo": "menor costo total",
    "expandidos": "menor cantidad de nodos expandidos",
    "fitness": "mejor valor de la función objetivo",
}
METRICAS = {
    "pasos": "pasos",
    "costo": "costo total",
    "expandidos": "nodos expandidos",
    "fitness": "mejor valor",
    "evaluaciones": "evaluaciones de f",
}
# Con empate en el criterio y en las garantías, decide la primera de estas que difiera.
DESEMPATE = {
    "pasos": ("expandidos", "costo"),
    "costo": ("expandidos", "pasos"),
    "expandidos": ("costo", "pasos"),
    "fitness": ("evaluaciones",),
}

DIFERENCIAS = {
    frozenset(("BFS", "DFS")): (
        "BFS recorre el grafo por niveles con una cola, así que la primera ruta que encuentra tiene el mínimo "
        "de aristas. DFS baja por una rama con una pila hasta agotarla, y su ruta depende del orden de los vecinos."
    ),
    frozenset(("BFS", "UCS")): (
        "BFS cuenta aristas y no mira los pesos. UCS ordena la frontera por el costo acumulado g(n), de modo que "
        "puede preferir una ruta con más aristas si resulta más barata."
    ),
    frozenset(("DFS", "UCS")): (
        "DFS sigue una rama sin mirar los pesos y se queda con la primera ruta que llega al destino. UCS no acepta "
        "una ruta mientras quede pendiente otra con menor costo acumulado g(n)."
    ),
    frozenset(("UCS", "A*")): (
        "Los dos tienen en cuenta el costo recorrido g(n). UCS solo usa ese dato y se expande en todas las "
        "direcciones; A* le suma la estimación h(n) y orienta la búsqueda hacia el destino."
    ),
    frozenset(("UCS", "Greedy")): (
        "Usan información opuesta: UCS ordena por lo ya pagado, g(n), y Greedy solo por lo que parece faltar, h(n). "
        "Greedy puede ir directo al destino, pero no advierte que el camino elegido sea caro."
    ),
    frozenset(("A*", "Greedy")): (
        "Los dos usan h(n), pero Greedy ignora el costo ya pagado y A* ordena por f(n) = g(n) + h(n). Por eso A* "
        "puede abandonar un camino que parecía cercano cuando se vuelve caro."
    ),
    frozenset(("Genético", "Hill Climbing")): (
        "Hill Climbing mejora un solo estado pasando a su mejor vecino y puede quedarse en un óptimo local; sus "
        "reinicios lo compensan en parte. El genético evoluciona una población con selección, cruce y mutación, y "
        "explora varias zonas a la vez a cambio de más trabajo."
    ),
}

# Motivo de no ejecutar un algoritmo que sí era técnicamente compatible.
NO_EJECUTADOS = {
    ("pasos", "UCS"): "Minimiza el costo acumulado, y aquí se busca el menor número de aristas, que BFS ya garantiza.",
    ("pasos", "Greedy"): "Se guía por h(n) y no garantiza el menor número de aristas, que BFS ya garantiza.",
    ("pasos", "A*"): "Minimiza el costo acumulado con ayuda de h(n); para contar aristas BFS no necesita esos datos.",
    ("costo", "BFS"): "No mira los pesos: con costos distintos, menos aristas no significa menor costo.",
    ("costo", "DFS"): "No mira los pesos y su ruta depende del orden de los vecinos: no garantiza el menor costo.",
    ("expandidos", "BFS"): "No usa h(n), que es lo que se evalúa; la referencia sin heurística es UCS.",
    ("expandidos", "DFS"): "No usa h(n), que es lo que se evalúa; la referencia sin heurística es UCS.",
    ("expandidos", "Greedy"): "Depende de h(n), y este experimento compara estrategias sin heurística.",
    ("expandidos", "A*"): "Depende de h(n), y este experimento compara estrategias sin heurística.",
    ("fitness", "Genético"): "La meta elegida es la búsqueda local; el genético se ejecuta con la meta de población.",
}


def _numero(valor: float) -> str:
    return str(int(valor)) if float(valor).is_integer() else str(valor)


def _medidas(resultado: Any) -> dict[str, float]:
    if hasattr(resultado, "mejor_valor"):
        return {"fitness": round(resultado.mejor_valor, 4), "evaluaciones": resultado.evaluaciones}
    medidas = {"pasos": resultado.pasos, "expandidos": len(resultado.expandidos)}
    if resultado.costo is not None:
        medidas["costo"] = round(resultado.costo, 4)
    return medidas


def _garantia(nombre: str, criterio: str, config: dict[str, Any]) -> str | None:
    """Razón por la que el algoritmo asegura el óptimo del criterio; None si no lo asegura."""
    grafo = config.get("grafo") or {}
    if criterio == "pasos" and nombre == "BFS":
        return "BFS garantiza el mínimo de aristas porque agota cada nivel antes de pasar al siguiente"
    if criterio != "costo" or _hay_costos_negativos(grafo):
        return None
    if nombre == "UCS":
        return "UCS garantiza el costo mínimo porque ningún costo es negativo"
    if nombre == "A*" and config.get("heuristica_admissible"):
        return "A* garantiza el costo mínimo porque h(n) se verificó como admisible: nunca sobrestima lo que falta"
    if nombre == "BFS" and len({c for aristas in grafo.values() for _, c in aristas}) == 1:
        return "BFS garantiza aquí el costo mínimo porque todas las aristas cuestan lo mismo"
    return None


def _elegir(
    ganadores: list[str], medidas: dict[str, dict[str, float]], criterio: str, config: dict[str, Any]
) -> str:
    """Ganador del criterio; los empates se resuelven por garantía, medidas secundarias y orden del plan."""
    return min(
        ganadores,
        key=lambda n: (
            _garantia(n, criterio, config) is None,
            *(medidas[n].get(m, float("inf")) for m in DESEMPATE[criterio]),
        ),
    )


def _medicion(elegido: str, rival: str, medidas: dict[str, dict[str, float]], criterio: str) -> str:
    propias, ajenas = medidas[elegido], medidas[rival]
    partes = [
        f"{METRICAS[m].capitalize()}: {elegido} {_numero(propias[m])}, {rival} {_numero(ajenas[m])}."
        for m in (criterio, *DESEMPATE[criterio])
        if m in propias and m in ajenas
    ]
    return " ".join(partes)


def _veredicto(
    elegido: str, rival: str, medidas: dict[str, dict[str, float]], criterio: str,
    ganadores: list[str], config: dict[str, Any],
) -> str:
    propias, ajenas = medidas[elegido], medidas[rival]
    garantia, garantia_rival = (_garantia(n, criterio, config) for n in (elegido, rival))
    comunes = [m for m in DESEMPATE[criterio] if m in propias and m in ajenas]
    frases = []
    if rival not in ganadores:
        if criterio not in ajenas:
            frases.append(f"{rival} no obtuvo un resultado válido para el criterio y {elegido} sí.")
        else:
            diferencia = _numero(round(abs(propias[criterio] - ajenas[criterio]), 4))
            frases.append(
                f"Se elige {elegido} porque gana en el criterio prioritario ({CRITERIOS[criterio]}) "
                f"por una diferencia de {diferencia}."
            )
        if garantia and not garantia_rival:
            frases.append(f"No depende de este caso: {garantia}, y {rival} no ofrece esa garantía.")
        elif not garantia:
            frases.append("Es una ventaja medida en este caso; con otros datos el orden podría cambiar.")
    else:
        frases.append(f"Empatan en el criterio prioritario ({CRITERIOS[criterio]}).")
        distinta = next((m for m in comunes if propias[m] != ajenas[m]), None)
        if garantia and not garantia_rival:
            frases.append(f"Decide la garantía: {garantia}. {rival} acertó en este caso, pero no lo asegura.")
        elif distinta:
            frases.append(
                f"Se elige {elegido} porque llega al mismo resultado con menos {METRICAS[distinta]}."
                if distinta != "costo"
                else f"Se elige {elegido} porque, con el mismo esfuerzo, su ruta cuesta menos."
            )
        else:
            frases.append(
                f"También empatan en las demás medidas: {elegido} se elige solo por ir antes en el plan de la "
                f"regla, y {rival} sería igual de válido aquí."
            )
    cede = [
        f"{METRICAS[m]} ({_numero(ajenas[m])} frente a {_numero(propias[m])})"
        for m in comunes if ajenas[m] < propias[m]
    ]
    if cede:
        frases.append(f"A cambio, {rival} fue mejor en {' y '.join(cede)}, que aquí no es lo prioritario.")
    return " ".join(frases)


def _no_ejecutados(ejecutados: list[str], criterio: str, experimento: dict[str, Any]) -> list[dict[str, str]]:
    compatibilidad = {f["Algoritmo"]: f for f in experimento.get("compatibilidad", [])}
    filas = []
    for nombre in TODOS:
        if nombre in ejecutados:
            continue
        tecnica = compatibilidad.get(nombre, {})
        if criterio == "fitness" and nombre in RUTAS:
            motivo = "Busca una ruta entre dos nodos; no mejora el valor de una función objetivo."
        elif criterio != "fitness" and nombre not in RUTAS:
            motivo = "Mejora el valor de una función objetivo; no construye una ruta del inicio al destino."
        elif nombre in ("Greedy", "A*") and tecnica.get("Estado") == "Requiere datos":
            motivo = "Necesita una heurística h(n) hacia el destino y este problema no la tiene."
        elif tecnica.get("Estado", "Compatible") != "Compatible":
            motivo = tecnica["Motivo"]
        else:
            motivo = NO_EJECUTADOS.get((criterio, nombre), "La regla aplicada no lo incluye en este contraste.")
        filas.append({"Algoritmo": nombre, "Por qué no se ejecutó": motivo})
    return filas


def justificar(
    resultados: list[Any], config: dict[str, Any], experimento: dict[str, Any],
    criterio: str, ganadores: list[str],
) -> dict[str, Any]:
    """Algoritmo elegido, motivo general y comparación con cada uno de los demás."""
    medidas = {r.algoritmo: _medidas(r) for r in resultados}
    no_ejecutados = _no_ejecutados(list(medidas), criterio, experimento)
    if not ganadores:
        esfuerzo = ", ".join(f"{n}: {m['expandidos']}" for n, m in medidas.items() if "expandidos" in m)
        return {
            "elegido": None,
            "resumen": (
                "No se elige ningún algoritmo: ninguno encontró una ruta, así que no hay soluciones que comparar. "
                f"Nodos expandidos antes de agotar la búsqueda: {esfuerzo or 'n/d'}."
            ),
            "comparaciones": [],
            "no_ejecutados": no_ejecutados,
        }

    elegido = _elegir(ganadores, medidas, criterio, config)
    valor = _numero(medidas[elegido][criterio])
    garantia = _garantia(elegido, criterio, config)
    if len(medidas) == 1:
        resumen = (
            f"{elegido} es el único algoritmo que la regla {experimento.get('regla_id', '')} ejecuta para esta meta, "
            f"y obtuvo {METRICAS[criterio]} = {valor}. No se midió contra otro."
        )
        if elegido == "Hill Climbing":
            resumen += (
                " Encaja con la meta porque parte de un estado y pasa en cada iteración a su mejor vecino, usando "
                "solo evaluaciones locales; los reinicios le permiten salir de un óptimo local."
            )
    elif len(ganadores) > 1:
        resumen = (
            f"{', '.join(ganadores)} empatan con {METRICAS[criterio]} = {valor}. Se elige {elegido} por desempate: "
            "primero cuenta quién garantiza el resultado y después quién necesitó menos en las demás medidas."
        )
    else:
        resumen = (
            f"Se elige {elegido} porque el criterio es {CRITERIOS[criterio]} y obtuvo {METRICAS[criterio]} = {valor}, "
            f"el mejor de los {len(medidas)} algoritmos ejecutados."
        )
    if garantia:
        resumen += f" Además, {garantia}."
    if criterio != "fitness" and config.get("inicio") == config.get("objetivo"):
        resumen += " Ojo: el inicio y el destino son el mismo nodo; elige dos distintos para una comparación útil."
    return {
        "elegido": elegido,
        "resumen": resumen,
        "comparaciones": [
            {
                "rival": rival,
                "diferencia": DIFERENCIAS.get(
                    frozenset((elegido, rival)), "Cada uno ordena la búsqueda con una política distinta."
                ),
                "medicion": _medicion(elegido, rival, medidas, criterio),
                "veredicto": _veredicto(elegido, rival, medidas, criterio, ganadores, config),
            }
            for rival in medidas if rival != elegido
        ],
        "no_ejecutados": no_ejecutados,
    }
