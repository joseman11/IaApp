"""Genera el reporte técnico (DOCX y PDF) con evidencias de ejecuciones reales."""

from __future__ import annotations

import html
import sys
from pathlib import Path
from typing import Any

from docx import Document
from docx.shared import Inches, Pt
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from motor.algoritmos import ejecutar_experimento  # noqa: E402
from motor.comparador import comparar  # noqa: E402
from motor.experto import RULES, derivar  # noqa: E402
from motor.validacion import analizar, cargar_json, construir_config  # noqa: E402
from motor.visualizacion import (  # noqa: E402
    figura_comparacion,
    figura_convergencia,
    figura_paisaje,
    figura_resultado,
)

EVIDENCIAS = ROOT / "evidencias"


def ejecutar_caso(nombre: str, meta: str, **respuestas: Any) -> dict[str, Any]:
    datos, error = cargar_json((ROOT / "examples_json" / nombre).read_text(encoding="utf-8"))
    if error:
        raise ValueError(f"{nombre}: {error}")
    analisis = analizar(datos)
    if not analisis["valido"]:
        raise ValueError(f"{nombre}: {analisis['errores']}")
    config = construir_config(analisis, {"meta": meta, **respuestas})
    plan = derivar(config)
    resultados = ejecutar_experimento(plan["experimento"]["algoritmos"], config)
    comparacion = comparar(resultados, config, plan["experimento"], config["firma"])
    return {
        "nombre": nombre,
        "config": config,
        "plan": plan,
        "resultados": resultados,
        "comparacion": comparacion,
    }


def guardar_figura(fig: Any, nombre: str) -> str:
    ruta = EVIDENCIAS / nombre
    fig.savefig(ruta, dpi=160, bbox_inches="tight")
    import matplotlib.pyplot as plt

    plt.close(fig)
    return str(ruta.relative_to(ROOT)).replace("\\", "/")


def tabla_texto(df: Any) -> str:
    return " | ".join(str(x) for x in df.columns) + "\n" + "\n".join(
        " | ".join("" if v is None else str(v) for v in fila) for fila in df.values.tolist()
    )


