"""Preguntas contextuales: solo se solicitan los parámetros que faltan."""

from __future__ import annotations

from typing import Any

OBJETIVOS = {
    "pocos_pasos": "Menor número de pasos (aristas)",
    "costo_minimo": "Menor costo total acumulado",
    "explorar": "Comparar estrategias de exploración",
    "evaluar_heuristicas": "Evaluar el efecto de h(n)",
    "optimizar_local": "Optimizar con búsqueda local (Hill Climbing)",
    "optimizar_poblacional": "Optimizar con población (algoritmo genético)",
}


def _pregunta(
    key: str,
    etiqueta: str,
    tipo: str = "select",
    opciones: list[tuple[str, Any]] | None = None,
    ayuda: str = "",
    defecto: Any = None,
    placeholder: str | None = None,
) -> dict[str, Any]:
    return {
        "key": key,
        "etiqueta": etiqueta,
        "tipo": tipo,
        "opciones": opciones or [],
        "ayuda": ayuda,
        "defecto": defecto,
        "placeholder": placeholder,
    }


def _coordenada(valor: Any, defecto: str) -> str:
    """Celda declarada en el archivo con el formato del campo: ``fila,columna``."""
    if isinstance(valor, (list, tuple)) and len(valor) == 2:
        return f"{valor[0]},{valor[1]}"
    return valor if isinstance(valor, str) and valor else defecto


def construir_preguntas(analisis: dict[str, Any], respuestas: dict[str, Any]) -> list[dict[str, Any]]:
    """Devuelve la lista de preguntas pertinentes para el estado actual."""
    if not analisis.get("valido"):
        return []
    tipo = analisis["kind"]
    objetivo = respuestas.get("meta", "pocos_pasos")
    preguntas: list[dict[str, Any]] = []

    if tipo == "optimizacion":
        opciones = [
            ("Optimizar estado a estado (Hill Climbing)", "optimizar_local"),
            ("Optimizar con población (algoritmo genético + Hill Climbing)", "optimizar_poblacional"),
        ]
    elif tipo == "grafo_ponderado":
        opciones = [
            (OBJETIVOS[k], k)
            for k in ("pocos_pasos", "costo_minimo", "explorar", "evaluar_heuristicas", "optimizar_local")
        ]
    else:
        opciones = [
            (OBJETIVOS[k], k)
            for k in ("pocos_pasos", "costo_minimo", "explorar", "evaluar_heuristicas")
        ]
    preguntas.append(
        _pregunta(
            "meta",
            "¿Qué persigues con este problema?",
            "select",
            opciones,
            "La recomendación depende de esta meta; no es un ranking universal de algoritmos.",
            "optimizar_local" if tipo == "optimizacion" else "pocos_pasos",
        )
    )

    if tipo == "laberinto":
        grilla = analisis["laberinto"]
        filas, columnas = len(grilla), len(grilla[0])
        costo_declarado = analisis.get("costo_movimiento")
        preguntas.extend(
            [
                _pregunta(
                    "inicio",
                    "Celda inicial (fila,columna)",
                    "text",
                    ayuda=f"Filas 0..{filas - 1}, columnas 0..{columnas - 1}. No puede ser pared.",
                    defecto=_coordenada(analisis.get("inicio"), "0,0"),
                    placeholder="0,0",
                ),
                _pregunta(
                    "objetivo",
                    "Celda destino (fila,columna)",
                    "text",
                    ayuda="Debe ser una celda libre; puede no existir camino.",
                    defecto=_coordenada(analisis.get("objetivo"), f"{filas - 1},{columnas - 1}"),
                    placeholder=f"{filas - 1},{columnas - 1}",
                ),
                _pregunta(
                    "movimientos",
                    "Movimientos permitidos",
                    "select",
                    [("4 direcciones (arriba/abajo/izquierda/derecha)", "4_dir"),
                     ("8 direcciones (incluye diagonales sin cruzar paredes)", "8_dir")],
                    "Con 8 direcciones la heurística automática es Chebyshev, no Manhattan.",
                    analisis.get("movimientos_declarados") or "4_dir",
                ),
                _pregunta(
                    "costo_movimiento",
                    "Costo por movimiento",
                    "number",
                    ayuda="Se aplica el mismo valor a cada desplazamiento permitido.",
                    defecto=1 if costo_declarado is None else costo_declarado,
                ),
            ]
        )
        if objetivo in ("costo_minimo", "evaluar_heuristicas"):
            preguntas.append(
                _pregunta(
                    "heuristica_auto",
                    "¿Calcular heurística automática hacia el destino?",
                    "check",
                    ayuda="Distancia Manhattan (4 dir.) o Chebyshev (8 dir.); es admisible y consistente con costo uniforme.",
                    defecto=True,
                )
            )
    elif tipo in ("grafo_simple", "grafo_ponderado"):
        nodos = list(analisis["grafo"].keys())
        preguntas.extend(
            [
                _pregunta(
                    "inicio",
                    "Nodo inicial",
                    "select",
                    [(n, n) for n in nodos],
                    defecto=analisis.get("inicio", nodos[0]),
                ),
                _pregunta(
                    "objetivo",
                    "Nodo destino",
                    "select",
                    [(n, n) for n in nodos],
                    defecto=analisis.get("objetivo", nodos[-1]),
                ),
            ]
        )
        if analisis["dirigido_declarado"] is None and analisis["dirigido_detectado"] == "ambiguo":
            preguntas.append(
                _pregunta(
                    "dirigido",
                    "¿Las conexiones son dirigidas o no dirigidas?",
                    "select",
                    [("Dirigido (la arista solo existe en ese sentido)", "dirigido"),
                     ("No dirigido (simetrizar con el menor costo)", "no_dirigido")],
                    "El formato no permite confirmar la intención: hay aristas recíprocas y no recíprocas.",
                    "dirigido",
                )
            )
        if tipo == "grafo_simple" and objetivo in ("costo_minimo", "explorar", "evaluar_heuristicas"):
            preguntas.append(
                _pregunta(
                    "costo_unitario",
                    "Costo unitario por arista (suposición declarada)",
                    "number",
                    ayuda="El archivo no tiene pesos; UCS usará este valor para todas las conexiones.",
                    defecto=1,
                )
            )
        if objetivo in ("costo_minimo", "evaluar_heuristicas") and analisis.get("heuristica") is None:
            preguntas.append(
                _pregunta(
                    "heuristica_accion",
                    "No hay h(n) usable para este destino",
                    "select",
                    [("Continuar sin heurística (UCS/BFS)", "sin_h"),
                     ("Cargar h(n) ahora en la interfaz", "cargar")],
                    "Greedy y A* se descartarán si no se proporciona h(n) para todos los nodos.",
                    "sin_h",
                )
            )
            if respuestas.get("heuristica_accion") == "cargar":
                preguntas.append(
                    _pregunta(
                        "heuristica_texto",
                        "Heurística h(n) del destino elegido",
                        "textarea",
                        ayuda='Escribe un objeto JSON, por ejemplo {"A": 5, "B": 2, "H": 0}.',
                        placeholder='{"A": 5, "B": 2, "H": 0}',
                    )
                )
        if objetivo == "optimizar_local":
            preguntas.extend(_preguntas_hill_climbing(analisis, tipo))
    else:
        if objetivo in ("optimizar_local", "optimizar_poblacional"):
            preguntas.extend(_preguntas_optimizacion(analisis, objetivo))

    return preguntas


