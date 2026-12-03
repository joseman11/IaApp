"""Base de conocimiento explícita y motor de inferencia IF-THEN.

Las reglas no producen un ranking universal: combinan compatibilidad técnica,
pertinencia según la meta del usuario y utilidad para contrastar una hipótesis.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

Contexto = dict[str, Any]


@dataclass(frozen=True)
class Regla:
    id: str
    nombre: str
    si: str
    entonces: str
    prioridad: int
    cuando: Callable[[Contexto], tuple[bool, str]]
    algoritmos: tuple[str, ...]
    hipotesis: str
    pregunta: str
    criterio: str
    metricas: tuple[str, ...]
    justificacion: str
    condiciones: Callable[[Contexto], list[str]]
    descartes: Callable[[Contexto], list[str]]


def _sin_descartes(ctx: Contexto) -> list[str]:
    return []


RULES: list[Regla] = [
    Regla(
        id="R1",
        nombre="Optimización con población",
        si='SI meta = "optimizar_poblacional" Y el JSON define un paisaje discreto',
        entonces=(
            "ENTONCES ejecutar Genético y Hill Climbing sobre LA MISMA función objetivo; "
            "explicitar la codificación (cada individuo es un valor del dominio) y la semilla."
        ),
        prioridad=100,
        cuando=lambda c: (
            c["meta"] == "optimizar_poblacional" and c["kind"] == "optimizacion",
            f'meta={c["meta"]}, kind={c["kind"]}',
        ),
        algoritmos=("Genético", "Hill Climbing"),
        hipotesis=(
            "El algoritmo genético explorará más soluciones que Hill Climbing y podrá obtener mejor "
            "fitness, a costa de más evaluaciones; con la misma semilla la comparación es reproducible."
        ),
        pregunta=(
            "¿La búsqueda poblacional supera a la búsqueda local sobre la misma función objetivo, "
            "y a qué costo computacional?"
        ),
        criterio="fitness",
        metricas=("mejor fitness", "evaluaciones", "generaciones/iteraciones", "reinicios", "tiempo (ms)"),
        justificacion=(
            "Ambos optimizan exactamente la misma función: el genético mantiene una población y aplica "
            "selección, cruce y mutación; Hill Climbing explora solo vecinos del estado actual. "
            "Sin codificación compartida y semilla, la comparación no sería interpretable."
        ),
        condiciones=lambda c: [
            "Mismo paisaje discreto y mismo sentido de optimización",
            "Codificación común: un individuo/estado = un valor del dominio",
            f'Semilla declarada: {c["parametros"].get("semilla", 42)}',
        ],
        descartes=lambda c: [
            "BFS/DFS/UCS/Greedy/A*: resuelven caminos, no maximizan esta función objetivo"
        ],
    ),
    Regla(
        id="R2",
        nombre="Optimización local",
        si='SI meta = "optimizar_local" Y hay evaluaciones locales (grafo ponderado o paisaje)',
        entonces="ENTONCES ejecutar Hill Climbing con dirección, laterales, reinicios y límite declarados.",
        prioridad=95,
        cuando=lambda c: (
            c["meta"] == "optimizar_local" and c["kind"] in ("grafo_ponderado", "optimizacion"),
            f'meta={c["meta"]}, kind={c["kind"]}',
        ),
        algoritmos=("Hill Climbing",),
        hipotesis=(
            "Hill Climbing mejorará el valor local hasta un óptimo local o meseta; permitir laterales "
            "y reinicios aumentará el mejor valor conocido a costa de más evaluaciones."
        ),
        pregunta="¿Hasta dónde mejora la búsqueda local y cuándo se detiene?",
        criterio="fitness",
        metricas=("mejor valor", "evaluaciones", "iteraciones", "reinicios", "tiempo (ms)", "terminación"),
        justificacion=(
            "Los números de transición se tratan como evaluaciones locales f(u,v), nunca como costo "
            "acumulado g(n). En el paisaje discreto la evaluación es valores_objetivo[candidato]. "
            "El resultado es local: no demuestra optimalidad global."
        ),
        condiciones=lambda c: [
            "Sentido: " + ("maximizar" if c["sentido"] == "max" else "minimizar"),
            f'Laterales: {"sí" if c["permitir_laterales"] else "no"}, reinicios: {c["reinicios"]}',
            f'Límite por ejecución: {c["max_iter"]} iteraciones, semilla {c["semilla"]}',
        ],
        descartes=lambda c: [
            "UCS/A*: optimizan g(n), una magnitud distinta de la evaluación local de esta práctica",
            "Genético: pertenece a otro experimento salvo que se pida optimización poblacional",
        ],
    ),
    Regla(
        id="R3",
        nombre="Costo mínimo con heurística",
        si='SI meta = "costo_minimo" Y costos >= 0 Y h(n) usable',
        entonces=(
            "ENTONCES recomendar A*; contrastar UCS y Greedy; explicar g(n), h(n) y g(n)+h(n) "
            "y declarar las condiciones de optimalidad."
        ),
        prioridad=90,
        cuando=lambda c: (
            c["meta"] == "costo_minimo" and c["costos_no_negativos"] and c["h_usable"],
            f'meta={c["meta"]}, costos_no_negativos={c["costos_no_negativos"]}, h usable={c["h_usable"]}',
        ),
        algoritmos=("A*", "UCS", "Greedy"),
        hipotesis=(
            "A* alcanzará el mismo costo óptimo que UCS con menos expansiones si h(n) es admisible; "
            "Greedy expandirá menos pero podrá devolver una ruta más costosa."
        ),
        pregunta=(
            "¿Informar h(n) reduce el esfuerzo de búsqueda sin perder el costo óptimo y qué ocurre "
            "si solo se usa h(n)?"
        ),
        criterio="costo",
        metricas=("costo total", "pasos", "nodos expandidos", "tiempo (ms)", "éxito"),
        justificacion=(
            "UCS ordena por g(n) y garantiza optimalidad con costos no negativos; A* ordena por "
            "f(n)=g(n)+h(n) y Greedy por h(n). A* garantiza el óptimo de grafo con h admisible y "
            "consistente (o admisible con reapertura de nodos); el óptimo de árbol requiere admisibilidad."
        ),
        condiciones=lambda c: [
            "Costos no negativos",
            "h(n) para todos los nodos, origen " + str(c["heuristica_origen"]),
            "Admisibilidad: " + _estado_h(c["h_admissible"]) + "; consistencia: " + _estado_h(c["h_consistente"]),
        ],
        descartes=lambda c: [
            "BFS/DFS: no usan costos; sirven solo como referencia de pasos, no de costo"
        ],
    ),
    Regla(
        id="R4",
        nombre="Evaluar heurísticas",
        si='SI meta = "evaluar_heuristicas" Y h(n) usable',
        entonces="ENTONCES ejecutar Greedy y A*, con UCS como línea base sin heurística.",
        prioridad=88,
        cuando=lambda c: (
            c["meta"] == "evaluar_heuristicas" and c["h_usable"],
            f'meta={c["meta"]}, h usable={c["h_usable"]}',
        ),
        algoritmos=("Greedy", "A*", "UCS"),
        hipotesis=(
            "Greedy será el que menos nodos expande, pero su ruta no está garantizada como óptima; "
            "A* equilibrará expansión y costo; UCS no usará h(n) y servirá de referencia."
        ),
        pregunta="¿Qué información aporta h(n) por sí sola y qué aporta al combinarla con g(n)?",
        criterio="expandidos",
        metricas=("nodos expandidos", "costo total", "pasos", "tiempo (ms)", "éxito"),
        justificacion=(
            "Greedy prioriza h(n) (estimación); A* prioriza f(n)=g(n)+h(n) (estimación + costo ya pagado); "
            "UCS prioriza g(n). El contraste aísla el efecto de cada componente."
        ),
        condiciones=lambda c: [
            "Mismo destino para el que se definió h(n)",
            "Origen de h(n): " + str(c["heuristica_origen"]),
            "Admisibilidad: " + _estado_h(c["h_admissible"]) + "; consistencia: " + _estado_h(c["h_consistente"]),
        ],
        descartes=lambda c: [
            "BFS/DFS: no permiten observar el efecto de h(n)"
        ],
    ),
    Regla(
        id="R5",
        nombre="Menor número de pasos",
        si='SI meta = "pocos_pasos" Y existe estructura de búsqueda',
        entonces="ENTONCES ejecutar BFS y contrastar DFS por orden de expansión y longitud de ruta.",
        prioridad=85,
        cuando=lambda c: (
            c["meta"] == "pocos_pasos" and c["grafo_disponible"],
            f'meta={c["meta"]}, grafo disponible={c["grafo_disponible"]}',
        ),
        algoritmos=("BFS", "DFS"),
        hipotesis=(
            "BFS encontrará una ruta con el mínimo número de aristas; DFS podrá expandir un orden "
            "muy distinto y devolver una ruta más larga."
        ),
        pregunta="¿El orden de exploración afecta la longitud de la ruta cuando todos los pasos valen igual?",
        criterio="pasos",
        metricas=("pasos", "nodos expandidos", "tiempo (ms)", "éxito"),
        justificacion=(
            "BFS explora por niveles y es óptimo en número de aristas con costos unitarios; DFS "
            "profundiza primero y es sensible al orden de los vecinos. El criterio es pasos, no costo."
        ),
        condiciones=lambda c: [
            "Costo unitario declarado" if c["costos_unitarios"] else "Longitud = número de aristas, independiente del peso",
            "Mismo inicio, destino y sentido de las aristas",
        ],
        descartes=lambda c: [
            "UCS: si los costos son heterogéneos responde a otra pregunta (costo mínimo)",
            "Greedy/A*: requieren h(n) y no optimizan pasos por sí solos",
        ],
    ),
    Regla(
        id="R6",
        nombre="Comparar exploración",
        si='SI meta = "explorar" Y existe estructura de búsqueda',
        entonces="ENTONCES ejecutar BFS y DFS; añadir UCS cuando los costos sean no negativos.",
        prioridad=80,
        cuando=lambda c: (
            c["meta"] == "explorar" and c["grafo_disponible"],
            f'meta={c["meta"]}, grafo disponible={c["grafo_disponible"]}',
        ),
        algoritmos=("BFS", "DFS", "UCS"),
        hipotesis=(
            "La frontera y el orden de expansión diferirán marcadamente: BFS por niveles, DFS por "
            "profundidad y UCS por costo acumulado."
        ),
        pregunta="¿Cómo cambian la frontera y el orden de expansión según la política de selección?",
        criterio="expandidos",
        metricas=("nodos expandidos", "tamaño máximo de frontera", "pasos", "costo total", "tiempo (ms)"),
        justificacion=(
            "El objetivo es observar el comportamiento de la frontera, no elegir un ganador único. "
            "Se documenta cada política para interpretar las trazas."
        ),
        condiciones=lambda c: [
            "Misma instancia, inicio y destino",
            "Frontera máxima usada como indicador complementario de memoria",
        ],
        descartes=lambda c: [
            "Greedy/A*: no se evalúa h(n) en este experimento"
        ],
    ),
    Regla(
        id="R7",
        nombre="Costo mínimo sin heurística",
        si='SI meta = "costo_minimo" Y costos >= 0 Y NO hay h(n) usable',
        entonces="ENTONCES ejecutar UCS; contrastar BFS/DFS para observar el efecto de ignorar pesos.",
        prioridad=75,
        cuando=lambda c: (
            c["meta"] == "costo_minimo" and c["costos_no_negativos"] and not c["h_usable"],
            f'meta={c["meta"]}, costos no negativos={c["costos_no_negativos"]}, sin h usable',
        ),
        algoritmos=("UCS", "BFS", "DFS"),
        hipotesis=(
            "UCS obtendrá el menor costo total cuando los pesos sean heterogéneos; BFS/DFS podrán "
            "tener menos pasos pero un costo mayor."
        ),
        pregunta="¿Ignorar los pesos cambia la calidad de la ruta aunque se llegue al mismo destino?",
        criterio="costo",
        metricas=("costo total", "pasos", "nodos expandidos", "tiempo (ms)", "éxito"),
        justificacion=(
            "UCS es óptimo en costo con aristas no negativas. BFS y DFS son líneas base que permiten "
            "separar 'menos pasos' de 'menor costo'. No se inventa h(n) en grafos generales."
        ),
        condiciones=lambda c: [
            "Costos no negativos verificados",
            "Costo unitario asumido" if c["costos_unitarios"] else "Costos leídos del JSON",
        ],
        descartes=lambda c: [
            "Greedy/A*: no hay h(n) para el destino declarado; se requiere información adicional"
        ],
    ),
    Regla(
        id="R8",
        nombre="Heurística solicitada sin datos",
        si='SI meta = "evaluar_heuristicas" Y NO hay h(n) usable',
        entonces=(
            "ENTONCES no ejecutar Greedy/A*: ofrecer cargar h(n) o, en laberinto, calcular Manhattan; "
            "si se declara 'sin heurística', usar UCS como alternativa válida."
        ),
        prioridad=70,
        cuando=lambda c: (
            c["meta"] == "evaluar_heuristicas" and not c["h_usable"],
            f'meta={c["meta"]}, sin h usable',
        ),
        algoritmos=("UCS", "BFS"),
        hipotesis="Sin h(n) no es posible evaluar heurísticas; la ejecución alternativa servirá como línea base.",
        pregunta="¿Qué datos adicionales se necesitan para evaluar heurísticas?",
        criterio="costo",
        metricas=("costo total", "pasos", "nodos expandidos", "tiempo (ms)"),
        justificacion=(
            "La recomendación depende de los datos: ante ausencia de h(n) se pide aclaración o se "
            "propone una técnica compatible. No se inventa una heurística en un grafo general."
        ),
        condiciones=lambda c: ["Sin h(n): se documenta el dato faltante"],
        descartes=lambda c: ["Greedy y A*: requieren h(n) para todos los nodos respecto del destino"],
    ),
    Regla(
        id="R9",
        nombre="Optimización sin esquema",
        si='SI meta es de optimización Y el JSON no describe evaluaciones/paisaje',
        entonces="ENTONCES solicitar un grafo ponderado o un esquema de optimización; no ejecutar nada.",
        prioridad=65,
        cuando=lambda c: (
            c["meta"].startswith("optimizar") and c["kind"] not in ("grafo_ponderado", "optimizacion"),
            f'meta={c["meta"]}, kind={c["kind"]}',
        ),
        algoritmos=(),
        hipotesis="No hay hipótesis comprobable: faltan valores de evaluación de la función objetivo.",
        pregunta="¿Qué candidatos y qué función objetivo se deben optimizar?",
        criterio="fitness",
        metricas=(),
        justificacion="Sin función objetivo no hay optimización posible.",
        condiciones=lambda c: ["Se requiere archivo con dominio y valores_objetivo o grafo ponderado"],
        descartes=lambda c: ["Todas las técnicas: faltan datos de evaluación"],
    ),
    Regla(
        id="R10",
        nombre="Por defecto",
        si="SI no aplica ninguna regla anterior",
        entonces="ENTONCES ejecutar BFS y DFS como línea base verificable.",
        prioridad=0,
        cuando=lambda c: (True, "regla por defecto"),
        algoritmos=("BFS", "DFS"),
        hipotesis="Se obtiene una línea base de búsqueda con traza completa.",
        pregunta="¿Qué comportamiento muestra la búsqueda básica sobre esta instancia?",
        criterio="pasos",
        metricas=("pasos", "nodos expandidos", "tiempo (ms)", "éxito"),
        justificacion="Alternativa válida ante datos insuficientes para una recomendación más específica.",
        condiciones=lambda c: ["Condiciones mínimas: mismo inicio y destino"],
        descartes=lambda c: [],
    ),
]


def _estado_h(valor: bool | None) -> str:
    if valor is None:
        return "no verificada (documentar antes de afirmar optimalidad)"
    return "verificada" if valor else "NO cumplida"


def _contexto(config: dict[str, Any]) -> Contexto:
    grafo = config.get("grafo")
    costos = [c for aristas in (grafo or {}).values() for _, c in aristas]
    parametros = config.get("parametros", {})
    return {
        "kind": config["kind"],
        "meta": config["objetivo_usuario"],
        "grafo_disponible": grafo is not None,
        "costos_no_negativos": all(c >= 0 for c in costos) if costos else True,
        "costos_unitarios": bool(config.get("costos_unitarios")),
        "h_usable": config.get("heuristica") is not None,
        "heuristica_origen": config.get("heuristica_origen"),
        "h_admissible": config.get("heuristica_admissible"),
        "h_consistente": config.get("heuristica_consistente"),
        "sentido": config.get("sentido", "max"),
        "permitir_laterales": bool(parametros.get("permitir_laterales", False)),
        "reinicios": int(parametros.get("reinicios", 2)),
        "max_iter": int(parametros.get("max_iter", 30)),
        "semilla": int(parametros.get("semilla", 42)),
        "parametros": parametros,
    }


def compatibilidad(ctx: Contexto) -> list[dict[str, str]]:
    """Estado técnico de cada algoritmo, independientemente de la meta."""
    filas: list[dict[str, str]] = []

    def agregar(nombre: str, estado: str, motivo: str) -> None:
        filas.append({"Algoritmo": nombre, "Estado": estado, "Motivo": motivo})

    if ctx["grafo_disponible"]:
        agregar("BFS", "Compatible", "No requiere costos ni heurística.")
        agregar("DFS", "Compatible", "No requiere costos ni heurística.")
        agregar(
            "UCS",
            "Compatible" if ctx["costos_no_negativos"] else "No compatible",
            "Costos no negativos verificados." if ctx["costos_no_negativos"]
            else "Existen costos negativos: la frontera por g(n) no es válida.",
        )
        if ctx["costos_unitarios"]:
            filas[2]["Motivo"] += " Costo unitario asumido y declarado."
        agregar(
            "Greedy",
            "Compatible" if ctx["h_usable"] else "Requiere datos",
            "h(n) disponible para todos los nodos." if ctx["h_usable"]
            else "Falta h(n) respecto del destino.",
        )
        agregar(
            "A*",
            "Compatible" if ctx["h_usable"] and ctx["costos_no_negativos"] else (
                "Requiere datos" if not ctx["h_usable"] else "No compatible"
            ),
            "Requiere h(n) y costos no negativos; optimalidad solo con heurística admisible/consistente.",
        )
    else:
        for nombre in ("BFS", "DFS", "UCS", "Greedy", "A*"):
            agregar(nombre, "Requiere datos", "Se necesita un grafo o laberinto con celdas libres.")

    if ctx["kind"] == "grafo_ponderado":
        agregar("Hill Climbing", "Compatible", "Pesos interpretados como evaluaciones locales f(u,v).")
    elif ctx["kind"] == "optimizacion":
        agregar("Hill Climbing", "Compatible", "Paisaje discreto con función objetivo compartida.")
    else:
        agregar("Hill Climbing", "Requiere datos", "Sin evaluaciones locales no hay función que mejorar.")

    agregar(
        "Genético",
        "Compatible" if ctx["kind"] == "optimizacion" else "Requiere datos",
        "Requiere esquema con dominio y valores_objetivo." if ctx["kind"] != "optimizacion"
        else "Población, cruce y mutación sobre el mismo paisaje.",
    )
    return filas


def derivar(config: dict[str, Any]) -> dict[str, Any]:
    """Aplica la base de conocimiento y devuelve el plan del experimento."""
    ctx = _contexto(config)
    evaluadas = []
    for regla in RULES:
        activada, motivo = regla.cuando(ctx)
        evaluadas.append({"regla": regla, "activada": activada, "motivo": motivo})
    activas = [e for e in evaluadas if e["activada"]]
    seleccion = max(activas, key=lambda e: e["regla"].prioridad)
    regla = seleccion["regla"]
    tabla_compatibilidad = compatibilidad(ctx)
    permitidos = {f["Algoritmo"] for f in tabla_compatibilidad if f["Estado"] == "Compatible"}
    algoritmos = [a for a in regla.algoritmos if a in permitidos] or list(regla.algoritmos)

    descartes: list[dict[str, str]] = [
        {"Algoritmo": f["Algoritmo"], "Motivo": f["Motivo"]}
        for f in tabla_compatibilidad
        if f["Algoritmo"] not in algoritmos and f["Estado"] != "Compatible"
    ]
    for motivo in regla.descartes(ctx):
        cabecera, _, detalle = motivo.partition(":")
        nombres = [n.strip() for n in cabecera.split("/")]
        for nombre in nombres:
            descartes.append({"Algoritmo": nombre, "Motivo": detalle.strip()})

    return {
        "reglas": [
            {
                "id": e["regla"].id,
                "nombre": e["regla"].nombre,
                "si": e["regla"].si,
                "entonces": e["regla"].entonces,
                "activada": e["activada"],
                "motivo": e["motivo"],
            }
            for e in evaluadas
        ],
        "experimento": {
            "regla_id": regla.id,
            "regla_nombre": regla.nombre,
            "pregunta": regla.pregunta,
            "hipotesis": regla.hipotesis,
            "algoritmos": algoritmos,
            "criterio": regla.criterio,
            "metricas": list(regla.metricas),
            "justificacion": regla.justificacion,
            "condiciones_comunes": regla.condiciones(ctx),
            "descartes": descartes,
            "reglas_activadas": [e["regla"].id for e in activas],
            "compatibilidad": tabla_compatibilidad,
            "firma": config["firma"],
        },
    }
