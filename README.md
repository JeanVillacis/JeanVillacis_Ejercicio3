# Ejercicio 1 – Prueba de Carga con K6

Prueba de carga sobre el endpoint de autenticación de [Fake Store API](https://fakestoreapi.com), implementada con K6. Evalúa el comportamiento del servicio bajo una tasa constante de 20 TPS durante 1 minuto.

---

**Autor:** Jean Pierre Villacís

## Tecnologías y versiones

| Herramienta | Versión | Instalación |
|---|---|---|
| **k6** | `v1.7.0` | `brew install k6` |
| **Node.js** | `v24.13.0` *(solo referencia, no requerido para correr k6)* | [nodejs.org](https://nodejs.org) |
| **Homebrew** | `5.1.1` *(macOS)* | [brew.sh](https://brew.sh) |
| **Sistema operativo** | macOS (darwin/arm64) | — |

---

## Estructura del proyecto

```
K6/
├── config/
│   └── options.js        → Escenario de carga y thresholds
├── data/
│   └── users.csv         → Credenciales de prueba (5 usuarios)
├── tests/
│   └── main-test.js      → Script principal de la prueba
├── utils/
│   └── api-helpers.js    → Función login() con checks HTTP
├── CONCLUSIONES.md       → Resultados y hallazgos de la ejecución
└── README.md             → Este archivo
```

---

## Requisitos previos

### 1. Instalar k6

**macOS (Homebrew):**
```bash
brew install k6
```

**Linux (apt):**
```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
  | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6
```

**Windows (Chocolatey):**
```bash
choco install k6
```

### 2. Verificar la instalación

```bash
k6 version
# Esperado: k6 v1.7.0 (o superior)
```

---

## Pasos de ejecución

### Paso 1 — Clonar o descargar el repositorio

```bash
git clone <url-del-repositorio>
cd "K6"
```

### Paso 2 — Verificar que el archivo de datos existe

```bash
ls data/users.csv
```

El archivo `data/users.csv` contiene 5 usuarios de prueba y **debe estar presente** antes de ejecutar el script. El test fallará si no existe.

### Paso 3 — Ejecutar la prueba de carga

```bash
k6 run tests/main-test.js
```

Esto ejecuta el escenario completo: 20 TPS durante 1 minuto con hasta 100 VUs.

### Paso 4 — (Opcional) Guardar resultados en JSON

```bash
mkdir -p reports
k6 run --out json=reports/result.json tests/main-test.js
```

### Paso 5 — Ver el dashboard web en tiempo real

```bash
k6 run --out web-dashboard tests/main-test.js
```

Abre el navegador en `http://localhost:5665` para ver las métricas en tiempo real.

---

## Notas Adicionales

El archivo `InformeResultados.md` contiene el análisis correspondiente a las gráficas dadas en el ejercicio 2 de K6.