# Informe de Resultados — Prueba de Carga K6

**Transacción evaluada:** App Transaction Balance  
**Elaborado por:** Jean Pierre Villacís

---

## 1. Objetivo

Evaluar el comportamiento y la capacidad de respuesta del endpoint **App Transaction Balance** bajo condiciones de carga progresiva, verificando la estabilidad del servicio, los tiempos de respuesta y la tasa de error al escalar de **2 a 140 usuarios virtuales concurrentes (VUs)**.

---

## 2. Configuración del Escenario

La prueba se ejecutó con un modelo de carga tipo **ramp-up / hold / ramp-down**:

| Parámetro | Valor | Parámetro | Valor |
|:--|:--|:--|:--|
| 🔹 VUs mínimos | `2` | 🔹 VUs máximos | `140` |
| 🔹 Total iteraciones | `276,650` | 🔹 Throughput promedio | `73.18 req/s` |
| 🔹 Duración aprox. | `~50 min` | 🔹 Stages detectados | `3` |
| 🔹 Datos recibidos | `842 MB (223 kB/s)` | 🔹 Datos enviados | `588 MB (156 kB/s)` |

---

## 3. Resultados Generales

### 3.1 Checks y Tasa de Error

| Métrica | Valor | Estado |
|:--|--:|:--:|
| ✅ Checks exitosos | 269,891 / 276,650 **(97.55%)** | ✅ |
| ❌ Checks fallidos | 6,759 **(2.45%)** | ⚠️ |
| ✅ Requests exitosos | 269,891 | ✅ |
| ❌ Requests fallidos (http_req_failed) | 6,759 **(2.44%)** | ❌ |


**Umbral superado:** La tasa de error del **2.44%** supera el umbral aceptable del **1%** para entornos productivos. Este valor requiere análisis de causa raíz inmediato.

---

## 4. Análisis de Tiempos de Respuesta

**Interpretación:** El promedio de respuesta general (861.68ms) es **~126 ms superior** al promedio de las peticiones exitosas (735.84ms). Dado que los errores representan solo un 2.44%, significa que las peticiones fallidas tardaron exponencialmente más (calculado en **~5.88s** de media). Esto sugiere que la gran mayoría de errores son **timeouts o saturación extrema del backend**, y no rechazos rápidos. El valor máximo de **29.93s** es prueba de episodios de degradación severa.

---

## 5. Desglose de Fases HTTP

**HALLAZGO CLAVE:** La fase `http_req_waiting` (TTFB) concentra el **99.9%** de la latencia total. Las fases de red son despreciables. El **cuello de botella está en el procesamiento del servidor** (backend/base de datos), no en la red ni en la infraestructura de conexión.

---

## 6. Duración de Iteraciones

| Estadístico | Valor |
|:--|--:|
| Promedio | `1.86 s` |
| Mínimo | `0 s` |
| Mediana | `1.61 s` |
| Máximo | `30.94 s` |
| Percentil 90 | `2.29 s` |
| Percentil 95 | `2.57 s` |

La duración de iteración incluye el tiempo de request más cualquier sleep o lógica del script. El valor mínimo de `0s` indica iteraciones que pudieron haberse abortado en el ramp-down.

---

## 7.Análisis de Errores por Stage

**Concentración masiva en Stage 1:** El **99.96%** de los fallos ocurren en la fase de carga sostenida a 140 VUs.

- **5,987 errores HTTP 5xx** → Fallos del servidor. El backend no soporta 140 VUs concurrentes. Causas probables: agotamiento del pool de conexiones a BD, saturación de CPU/memoria, timeouts internos o cascading failures.
- **769 errores HTTP 4xx** → Posible rate limiting, tokens expirados bajo alta concurrencia, o validaciones que fallan cuando el sistema está bajo estrés.

Los Stages 0 y 2 presentan errores mínimos, confirmando que los problemas son **exclusivamente inducidos por la concurrencia elevada**.

---

## 8. Análisis del Diagrama de Monitoreo (VUs vs HTTP Requests/s)

### 8.1 Cronología del comportamiento observado

