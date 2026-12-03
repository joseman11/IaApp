"""Carga, identificación, validación y normalización de las entradas JSON.

Reconoce los cuatro formatos del manual: lista de adyacencia simple, lista
ponderada, laberinto en matriz y esquema de optimización discreta. Lo que se
registra aquí es información *detectada*; los datos declarados por el usuario
se incorporan en ``construir_config``.
"""

from __future__ import annotations

import json
import math
from typing import Any, Iterable


def cargar_json(contenido: bytes | str) -> tuple[Any | None, str | None]:
    """Decodifica bytes o texto y devuelve ``(datos, error)``."""
    try:
        texto = contenido.decode("utf-8") if isinstance(contenido, bytes) else contenido
    except UnicodeDecodeError as exc:
        return None, f"El archivo no está codificado en UTF-8: {exc}"
    try:
        return json.loads(texto), None
    except json.JSONDecodeError as exc:
        return None, (
            f"JSON mal formado en la línea {exc.lineno}, columna {exc.colno}: {exc.msg}. "
            "Revisa comas, llaves y comillas."
        )


def _es_numero(valor: Any) -> bool:
    return isinstance(valor, (int, float)) and not isinstance(valor, bool) and math.isfinite(valor)


def _distancias_dijkstra(grafo: dict[str, list[tuple[str, float]]], origen: str) -> dict[str, float]:
    """Distancias mínimas desde ``origen``; suficiente para validar heurísticas."""
    dist = {origen: 0.0}
    pendientes: list[tuple[float, int, str]] = [(0.0, 0, origen)]
    orden = 0
    while pendientes:
        actual, _, nodo = min(pendientes)
        pendientes.remove((actual, _, nodo))
        if actual > dist.get(nodo, math.inf):
            continue
        for vecino, costo in grafo.get(nodo, []):
            candidata = actual + costo
            if candidata < dist.get(vecino, math.inf) - 1e-12:
                dist[vecino] = candidata
                orden += 1
                pendientes.append((candidata, orden, vecino))
    return dist


def _distancias_hacia(grafo: dict[str, list[tuple[str, float]]], objetivo: str) -> dict[str, float]:
    """Costo mínimo real de cada nodo al objetivo (grafo invertido)."""
    invertido: dict[str, list[tuple[str, float]]] = {n: [] for n in grafo}
    for nodo, aristas in grafo.items():
        for vecino, costo in aristas:
            invertido.setdefault(vecino, []).append((nodo, costo))
    return _distancias_dijkstra(invertido, objetivo)


def _componentes_no_dirigidas(grafo: dict[str, list[tuple[str, float]]]) -> int:
    vecinos: dict[str, set[str]] = {n: set() for n in grafo}
    for nodo, aristas in grafo.items():
        for vecino, _ in aristas:
            vecinos[nodo].add(vecino)
            vecinos.setdefault(vecino, set()).add(nodo)
    vistos: set[str] = set()
    componentes = 0
    for nodo in vecinos:
        if nodo in vistos:
            continue
        componentes += 1
        pila = [nodo]
        vistos.add(nodo)
        while pila:
            actual = pila.pop()
            for vecino in vecinos[actual]:
                if vecino not in vistos:
                    vistos.add(vecino)
                    pila.append(vecino)
    return componentes


def _es_arbol_no_dirigido(grafo: dict[str, list[tuple[str, float]]]) -> tuple[bool, int]:
    nodos = {n for n, aristas in grafo.items() for n in [n] + [v for v, _ in aristas]}
    aristas_no_dir = {
        tuple(sorted((nodo, vecino)))
        for nodo, aristas in grafo.items()
        for vecino, _ in aristas
    }
    if any(u == v for u, v in aristas_no_dir):
        return False, _componentes_no_dirigidas(grafo)
    if len(aristas_no_dir) != len(nodos) - 1:
        return False, _componentes_no_dirigidas(grafo)
    return _componentes_no_dirigidas(grafo) == 1, 1