def _preguntas_hill_climbing(analisis: dict[str, Any], tipo: str) -> list[dict[str, Any]]:
    if tipo == "grafo_ponderado":
        estado = _pregunta(
            "inicio_hc",
            "Estado inicial para Hill Climbing",
            "select",
            [(n, n) for n in analisis["grafo"].keys()],
            ayuda="Los números de las aristas se interpretan como evaluaciones locales f(u,v), no como g(n).",
            defecto=analisis.get("inicio", list(analisis["grafo"])[0]),
        )
    else:
        estado = _pregunta(
            "inicio_hc",
            "Valor inicial de la solución candidata",
            "number",
            ayuda=(
                "Desde aquí empieza Hill Climbing. Debe pertenecer al dominio "
                f"({analisis['dominio']['min']:g} a {analisis['dominio']['max']:g}, "
                f"paso {analisis['dominio']['paso']:g})."
            ),
            defecto=analisis["dominio"]["min"],
        )
        return [estado, *_limites_hill_climbing()]
    return [
        estado,
        _pregunta(
            "sentido",
            "¿Maximizar o minimizar la evaluación?",
            "select",
            [("Maximizar", "max"), ("Minimizar", "min")],
            defecto="max",
        ),
        _pregunta(
            "interpretacion_pesos",
            "Interpretación de los números",
            "select",
            [("Evaluación local del movimiento f(u,v) (no costo acumulado)", "evaluacion_local")],
            "Solo una opción: así se evita confundir la práctica de Hill Climbing con UCS/A*.",
            "evaluacion_local",
        ),
        *_limites_hill_climbing(),
        _pregunta("semilla", "Semilla aleatoria (reproducibilidad)", "number", defecto=42),
    ]


def _limites_hill_climbing() -> list[dict[str, Any]]:
    return [
        _pregunta("permitir_laterales", "Permitir movimientos laterales", "check",
                  ayuda="Acepta vecinos con el mismo valor; se evitan ciclos con una lista local de visitados.",
                  defecto=False),
        _pregunta("max_iter", "Límite de iteraciones por ejecución", "number", defecto=30),
        _pregunta("reinicios", "Número máximo de reinicios", "number",
                  ayuda="Cada reinicio parte de un estado distinto; se registran en la traza.", defecto=2),
    ]


def _preguntas_optimizacion(analisis: dict[str, Any], objetivo: str) -> list[dict[str, Any]]:
    comunes = [
        _pregunta("sentido", "¿Maximizar o minimizar la función objetivo?", "select",
                  [("Maximizar", "max"), ("Minimizar", "min")], defecto="max"),
        _pregunta("restricciones", "Restricciones declaradas (texto libre)", "text",
                  ayuda="El dominio min/max/paso ya codifica las restricciones del esquema; aquí solo se documentan.",
                  defecto="valores dentro del dominio"),
        _pregunta("semilla", "Semilla aleatoria (reproducibilidad)", "number", defecto=42),
    ]
    if objetivo == "optimizar_poblacional":
        comunes[1:1] = [
            _pregunta("poblacion", "Tamaño de la población", "number", defecto=10),
            _pregunta("generaciones", "Número de generaciones", "number", defecto=20),
            _pregunta("mutacion", "Probabilidad de mutación (0 a 1)", "number", defecto=0.2),
            _pregunta("elitismo", "Número de élites que se conservan", "number", defecto=1),
        ]
    # Hill Climbing se ejecuta en las dos metas: solo o como contraste del genético.
    comunes[-1:-1] = _preguntas_hill_climbing(analisis, "optimizacion")
    return comunes


def valor_inicial(pregunta: dict[str, Any], respuestas: dict[str, Any]) -> Any:
    key = pregunta["key"]
    if key in respuestas:
        return respuestas[key]
    return pregunta["defecto"]
