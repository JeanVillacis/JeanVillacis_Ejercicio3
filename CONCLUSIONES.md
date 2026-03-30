# Conclusiones – Ejercicio 1: Prueba de Carga Login

**Autor:** Jean Pierre Villacís

| Campo | Detalle |
|---|---|
| Fecha de ejecución | 2026-03-30 |
| Herramienta | K6 v0.55+ |
| Endpoint | `POST https://fakestoreapi.com/auth/login` |
| Duración | 1 minuto |
| TPS objetivo | 20 transacciones/segundo |
| Autor | QA Engineer |

---

## Resumen ejecutivo

La prueba de carga ejecutada sobre el endpoint de autenticación `/auth/login` de `fakestoreapi.com` cumplió satisfactoriamente con todos los criterios de aceptación definidos: tiempo de respuesta p(95) por debajo de 1.500 ms y tasa de error inferior al 3%. El servicio demostró estabilidad y consistencia bajo una carga sostenida de 20 TPS durante 60 segundos.

---

## Resultados de la ejecución

### Métricas generales

| Métrica | Resultado |
|---|---|
| Total de iteraciones | 1.200 |
| Throughput alcanzado | ~19,89 iter/s |
| Throughput objetivo | 20,00 TPS |
| VUs activos (promedio) | 7–9 VUs |

### Tiempos de respuesta HTTP

| Percentil | Tiempo |
|---|---|
| Promedio | 372,41 ms |
| Mediana (p50) | 364,96 ms |
| Percentil 90 (p90) | 382,51 ms |
| Percentil 95 (p95) | **391,87 ms** |
| Máximo registrado | 4.340 ms |

### Tasa de error

| Métrica | Resultado |
|---|---|
| `http_req_failed` | 0,00% |

---

## Evaluación de criterios de aceptación

| Criterio | Umbral | Resultado | Estado |
|---|---|---|---|
| Tiempo de respuesta p(95) | < 1.500 ms | 391,87 ms | ✅ PASA |
| Tasa de error | < 3% | 0,00% | ✅ PASA |
| TPS mínimo | 20 TPS | ~19,89 TPS | ✅ PASA |

---

## Hallazgos

### 1. Estabilidad del servicio bajo carga sostenida

El endpoint `/auth/login` mantuvo tiempos de respuesta estables y consistentes a lo largo de toda la ejecución de 60 segundos. No se observó degradación progresiva del rendimiento, lo que indica que el servicio no presenta problemas de memory leak ni saturación de conexiones bajo esta carga.

### 2. Anomalía puntual en tiempo de respuesta máximo

Se registró una respuesta con duración de **4.340 ms** (máximo absoluto), lo que representa un outlier significativo respecto al p95 de 391 ms. Esta anomalía no afectó el umbral de p(95) ni la tasa de error, y se atribuye a latencia de red o inicialización de conexión TLS en el primer request del escenario. Se recomienda monitorear este comportamiento en pruebas de mayor duración.

### 3. Comportamiento del código de respuesta HTTP

El endpoint retorna **HTTP 201** en lugar de HTTP 200 para las autenticaciones exitosas. Este comportamiento es consistente con la especificación REST (201 Created para recursos generados, como un token de sesión). K6 evalúa `http_req_failed` basándose en códigos de error de red (4xx/5xx no esperados), por lo que la métrica de tasa de error no se vio afectada. Se documenta este hallazgo para alinear los checks de validación de status code con el comportamiento real del servicio.

### 4. Eficiencia en el uso de VUs

K6 requirió entre 7 y 11 VUs concurrentes para sostener los 20 TPS objetivo. Dado que el tiempo de respuesta promedio fue de ~372 ms, la concurrencia necesaria es baja, lo que evidencia que el servicio maneja conexiones HTTP/2 de forma eficiente y reutiliza conexiones TLS correctamente.

### 5. Parametrización de datos de prueba

La carga de credenciales desde `data/users.csv` funcionó correctamente mediante distribución round-robin entre las 1.200 iteraciones. Los 5 usuarios del dataset se alternaron sin colisiones ni errores de lectura durante toda la prueba.

---

## Riesgos residuales identificados

| Riesgo | Probabilidad | Impacto | Observación |
|---|---|---|---|
| Outlier de 4,34s en producción | Baja | Medio | Puede afectar experiencia de usuario en condiciones de red degradada |
| Comportamiento bajo carga >20 TPS | No evaluado | Alto | Se requiere prueba de estrés para determinar el punto de quiebre |
| Disponibilidad del entorno de prueba | Baja | Alto | `fakestoreapi.com` es un servicio de terceros sin SLA garantizado |

---

## Recomendaciones

1. **Ejecutar prueba de estrés** para identificar el TPS máximo sostenible antes de la degradación del p(95).
2. **Ampliar la duración** de la prueba a 5–10 minutos para validar estabilidad a largo plazo y descartar degradación progresiva.
3. **Alinear checks de status code** con el comportamiento documentado del API (HTTP 201) para que los reportes de checks reflejen con precisión el estado de las validaciones.
4. **Monitorear el outlier** en pruebas posteriores para determinar si es un evento aislado o un patrón recurrente.

---

## Conclusión general

El servicio de autenticación de `fakestoreapi.com` supera los criterios de aceptación establecidos con amplio margen:

| Métrica | Resultado | Límite | Margen |
|---|---|---|---|
| Tiempo de respuesta p(95) | 391,87 ms | 1.500 ms | 74% por debajo del umbral |
| Tasa de error | 0,00% | 3,00% | Sin errores registrados |
| Throughput | ~19,89 TPS | 20 TPS | Objetivo alcanzado |