def _evaluar_arbol_dirigido(grafo: dict[str, list[tuple[str, float]]]) -> tuple[bool, str]:
    grados_entrada = {n: 0 for n in grafo}
    for aristas in grafo.values():
        for vecino, _ in aristas:
            grados_entrada[vecino] = grados_entrada.get(vecino, 0) + 1
    raices = [n for n, g in grados_entrada.items() if g == 0]
    if len(raices) != 1:
        return False, f"se esperaba una única raíz y se encontraron {len(raices)}"
    if any(g > 1 for g in grados_entrada.values()):
        return False, "existe más de un padre para algún nodo"
    raiz = raices[0]
    visitados: set[str] = set()
    pila = [raiz]
    while pila:
        actual = pila.pop()
        if actual in visitados:
            return False, "hay un ciclo en la interpretación dirigida"
        visitados.add(actual)
        pila.extend(v for v, _ in grafo.get(actual, []))
    if visitados != set(grados_entrada):
        return False, "algunos nodos no son alcanzables desde la raíz"
    return True, f"raíz {raiz}, relación padre-hijo válida"


def _forma_adyacencia(valor: Any) -> str | None:
    """Formato de los vecinos de un nodo; ``None`` si no es ninguno de los admitidos."""
    if isinstance(valor, dict):
        return "ponderado"
    if not isinstance(valor, list):
        return None
    if not valor:
        return "vacio"
    if all(isinstance(x, str) for x in valor):
        return "simple"
    if all(isinstance(x, list) and len(x) == 2 and isinstance(x[0], str) for x in valor):
        return "pares"
    return None


def _explicar_formatos(grafo: dict[str, Any], formas: dict[str, str | None]) -> list[str]:
    """Un mensaje por cada problema cuando los nodos no comparten un formato válido."""
    nombres = {
        "simple": "lista de vecinos",
        "pares": "lista de pares [vecino, costo]",
        "ponderado": "objeto {vecino: costo}",
    }
    errores = []
    usados = {f: [n for n, forma in formas.items() if forma == f] for f in nombres}
    usados = {f: nodos for f, nodos in usados.items() if nodos}
    if len(usados) > 1:
        errores.append(
            "Formatos mezclados: "
            + "; ".join(f"{', '.join(nodos)} {'usan' if len(nodos) > 1 else 'usa'} {nombres[f]}" for f, nodos in usados.items())
            + ". Use el mismo formato en todos los nodos."
        )
    for nodo, valor in grafo.items():
        forma = formas[nodo]
        if forma is None and not isinstance(valor, list):
            errores.append(f"Los vecinos de {nodo} deben ser una lista o un objeto (se recibió {valor!r}).")
            continue
        for item in valor:
            es_par = isinstance(item, list) and len(item) == 2 and isinstance(item[0], str)
            vecino = item[0] if es_par else item
            if not isinstance(vecino, str):
                errores.append(
                    f"Vecino inválido en {nodo}: {item!r}. Debe ser el nombre de un nodo entre comillas "
                    "o un par [vecino, costo]."
                )
            elif vecino not in grafo:
                errores.append(f"Arista {nodo} -> {vecino!r}: el vecino no está declarado como nodo.")
            costo = item[1] if es_par else valor[item] if forma == "ponderado" else 0
            if not _es_numero(costo):
                errores.append(
                    f"El costo de {nodo} -> {vecino} debe ser un número finito (se recibió {costo!r})."
                )
        if forma is None and len({type(x) for x in valor}) > 1:
            errores.append(f"La lista de {nodo} mezcla nombres de nodos con otros datos.")
    return errores