def construir_bloques(casos: dict[str, dict], imagenes: dict[str, str]) -> list[tuple]:
    b: list[tuple] = []
    b.append(("title", "Sistema experto para seleccionar, ejecutar y comparar algoritmos de búsqueda y optimización"))
    b.append(("p", "Reporte técnico del proyecto integrador · interfaz React con API FastAPI · generado con evidencias de ejecuciones reales."))
    b.append(("p", "Índice: 1) objetivo, 2) arquitectura, 3) formatos JSON, 4) reglas IF–THEN, 5) experimentos, 6) métricas, 7) evidencias, 8) análisis, 9) limitaciones, 10) conclusiones, 11) referencias y 12) uso de IA."))
    b.append(("pagebreak", None))

    b.append(("h1", "1. Objetivo"))
    b.append(("p", "Construir un sistema basado en IA simbólica que reciba grafos, árboles o laberintos en JSON, identifique sus propiedades, solicite solo los parámetros ausentes, aplique reglas IF–THEN para recomendar algoritmos, ejecute experimentos con traza completa y presente comparaciones justificadas."))
    b.append(("p", "El sistema no ejecuta todas las técnicas disponibles por defecto: distingue compatibilidad técnica, pertinencia según la meta y utilidad de cada algoritmo para contrastar una hipótesis formulada antes de la ejecución."))

    b.append(("h1", "2. Arquitectura de seis módulos"))
    for titulo, texto in [
        ("Módulo 1 · Carga", "Interfaz visible de carga de .json con vista del contenido y selector de ejemplos; sin rutas escritas a mano ni edición del código."),
        ("Módulo 2 · Identificación y validación", "Clasifica lista simple, lista ponderada (incluye pares [vecino, costo]), matriz de laberinto o esquema de optimización. Rechaza JSON mal formado, filas irregulares, aristas inválidas, referencias inexistentes y tipos numéricos incorrectos. Examina reciprocidad, conectividad, ciclos y costos; verifica h(n) contra distancias óptimas calculadas por Dijkstra."),
        ("Módulo 3 · Preguntas dinámicas", "Solo pregunta lo necesario: meta, inicio/destino, dirección ambigua, costo unitario, movimientos del laberinto, h(n) faltante y parámetros de optimización. Si cambia la meta, aparecen nuevas preguntas antes de avanzar."),
        ("Módulo 4 · Inferencia simbólica", "Base de conocimiento explícita con diez reglas priorizadas. Muestra reglas activadas, compatibilidad, descartes, pregunta experimental, hipótesis, condiciones comunes y justificación."),
        ("Módulo 5 · Ejecución y trazas", "BFS, DFS, UCS, Greedy, A*, Hill Climbing y algoritmo genético. Cada algoritmo produce su propia pestaña con figura, secuencia, solución, terminación y tabla de iteraciones descargable."),
        ("Módulo 6 · Comparación", "Métricas consistentes, comprobación de condiciones, gráficas, conclusión automática con estructura criterio → resultados → favorecido → justificación → limitaciones y exportación de evidencias en JSON."),
    ]:
        b.append(("h2", titulo))
        b.append(("p", texto))

    b.append(("h1", "3. Formatos JSON"))
    b.append(("p", "Se aceptan: (a) lista de adyacencia simple {A:[B,C]}; (b) lista ponderada {A:{B:2}} o {A:[[B,2]]}; (c) laberinto en matriz con 0 libre y 1 obstáculo, con inicio/destino y movimientos 4 u 8 direcciones; y (d) esquema {tipo:optimizacion, dominio:{min,max,paso}, valores_objetivo:[...]}. Un envoltorio opcional permite 'grafo', 'heuristica', 'inicio', 'objetivo' y 'dirigido'."))
    b.append(("p", "Si el archivo no tiene costos y la meta los requiere, se declara en pantalla un costo unitario por arista. En laberintos de 4 movimientos se calcula Manhattan y con 8 movimientos distancia de Chebyshev; en grafos generales no se inventa h(n)."))

    b.append(("h1", "4. Reglas IF–THEN"))
    for regla in RULES:
        b.append(("p", f"{regla.id} · {regla.nombre}. {regla.si}. {regla.entonces} Utilidad: {regla.justificacion}"))

    b.append(("h1", "5. Diseño y justificación de los experimentos"))
    nombres = {
        "costo": "Experimento E2 · costo mínimo sin heurística",
        "heuristica": "Experimento E3 · efecto de h(n)",
        "local": "Experimento E5 · optimización local",
        "evolutivo": "Experimento E6 · optimización poblacional",
    }
    for clave, caso in casos.items():
        exp = caso["plan"]["experimento"]
        b.append(("h2", nombres[clave]))
        b.append(("p", f"Archivo: {caso['nombre']}. Regla director: {exp['regla_id']}. Pregunta: {exp['pregunta']}"))
        b.append(("p", f"Hipótesis: {exp['hipotesis']}"))
        b.append(("p", f"Algoritmos: {', '.join(exp['algoritmos'])}. Justificación: {exp['justificacion']}"))
        b.append(("p", "Condiciones comunes: " + "; ".join(exp["condiciones_comunes"]) + "."))
        b.append(("p", "Descartes: " + "; ".join(d["Algoritmo"] + " (" + d["Motivo"] + ")" for d in exp["descartes"]) + "."))

    b.append(("h1", "6. Métricas y protocolo"))
    b.append(("p", "Búsqueda: tiempo (ms), nodos expandidos, pasos, costo total, costo óptimo por Dijkstra, frontera máxima como indicador de memoria y éxito. Optimización: mejor valor objetivo, evaluaciones de f, iteraciones/generaciones, reinicios y tiempo. Las comparaciones exigen objetivo común, entradas equivalentes (misma firma), parámetros documentados, unidades homogéneas y semilla declarada."))
    b.append(("p", "Los números de transición del grafo ponderado se interpretan en Hill Climbing como evaluaciones locales f(u,v); NO se acumulan como g(n). Para comparar con el genético se usa el mismo paisaje discreto y la misma codificación: un candidato es un valor del dominio."))

    b.append(("h1", "7. Evidencias gráficas"))
    for clave, ruta in imagenes.items():
        b.append(("image", ruta, f"Figura {clave}: evidencia generada durante la ejecución real."))

    b.append(("h1", "8. Análisis de resultados"))
    for clave, caso in casos.items():
        comp = caso["comparacion"]
        b.append(("h2", nombres[clave]))
        b.append(("table", comp["tabla"]))
        b.append(("p", comp["conclusion"].replace("\n\n", " ")))
        for c in comp["justificacion"]["comparaciones"]:
            b.append(("bullet", f"Frente a {c['rival']}: {c['diferencia']} {c['medicion']} {c['veredicto']}"))
        for aviso in comp["advertencias"]:
            b.append(("bullet", aviso))

    b.append(("h1", "9. Limitaciones"))
    for texto in [
        "Los tiempos se miden en una instancia pequeña y pueden estar dominados por sobrecarga del entorno; no se generalizan a otros tamaños.",
        "A* garantiza optimalidad solo con costos no negativos y heurística admisible/consistente; si la heurística se carga en la interfaz, su admisibilidad queda sin verificar automáticamente.",
        "Hill Climbing produce óptimos locales: reinicios y movimientos laterales amplían la exploración pero no demuestran optimalidad global.",
        "El algoritmo genético depende de semilla, tamaño de población, mutación y presupuesto de evaluaciones; un empate o ausencia de ganador único es un resultado válido.",
        "Las figuras muestran el orden real de expansión, pero en grafos grandes se limita la cantidad de etiquetas para conservar legibilidad.",
    ]:
        b.append(("bullet", texto))

    b.append(("h1", "10. Conclusiones"))
    b.append(("p", "El sistema cumple el flujo obligatorio: carga y validación de JSON, preguntas contextuales, inferencia con reglas explícitas, ejecución trazable y comparación con conclusión fundamentada. Los experimentos muestran que la recomendación depende de la meta y de los datos: BFS minimiza pasos, UCS minimiza costo con pesos no negativos, A* reduce expansiones cuando h(n) es útil y Greedy sacrifica garantía de costo, mientras que Hill Climbing y el genético optimizan la misma función cuando se codifica de igual forma."))
    b.append(("p", "La evidencia se conserva en tablas de iteraciones y en el reporte JSON exportable por la interfaz, lo que permite reproducir cada decisión del motor y cada resultado numérico."))

    b.append(("h1", "11. Referencias"))
    for texto in [
        "Russell, S. y Norvig, P. (2020). Artificial Intelligence: A Modern Approach (4ª ed.). Pearson.",
        "Korf, R. E. (1985). Depth-first iterative deepening: an optimal admissible tree search. Artificial Intelligence, 27(1), 97–109.",
        "Holland, J. H. (1975). Adaptation in Natural and Artificial Systems. University of Michigan Press.",
        "Documentación oficial de React, Vite, FastAPI y matplotlib (consultada para la interfaz, la API y las visualizaciones).",
    ]:
        b.append(("bullet", texto))

    b.append(("h1", "12. Uso declarado de apoyos de IA"))
    b.append(("p", "Se utilizó un asistente de IA como apoyo para la estructuración del código, la redacción de documentación y la revisión de casos límite. Las implementaciones, ejecuciones, métricas y conclusiones incluidas en este reporte corresponden a las ejecuciones reales del sistema y fueron verificadas con los scripts tests/verificar.py y tests/verificar_api.py."))
    return b


