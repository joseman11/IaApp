# Sistema experto para búsqueda y optimización

Aplicación web React que recibe problemas descritos en JSON, valida su estructura,
hace solo las preguntas pertinentes, aplica reglas IF–THEN para diseñar experimentos,
ejecuta los algoritmos con traza completa y genera una comparación con conclusión automática.
La lógica permanece en Python y se expone mediante una API FastAPI; no queda interfaz Streamlit.

## Ejecución

Terminal 1 — API:

```bash
python -m pip install -r requirements.txt
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```

Terminal 2 — interfaz React:

```bash
cd web
npm install
npm run dev
```

Abre `http://localhost:5173`: `/` es la landing y `/panel` la aplicación. Vite proxya `/api`
hacia `http://127.0.0.1:8000`.
En Windows, si `python` no está en el PATH, usa la ruta absoluta del intérprete,
por ejemplo `C:\Python313\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000`.

Para generar el sitio estático: `cd web && npm run build` (resultado en `web/dist/`). Se prueba con
`npm run preview`. Al publicarlo, el servidor debe responder `index.html` en `/panel` y reenviar `/api`.

## Despliegue

La imagen compila la web y la sirve junto con la API: un solo proceso y un solo puerto.

```bash
docker build -t iaapp .
docker run -p 8000:8000 iaapp     # http://localhost:8000
```

Sirve en cualquier plataforma que ejecute un `Dockerfile` (Render, Railway, Fly.io, un VPS…):
respeta la variable `PORT` y la ruta de comprobación de estado es `/api/health`.

- **Una sola instancia y un solo worker.** Las ejecuciones recientes viven en memoria; con varias,
  «Comparar» puede no encontrar la suya. Al reiniciar se pierden y basta con volver a ejecutar.
- **Sin cuentas ni claves:** cualquiera con la dirección puede usarla.

| Variable | Por defecto | Qué limita |
|---|---|---|
| `PORT` | `8000` | Puerto de escucha |
| `IAAPP_MAX_BYTES` | `1000000` | Tamaño de cada solicitud |
| `IAAPP_MAX_ELEMENTOS` | `1000` | Nodos más conexiones, celdas o candidatos por problema |
| `IAAPP_MAX_SESIONES` | `100` | Ejecuciones que se conservan para comparar |

Sin Docker: `cd web && npm ci && npm run build`, y después
`python -m uvicorn api:app --host 0.0.0.0 --port 8000`.

## Estructura

```
api.py                    API FastAPI: análisis, preguntas, inferencia, ejecución y comparación
web/src/pages/            Landing.jsx, Panel.jsx y un archivo por módulo en panel/
web/src/state/            Estado del experimento; sobrevive al ir y volver de la landing
web/src/lib/              Llamadas a la API, descargas CSV/JSON y utilidades
web/src/components/       ui/ (piezas del panel), landing/ y credential/ (credencial 3D)
web/src/config/           Todo lo configurable (ver «Personalización»)
web/src/index.css         Tailwind v4: tokens en @theme y escala tipográfica
web/vite.config.js        Proxy de /api y servidor de desarrollo
motor/validacion.py       Módulos 1–2: carga, clasificación y validación
motor/preguntas.py        Módulo 3: preguntas progresivas
motor/experto.py          Módulo 4: base de conocimiento y reglas IF–THEN
motor/algoritmos.py       Módulo 5: algoritmos y tablas de traza
motor/visualizacion.py    Figuras de ruta, laberinto, convergencia y comparación
motor/comparador.py       Módulo 6: métricas, condiciones y conclusión
motor/justificacion.py    Módulo 6: por qué se elige un algoritmo frente a cada uno de los demás
examples_json/            Casos de prueba válidos, ambiguos e inválidos
tests/                    Verificación del motor y del flujo de la API
```

## Personalización

| Archivo | Qué controla |
|---|---|
| `web/src/config/content.js` | Textos, enlaces y capturas de la landing |
| `web/src/config/modulos.js` | Nombres de los seis pasos y grupos de ejemplos |
| `web/src/config/theme.js` | Colores, cortes y resortes que usa JavaScript |
| `web/src/index.css` (`@theme`) | Los mismos colores para CSS, espaciado, radios y tipografía |
| `web/src/config/credential.js` | Credencial: textos, imagen, colores, escala, posición, física, luz, brillo y sombra |

El QR es `web/src/assets/qr-repositorio.svg`; si cambia el repositorio hay que regenerarlo.
Con `prefers-reduced-motion` se apagan giros, inercia y balanceo, y sin WebGL la credencial
se muestra como imagen fija.

## Flujo de uso (módulos)

1. **Carga:** subir un `.json` o elegir un ejemplo; se muestra el contenido.
2. **Validación:** se informa el tipo detectado, dirección, árbol/grafo, costos y heurística;
   los errores se explican sin cerrar la sesión.
3. **Preguntas dinámicas:** meta, inicio/destino, dirección ambigua, costo unitario,
   movimientos del laberinto, h(n) y parámetros de Hill Climbing/genético según corresponda.
   Si cambia la meta, aparecen nuevas preguntas antes de avanzar. Junto a ellas se dibuja el grafo
   o laberinto original, sin ruta, para elegir inicio y destino viéndolo.
4. **Inferencia:** se muestran todas las reglas, cuáles se activaron, la compatibilidad
   técnica, la hipótesis, las condiciones comunes y los descartes.
5. **Ejecución:** una pestaña por algoritmo con métricas, figura, orden de búsqueda, ruta
   o mejor solución, condición de terminación y tabla de iteraciones descargable en CSV.
6. **Comparación:** tabla de métricas, gráficas, condiciones experimentales, advertencias,
   conclusión automática, justificación del elegido frente a cada uno de los demás y exportación de todas las evidencias a JSON.