def _analizar_grafo(data: dict[str, Any], resultado: dict[str, Any]) -> None:
    grafo_crudo = data.get("grafo", data)
    if not isinstance(grafo_crudo, dict) or not grafo_crudo:
        resultado["errores"].append("Se esperaba un objeto de adyacencia no vacío o una clave 'grafo'.")
        return
    por_nodo = {nodo: _forma_adyacencia(valor) for nodo, valor in grafo_crudo.items()}
    formas = set(por_nodo.values()) - {"vacio"} or {"simple"}
    if len(formas) != 1 or None in formas:
        resultado["errores"].extend(_explicar_formatos(grafo_crudo, por_nodo))
        return
    forma = next(iter(formas))
    simple = forma == "simple"

    grafo: dict[str, list[tuple[str, float]]] = {}
    for nodo, valor in grafo_crudo.items():
        if not isinstance(nodo, str) or not nodo.strip():
            resultado["errores"].append(f"Nombre de nodo inválido: {nodo!r}.")
            continue
        pares = valor.items() if forma == "ponderado" else valor
        aristas = []
        for vecino, costo in (pares if forma != "simple" else [(v, 1.0) for v in valor]):
            if not isinstance(vecino, str) or vecino not in grafo_crudo:
                resultado["errores"].append(
                    f"Arista {nodo} -> {vecino!r}: el vecino no está declarado como nodo."
                )
                continue
            if not _es_numero(costo):
                resultado["errores"].append(
                    f"El costo de {nodo} -> {vecino} debe ser un número finito (se recibió {costo!r})."
                )
                continue
            if costo < 0:
                resultado["advertencias"].append(
                    f"Costo negativo en {nodo} -> {vecino}: UCS y A* no son válidos con ese dato."
                )
            aristas.append((vecino, float(costo)))
        grafo[nodo] = aristas

    if resultado["errores"]:
        return

    resultado["grafo"] = grafo
    resultado["kind"] = "grafo_simple" if simple else "grafo_ponderado"
    resultado["hechos"].append(
        f"Lista de adyacencia {'simple' if simple else 'ponderada'} con {len(grafo)} nodos y "
        f"{sum(len(v) for v in grafo.values())} aristas dirigidas declaradas."
    )
    if simple:
        resultado["hechos"].append(
            "No hay costos explícitos: si se requiere UCS se asumirá costo unitario por arista."
        )
    else:
        negativos = [f"{u}->{v}" for u, aristas in grafo.items() for v, c in aristas if c < 0]
        resultado["hechos"].append(
            "Todos los costos son no negativos: UCS y A* son compatibles."
            if not negativos
            else f"Hay costos negativos ({', '.join(negativos)}): UCS y A* quedan descartados."
        )

    reciprocal = sum(
        1
        for u, aristas in grafo.items()
        for v, _ in aristas
        if any(w == u for w, _ in grafo.get(v, []))
    )
    simetrico = sum(
        1
        for u, aristas in grafo.items()
        for v, c in aristas
        if any(w == u and abs(c2 - c) < 1e-9 for w, c2 in grafo.get(v, []))
    )
    total = sum(len(aristas) for aristas in grafo.values())
    if total == 0:
        resultado["dirigido_detectado"] = "ambiguo"
    elif reciprocal == 0:
        resultado["dirigido_detectado"] = "dirigido"
    elif reciprocal == total and simetrico == total:
        resultado["dirigido_detectado"] = "no_dirigido"
    else:
        resultado["dirigido_detectado"] = "ambiguo"
        resultado["advertencias"].append(
            "La reciprocidad/costo de las aristas no es uniforme: la dirección del grafo es ambigua."
        )

    declarado = data.get("dirigido")
    if isinstance(declarado, bool):
        resultado["dirigido_declarado"] = declarado
        resultado["hechos"].append(
            "El archivo declara el grafo como " + ("dirigido." if declarado else "no dirigido.")
        )

    if declarado is False or (declarado is None and resultado["dirigido_detectado"] == "no_dirigido"):
        es_arbol, componentes = _es_arbol_no_dirigido(grafo)
        resultado["es_arbol"] = es_arbol
        resultado["hechos"].append(
            "Interpretado como árbol (conectado y sin ciclos)." if es_arbol
            else f"No es árbol en la interpretación no dirigida (componentes: {componentes})."
        )
    elif declarado is True:
        valido, motivo = _evaluar_arbol_dirigido(grafo)
        resultado["arbol_dirigido_valido"] = valido
        if data.get("tipo") == "arbol":
            resultado["hechos"].append(
                f"Árbol dirigido: {motivo}." if valido else f"Declarado como árbol, pero {motivo}."
            )
        elif valido:
            resultado["hechos"].append(f"Estructura compatible con árbol dirigido: {motivo}.")

    _validar_heuristica(data, grafo, resultado)


def _hay_costos_negativos(grafo: dict[str, list[tuple[str, float]]]) -> bool:
    """Con costos negativos Dijkstra no es válido, y con un ciclo negativo no termina."""
    return any(costo < 0 for aristas in grafo.values() for _, costo in aristas)


