# Evidencias de etapa 01

Fecha: 2026-12-11. Metodología y límites en [AUDIT.md](../../AUDIT.md); ejecuciones en [TESTS.md](../../TESTS.md).

| Archivo | Origen / interpretación |
| --- | --- |
| `github-tree.json` | GET de GitHub Git Trees para main bd40330, recursive=1, sin truncar |
| `source-comparison.json` | Comparación de ese árbol contra `git ls-tree -rl 6609660`; objetos recuperados con `git cat-file blob` y 74 SHA verificados |
| `http-baseline.json` | Segunda tanda, 24 GET anónimos con curl; tamaño transferido excluye cabeceras, decoded_bytes mide cuerpo descomprimido; reloj UTC; tres solicitudes concurrentes máximo |
| `deployment-summary.json` | Campos seleccionados de consultas de GitHub y Sites: rama/protección/workflow/run y versión/despliegue. Sin listas de usuarios ni URLs firmadas |
| `worker-summary.json` | Resumen numérico transcrito de la lectura real de logs del proveedor. No se conserva el export crudo con identificadores/red/headers; muestra no aleatoria |
| `test-results.json` | Comandos, runtime exacto, fecha, resumen y salida del runner de cierre |
| `sites-node22.txt`, `sites-node24.txt` | Suites fuente Sites sin cambios funcionales; 68 casos por runtime |
| `github-node22.txt`, `github-node24.txt` | Suites snapshot G verificado por SHA; 57 casos por runtime |

Las rutas locales en logs se sustituyeron por `$AUDIT_WORKSPACE`; no se altera el resultado. Node 22 utiliza TAP y Node 24 spec. Los logs contienen fixtures de pruebas, no una extracción de usuarios del servicio. No se incluyen cuerpos de API, secretos ni registros privados crudos. El catálogo operativo puede cambiar entre tandas por actividad externa.

## Reproducción segura

En copias aisladas de cada referencia, sin credenciales de producción:

```sh
node --version
node --test tests/*.test.mjs
npm exec --yes --package=node@22 -- node --version
npm exec --yes --package=node@22 -- node --test tests/*.test.mjs
git diff --check
```

La reproducción con `node@22` resuelve el último patch disponible; para obtener exactamente esta ejecución usar `node@22.24.0`. El Node 24 medido fue 24.24.0. No ejecutar npm install en el repositorio ni publicar el Worker generado. Los tests construyen Worker localmente y usan SQLite en memoria/mocks.

Ejemplo de medición pública, sin sesión y sin POST:

```sh
curl --compressed -sS -L --max-time 25 -o /dev/null \
  -w 'HTTP=%{http_code} bytes=%{size_download} ttfb=%{time_starttransfer} total=%{time_total}\n' \
  https://cinema-ccu-display.diosdelcine.chatgpt.site/api/state
```

No confundir tiempo HTTP con carga completa, LCP, INP o CLS. Para comparación de archivos, calcular SHA-256 del cuerpo decodificado y compararlo con el blob de fuente. En HTML Sites se observó script de Cloudflare añadido al final del body. Los SHA de los árboles son Git blob SHA-1; no se comparan directamente con SHA-256 HTTP.

PageSpeed Insights móvil devolvió 429 RESOURCE_EXHAUSTED: no se obtuvo reporte. Las limitaciones de la API del navegador impidieron lectura de Performance/PerformanceObserver. Esos intentos fallidos no se presentan como métricas aprobadas.