## Formatos JSON admitidos

### Lista simple y lista ponderada

```json
{"A": ["B", "C"], "B": ["A"], "C": []}
```

```json
{"A": {"B": 2, "C": 4}, "B": {"A": 2}, "C": {"A": 4}}
```

También se admite la forma del apunte 4.4 como lista de pares:
`"S": [["A", 2], ["B", 4]]`.

### Laberinto

```json
{"laberinto": [[0, 0, 1], [1, 0, 1], [0, 0, 0]],
 "inicio": [0, 0], "objetivo": [2, 2],
 "movimientos": "4_dir", "costo_movimiento": 1}
```

`0` es libre y `1` es obstáculo. Inicio y objetivo se piden/editan en la interfaz.
Con 4 direcciones se calcula Manhattan; con 8 direcciones, distancia de Chebyshev (sin cruzar paredes).

### Optimización discreta

```json
{"tipo": "optimizacion", "dominio": {"min": 0, "max": 10, "paso": 1},
 "valores_objetivo": [1, 3, 7, 9, 6, 4, 5, 8, 12, 10, 7]}
```

### Envoltorio opcional para grafo/heurística

```json
{"grafo": {"S": {"A": 2}, "A": {"H": 3}, "H": {}},
 "heuristica": {"S": 4, "A": 3, "H": 0},
 "inicio": "S", "objetivo": "H", "dirigido": true}
```

Si la heurística no viene en el archivo, puede cargarse en el módulo 3. Si el destino
cambia, debe revisarse h(n). En grafos generales **no se inventa** una heurística.

## Reglas IF–THEN implementadas

| Regla | Condición | Acción y contraste |
|---|---|---|
| R1 | optimización poblacional + paisaje | Genético vs. Hill Climbing sobre la misma f(x) y semilla |
| R2 | optimización local + evaluaciones | Hill Climbing con laterales, reinicios y límite |
| R3 | costo mínimo + costos ≥ 0 + h(n) | A* vs. UCS vs. Greedy; explica g, h y f |
| R4 | evaluar heurísticas + h(n) | Greedy vs. A* vs. UCS como línea base |
| R5 | pocos pasos + estructura de búsqueda | BFS vs. DFS por orden y longitud |
| R6 | explorar + estructura de búsqueda | BFS, DFS y UCS; se compara la frontera |
| R7 | costo mínimo sin h(n) | UCS vs. BFS/DFS para separar costo de pasos |
| R8 | heurística pedida sin datos | Pedir h(n) o usar UCS como alternativa válida |
| R9 | optimizar sin esquema | Solicitar dominio/valores; no ejecutar |
| R10 | resto | BFS/DFS como línea base verificable |

La recomendación es contextual. A* solo garantiza optimalidad con costos no negativos y
heurística admisible/consistente (con reapertura basta admisibilidad); el motor muestra el
resultado de esa verificación y no afirma optimalidad sin evidencia.

## Diseño de experimentos sugerido

| Experimento | Caso | Algoritmos | Hipótesis |
|---|---|---|---|
| E1 · Longitud | `grafo_sin_costos_no_dirigido.json` | BFS, DFS | BFS minimiza aristas con costo unitario |
| E2 · Costo | `grafo_ponderado_no_dirigido.json` | UCS, BFS, DFS | Ignorar pesos puede aumentar el costo |
| E3 · Heurística | `grafo_con_heuristica.json` | A*, UCS, Greedy | h(n) reduce expansiones; Greedy puede perder calidad |
| E4 · Laberinto | `laberinto_con_salida.json` / `laberinto_sin_salida.json` | BFS/DFS o Greedy/A*/UCS | Representación visual y detección de "Sin camino" |
| E5 · Local | `grafo_ponderado_no_dirigido.json` | Hill Climbing | Reinicios/laterales mejoran el valor local |
| E6 · Evolutivo | `optimizacion_landscape.json` | Genético + Hill Climbing | Población explora más con más evaluaciones |

Los números de transición en Hill Climbing se interpretan como **evaluaciones locales**
`f(u,v)`, nunca como costo acumulado `g(n)`. Para comparar con el genético, ambos usan el
mismo paisaje y la misma codificación: un candidato = un valor del dominio.

## Métricas y conclusiones

Búsqueda: éxito, pasos, costo total, costo óptimo calculado por Dijkstra, nodos expandidos,
frontera máxima (memoria complementaria) y tiempo en ms.
Optimización: mejor valor, evaluaciones de f, iteraciones/generaciones, reinicios y tiempo.
La conclusión sigue siempre: **criterio → resultados medidos → algoritmo favorecido →
justificación → limitaciones**, e informa empates y la cautela necesaria al interpretar tiempos.
La justificación compara al elegido con cada algoritmo ejecutado (en qué se diferencian, qué se midió
y por qué se elige) y explica por qué no se ejecutó el resto. Un empate se resuelve por garantía
teórica, después por las demás medidas y al final por el orden de la regla.

## Reporte técnico

`python generar_reporte.py` ejecuta cuatro experimentos reales, guarda las figuras en
`evidencias/` y produce `Reporte.docx` y `Reporte.pdf` con arquitectura, formatos, reglas,
diseño experimental, métricas, evidencias, análisis, limitaciones y declaración de uso de IA.
`python-docx` y `reportlab` se usan solo para este generador.

## Verificación

```bash
python tests/verificar.py
python tests/verificar_api.py
```

El primero comprueba validación, reglas, algoritmos, trazas y comparación sin servidor; el
segundo recorre la API de extremo a extremo con la instancia en `http://127.0.0.1:8000`.
Para la interfaz, `cd web && npm run build` verifica el empaquetado React.