def _verificar_heuristica(
    grafo: dict[str, list[tuple[str, float]]], h: dict[str, float], objetivo: str
) -> tuple[bool | None, bool | None]:
    """Admisibilidad y consistencia de ``h`` hacia ``objetivo``; ``None`` si no se puede comprobar."""
    if _hay_costos_negativos(grafo):
        return None, None
    distancias = _distancias_hacia(grafo, objetivo)
    admisible = all(h[n] <= distancias.get(n, math.inf) + 1e-9 for n in grafo)
    consistente = h[objetivo] <= 1e-9 and all(
        h[u] <= c + h[v] + 1e-9 for u, aristas in grafo.items() for v, c in aristas
    )
    return admisible, consistente


def _validar_heuristica(
    data: dict[str, Any], grafo: dict[str, list[tuple[str, float]]], resultado: dict[str, Any]
) -> None:
    heuristica = data.get("heuristica")
    if heuristica is None:
        resultado["hechos"].append("No se proporcionó h(n) en el archivo.")
        return
    if not isinstance(heuristica, dict):
        resultado["errores"].append("'heuristica' debe ser un objeto {nodo: valor}.")
        return
    limpia: dict[str, float] = {}
    for nodo, valor in heuristica.items():
        if nodo not in grafo:
            resultado["errores"].append(f"La heurística menciona el nodo inexistente {nodo!r}.")
        elif not _es_numero(valor) or valor < 0:
            resultado["errores"].append(
                f"h({nodo}) debe ser un número finito no negativo (se recibió {valor!r})."
            )
        else:
            limpia[nodo] = float(valor)
    faltan = sorted(set(grafo) - set(limpia))
    if faltan:
        resultado["advertencias"].append(
            "Heurística incompleta; faltan "
            + ", ".join(faltan)
            + ". Greedy/A* no pueden ejecutarse hasta completarla."
        )
    resultado["heuristica_cruda"] = limpia
    if faltan:
        return
    resultado["heuristica"] = limpia
    objetivo = data.get("objetivo")
    if isinstance(objetivo, str) and objetivo in grafo:
        if abs(limpia.get(objetivo, 1.0)) > 1e-9:
            resultado["advertencias"].append(
                f"h({objetivo}) debería ser 0 para el destino declarado; se informa {limpia[objetivo]}."
            )
        if _hay_costos_negativos(grafo):
            resultado["hechos"].append("No es posible verificar la admisibilidad: hay costos negativos.")
            return
        distancias = _distancias_hacia(grafo, objetivo)
        if all(math.isfinite(distancias.get(n, math.inf)) for n in grafo):
            admisible = all(limpia[n] <= distancias.get(n, math.inf) + 1e-9 for n in grafo)
            consistente = all(
                limpia[u] <= c + limpia[v] + 1e-9 for u, aristas in grafo.items() for v, c in aristas
            )
            resultado["heuristica_admissible"] = admisible
            resultado["heuristica_consistente"] = consistente
            resultado["costo_optimo"] = distancias
            resultado["hechos"].append(
                "Heurística revisada contra el costo óptimo: "
                + ("admisible" if admisible else "NO admisible")
                + ", "
                + ("consistente" if consistente else "NO consistente")
                + "."
            )
        else:
            resultado["hechos"].append("No es posible verificar la admisibilidad: hay nodos inalcanzables.")
    else:
        resultado["hechos"].append(
            "Heurística completa, pero sin destino declarado no se puede comprobar su admisibilidad."
        )


def _analizar_laberinto(data: dict[str, Any], resultado: dict[str, Any]) -> None:
    grilla = data.get("laberinto")
    if not isinstance(grilla, list) or not grilla or not all(isinstance(fila, list) for fila in grilla):
        resultado["errores"].append("'laberinto' debe ser una matriz (lista de listas) no vacía.")
        return
    anchos = {len(fila) for fila in grilla}
    if len(anchos) != 1 or 0 in anchos:
        resultado["errores"].append(
            "La matriz del laberinto es irregular: todas las filas deben tener la misma longitud (> 0)."
        )
        return
    if not {celda for fila in grilla for celda in fila} <= {0, 1}:
        resultado["errores"].append(
            "El laberinto solo admite 0 (libre) y 1 (obstáculo); se encontraron otros valores."
        )
        return
    resultado["laberinto"] = grilla
    resultado["kind"] = "laberinto"
    libres = sum(1 for fila in grilla for celda in fila if celda == 0)
    resultado["hechos"].append(
        f"Laberinto de {len(grilla)} filas × {len(grilla[0])} columnas, {libres} celdas libres."
    )
    if libres == 0:
        resultado["errores"].append("El laberinto no tiene celdas libres.")
    resultado["movimientos_declarados"] = data.get("movimientos", "4_dir")
    for clave in ("inicio", "objetivo"):
        if clave in data and data[clave] is not None:
            resultado[clave] = data[clave]
    if isinstance(data.get("heuristica"), dict):
        resultado["heuristica_cruda"] = data["heuristica"]
        resultado["hechos"].append("Se adjuntó una heurística personalizada para el laberinto.")