def escribir_docx(bloques: list[tuple], ruta: Path) -> None:
    documento = Document()
    estilo = documento.styles["Normal"]
    estilo.font.name = "Calibri"
    estilo.font.size = Pt(10.5)
    for tipo, *resto in bloques:
        if tipo == "title":
            documento.add_heading(resto[0], level=0)
        elif tipo == "h1":
            documento.add_heading(resto[0], level=1)
        elif tipo == "h2":
            documento.add_heading(resto[0], level=2)
        elif tipo == "p":
            documento.add_paragraph(resto[0])
        elif tipo == "bullet":
            documento.add_paragraph(resto[0], style="List Bullet")
        elif tipo == "pagebreak":
            documento.add_page_break()
        elif tipo == "image":
            documento.add_picture(str(ROOT / resto[0]), width=Inches(6.0))
            documento.add_paragraph(resto[1], style="Caption")
        elif tipo == "table":
            df = resto[0]
            tabla = documento.add_table(rows=1, cols=len(df.columns))
            tabla.style = "Light Grid Accent 1"
            for i, columna in enumerate(df.columns):
                tabla.rows[0].cells[i].text = str(columna)
            for _, fila in df.iterrows():
                celdas = tabla.add_row().cells
                for i, valor in enumerate(fila):
                    celdas[i].text = "" if valor is None else str(valor)
    documento.save(ruta)


