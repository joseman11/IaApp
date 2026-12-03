# Casos JSON incluidos

| Archivo | Propósito |
|---|---|
| `grafo_sin_costos_no_dirigido.json` | Lista simple recíproca; BFS/DFS y UCS con costo unitario declarado. |
| `grafo_sin_costos_dirigido.json` | Lista simple con aristas de un solo sentido; verifica que DFS/BFS respeten direcciones. |
| `grafo_ponderado_no_dirigido.json` | Lista ponderada simétrica; UCS/BFS/DFS separan costo de longitud. También sirve para Hill Climbing con evaluaciones locales. |
| `grafo_ponderado_dirigido_ciclo.json` | Grafo dirigido con ciclo `A→B→C→A`; comprueba que no haya expansiones infinitas. |
| `grafo_con_heuristica.json` | Envoltorio con aristas en pares `[vecino, costo]`, h(n) para todo nodo, inicio `S` y destino `H`; habilita Greedy y A*. |
| `laberinto_con_salida.json` | Matriz 4×4 con camino; permite BFS/DFS y heurística Manhattan. |
| `laberinto_sin_salida.json` | Matriz donde el destino es inalcanzable; debe reportarse "Sin camino". |
| `laberinto_8_direcciones.json` | Laberinto con diagonales; la heurística automática pasa a ser distancia de Chebyshev. |
| `arbol_dirigido.json` | Envoltorio `tipo: "arbol"` con raíz única y relación padre–hijo válida. |
| `arbol_no_dirigido.json` | Árbol simple simétrico, conectado y sin ciclos. |
| `optimizacion_landscape.json` | Paisaje discreto para Hill Climbing y algoritmo genético con la misma función objetivo. |
| `caso_invalido.json` | Formatos mezclados, vecino inexistente (`Z`) y tipo numérico incorrecto; el sistema debe explicar cada error. |
| `caso_json_malformado.json` | JSON sintácticamente válido pero con filas de laberinto de distinta longitud. |
| `caso_json_sintaxis.json` | JSON con sintaxis rota (falta una coma); el sistema debe mostrar línea y columna del error. |

Un mismo archivo puede usarse en varias pruebas de la sección 10 del manual; por ejemplo,
`grafo_ponderado_no_dirigido.json` cubre grafo ponderado y optimización local.