def _analizar_optimizacion(data: dict[str, Any], resultado: dict[str, Any]) -> None:
    dominio = data.get("dominio")
    valores = data.get("valores_objetivo")
    if not isinstance(dominio, dict) or not {"min", "max", "paso"} <= set(dominio):
        resultado["errores"].append("Falta 'dominio' con min, max y paso en el esquema de optimización.")
        return
    if not all(_es_numero(dominio[k]) for k in ("min", "max", "paso")):
        resultado["errores"].append("min, max y paso deben ser números finitos.")
        return
    if dominio["paso"] <= 0 or dominio["max"] < dominio["min"]:
        resultado["errores"].append("El dominio es inválido: paso > 0 y max >= min son obligatorios.")
        return
    if not isinstance(valores, list) or not valores or not all(_es_numero(v) for v in valores):
        resultado["errores"].append("'valores_objetivo' debe ser una lista no vacía de números finitos.")
        return
    esperados = int(round((dominio["max"] - dominio["min"]) / dominio["paso"])) + 1
    if len(valores) != esperados:
        resultado["errores"].append(
            f"El dominio describe {esperados} candidatos, pero valores_objetivo tiene {len(valores)}."
        )
        return
    resultado["kind"] = "optimizacion"
    resultado["dominio"] = {k: float(dominio[k]) for k in ("min", "max", "paso")}
    resultado["valores_objetivo"] = [float(v) for v in valores]
    resultado["hechos"].append(
        f"Paisaje discreto con {len(valores)} candidatos, dominio [{dominio['min']}, {dominio['max']}] "
        f"paso {dominio['paso']} y función objetivo declarada."
    )


def analizar(data: Any) -> dict[str, Any]:
    """Clasifica y valida cualquier entrada admitida por el manual."""
    resultado: dict[str, Any] = {
        "valido": False,
        "errores": [],
        "advertencias": [],
        "hechos": [],
        "kind": None,
        "grafo": None,
        "laberinto": None,
        "heuristica": None,
        "heuristica_cruda": None,
        "heuristica_admissible": None,
        "heuristica_consistente": None,
        "costo_optimo": None,
        "heuristica_origen": "archivo" if isinstance(data, dict) and "heuristica" in data else None,
        "dirigido_declarado": None,
        "dirigido_detectado": None,
        "es_arbol": None,
        "arbol_dirigido_valido": None,
        "inicio": None,
        "objetivo": None,
        "dominio": None,
        "valores_objetivo": None,
        "movimientos_declarados": None,
        "costo_movimiento": None,
    }
    if not isinstance(data, dict):
        resultado["errores"].append("El JSON raíz debe ser un objeto; se recibió " + type(data).__name__ + ".")
        return resultado

    if "laberinto" in data:
        _analizar_laberinto(data, resultado)
    elif data.get("tipo") == "optimizacion" or ("dominio" in data and "valores_objetivo" in data):
        _analizar_optimizacion(data, resultado)
    else:
        _analizar_grafo(data, resultado)

    for clave in ("inicio", "objetivo"):
        if clave in data and data[clave] is not None:
            resultado[clave] = data[clave]
    if "costo_movimiento" in data:
        if _es_numero(data["costo_movimiento"]):
            resultado["costo_movimiento"] = data["costo_movimiento"]
        else:
            resultado["errores"].append("costo_movimiento debe ser un número finito.")
    resultado["valido"] = not resultado["errores"]
    return resultado


