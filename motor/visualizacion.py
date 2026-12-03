"""Figuras de rutas, expansiones, convergencia y comparación."""

from __future__ import annotations

import math
from typing import Any

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib import font_manager
from matplotlib.patches import Rectangle

TINTA = "#000000"
NARANJA = "#ff3c00"
GRIS = "#666666"
CLARO = "#e6e6e6"
PAPEL = "#ffffff"
_INSTALADAS = set(font_manager.get_font_names())
# DejaVu viene con matplotlib: cubre los símbolos de las leyendas (■ ◆ ▧).
FUENTE = [f for f in ("Inter", "Arial", "Liberation Sans") if f in _INSTALADAS] + ["DejaVu Sans"]


def _figura(tamano: tuple[float, float]) -> tuple[plt.Figure, plt.Axes]:
    fig, ax = plt.subplots(figsize=tamano)
    fig.patch.set_facecolor(PAPEL)
    ax.set_facecolor("#ffffff")
    return fig, ax


def _eje(ax: plt.Axes, titulo: str, xlabel: str = "", ylabel: str = "") -> None:
    ax.set_axisbelow(True)
    ax.grid(True, color=CLARO, linewidth=0.9, linestyle="-", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(TINTA)
    ax.spines["bottom"].set_color(TINTA)
    ax.tick_params(axis="both", colors=GRIS, labelsize=9, length=3)
    ax.set_title(titulo, loc="left", fontsize=12, fontfamily=FUENTE,
                 fontweight="bold", color=TINTA, pad=10)
    if xlabel:
        ax.set_xlabel(xlabel, fontsize=9, fontfamily=FUENTE, color=GRIS, labelpad=6)
    if ylabel:
        ax.set_ylabel(ylabel, fontsize=9, fontfamily=FUENTE, color=GRIS, labelpad=6)


def _color_nodo(nodo: str, inicio: str, objetivo: str,
                camino: list[str], expandidos: list[str]) -> tuple[str, str, str]:
    if nodo == inicio:
        return TINTA, "#ffffff", "s"
    if nodo == objetivo:
        return "#ffffff", TINTA, "D"
    if nodo in camino:
        return NARANJA, TINTA, "o"
    if nodo in expandidos:
        return CLARO, TINTA, "o"
    return "#ffffff", TINTA, "o"


def _orden_expansion(expandidos: list[str]) -> dict[str, int]:
    return {n: i + 1 for i, n in enumerate(expandidos)}


def figura_grafo(resultado: Any | None, config: dict[str, Any]) -> plt.Figure:
    """Grafo con lo que hizo un algoritmo; sin resultado, el grafo original."""
    grafo = config["grafo"]
    nodos = sorted(grafo)
    total = max(len(nodos), 1)
    pos = {
        nodo: (math.cos(2 * math.pi * i / total), math.sin(2 * math.pi * i / total))
        for i, nodo in enumerate(nodos)
    }
    fig, ax = _figura((8.4, 6.2))
    local = hasattr(resultado, "mejor_valor")
    if resultado is None:
        camino, expandidos, inicio, objetivo = [], [], "", ""
    elif local:
        # Hill Climbing no busca una ruta: se marcan los estados visitados y el mejor.
        camino = [str(resultado.mejor_estado)]
        expandidos = list(dict.fromkeys(str(fila["Estado"]) for fila in resultado.traza))
        inicio, objetivo = expandidos[0] if expandidos else "", ""
    else:
        camino = resultado.camino or []
        expandidos = resultado.expandidos or []
        inicio, objetivo = config["inicio"], config["objetivo"]
    orden = _orden_expansion(expandidos)
    dibujadas: set[tuple[str, str]] = set()

    for u, aristas in grafo.items():
        for v, costo in aristas:
            if not config.get("dirigido", True):
                clave = tuple(sorted((u, v)))
                if clave in dibujadas:
                    continue
                dibujadas.add(clave)
            en_ruta = any(camino[i] == u and camino[i + 1] == v for i in range(len(camino) - 1))
            color = NARANJA if en_ruta else "#b0b0b0"
            grosor = 4.0 if en_ruta else 1.1
            if config.get("dirigido", True):
                ax.annotate(
                    "",
                    xy=pos[v],
                    xytext=pos[u],
                    arrowprops=dict(
                        arrowstyle="-|>", color=color, lw=grosor, mutation_scale=12,
                        shrinkA=15, shrinkB=15, connectionstyle="arc3,rad=0.07",
                    ),
                    zorder=1,
                )
            else:
                ax.plot([pos[u][0], pos[v][0]], [pos[u][1], pos[v][1]],
                        color=color, lw=grosor, zorder=1)
            if len(nodos) <= 14 and config.get("mostrar_costos", True):
                # Fuera del punto medio: ahí se cruzan las aristas opuestas y un costo taparía a otro.
                t = 0.36
                dx, dy = pos[v][0] - pos[u][0], pos[v][1] - pos[u][1]
                curva = 2 * t * (1 - t) * 0.07 if config.get("dirigido", True) else 0
                xm = pos[u][0] + t * dx + curva * dy
                ym = pos[u][1] + t * dy - curva * dx
                ax.text(
                    xm, ym, f"{costo:g}", ha="center", va="center", fontsize=9,
                    color=GRIS, fontfamily=FUENTE, zorder=2,
                    bbox=dict(facecolor=PAPEL, edgecolor="none", pad=0.8),
                )

    for nodo, (x, y) in pos.items():
        relleno, texto, marcador = _color_nodo(
            nodo, inicio, objetivo, camino, expandidos
        )
        ax.scatter(
            x, y, s=680, marker=marcador, facecolor=relleno, edgecolor=TINTA,
            linewidths=1.6, zorder=3,
        )
        ax.text(
            x, y, nodo, ha="center", va="center", fontsize=11, fontfamily=FUENTE,
            fontweight="bold", color=texto, zorder=4,
        )
        if nodo in orden:
            ax.text(
                x, y - 0.21, f"{orden[nodo]:02d}", ha="center", va="top",
                fontsize=8.5, fontfamily=FUENTE, color=TINTA, zorder=4,
                bbox=dict(facecolor="#ffffff", edgecolor="none", pad=0.4),
            )

    ax.set_title(
        "GRAFO ORIGINAL" if resultado is None
        else f"{resultado.algoritmo.upper()} · "
        + (f"ESTADOS VISITADOS · MEJOR: {camino[0]}" if local else "RUTA Y ORDEN DE EXPANSIÓN"),
        loc="left", fontsize=12, fontfamily=FUENTE, fontweight="bold", color=TINTA, pad=12,
    )
    ax.set_xlim(-1.32, 1.32)
    ax.set_ylim(-1.45, 1.28)
    ax.set_aspect("equal")
    ax.axis("off")
    fig.text(
        0.5, 0.02,
        "" if resultado is None
        else "■ INICIO    ● MEJOR ESTADO    ● VISITADO    ○ SIN VISITAR" if local
        else "■ INICIO    ◆ META    ● RUTA    ● EXPANDIDO    ○ SIN VISITAR",
        ha="center", fontsize=9, fontfamily=FUENTE, color=GRIS,
    )
    fig.subplots_adjust(bottom=0.12, top=0.9)
    return fig


def figura_laberinto(resultado: Any, config: dict[str, Any]) -> plt.Figure:
    grilla = np.array(config["laberinto"], dtype=int)
    filas, columnas = grilla.shape
    imagen = np.ones((filas, columnas, 3), dtype=float)
    imagen[grilla == 1] = (0.0, 0.0, 0.0)
    imagen[grilla == 0] = (1.0, 1.0, 1.0)
    expandidos = resultado.expandidos or []
    camino = resultado.camino or []
    orden = _orden_expansion(expandidos)

    for nodo in expandidos:
        f, c = (int(x) for x in nodo.split(","))
        imagen[f, c] = (0.90, 0.90, 0.90)
    for nodo in camino:
        f, c = (int(x) for x in nodo.split(","))
        imagen[f, c] = (1.0, 0.235, 0.0)

    fig, ax = _figura((7.4, 6.2))
    ax.imshow(imagen, interpolation="nearest", zorder=1)
    ax.set_xticks(range(columnas))
    ax.set_yticks(range(filas))
    ax.set_xticklabels([])
    ax.set_yticklabels([])
    ax.grid(color=TINTA, linewidth=0.6, alpha=0.22, zorder=2)
    ax.tick_params(length=0)
    for spine in ax.spines.values():
        spine.set_color(TINTA)
        spine.set_linewidth(1.2)

    for nodo, numero in orden.items():
        f, c = (int(x) for x in nodo.split(","))
        ax.text(
            c, f, str(numero), ha="center", va="center", fontsize=12,
            fontfamily=FUENTE, fontweight="bold",
            color=TINTA, zorder=3,
        )

    for etiqueta, nodo, relleno, color_texto, borde in (
        ("IN", config["inicio"], (0.0, 0.0, 0.0), "#ffffff", TINTA),
        ("META", config["objetivo"], (1.0, 1.0, 1.0), TINTA, TINTA),
    ):
        f, c = (int(x) for x in nodo.split(","))
        ax.add_patch(
            Rectangle(
                (c - 0.44, f - 0.44), 0.88, 0.88, fill=False,
                edgecolor=borde, linewidth=2.2, zorder=4,
            )
        )
        ax.text(
            c, f + 0.3, etiqueta, ha="center", va="center", fontsize=9,
            fontfamily=FUENTE, fontweight="bold", color=color_texto, zorder=5,
            bbox=dict(facecolor=relleno, edgecolor="none", pad=2.0),
        )

    ax.set_title(
        f"{resultado.algoritmo.upper()} · EXPANSIÓN SOBRE LABERINTO",
        loc="left", fontsize=12, fontfamily=FUENTE, fontweight="bold", color=TINTA, pad=12,
    )
    fig.text(
        0.5, 0.02,
        "■ MURO    □ LIBRE    ▧ EXPANDIDA    ■ RUTA    □ INICIO/META",
        ha="center", fontsize=9, fontfamily=FUENTE, color=GRIS,
    )
    fig.subplots_adjust(bottom=0.12, top=0.9)
    return fig


def figura_laberinto_original(grilla: list[list[int]]) -> plt.Figure:
    """Laberinto sin recorrer, con las coordenadas que piden las preguntas."""
    filas, columnas = len(grilla), len(grilla[0])
    fig, ax = _figura((7.4, 6.2))
    ax.imshow(1 - np.array(grilla, dtype=int), cmap="gray", vmin=0, vmax=1, interpolation="nearest")
    ax.set_xticks(range(0, columnas, columnas // 20 + 1))
    ax.set_yticks(range(0, filas, filas // 20 + 1))
    ax.set_xticks(np.arange(-0.5, columnas), minor=True)
    ax.set_yticks(np.arange(-0.5, filas), minor=True)
    ax.grid(which="minor", color=TINTA, linewidth=0.6, alpha=0.22)
    ax.tick_params(which="both", length=0, colors=GRIS, labelsize=10)
    ax.set_xlabel("Columna", fontsize=10, fontfamily=FUENTE, color=GRIS, labelpad=6)
    ax.set_ylabel("Fila", fontsize=10, fontfamily=FUENTE, color=GRIS, labelpad=6)
    if max(filas, columnas) <= 10:
        for f in range(filas):
            for c in range(columnas):
                if grilla[f][c] == 0:
                    ax.text(c, f, f"{f},{c}", ha="center", va="center", fontsize=10,
                            fontfamily=FUENTE, color=TINTA)
    ax.set_title("LABERINTO ORIGINAL · FILA,COLUMNA", loc="left", fontsize=12,
                 fontfamily=FUENTE, fontweight="bold", color=TINTA, pad=12)
    fig.text(0.5, 0.01, "■ MURO    □ LIBRE", ha="center", fontsize=9, fontfamily=FUENTE, color=GRIS)
    fig.subplots_adjust(bottom=0.14, top=0.9)
    return fig


def figura_original(analisis: dict[str, Any]) -> plt.Figure | None:
    """El problema tal como viene en el archivo, antes de elegir inicio y destino."""
    if analisis.get("laberinto"):
        return figura_laberinto_original(analisis["laberinto"])
    if not analisis.get("grafo"):
        return None
    declarado = analisis.get("dirigido_declarado")
    return figura_grafo(None, {
        "grafo": analisis["grafo"],
        # Si la dirección es ambigua se dibujan las flechas escritas en el archivo.
        "dirigido": analisis.get("dirigido_detectado") != "no_dirigido" if declarado is None else declarado,
        "mostrar_costos": analisis.get("kind") == "grafo_ponderado",
    })


def figura_resultado(resultado: Any, config: dict[str, Any]) -> plt.Figure:
    if config.get("laberinto") is not None and config["kind"] == "laberinto":
        return figura_laberinto(resultado, config)
    return figura_grafo(resultado, config)


def figura_paisaje(config: dict[str, Any], resultados: list[Any]) -> plt.Figure:
    valores = config["valores_objetivo"]
    dominio = config["dominio"]
    ejes = [dominio["min"] + i * dominio["paso"] for i in range(len(valores))]
    fig, ax = _figura((8.4, 4.4))
    _eje(
        ax,
        "PAISAJE DISCRETO · MEJORES SOLUCIONES",
        "Valor del dominio (codificación de la solución)",
        "Función objetivo",
    )
    ax.plot(ejes, valores, color=TINTA, lw=2.4, marker="s", markersize=4,
            markevery=max(1, len(ejes) // 18), label="f(x)", zorder=3)
    estilos = ["--", ":", "-.", (0, (3, 2, 1, 2))]
    tonos = [NARANJA, TINTA, "#666666", "#999999"]
    marcas = ["D", "s", "^", "o"]
    for i, resultado in enumerate(resultados):
        x = float(resultado.mejor_estado)
        y = float(np.interp(x, ejes, valores))
        ax.axvline(x, linestyle=estilos[i % len(estilos)], linewidth=1.4,
                   color=tonos[i % len(tonos)], zorder=1)
        ax.plot(
            x, y, marker=marcas[i % len(marcas)], markersize=11,
            markerfacecolor=tonos[i % len(tonos)], markeredgecolor=TINTA,
            markeredgewidth=1.0, linestyle="none",
            label=f"{resultado.algoritmo}: {x:g}", zorder=4,
        )
    ax.legend(frameon=False, loc="best", prop={"family": FUENTE, "size": 9})
    fig.tight_layout()
    return fig


def figura_convergencia(resultados: list[Any]) -> plt.Figure:
    fig, ax = _figura((8.4, 4.4))
    _eje(
        ax,
        "CONVERGENCIA · MEJOR VALOR ACUMULADO",
        "Paso / generación",
        "Mejor valor objetivo",
    )
    estilos = ["-", "--", ":", "-."]
    marcas = ["o", "s", "^", "D"]
    tonos = [NARANJA, TINTA, "#666666", "#999999"]
    for i, resultado in enumerate(resultados):
        serie = getattr(resultado, "convergencia", [])
        if not serie:
            continue
        paso = max(1, len(serie) // 14)
        ax.plot(
            range(1, len(serie) + 1), serie,
            color=tonos[i % len(tonos)],
            linestyle=estilos[i % len(estilos)],
            marker=marcas[i % len(marcas)], markersize=3.5, markevery=paso,
            linewidth=2.4, label=resultado.algoritmo, zorder=3,
        )
    ax.legend(frameon=False, loc="best", prop={"family": FUENTE, "size": 9})
    fig.tight_layout()
    return fig


def figura_comparacion(tabla: pd.DataFrame, criterio: str) -> plt.Figure | None:
    mapeo = {
        "expandidos": "Nodos expandidos",
        "pasos": "Pasos",
        "costo": "Costo total",
        "fitness": "Mejor valor objetivo",
    }
    columna = mapeo.get(criterio, "Nodos expandidos")
    if columna not in tabla.columns:
        return None
    datos = tabla.dropna(subset=[columna])
    if datos.empty:
        return None

    fig, ejes = plt.subplots(1, 2, figsize=(10.4, 4.4))
    fig.patch.set_facecolor(PAPEL)
    titulos = [
        f"CRITERIO · {columna.upper()}",
        "TIEMPO (MS) · INTERPRETAR CON CAUTELA",
    ]
    columnas = [columna, "Tiempo (ms)" if "Tiempo (ms)" in tabla.columns else None]
    for indice, (ax, titulo, nombre_columna) in enumerate(zip(ejes, titulos, columnas)):
        ax.set_facecolor("#ffffff")
        if nombre_columna is None:
            ax.axis("off")
            continue
        valores = datos[nombre_columna].astype(float)
        barras = ax.bar(
            datos["Algoritmo"], valores,
            color=NARANJA if indice == 0 else TINTA,
            edgecolor="none", linewidth=0, width=0.62, zorder=3,
        )
        ax.set_axisbelow(True)
        ax.grid(axis="y", color=CLARO, linewidth=0.9, linestyle="-", zorder=0)
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        ax.spines["left"].set_color(TINTA)
        ax.spines["bottom"].set_color(TINTA)
        ax.tick_params(axis="both", colors=GRIS, labelsize=9, length=3)
        ax.set_title(titulo, loc="left", fontsize=12, fontfamily=FUENTE,
                     fontweight="bold", color=TINTA, pad=10)
        for barra in barras:
            ax.text(
                barra.get_x() + barra.get_width() / 2, barra.get_height(),
                f"{barra.get_height():g}", ha="center", va="bottom",
                fontsize=10, fontfamily=FUENTE, color=TINTA,
            )
    fig.tight_layout()
    return fig