def escribir_pdf(bloques: list[tuple], ruta: Path) -> None:
    estilos = getSampleStyleSheet()
    cuerpo = ParagraphStyle("cuerpo", parent=estilos["BodyText"], fontSize=9,
                            leading=12, alignment=TA_JUSTIFY, spaceAfter=6)
    titulo = estilos["Title"]
    h1 = ParagraphStyle("h1", parent=estilos["Heading1"], fontSize=14, spaceBefore=12)
    h2 = ParagraphStyle("h2", parent=estilos["Heading2"], fontSize=11, spaceBefore=8)
    pie = ParagraphStyle("pie", parent=cuerpo, fontSize=8, textColor=colors.HexColor("#555555"))
    historia: list[Any] = []
    for tipo, *resto in bloques:
        texto = html.escape(str(resto[0])) if resto and isinstance(resto[0], str) else ""
        if tipo == "title":
            historia.append(Paragraph(texto, titulo))
        elif tipo == "h1":
            historia.append(Paragraph(texto, h1))
        elif tipo == "h2":
            historia.append(Paragraph(texto, h2))
        elif tipo == "p":
            historia.append(Paragraph(texto, cuerpo))
        elif tipo == "bullet":
            historia.append(Paragraph("• " + texto, cuerpo))
        elif tipo == "pagebreak":
            historia.append(PageBreak())
        elif tipo == "image":
            historia.append(Image(str(ROOT / resto[0]), width=6.2 * inch, height=3.4 * inch))
            historia.append(Paragraph(html.escape(resto[1]), pie))
            historia.append(Spacer(1, 8))
        elif tipo == "table":
            df = resto[0]
            datos = [[html.escape(str(c)) for c in df.columns]]
            datos.extend(
                [html.escape("" if v is None else str(v)) for v in fila]
                for fila in df.values.tolist()
            )
            ancho = 6.5 * inch / max(len(df.columns), 1)
            tabla = Table(datos, colWidths=[ancho] * len(df.columns), repeatRows=1)
            tabla.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#213b66")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]))
            historia.append(tabla)
            historia.append(Spacer(1, 8))
    SimpleDocTemplate(
        str(ruta), pagesize=LETTER, leftMargin=0.8 * inch, rightMargin=0.8 * inch,
        topMargin=0.7 * inch, bottomMargin=0.7 * inch,
        title="Reporte técnico · sistema experto",
    ).build(historia)


def main() -> None:
    EVIDENCIAS.mkdir(exist_ok=True)
    casos = {
        "costo": ejecutar_caso("grafo_ponderado_no_dirigido.json", "costo_minimo", inicio="A", objetivo="D"),
        "heuristica": ejecutar_caso("grafo_con_heuristica.json", "costo_minimo"),
        "local": ejecutar_caso(
            "grafo_ponderado_no_dirigido.json", "optimizar_local",
            inicio_hc="A", sentido="max", permitir_laterales=True,
            max_iter=20, reinicios=2, semilla=7,
        ),
        "evolutivo": ejecutar_caso(
            "optimizacion_landscape.json", "optimizar_poblacional",
            sentido="max", poblacion=10, generaciones=25, mutacion=0.2,
            elitismo=1, semilla=42,
        ),
    }
    imagenes = {
        "UCS en grafo ponderado": guardar_figura(
            figura_resultado(casos["costo"]["resultados"][0], casos["costo"]["config"]),
            "e2_ucs.png",
        ),
        "A* con heurística admisible": guardar_figura(
            figura_resultado(casos["heuristica"]["resultados"][0], casos["heuristica"]["config"]),
            "e3_astar.png",
        ),
        "Paisaje discreto": guardar_figura(
            figura_paisaje(casos["evolutivo"]["config"], casos["evolutivo"]["resultados"]),
            "e6_paisaje.png",
        ),
        "Convergencia": guardar_figura(
            figura_convergencia(casos["evolutivo"]["resultados"]),
            "e6_convergencia.png",
        ),
        "Comparación": guardar_figura(
            figura_comparacion(casos["costo"]["comparacion"]["tabla"], "costo")
            or figura_convergencia(casos["evolutivo"]["resultados"]),
            "e2_comparacion.png",
        ),
    }
    bloques = construir_bloques(casos, imagenes)
    escribir_docx(bloques, ROOT / "Reporte.docx")
    escribir_pdf(bloques, ROOT / "Reporte.pdf")
    print("Reporte.docx, Reporte.pdf y evidencias/ generados con ejecuciones reales.")


if __name__ == "__main__":
    main()