def _parsear_coordenada(valor: Any, filas: int, columnas: int, etiqueta: str) -> tuple[int, int]:
    if isinstance(valor, (list, tuple)) and len(valor) == 2:
        fila, columna = valor
    elif isinstance(valor, str):
        partes = valor.replace("(", "").replace(")", "").split(",")
        if len(partes) != 2:
            raise ValueError(f"{etiqueta}: use el formato fila,columna (por ejemplo 0,0).")
        fila, columna = partes
    else:
        raise ValueError(f"{etiqueta}: use el formato fila,columna.")
    try:
        fila, columna = int(fila), int(columna)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{etiqueta}: las coordenadas deben ser enteros.") from exc
    if not (0 <= fila < filas and 0 <= columna < columnas):
        raise ValueError(f"{etiqueta}: ({fila},{columna}) está fuera del laberinto.")
    return fila, columna


def _heuristica_malla(
    grilla: list[list[int]], objetivo: tuple[int, int], ocho: bool, costo: float
) -> dict[str, float]:
    """Distancia Manhattan (4 direcciones) o Chebyshev (8) hasta el objetivo.

    Chebyshev es la correcta porque aquí una diagonal cuesta lo mismo que un paso
    recto; la octil (diagonal a √2) sobrestimaría y A* dejaría de ser óptimo.
    """
    resultado: dict[str, float] = {}
    for f, fila in enumerate(grilla):
        for c, celda in enumerate(fila):
            if celda == 0:
                df, dc = abs(f - objetivo[0]), abs(c - objetivo[1])
                distancia = max(df, dc) if ocho else df + dc
                resultado[f"{f},{c}"] = distancia * costo
    return resultado


# Parámetros numéricos: (etiqueta, mínimo, máximo, entero).
_PARAMETROS = {
    "costo_unitario": ("El costo unitario", 0, math.inf, False),
    "costo_movimiento": ("El costo por movimiento", 0, math.inf, False),
    "poblacion": ("El tamaño de la población", 2, 200, True),
    "generaciones": ("El número de generaciones", 1, 500, True),
    "mutacion": ("La probabilidad de mutación", 0, 1, False),
    "elitismo": ("El número de élites", 0, 199, True),
    "max_iter": ("El límite de iteraciones", 1, 10_000, True),
    "reinicios": ("El número de reinicios", 0, 1_000, True),
    "semilla": ("La semilla", -math.inf, math.inf, True),
}


def _validar_parametros(respuestas: dict[str, Any]) -> None:
    for clave, (etiqueta, minimo, maximo, entero) in _PARAMETROS.items():
        if clave not in respuestas:
            continue
        valor = respuestas[clave]
        if not _es_numero(valor):
            raise ValueError(f"{etiqueta} debe ser un número.")
        if entero and valor != int(valor):
            raise ValueError(f"{etiqueta} debe ser un número entero.")
        if not minimo <= valor <= maximo:
            rango = f"entre {minimo} y {maximo}" if math.isfinite(maximo) else f"de {minimo} o más"
            raise ValueError(f"{etiqueta} debe ser {rango}.")