| Fase | Período | VUs | Throughput | Estado |
|:--|:--|:--:|:--:|:--:|
| 🟢 **Ramp-Up** | ~01:40 – 01:50 | 2 → 140 | Sube hasta ~120 req/s | ✅ Estable |
| 🔴 **Caídas críticas** | 01:50 – 02:00 | 140 | Cae a **~0 req/s** repetidamente | ❌ Fallo por saturación |
| 🟡 **Estabilización Degradada** | 02:00 – 02:30 | 140 | Fluctuante (75-100 req/s) | ⚠️ Límite / Inestable |
| 🟢 **Ramp-Down** | > 02:30 | 140 → 0 | Descendente | ✅ Recuperado |

### 8.2 Relación VUs / Throughput

**Punto de saturación:** La relación VUs/throughput **no es lineal**. Al llegar a los 140 VUs (alrededor de las 01:50), el sistema sufre un colapso temporal donde no puede procesar solicitudes. Posteriormente se recupera a una capacidad menor y fluctuante, identificándose que el sistema **no logra escalar su throughput al aumentar la concurrencia máxima**.

---

## 9. Hallazgos Principales

| # | Hallazgo | Impacto |
|:--:|:--|:--:|
| **1** | **Tasa de error (2.44%) supera el umbral del 1%.** Mayoría son 5xx concentrados en Stage 1. | ❌ Alto |
| **2** | **Cuello de botella en el backend.** 99.9% de latencia en TTFB. Descartados problemas de red. | ❌ Alto |
| **3** | **Degradación severa bajo 140 VUs.** Throughput cae a ~0 req/s en múltiples episodios. | ❌ Crítico |
| **4** | **Punto de saturación: 100–120 VUs.** A partir de ahí se degrada la relación VUs/throughput. | ⚠️ Medio |
| **5** | **Outliers de latencia extrema.** Máximos de 29.93s (request) y 30.94s (iteración). | ⚠️ Medio |
| **6** | **Predominancia 5xx sobre 4xx** (5,987 vs 769). Problema de capacidad del servidor, no del cliente. | ❌ Alto |

---

## 10. Conclusiones

La prueba sobre **App Transaction Balance** revela que el sistema es **funcionalmente estable bajo carga baja y media** (hasta ~100 VUs), pero presenta **degradación significativa y episodios de indisponibilidad** al alcanzar los 140 usuarios virtuales concurrentes.

El rendimiento promedio de **73.18 req/s** es aceptable, pero la variabilidad observada (caídas a ~0 req/s) y la tasa de error del **2.44%** indican que el sistema **no está preparado para sostener 140 VUs de forma confiable** en su configuración actual.

El cuello de botella se encuentra exclusivamente en el **procesamiento del servidor** (backend/base de datos), ya que las fases de red y conexión son despreciables en la composición de la latencia total.

---

## 11. Recomendaciones

### Corto plazo — Acciones inmediatas

| # | Acción |
|:--:|:--|
| 1 | Investigar las causas raíz de los errores **HTTP 5xx** en los logs del servidor durante el período crítico **01:50–02:00 UTC**. Revisar logs de aplicación, base de datos y balanceador de carga. |
| 2 | Analizar los errores **HTTP 4xx** para determinar si corresponden a rate limiting, expiración de tokens, o validaciones que fallan bajo concurrencia. |
| 3 | Establecer **alertas de monitoreo** para degradación de throughput y aumento de tasa de error superiores al 1%. |

### Mediano plazo — Optimización

| # | Acción |
|:--:|:--|
| 4 | Realizar **profiling del backend** para identificar queries lentas, bloqueos de conexión o cuellos de botella en servicios dependientes. |
| 5 | Evaluar la configuración del **pool de conexiones a BD**, thread pools y límites de concurrencia del servidor. |
| 6 | Implementar mecanismos de **circuit breaker** y **graceful degradation** para evitar fallos en cascada. |
| 7 | Considerar estrategias de **caching** para la transacción Balance si la naturaleza de los datos lo permite. |

###  Largo plazo — Escalabilidad

| # | Acción |
|:--:|:--|
| 8 | Ejecutar **breakpoint testing** escalando de 100 a 200 VUs en incrementos de 10 para determinar el punto de quiebre exacto. |
| 9 | Evaluar la necesidad de **escalado horizontal** (más instancias) o **vertical** (más recursos) según los resultados del profiling. |
| 10 | Diseñar pruebas de **soak testing** a 100 VUs sostenidos durante 2–4 horas para validar estabilidad prolongada. |
| 11 | **Re-ejecutar** la prueba tras cada optimización para confirmar que el sistema soporta 140 VUs con tasa de error < 1%. |

---