def construir_config(analisis: dict[str, Any], respuestas: dict[str, Any]) -> dict[str, Any]:
    """Aplica las respuestas del usuario y produce la instancia ejecutable."""
    if not analisis.get("valido"):
        raise ValueError("El archivo no superó la validación; no se puede construir la instancia.")
    _validar_parametros(respuestas)
    notas: list[str] = []
    tipo = analisis["kind"]
    config: dict[str, Any] = {
        "kind": tipo,
        "grafo": None,
        "laberinto": analisis.get("laberinto"),
        "inicio": None,
        "objetivo": None,
        "heuristica": None,
        "heuristica_origen": analisis.get("heuristica_origen"),
        "dirigido": None,
        "objetivo_usuario": respuestas.get("meta", "pocos_pasos"),
        "sentido": respuestas.get("sentido", "max"),
        "parametros": dict(respuestas),
        "dominio": analisis.get("dominio"),
        "valores_objetivo": analisis.get("valores_objetivo"),
        "costos_unitarios": False,
        "movimientos": "4_dir",
        "costo_movimiento": 1.0,
        "notas": notas,
        "firma": "",
        "heuristica_admissible": analisis.get("heuristica_admissible"),
        "heuristica_consistente": analisis.get("heuristica_consistente"),
        "costo_optimo": analisis.get("costo_optimo"),
    }

    def destino_valor(clave: str, opciones: Iterable[str] | None = None) -> Any:
        valor = respuestas.get(clave, analisis.get(clave))
        if valor in (None, ""):
            valor = list(opciones)[0] if opciones else None
        if valor is None:
            raise ValueError(f"Falta el parámetro '{clave}'.")
        if opciones and valor not in opciones:
            raise ValueError(f"El valor de '{clave}' no es válido: {valor!r}.")
        return valor

    if tipo in ("grafo_simple", "grafo_ponderado"):
        grafo = {n: list(aristas) for n, aristas in analisis["grafo"].items()}
        if tipo == "grafo_simple":
            unitario = float(respuestas.get("costo_unitario", 1))
            grafo = {n: [(v, unitario) for v, _ in aristas] for n, aristas in grafo.items()}
            config["costos_unitarios"] = True
            notas.append(f"Costo unitario asumido: {unitario:g} por arista.")
        config["inicio"] = str(destino_valor("inicio", grafo.keys()))
        config["objetivo"] = str(destino_valor("objetivo", grafo.keys()))
        declarado = analisis["dirigido_declarado"]
        if declarado is None:
            detectado = analisis["dirigido_detectado"]
            if detectado == "ambiguo":
                respuesta = respuestas.get("dirigido", "dirigido")
                if respuesta not in ("dirigido", "no_dirigido"):
                    raise ValueError("Debe declarar si el grafo es dirigido o no dirigido.")
                declarado = respuesta == "dirigido"
            else:
                declarado = detectado == "dirigido"
        config["dirigido"] = declarado
        if not declarado:
            for nodo, aristas in list(grafo.items()):
                for vecino, costo in aristas:
                    actuales = grafo.setdefault(vecino, [])
                    existente = next((c for v, c in actuales if v == nodo), None)
                    if existente is None:
                        actuales.append((nodo, costo))
                    elif abs(existente - costo) > 1e-9:
                        notas.append(
                            f"Costos discrepantes en {nodo}-{vecino}: se usa el menor ({min(existente, costo):g})."
                        )
                        for i, (v, c) in enumerate(actuales):
                            if v == nodo:
                                actuales[i] = (nodo, min(existente, costo))
        config["grafo"] = grafo
        h = analisis.get("heuristica")
        texto = respuestas.get("heuristica_texto")
        if texto and str(texto).strip():
            try:
                cargada = json.loads(texto)
                if not isinstance(cargada, dict) or not all(str(k) in grafo for k in cargada):
                    raise ValueError("El objeto debe tener solo nodos del grafo como claves.")
                if not all(_es_numero(v) and v >= 0 for v in cargada.values()):
                    raise ValueError("Todos los valores h(n) deben ser números no negativos.")
                faltan = set(grafo) - {str(k) for k in cargada}
                if faltan:
                    raise ValueError("Faltan valores de h(n) para: " + ", ".join(sorted(faltan)))
                h = {str(k): float(v) for k, v in cargada.items()}
                config["heuristica_origen"] = "cargada por el usuario"
                notas.append("Heurística cargada desde la interfaz.")
            except (json.JSONDecodeError, ValueError) as exc:
                raise ValueError(f"Heurística inválida: {exc}") from exc
        config["heuristica"] = h
        if h is not None:
            # Se comprueba contra el grafo y el destino que de verdad se van a usar.
            admisible, consistente = _verificar_heuristica(grafo, h, config["objetivo"])
            config["heuristica_admissible"] = admisible
            config["heuristica_consistente"] = consistente
            if config["objetivo"] != analisis.get("objetivo"):
                config["costo_optimo"] = None
                notas.append(
                    "El destino elegido difiere del declarado en el archivo: la heurística se volvió a comprobar "
                    f"para {config['objetivo']}."
                )
            if admisible is False:
                notas.append(
                    f"h(n) sobrestima el costo hasta {config['objetivo']}: A* no garantiza la ruta óptima."
                )

    elif tipo == "laberinto":
        grilla = analisis["laberinto"]
        filas, columnas = len(grilla), len(grilla[0])
        inicio = _parsear_coordenada(destino_valor("inicio"), filas, columnas, "Inicio")
        objetivo = _parsear_coordenada(destino_valor("objetivo"), filas, columnas, "Objetivo")
        for etiqueta, coord in (("Inicio", inicio), ("Objetivo", objetivo)):
            if grilla[coord[0]][coord[1]] == 1:
                raise ValueError(f"{etiqueta}: la celda ({coord[0]},{coord[1]}) es un obstáculo.")
        # La respuesta manda sobre el archivo.
        ocho = (respuestas.get("movimientos") or analisis.get("movimientos_declarados")) == "8_dir"
        config["movimientos"] = "8_dir" if ocho else "4_dir"
        costo = respuestas.get("costo_movimiento", analisis.get("costo_movimiento"))
        costo = 1.0 if costo is None else float(costo)
        if costo < 0:
            raise ValueError("El costo por movimiento no puede ser negativo.")
        config["costo_movimiento"] = costo
        desplazamientos = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        if ocho:
            desplazamientos += [(1, 1), (1, -1), (-1, 1), (-1, -1)]
        grafo: dict[str, list[tuple[str, float]]] = {}
        for f in range(filas):
            for c in range(columnas):
                if grilla[f][c] == 1:
                    continue
                vecinos = []
                for df, dc in desplazamientos:
                    nf, nc = f + df, c + dc
                    if not (0 <= nf < filas and 0 <= nc < columnas) or grilla[nf][nc] == 1:
                        continue
                    if ocho and df and dc and (grilla[f][nc] == 1 or grilla[nf][c] == 1):
                        continue
                    vecinos.append((f"{nf},{nc}", costo))
                grafo[f"{f},{c}"] = vecinos
        config["grafo"] = grafo
        config["dirigido"] = False
        config["inicio"] = f"{inicio[0]},{inicio[1]}"
        config["objetivo"] = f"{objetivo[0]},{objetivo[1]}"
        if respuestas.get("heuristica_auto", True):
            config["heuristica"] = _heuristica_malla(grilla, objetivo, ocho, costo)
            config["heuristica_origen"] = "distancia de Chebyshev" if ocho else "Manhattan"
            config["heuristica_admissible"] = True
            config["heuristica_consistente"] = True
            notas.append(
                "Heurística calculada automáticamente ("
                + ("distancia de Chebyshev" if ocho else "Manhattan")
                + ") y verificada como admisible/consistente para movimientos uniformes."
            )
        elif analisis.get("heuristica_cruda"):
            h = analisis["heuristica_cruda"]
            if set(grafo) - set(h) or not all(_es_numero(h[n]) and h[n] >= 0 for n in grafo):
                raise ValueError(
                    "La heurística del archivo debe dar un número no negativo a cada celda libre, "
                    'con claves "fila,columna". Corrígela o usa la automática.'
                )
            config["heuristica"] = {n: float(h[n]) for n in grafo}
            config["heuristica_admissible"], config["heuristica_consistente"] = _verificar_heuristica(
                grafo, config["heuristica"], config["objetivo"]
            )
            notas.append("Se usa la heurística del archivo, comprobada para este destino.")

    elif "inicio_hc" in respuestas:
        dominio, inicio_hc = analisis["dominio"], respuestas["inicio_hc"]
        pasos = (inicio_hc - dominio["min"]) / dominio["paso"] if _es_numero(inicio_hc) else -1
        if not 0 <= round(pasos) < len(analisis["valores_objetivo"]) or abs(pasos - round(pasos)) > 1e-6:
            raise ValueError(
                "El valor inicial debe pertenecer al dominio "
                f"({dominio['min']:g} a {dominio['max']:g}, paso {dominio['paso']:g})."
            )

    config["firma"] = json.dumps(
        {
            "kind": tipo,
            "grafo": sorted((n, sorted(v)) for n, v in (config["grafo"] or {}).items()),
            "inicio": config["inicio"],
            "objetivo": config["objetivo"],
            "objetivo_usuario": config["objetivo_usuario"],
            "movimientos": config["movimientos"],
            "costo_movimiento": config["costo_movimiento"],
            "dominio": config["dominio"],
            "valores": config["valores_objetivo"],
            "sentido": config["sentido"],
        },
        sort_keys=True,
        default=str,
    )
    return config
