# Pruebas, evidencias y reversión

## Reglas de registro

Registrar fecha (America/Mexico_City), revisión fuente, rama, runtime, comando, resultado, duración cuando exista, limitaciones y evidencias. Usar **ejecutada / fallida / no ejecutada / inspección estática**; no convertir una expectativa en resultado. Después de cambios de código ejecutar la selección pertinente y regresión afectada; antes de proponer una entrega ejecutar la suite completa disponible. No modificar producción para probar.

## Ejecución documental — 2026-12-11

Entorno: Linux, Node `v24.24.0`, npm `11.21.3`. No se instalaron dependencias. Las pruebas usan SQLite en memoria y simulaciones de navegador/API; no son pruebas físicas ni una auditoría de penetración. El workflow existente declara Node 22; esa versión no se ejecutó en esta etapa.

| Base de código | Procedimiento | Estado |
| --- | --- | --- |
| Fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad` más documentos | `npm test` en rama documental | Ejecutada: 68/68 pasan, 0 fallos, 0 omitidas; salida 0; 1823.43 ms |
| GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88` más documentos idénticos | Reconstrucción de archivos por SHA del árbol remoto, seguida de `npm test` | Ejecutada: 57/57 pasan, 0 fallos, 0 omitidas; salida 0; 1603.47 ms |
| Cinco documentos nuevos | Enlaces Markdown locales, estructura y `git diff --check --cached` | Resultado registrado en la sección de control documental |

La diferencia de cantidad de pruebas entre ambas bases refleja diferencias de código; no significa que GitHub incluya estrenos por periodo o el diseño reciente. El test PWA compila el Worker y prueba sus respuestas localmente. Una compilación exitosa no es un despliegue.

La ejecución emitió la advertencia experimental de `node:sqlite`, sin fallos. No se ejecutaron nuevas pruebas manuales, dispositivos físicos, endpoints productivos, migraciones remotas ni despliegues durante esta etapa. No hay fallos en las suites ejecutadas; los riesgos de despliegue y compatibilidad pendientes siguen abiertos.

### Control documental

Ejecutado el 2026-12-11 a las 12:22 CST (America/Mexico_City): `git diff --check --cached` terminó con salida 0. Un comprobador Python verificó los cinco documentos, sus ocho enlaces relativos, títulos principales y cierres de bloques de código; también verificó que el cambio preparado contiene exclusivamente AGENTS.md y los cuatro documentos solicitados. Se compararon los 74 blobs de la copia de GitHub con sus SHA remotos: todos coincidieron. Esta comprobación permite atribuir las 57 pruebas al código de esa base; no atribuye a GitHub las 68 pruebas de Sites.

Los registros de terminal se resumieron arriba con resultados y duración reales. La comprobación documental se repite después de registrar los resultados; no sustituye las pruebas funcionales ni modifica su alcance.

## Etapa 01 — auditoría del 2026-12-11

Rama `audit/etapa-01-2026-12-11`; base remota del protocolo `6c86790`. Fuentes funcionales S y G definidas arriba, sin modificaciones. Se reconstruyeron y verificaron por SHA los 74 blobs de G en directorio aislado; los tests no se atribuyen a una base distinta. Node 22 se ejecutó mediante paquete oficial `node@22` en caché temporal; no se añadió dependencia al proyecto. No se modificaron lockfiles, workflows ni configuración.

Primera tanda ejecutada: S/24 68 pasan (1348,129385 ms), S/22 68 (1093,063886 ms), G/24 57 (1238,945408 ms), G/22 57 (1070,508281 ms), todas salida 0. Tras redactar la auditoría se repitieron las cuatro combinaciones para conservar logs verificables y comprobar el cierre documental:

| Fuente | Runtime exacto | Comando | Resultado de cierre | Duración del runner | Registro |
| --- | --- | --- | --- | ---: | --- |
| S `6609660` + documentos | v24.24.0 | `node --test tests/*.test.mjs` | 68/68; 0 fallos/omitidas; salida 0 | 1267,515908 ms | [S/24](evidence/etapa-01/sites-node24.txt) |
| S `6609660` + documentos | v22.24.0 | `npm exec --yes --package=node@22 -- node --test tests/*.test.mjs` | 68/68; 0 fallos/omitidas; salida 0 | 1061,610804 ms | [S/22](evidence/etapa-01/sites-node22.txt) |
| G `bd40330` | v24.24.0 | `node --test tests/*.test.mjs` | 57/57; 0 fallos/omitidas; salida 0 | 998,760270 ms | [G/24](evidence/etapa-01/github-node24.txt) |
| G `bd40330` | v22.24.0 | `npm exec --yes --package=node@22 -- node --test tests/*.test.mjs` | 57/57; 0 fallos/omitidas; salida 0 | 873,934459 ms | [G/22](evidence/etapa-01/github-node22.txt) |

Hora de repetición: 14:03 Puebla. [JSON de ejecución](evidence/etapa-01/test-results.json) incluye horas UTC, comandos con glob expandido, salida y resúmenes. 250 ejecuciones por tanda no equivalen a 250 casos distintos. Los registros Node 24 usan reporter spec y los Node 22 TAP. SQLite experimental y aviso de configuración npm http-proxy no produjeron fallos. La repetición se justifica por conservación de evidencia y cierre; no aporta cobertura física adicional.

| Comprobación adicional | Estado real / límite |
| --- | --- |
| Comparación de fuentes por SHA | Ejecutada: 91 rutas, 54 idénticas, 20 modificadas, 17 solo S; 74 blobs G comprobados |
| HTTP público | Dos tandas de 24 GET anónimos; segunda conservada en [http-baseline.json](evidence/etapa-01/http-baseline.json). G/admin 404 esperado por ausencia de ruta; API admin-state/history 403 esperado sin sesión |
| Correspondencia desplegada | G: 8 recursos 200 idénticos a fuente; S: 6 assets idénticos y 3 HTML con script Cloudflare añadido; metadatos en [deployment-summary.json](evidence/etapa-01/deployment-summary.json) |
| PWA en navegador | Ejecutada: termina de cargar catálogo público, muestra título/sala/cuatro horarios; no es Safari/Chrome físico en iPhone |
| LCP/INP/CLS | No obtenidos: Performance no disponible en interfaz de inspección; PageSpeed móvil devolvió HTTP 429 por cuota. No hay reporte ni score de Lighthouse |
| Recursos Worker | Lectura de logs: 35 GET state en muestra de 100 eventos; CPU mediana 22 ms, pared 231 ms. Sin IP/headers sensibles en [resumen](evidence/etapa-01/worker-summary.json) |
| Cierre remoto | Main sigue `bd40330`; Pages último run 47903948334; Sites versión 23 / deployment previo succeeded. No se lanzó publicación |
| Pruebas de escritura productiva, usuarios reales, carga masiva, penetración o recuperación D1/R2 | No ejecutadas por alcance; riesgos y recomendaciones en AUDIT.md |

El catálogo cambió externamente de revisión 136 a 141 entre tandas; tamaño y conteos observados permanecieron iguales. No se atribuye a la auditoría ni se supone que el contenido operativo esté congelado. Ningún POST de aplicación se utilizó para medir.

Control documental de cierre ejecutado: 7 Markdown, 29 enlaces relativos válidos y 6 JSON parseados; diferencia funcional vacía frente a S, `git diff --check` salida 0. La entrega contiene 16 archivos exclusivamente bajo `docs/`, incluidos cuatro registros de pruebas `.txt`. Se repite el control después de registrar estos resultados y antes del commit. No se afirma que la ausencia de diferencia documental sea una prueba de rendimiento o de seguridad productiva.

## Etapa 02 — respaldo y entorno local, 2026-12-12 (Puebla)

Tres herramientas locales nuevas y diez casos, sin modificar los tests preexistentes ni código funcional. Bases: S `6609660` + documentación/herencia local + herramientas; G `bd40330` + protocolo/auditoría + las mismas herramientas; copia reconstruida S sin herramientas. Las pruebas Node 22 usan el paquete oficial `node@22` mediante npm exec, sin añadir dependencias al repositorio.

Comandos: `node --test --test-reporter=tap tests/*.test.mjs` y `npm exec --yes --package=node@22 -- node --test --test-reporter=tap tests/*.test.mjs`. Ejecución entre 19:01 y 19:03 Puebla; los registros usan UTC del 13 de diciembre.

| Base | Runtime | Resultado | Duración runner | Evidencia |
| --- | --- | --- | ---: | --- |
| sites | v24.24.0 | 78/78; fallos 0, omitidas 0; salida 0 | 4823.444787 ms | [sites/24](evidence/etapa-02/sites-node24.txt) |
| sites | v22.24.0 | 78/78; fallos 0, omitidas 0; salida 0 | 4858.939074 ms | [sites/22](evidence/etapa-02/sites-node22.txt) |
| github | v24.24.0 | 67/67; fallos 0, omitidas 0; salida 0 | 5423.437732 ms | [github/24](evidence/etapa-02/github-node24.txt) |
| github | v22.24.0 | 67/67; fallos 0, omitidas 0; salida 0 | 4751.717173 ms | [github/22](evidence/etapa-02/github-node22.txt) |
| source-restored | v24.24.0 | 68/68; fallos 0, omitidas 0; salida 0 | 5046.773246 ms | [source-restored/24](evidence/etapa-02/source-restored-node24.txt) |

[Comandos, horas y resúmenes](evidence/etapa-02/test-results.json). Son 358 ejecuciones en cinco combinaciones, no 358 casos distintos. Advertencias experimentales SQLite/npm no equivalen a errores; todos los comandos de esta tanda terminaron con salida 0.

Pruebas dirigidas durante implementación: primera ejecución 9 pasan / 1 falla (414,57411 ms). El cliente `fetch` no conservó Host falsificado; la prueba esperaba 403 y observó 200, sin demostrar fallo de la guarda del servidor. Se sustituyó esa solicitud por `node:http.request`, que sí envía la cabecera; repetición 10/10 (484,433804 ms). Tras ajustar el fixture para mostrar una fecha actual de Puebla y evento inactivo: 10/10 (559,301993 ms). Estos primeros resultados se conservan como registro narrativo; los logs completos adjuntos corresponden a la tanda final.

| Comprobación ejecutada | Resultado y alcance |
| --- | --- |
| Fixture, pack, verify y restore-local por CLI | Cuatro comandos salida 0; 1 catálogo, 2 miembros, 1 revisión histórica, 1 operación, 1 medio ficticio; igualdad de filas y bytes, integridad SQLite. [Evidencia](evidence/etapa-02/rehearsal.json) |
| Recuperación del subconjunto real | `--allow-partial`: 1 catálogo público, 2 miembros, 0 historial y 33 operaciones; `complete:false`, SQLite ok. [Resumen sin datos personales](evidence/etapa-02/backup-status.json) |
| Corrupción, truncamiento, esquemas, rutas y sobrescritura | Rechazo probado; no crea destino al fallar validación previa; no sobrescribe destinos existentes |
| Fallo transaccional | Claves duplicadas provocan rollback; catálogo queda sin filas, sin informe de éxito |
| Preview local | GET público 200; escritura 405; API privada y origen/Host ajenos 403; autenticación recibida ignorada; servidor fuente no expuesto; CSP bloquea conexiones externas; revisión inalterada |
| Copia de fuente Sites | 90 blobs contrastados con árbol remoto; reconstrucción limpia y SHA-256 del Worker idéntico, 68 tests pasan. [Resultado](evidence/etapa-02/source-restore-result.json) |
| Archivo privado | ZIP comprobado con testzip; SHA-256 y tamaño conservados. No contiene historial ni bytes R2 |

No ejecutado: restauración D1/R2 remota completa, ensayo de autenticación real en staging, verificación física TV/iOS/Android, prueba visual nueva, cifrado, retención automática o recuperación de secretos. Sin RPO/RTO productivos acreditados. El servidor de consulta no prueba administración ni reproduce medios externos. La descarga administrativa no produjo archivo verificable; DOM alternativo no produjo JSON válido y fue descartado, sin atribuir corrupción al API.

Reversión: cerrar PR sin fusionar y detener proceso local; conservar copias. En una integración futura, revertir solo el commit de herramientas/documentación en rama nueva y repetir suite. No hay cambios remotos de datos ni infraestructura que revertir. La etapa 02 permanece parcial, conforme a [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md).

Control de entrega: 19 archivos limitados a `docs/`, `scripts/ops/` y `tests/recovery.test.mjs`; diferencias vacías en aplicación, migraciones, workflows, manifiestos de paquetes y AGENTS. Verificados 6 Markdown, 41 enlaces relativos y 11 JSON. `git diff --check` sin errores. Lectura final: main conserva `bd40330` sin protección, Pages último run 47903948334 y Sites versión 23/source `6609660`; no se modifican automatizaciones. El PR será un borrador apilado sobre etapa 01; los respaldos de código permanecen separados.

## Matriz de regresión

| Área | Archivos de pruebas | Alcance / límites |
| --- | --- | --- |
| Funciones, salas, pósters, persistencia | `tests/screenings.test.mjs`, `tests/display.test.mjs` | Calendario, agrupación, límites, errores de almacenamiento y legado; no TV real |
| Usuarios locales | `tests/users.test.mjs` | Altas, roles, PIN, último administrador y concurrencia; no certifica identidad real del proveedor |
| Publicación compartida, cabecera, QR y eventos | `tests/shared-api.test.mjs`, `tests/published.test.mjs` | Dos clientes simulados, permisos, revisión, eliminación/reemplazo y catálogo público |
| Seguridad, respaldo y medios | `tests/security.test.mjs` | Validación, origen, autorización, cabeceras, restauración, atomicidad y retención; D1 simulada con SQLite |
| YouTube | `tests/event-youtube.test.mjs` | URLs y parámetros de loop; no reproducción real ni permisos del titular |
| PWA y recuperación móvil | `tests/pwa.test.mjs` | Manifiesto/iconos, caché, almacenamiento fallido, rutas Worker, ausencia de controles privados |
| Estrenos por periodo (solo S) | `tests/premieres.test.mjs` | 15 días, salas independientes, excepciones, bisiestos, edición, publicación, permisos y restauración |
| Referencias externas (solo S) | `tests/references.test.mjs` | Enlaces e identidad de proveedor; no disponibilidad de páginas externas |

## Pruebas manuales y de integración pendientes

- Instalación y actualización real en iPhone Safari/Chrome y Android, incluidos icono del sistema, caché antigua, modo privado y regreso de suspensión.
- TV del lobby: resolución efectiva con barras del navegador, sinopsis extensa, todos los horarios, cabecera 800 × 86 de diseño, QR legible y contraste/reflejos reales.
- Dos computadoras reales con usuarios/roles de prueba en entorno aislado: alta, sesión, publicación, conflicto, revocación y actualización del lobby.
- TMDB con credencial autorizada; YouTube permitido y bloqueado; MP4/WebM con codecs soportados; carga/cambio/parada de eventos.
- Accesibilidad manual: teclado, lector de pantalla, foco, contraste, zoom y movimiento reducido; rendimiento/coste bajo carga y conexiones lentas.
- Restauración desde respaldo externo de D1 y bytes de R2; aislamiento entre sedes. No existe aún implementación multisede que certificar.
- Estado del despliegue GitHub Pages frente a su fuente y el Site. Leer una rama no acredita que ese commit esté servido al público.

## Procedimientos reproducibles

En la rama y revisión correctas, sin credenciales de producción:

```sh
node --version
npm --version
npm test
git diff --check
git status --short
```

Para cambios de Worker se puede ejecutar `node scripts/build-worker.mjs`; revisar el resultado antes de incluirlo. El comando histórico `npm run dev -- --port 4173` ofrece vista previa pública, pero puede llamar producción: no usarlo para ensayos aislados. Desde etapa 02, usar el procedimiento de `scripts/ops/sandbox.mjs` descrito en BACKUP_AND_RECOVERY.md. No introducir rutas de prueba ni bypass de autenticación en entregas.

## Reversión y comprobación posterior

Entrega documental: cerrar PR sin fusionar mantiene producción intacta. Si ya se integró con autorización, crear rama de reversión, ejecutar `git revert <SHA-del-commit-documental>`, revisar que solo cambian documentos y repetir controles pertinentes. La fusión puede disparar Pages: no realizarla automáticamente.

Futura entrega funcional: registrar previamente revisión de código, esquema, revisión de catálogo y ubicación del respaldo independiente; comprobar compatibilidad hacia atrás y recuperación en un entorno aislado. Revertir código no restaura D1 ni R2. Conservar el estado reemplazado y comprobar lectura pública, permisos, horarios y actualización desde otro cliente. No ejecutar restauración real como parte de esta etapa.

## 2026-12-14 — Etapa 03, candidata aislada sobre PR #3 `5b372a0`

Rama `reconcile/etapa-03-2026-12-12`. Entorno Linux, SQLite local y R2 en memoria; sin D1/R2 ni catálogo productivos. Cronología real de bloques coherentes:

| Ejecución | Resultado real | Evidencia |
| --- | --- | --- |
| Incorporación de S, Node 24, antes de UX-03 | 78/78; exit 0; TAP 4 855,391 ms | `evidence/etapa-03/import-node24.txt` |
| Ampliación de sandbox: suite recovery | 10/10; exit 0; TAP 1 017,170 ms | `sandbox-first-node24.txt` |
| Recovery + reconciliation, primera ejecución | 15/16; exit 1 | `targeted-node24.txt` |
| Misma suite tras corregir expectativa del test | 16/16; exit 0; TAP 1 022,942 ms | `targeted-fixed-node24.txt` |
| Regresión completa, Node **24.24.0** | **84/84**, sin omitidas/canceladas; exit 0; TAP **1 638,411 ms** | `final-node24.txt` |
| Regresión completa, Node **22.24.0** | **84/84**, sin omitidas/canceladas; exit 0; TAP **2 200,101 ms** | `final-node22.txt` |
| Build Worker, dos veces por runtime | **4/4 idénticos**, 5 317 562 bytes | `build-results.json` |
| HTTP local con fixture nuevo | 40/40 GET 200; 10 por ruta | `http-local.json` |

Los nombres abreviados de evidencia corresponden a `docs/evidence/etapa-03/`. [Resumen de regresión](evidence/etapa-03/test-results.json). El fallo inicial comparaba la imagen deshabilitada pública con cadena vacía; la proyección pública la omite (`undefined`) correctamente. Se corrigió la expectativa, no el API. Node 22 advierte que SQLite es experimental; npm advierte sobre una opción de proxy del entorno. No fueron fallos de pruebas.

Comandos de regresión (desde raíz; shell expande los archivos):

```sh
node --test --test-reporter=tap tests/*.test.mjs
npm exec --yes --package=node@22 -- node --test --test-reporter=tap tests/*.test.mjs
node scripts/build-worker.mjs
npm exec --yes --package=node@22 -- node scripts/build-worker.mjs
```

Se ejecutó cada build dos veces secuenciales y se calculó SHA-256 del resultado tras cada ejecución: `0fd968823ad947cb293ea6e988e659b1299e3b7f883f6730ddfa7477d98640b5`. La prueba PWA también construye y carga el Worker. No se versiona el artefacto; `.gitignore` excluye `/dist/server/`. Las últimas modificaciones posteriores a regresión fueron documentación/evidencias, no código funcional.

Los seis casos nuevos de `tests/reconciliation.test.mjs` comprueban estructura UX-03, compatibilidad de reglas lobby/PWA, iconos oficiales/gate, separación fixture/restauración, sincronización HTTP entre clientes con revisión 409/origen 403 y eventos de imagen/YouTube en memoria sin perder catálogo. No se añadieron dependencias. Las suites existentes incluyen periodos, edición, permisos, historial, recuperación, caché PWA y datos anteriores; véase matriz HIS en [RECONCILIATION.md](RECONCILIATION.md).

### Navegador y medición

Chrome remoto: lobby en iframe CSS 1280×720 y 1920×1080; PWA 320×568 y 375×667; administrador 768×1024. Lectura DOM y captura visual: columnas independientes sin desbordamiento, identidad original, hora, cabecera, QR y texto largo. Precio ficticio editado visualmente de 25 a 31; mensaje de éxito y `$31` en otra pestaña del lobby. No se midió el retraso de polling ni se verificó instalación física. [Observaciones detalladas](evidence/etapa-03/browser-observations.json).

Límites/errores de instrumentación: selector de rol de día sin coincidencia; acceso al `contentDocument` del iframe no soportado. Se continuó con estado visible y locator dentro del iframe. Un primer sondeo Python al puerto de preview en otra sesión recibió conexión rechazada; las 40 mediciones válidas se realizaron con `startSandbox({fixture:true,fixtureAdmin:true})` dentro del mismo proceso Node y se cerró el servidor al terminar. La medición usa `fetch` secuencial, `performance.now()` y bytes de `arrayBuffer()`; no hace peticiones productivas. Gzip se calculó por archivo con Python `gzip.compress(..., mtime=0)` y nivel predeterminado 9; excluye `dist/server/` del inventario estático.

**No ejecutado:** Safari/WebKit/iPhone, Android/TV físicos, OAuth/altas reales, R2/D1 remotos, reproducción YouTube/TMDB externa, instalación/offline manual del navegador, HAR, LCP/INP/CLS, CPU/RAM o rollback desplegado. Los tests de caché/instalación son simulados o estructurales. Bloquear servicios externos es parte deliberada del ensayo.

Reversión: cerrar PR y detener preview, sin modificar datos reales; si se integra en el futuro, revertir commit de 03 en nueva rama y repetir suite. Etapa 02 continúa abierta. No se ejecutó etapa 04.

## Etapa 04 · 2026-12-15

Rama `perf/etapa-04-2026-12-15`, base `931adaca7e683bc5aa561250a6803c285d204069`. Solo SQLite en memoria, ensayos locales, datos ficticios. Sin cambios de infraestructura. El [informe](PERFORMANCE.md) conserva separada la línea base histórica de 01.

| Bloque ejecutado | Resultado |
| --- | --- |
| Base con `node --test tests/*.test.mjs` | Node 22.24.0 y 24.24.0, 84/84 en cada uno |
| API, seguridad, conciliación y rendimiento inicial | Node 24, 28/28 en `tests/{performance,shared-api,security,reconciliation}.test.mjs` |
| Cliente y PWA | Node 24, sintaxis de main.js y app.js con `node --check`, 22/22 en `tests/{performance,pwa,published,display}.test.mjs` |
| Ampliación de rendimiento | 9/9 y después 10/10 en `node --test tests/performance.test.mjs`. Incluye pausa oculta, exclusión de consultas solapadas y cambio de día simulado |
| Candidata con `node --test --test-reporter=tap tests/*.test.mjs` | [Node 22](evidence/etapa-04/node22.txt) y [Node 24](evidence/etapa-04/node24.txt), 94/94 por ejecución, sin omisiones |
| Worker | Compilación de la suite y `node scripts/build-worker.mjs` adicional por versión. Cuatro SHA-256 iguales a `0a28e3b2ad5edaefea2062123461a7c6cce63797382fa121243ada5fae5a0c25` |
| Retirada del parche de código y pruebas | Se exportó el árbol de la candidata en un directorio temporal y se aplicó `git apply --reverse` a la diferencia funcional. Se regeneró el Worker con el SHA-256 original `0fd968823ad947cb293ea6e988e659b1299e3b7f883f6730ddfa7477d98640b5`. Node 24 pasó 84/84. Sin ensayo de retroceso de un dispositivo instalado |

### Reproducción del ensayo de carga

En cada revisión y versión de Node ejecutar en serie `node scripts/build-worker.mjs` y `node scripts/ops/measure-performance.mjs`. Para la base copiar solo ese guion de la candidata a la ruta equivalente del PR #4 en una copia temporal. El guion conecta el cliente PWA con el Worker generado dentro del proceso y cuenta cuerpos, lecturas públicas y escrituras solicitadas a una caché simulada. Comprueba la respuesta pública, precio y CORS en 31 consultas sin pausas y otras 31 con una edición antes de la 16. La precarga suma los archivos solicitados por el manejador de instalación. Los tamaños gzip se comparan con los mismos parámetros de Node. Node 22 avisó del carácter experimental de SQLite y del agente de proxy.

### Verificación de las tres vistas

Chromium 141.0.7390.0 sin interfaz gráfica y Playwright 1.62.1, herramientas temporales fuera del proyecto. El ejecutable del sistema tenía un enlace roto. Se usó Chromium temporal sin añadir dependencias de aplicación. Iniciar `startSandbox({fixture:true,fixtureAdmin:true})` en loopback. Abrir tres contextos separados con tráfico externo bloqueado. Lobby a 1366 × 768, PWA a 390 × 844 y administración a 1280 × 800 píxeles CSS.

1. Comprobar $25 en las dos vistas públicas y tres paneles en el lobby. Simular el evento de conexión en ambas. Verificar respuesta 204 y conservación del primer elemento de dulcería.
2. Abrir Dulcería en administración, editar el producto ficticio y esperar a que aparezca «Guardar cambios» con el precio original de $25. Introducir $35 y verificar el importe en POST y la revisión 2.
3. Esperar el intervalo automático, sin forzar recarga. Ambas vistas mostraron $35 en 29 451 ms desde la confirmación. Desconectar la PWA, recargar sin red y confirmar $35 y el aviso. Reconectar y verificar salida del modo sin conexión. Cero excepciones JavaScript detectadas en la corrida final. [Secuencia observada](evidence/etapa-04/chromium.json).

**Incidencia del ensayo.** Dos primeros intentos vencieron a los 37 y 38 s. El segundo mostró que el formulario se rellenaba antes de terminar de abrir la edición. El servidor conservaba $25 en la revisión 2. Se corrigió la espera del guion y se comprobó el valor enviado. El administrador quedó intacto. Revisar en una futura validación administrativa el intervalo de transición del formulario.

No se ejecutaron pruebas con dispositivos físicos, Safari, servicios de terceros, autenticación real ni producción. Para revertir la candidata seguir [el procedimiento de retirada](PERFORMANCE.md). La etapa 02 continúa abierta.

## Etapa 05 · 2026-12-15

Rama `feat/etapa-05-2026-12-15` sobre PR #5, `7ea045efa1b45695591776762afc44f02b54dd25`. Datos ficticios de `previewEnvironment`, SQLite en memoria, simulador de objetos, navegador limitado al origen local. [Guía y reversión](ADMINISTRATION.md).

| Bloque | Resultado observado |
| --- | --- |
| Base antes de implementar | 94/94 en Node 22.24.0 y 24.24.0 |
| API, historial, seguridad, recuperación, rendimiento y PWA | 59/59 en Node 24 al incorporar las rutas y el calendario |
| Validación y editor | Seis casos iniciales de administración. 33/33 al integrar formularios, pantallas, horarios, estrenos y usuarios. 100/100 en la primera integración completa |
| Lectura de medios y sesión | 43/43 en administración, seguridad, rendimiento y PWA |
| Cobertura adicional | Diez pruebas en `tests/administration.test.mjs` cubren roles, firmas, tamaños, publicación, 409, vigencia, restauración, calendario, guías, compatibilidad y rotación |
| Regresión final | [Node 22.24.0](evidence/etapa-05/node22.txt) y [Node 24.24.0](evidence/etapa-05/node24.txt), 104/104 por ejecución, sin omisiones |
| Construcción | Cuatro compilaciones con SHA-256 idéntico `9e3c93e6bfe970846a07f211d877cad559fd5bf6f75bd52087d50d9ddf8caff1` |
| Reversión del código | Árbol exportado a carpeta temporal, parche funcional retirado con `git apply --reverse`. Worker de 04 recuperado, SHA-256 `0a28e3b2ad5edaefea2062123461a7c6cce63797382fa121243ada5fae5a0c25`. 94/94 en Node 24. Sin restauración productiva |

### Reproducción

Ejecutar en serie con cada versión de Node. La suite genera el Worker y el segundo comando vuelve a compilarlo. Node 22 emitió avisos experimentales de SQLite y del agente de proxy.

```sh
node --test --test-reporter=tap tests/*.test.mjs
sha256sum dist/server/index.js
node scripts/build-worker.mjs
sha256sum dist/server/index.js
node scripts/ops/measure-performance.mjs
git diff --check
```

### Comprobación de interfaz y operación

Chromium 141 sin interfaz gráfica, Playwright 1.62.1 externo al proyecto. Servidor local creado con `startSandbox({fixture:true,fixtureAdmin:true})`. Bloqueo de solicitudes externas. Tres contextos para `/admin/`, `/` y `/app/`. La autorización pública y de roles se probó además en Node sin identidad simulada automática del navegador.

1. Contar solicitudes de API en la base y candidata al abrir administración, entrar a Dulcería, esperar el formulario de edición del producto ficticio y guardar precio de $25 a $35. Confirmar en la API pública. [Resultados comparativos](ADMINISTRATION.md).
2. Subir un PNG local, comprobar lectura en lobby y PWA, reemplazar por URL y volver a una carga local. Probar por separado conversión de JPEG, PNG y WebP a WebP conservando 180 × 180 px. Solo se verificó persistencia de la URL externa. No se consultó el recurso externo.
3. Publicar en memoria los siete fondos y verificar su selección. Cargar, reemplazar y quitar el personalizado. Guardar una fecha vencida y comprobar el fondo original. Comprobar visualmente la franja, los tres paneles y las guías. Verificar el selector por teclado y el foco. La medianoche de Puebla se simuló con fechas fijas en Node.
4. Crear, reordenar, ocultar y retirar enlaces. Asignar logos en cabecera, pie y aplicación. Comprobar que el patrocinador futuro no aparece. Enviar el evento de conexión para consultar cambios sin recargar. Recargar PWA sin red y reconectar. Sin desbordamiento horizontal en lobby de 1366 × 768 y PWA de 390 × 844 ni en los tres apartados de administración medidos a 390 px. [Resultados](evidence/etapa-05/chromium.json).
5. Probar dos ediciones concurrentes. El borrador de $39 recibió 409 al existir un guardado de $47. El borrador siguió visible. La recarga explícita mostró $47. [Conversión, guías y conflicto](evidence/etapa-05/extra.json).

**Incidencias corregidas en el ensayo.** Una prueba inicial de imagen heredada preparó el catálogo sin incrementar revisión, provocando una colisión de historial y respuesta 500. Al avanzar la revisión del dato ficticio pasó el caso. La primera comprobación de la guía de evento buscó el texto dentro del formulario. Al incluir el párrafo de ayuda contiguo se verificaron formatos, peso y proporción. Las corridas finales no detectaron excepciones JavaScript.

**Límites.** Sin pruebas físicas de TV, iPhone o Android, sin Safari, OAuth, D1 o R2 reales. GIF, BMP y AVIF quedaron sujetos al decodificador, sin ensayo específico. Sin despliegue, fusión ni avance a 06.

## 2026-12-15 · Etapa 06 · PWA

Linux, rama `feat/etapa-06-2026-12-15`, base `7a9592fc0d6f8f4cc3e20d72266bf4b86dc079a7` del PR #6. Datos ficticios, SQLite en memoria y servidor de prueba en loopback. Sin consultas al catálogo operativo. [Informe, límites, procedimiento de reversión y mediciones](PWA_AUDIT.md).

| Ejecución | Resultado observado |
| --- | --- |
| Base con `node --test --test-reporter=tap tests/*.test.mjs` | 104/104 en Node 22.24.0 y 24.24.0 en 2078 y 2239 ms |
| Cambios de interfaz, arranque y caché | 24/24 en `node --test tests/{pwa,performance}.test.mjs`. Con administración 34/34. Repetición de las 24 tras los ajustes de almacenamiento y fragmentos |
| `node --test tests/pwa-mobile.test.mjs` | 8/8 con Node 24. Controles, teclado, ayuda alternativa, almacenamiento, lectura provisional, anclas y renovación |
| Regresión final con el comando de la base | [112/112 en Node 22](evidence/etapa-06/node22.txt) en 1707 ms y [112/112 en Node 24](evidence/etapa-06/node24.txt) en 1686 ms. Cero omitidas |
| `node scripts/build-worker.mjs` y `sha256sum dist/server/index.js` | Tras cada suite y al regenerar, cuatro hashes iguales a `dc7ecb5a3377f43d3cfa70bc0760370812441ab14df49dfc05c2cae5f888acbf` |
| `node scripts/ops/measure-performance.mjs` | Dos ejecuciones, una por runtime. Escenarios estable y con edición en memoria. Resultados JSON en [evidencias](evidence/etapa-06/) |
| Parche inverso en copia temporal con `git apply --reverse`, compilación y suite | 104/104 en Node 24 en 1611 ms y hash de la base recuperado |

### Ensayos de navegador ejecutados

Playwright 1.62.1 externo al repositorio, WebKit 26.5 WPE en Linux con perfil iPhone 13 y Chromium 141.0.7390.0 con perfil Pixel 5. Se utilizó WPE ante la ausencia de dependencias gráficas GTK. La franja de datos ficticios se conserva en la página de ensayo. Sin nuevas dependencias del producto.

1. Desde la raíz, iniciar una instancia temporal con `node --input-type=module -e "import {startSandbox} from './scripts/ops/sandbox.mjs'; const s=await startSandbox({fixture:true}); console.log(s.url+'/app/')"`. Usar cada vez un contexto limpio. Repetir en la base y en la rama. Los ensayos automatizados usaron la misma función y cerraron el servidor al terminar.
2. Para el diagnóstico con registro de service worker bloqueado, probar apertura normal, impedir acceso a caches, retirar replaceChildren, lanzar excepción al crear IntersectionObserver y rechazar fetch de estado. Leer la cantidad de fichas y el estado a los 550 ms de DOMContentLoaded. Para la sexta prueba, guardar primero en línea, recargar con fetch de estado pendiente y leer a los 1900 ms. El caso llamado no-storage en los JSON de diagnóstico bloquea solo Cache Storage. El ensayo móvil aparte deniega tanto IndexedDB como Cache Storage.
3. Con el registro habilitado, esperar control y tres fichas. Revisar en 320×568, 375×667, 390×844, 412×915, 844×390 y 768×1024. Las columnas de sizes son ancho disponible, ancho del documento, ancho y alto del enlace superior, alto de Instalar y separación entre botones. En las 12 combinaciones no hubo desplazamiento horizontal de página. Los controles medidos alcanzaron 44 px. Se probaron el cierre de ayuda y retorno de foco, renta con Escape, dos enlaces de Facebook, búsqueda, filtro Hoy, actualización 204 y ausencia de solicitudes administrativas. El QR de ejemplo también lleva a Facebook y se excluyó del conteo de los dos accesos fijos. Contrastes calculados para los estilos nuevos de renta y enlace sobre blanco de 7.57 y 14.98 a 1.
4. La desconexión simulada con setOffline devolvió error interno de WebKit. Se sustituyó por apagar el servidor y reabrirlo en el mismo puerto. La primera recarga desde una sección falló en WebKit. Tras corregir el fragmento se comprobó recarga en #cartelera, apertura desde index.html y raíz, navegación directa a #acerca, lectura de tres fichas y renta sin servidor, recuperación con evento online y retorno simulado con pageshow.persisted. En modo instalado simulado se ocultó el botón. Sin errores JavaScript en las ejecuciones finales de navegación.
5. En una copia temporal de la base, instalar v6 y abrir otra vez bajo su control. Sustituir únicamente dist/app en esa copia, solicitar update, esperar el aviso y aceptar. En ambos motores hubo una sola recarga, v7 activa y caché pública v1 conservada. La primera lectura inmediata del aviso en WebKit fue prematura. Se repitió tras esperar 850 ms desde el estado de espera de la nueva versión.
6. La medición de renderizado se hizo en cinco contextos limpios por versión. Métodos y series en [PWA_AUDIT.md](PWA_AUDIT.md). Los escenarios de Playwright se ejecutaron fuera de la suite Node. No se instalaron apps en teléfonos físicos ni se verificaron servicios externos, métricas de campo o despliegues.

## 2026-12-15 · Etapa 07 · Protección de datos

**Sin publicar.** Linux en aislamiento. Rama `feat/etapa-07-2026-12-15`, base del PR #7 en `530e0fa06dd5ce462bc52fae16a803872664abe2`. Identidades ficticias, SQLite en memoria y almacenamiento de objetos simulado. El Worker se invocó como módulo local mediante objetos Request. Ninguna petición de prueba se envió al servicio productivo.

| Ejecución | Resultado |
| --- | --- |
| Base con `node --test --test-reporter=tap tests/*.test.mjs` | 112/112 en Node 22.24.0 y 24.24.0 |
| Permisos y membresías con `node --test tests/{security,administration,shared-api,premieres,reconciliation,performance,users,recovery,pwa}.test.mjs` | 88/88 en Node 24 |
| Medios, límites, proyección y Worker compilado con la suite anterior | 112/112 en Node 24 |
| `node --test tests/data-protection.test.mjs` | 11/11 nuevas en Node 24, con rollback de bitácora ante fallo simulado |
| `node --test tests/{pwa,data-protection,performance}.test.mjs` | 35/35 en Node 24, incluye respuestas del Worker compilado |
| Regresión final con el comando de la base | [123/123 en Node 22.24.0](evidence/etapa-07/node22.txt) en 1463 ms y [123/123 en Node 24.24.0](evidence/etapa-07/node24.txt) en 1534 ms. Cero omitidas |
| `sha256sum dist/server/index.js` tras cada suite completa final y tras repetir `node scripts/build-worker.mjs` | Cuatro resultados iguales a `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `node scripts/ops/measure-performance.mjs` | Primer ensayo fallido con 403 al editar desde el dominio ficticio. Se mantuvo el rechazo y se añadió una segunda comprobación del origen esperado en el módulo local. Al repetir se obtuvo 403 y luego 200 en ambos runtimes. [Node 22](evidence/etapa-07/performance22.json) y [Node 24](evidence/etapa-07/performance24.json) |
| `git apply --reverse` sobre copia temporal del código, compilación y regresión | 112/112 en Node 24 en 1388 ms. [Hash original y procedimiento](SECURITY.md) |

### Prueba del panel con dos ventanas y una tercera comprobación

Se usó Playwright externo al proyecto con WebKit 26.5 y Chromium 141.0.7390.0, 1280 × 850, contexto de escritorio y conexiones ajenas al servidor de prueba bloqueadas. El resultado está en [panel.json](evidence/etapa-07/panel.json). Para repetir en un equipo local aislado iniciar `node scripts/dev.mjs --fixture-admin --port 4173` en loopback, abrir `/admin/` y usar únicamente datos ficticios.

1. Desde Usuarios crear una persona de Dulcería. Volver a guardar el mismo correo como alta. Se comprobó 200 y luego 409 con mensaje de duplicado.
2. Editar el rol a Programación y desactivar. Verificar respuesta 200 y el texto Inactivo en la fila. Abrir el formulario de esa persona en una segunda ventana, marcar activo sin guardar.
3. En la primera retirar el acceso y confirmar. La respuesta fue 200. Guardar el formulario pendiente de la segunda ventana. Se recibió 409 y el aviso de acceso inexistente.
4. En una tercera ventana verificar que la cuenta continúa ausente. Ambos motores completaron la secuencia sin errores JavaScript. Cerrar las vistas y detener el servidor local.

Los resultados solo validan el contrato local. No se validaron autenticación del proveedor, protección de ramas, respaldo D1/R2 integral, recuperación del servicio, operación de producción, dispositivos físicos o límites reales de memoria. Véase [SECURITY.md](SECURITY.md).

## 2026-12-15 · Etapa 08 · Arquitectura multisede

**Sin publicar.** Rama `feat/etapa-08-2026-12-15` sobre el PR #8, `bad4c9669b06fe70ce4a40dc6f5337da59ddfa6f`. Linux, SQLite en memoria, objetos y cuentas ficticios y archivos en directorios temporales. Se reutilizaron la API, la recuperación local, la proyección de cartelera y las funciones de agrupación del repositorio. No se hizo tráfico de prueba hacia producción.

| Ejecución | Resultado local |
| --- | --- |
| Base con `node --test --test-reporter=tap tests/*.test.mjs` | 123/123 tanto en Node 22.24.0 como en Node 24.24.0 |
| `node --test --test-reporter=tap tests/multisite.test.mjs` | 8/8 inicialmente. 9/9 al incorporar el ejemplo reversible de datos anteriores en Node 24 |
| Regresión final con el comando de la base | [132/132 en Node 22](evidence/etapa-08/node22.txt) en 1349 ms y [132/132 en Node 24](evidence/etapa-08/node24.txt) en 1193 ms. Cero omitidas y cero fallidas |
| `node scripts/build-worker.mjs` y `sha256sum dist/server/index.js` | Tras cada suite y al regenerar se obtuvieron cuatro resultados iguales a la base, SHA-256 `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `node scripts/ops/measure-performance.mjs` | En una sede simulada, 31 consultas estables con 1 cuerpo de 7 841 B y 30 respuestas 204. Con una edición, 2 cuerpos y 29 respuestas 204. [Node 22](evidence/etapa-08/performance22.json) y [Node 24](evidence/etapa-08/performance24.json) |
| Parche inverso del ejemplo y pruebas en una copia temporal, compilación y suite Node 24 | 123/123 en 1162 ms, recuperado el hash de origen. Sin tocar la copia de trabajo ni datos remotos |

### Casos de aceptación ejecutados

1. La [muestra](examples/multisite.json) agrupa 6, 2 y 2 funciones en tres programas de una obra. Lobby y PWA coinciden el día común y se respeta la exclusión de una fecha.
2. Una obra del mismo nombre o una revisión posterior no altera el programa fijado. Se rechazan referencias ambiguas, ausentes y salas que faltan en la sede.
3. La cuenta administradora en A carece de acceso implícito al panel, historial, cambios de usuarios, restauración por API y evento de B. Se comparó el estado de B.
4. Una misma persona tiene Programación en A y Dulcería en B. Se probaron ediciones válidas y denegadas, revisión vencida, respuesta 204, historial y restauración de A sin alterar B.
5. Se leyeron objetos de prueba con la misma clave en dos almacenes separados. Detener el evento de A mantiene el de B visible. Los bytes de control de esta prueba no ensayan un reproductor.
6. Dos rutas de aplicación con idéntica revisión recuperaron su propia copia pública desde un doble de Cache Storage. Una tercera ruta sin copia rechazó la lectura sin conexión.
7. Se comprobó con Intl el cambio de fecha entre Puebla y Hermosillo. El cálculo de fechas de producción sigue configurado para Puebla.
8. El archivo sintético de A se restauró en un destino nuevo con una fila de catálogo, una membresía, una versión anterior, dos asientos y una imagen con los mismos bytes. Se verificó que B siguió igual.
9. Una separación y reconstrucción de muestra conservó cuatro registros, incluidos homónimos, periodos, funciones individuales y una ficha con dos salas, sin modificar el original.

### Límites y reversión

Los ensayos simulan dos contextos preseleccionados. No existe todavía un resolvedor multisede en el servidor público. No se probó aislamiento sobre una sola base física, API v1 real, derechos reales, carga simultánea de la red, cambio de sede en dispositivos, D1/R2 remotos ni migración productiva. Ninguna de estas pruebas cierra 02.

Para retirar la entrega, cerrar el borrador sin fusionar. Si se integra en el futuro, usar una rama nueva y `git revert <commit-de-08>`, regenerar el Worker y repetir la suite anterior. El [procedimiento para una futura migración](MULTISITE_ARCHITECTURE.md) exige controles independientes de recuperación y aprobación.

## 2026-12-15 · Etapa 09 · Programación en una base central

**Sin publicar.** Rama `feat/etapa-09-2026-12-15`. Base del PR #9 en `7ed85edf18df7ae11d078fa98bec8b4fab115a55`. SQLite 3.54.1 en ambos ejecutables. Carpeta temporal aislada, catálogo ficticio de 08 y dos iconos del repositorio como muestras de bytes. Ninguna escritura en un servicio remoto de datos.

| Prueba local | Node 22.24.0 | Node 24.24.0 |
| --- | --- | --- |
| Regresión de la base antes de editar | 132/132 | 132/132 |
| Regresión final con 16 casos nuevos | [148/148](evidence/etapa-09/node22.txt) | [148/148](evidence/etapa-09/node24.txt) |
| Duración de la suite final | 1 186,29 ms | 1 202,12 ms |
| Muestra SQLite | [140 KiB](evidence/etapa-09/central22.json) | [140 KiB](evidence/etapa-09/central24.json) |
| Worker histórico estable, mediana y p95 locales | [0,1265 y 0,5651 ms](evidence/etapa-09/performance22.json) | [0,1309 y 0,4448 ms](evidence/etapa-09/performance24.json) |
| Reversión de código y prueba en otra copia | Sin ejecutar | 132/132 |

Ejecutar desde la raíz con cada versión de Node. La prueba específica se desarrolló en tandas de 9, 15 y 16 casos con Node 24. Las dos regresiones finales incluyen todos los casos. Cero fallos, cancelados u omitidos en las suites finales.

```sh
node --check scripts/central/store.mjs
node scripts/central/rehearse.mjs
node --test --test-reporter=tap tests/central.test.mjs
node --test --test-reporter=tap tests/*.test.mjs
sha256sum dist/server/index.js
node scripts/build-worker.mjs
sha256sum dist/server/index.js
node scripts/ops/measure-performance.mjs
```

- Integridad correcta y cero infracciones de claves externas. `cmp` confirmó que coincidieron ambas salidas JSON del ensayo. Se eliminaron las ordenaciones temporales observadas en el primer plan diario al añadir `program_id` al índice `schedule`. La comprobación automatizada exige el índice y ausencia de árbol temporal en esta muestra.
- Casos cubiertos en [central.test.mjs](../tests/central.test.mjs) con salas y programas que repiten IDs en dos sedes. Se probaron referencias cruzadas, homónimos y referencias duplicadas, revisiones editoriales fijadas y aceptación explícita, permisos distintos para el mismo actor, revocación, dos conexiones secuenciales con revisión obsoleta, reintentos y conflictos. Se compararon los agrupadores de lobby y PWA, los precios, las horas, las exclusiones y el cambio de día. Se probaron solapamientos entre días, huecos y repeticiones de hora, cinco horarios, movimiento y cancelación con ID estable.
- Recuperación selectiva de programación e imagen ausente. Permanecieron la revocación posterior y el historial, y la otra sede conservó datos, archivos e historial. La restauración rechazó otra sede, manifiesto alterado y medios ausentes o corruptos. Un fallo local de inserción inducido después del borrado dejó ambas carteleras intactas tras la reversión SQL.
- El SHA-256 del Worker coincidió con la base en las cuatro comprobaciones finales y en la reversión, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c`. El ensayo de rendimiento mide el Worker anterior con 31 consultas, 7 841 bytes de cuerpos sin cambios y 15 682 con una edición. No mide la nueva base, latencia de red ni una instalación de producción.
- Para probar el retroceso se exportó el árbol con el código y los casos nuevos mediante `git archive`, se aplicó `git apply --reverse` al parche de esos cuatro archivos y se repitieron la compilación y la regresión bajo Node 24. No se tocó la rama base. [Procedimiento y límites](CENTRAL_DATABASE.md).
- Node 22 emitió avisos experimentales de SQLite y del agente de entorno HTTP. No se midieron carga concurrente de red, facturación real, restauración integral D1/R2, navegadores, dispositivos físicos, accesibilidad de interfaz ni despliegue. No cambió la interfaz. La etapa 02 continúa abierta.

## 2026-12-16 · Reanudación de 02

**Sin despliegue.** Rama `ops/etapa-02-recuperacion-2026-12-16` sobre `a88c780`. El acceso administrativo a GitHub se recuperó tras iniciar sesión. Se consultaron ramas y reglas antes y después del cambio. [Estado posterior](evidence/etapa-02b/github.json). No se ensayó un push destructivo.

- El primer intento de abrir el código de Sites falló en un directorio con otro repositorio. En una carpeta vacía con el certificado de confianza del entorno se recuperó el commit de la versión 24. `python -m zipfile -e` en una carpeta nueva, `sha256sum --check --quiet SHA256SUMS` (166 entradas), `diff -qr` sin diferencias. En cada raíz recuperada se ejecutaron `node scripts/build-worker.mjs` y `node --test --test-reporter=tap tests/*.test.mjs` en Node 24.24.0. GitHub 57/57 y Sites 68/68. El Worker reconstruido de Sites coincide con el archivado, SHA-256 `0fd968823ad947cb293ea6e988e659b1299e3b7f883f6730ddfa7477d98640b5`.
- Candidata base 148/148 por motor. Regresión intermedia `node --test --test-reporter=tap tests/{recovery,shared-api}.test.mjs` 16/16 y luego `node --test --test-reporter=tap tests/recovery.test.mjs` 13/13 en Node 24. Regresión completa 151/151 en [22.24.0](evidence/etapa-02b/node22.txt) y [24.24.0](evidence/etapa-02b/node24.txt), con el mismo comando de todas las suites. Cero fallos y omisiones. SHA del Worker candidato sin cambios respecto a 09. Reversión en árbol temporal mediante `git archive`, `git apply --reverse` del parche de código y pruebas, compilación y regresión 148/148 en Node 24.
- Se validaron inventario y metadatos, bloqueo de bytes incorrectos, autenticación local con claves efímeras, rechazo de cabeceras ajenas, acceso por rol, suspensión, historial y lectura de bytes desde un respaldo sintético. No se probó OAuth, exportación de operación, recuperación productiva, staging externo o dispositivos.

## 2026-12-16 · Etapa 10 · Permisos multisede

**Solo ensayo local.** Base `fcec21d` del PR #11. Sin usuarios reales ni conexiones a servicios productivos durante las pruebas. Desde la raíz de la rama `feat/etapa-10-2026-12-16`.

| Comando | Resultado |
| --- | --- |
| `node --test --test-reporter=tap tests/central.test.mjs` | 16/16 en Node 24 al compartir la lectura del rol |
| `node --test --test-reporter=tap tests/recovery.test.mjs` | 13/13 al admitir formularios además de JSON |
| `node --test --test-reporter=tap tests/access.test.mjs` | Primer intento 9/11. HTTP 415 por `charset=UTF-8` en formularios. Tras corregir el tipo admitido, 11/11. Repetición tras exigir recibo de confirmación, 11/11 |
| `node --test --test-reporter=tap tests/*.test.mjs` | [Node 22.24.0](evidence/etapa-10/node22.txt) y [Node 24.24.0](evidence/etapa-10/node24.txt) 162/162 cada uno. Cero fallos, cancelaciones u omisiones |
| `git archive` del árbol candidato, `git apply --reverse` del código y pruebas en copia temporal, `node scripts/build-worker.mjs` y suite anterior | 151/151 en Node 24. SHA-256 del Worker antes y después de revertir `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| Demostración local extraída del ZIP | `node --test --test-reporter=tap tests/access.test.mjs`, 11/11 en cada motor. Inicio interactivo y salida con SIGINT verificados en Linux con Node 24 |

La demostración `Cinema_CCU_Usuarios_Demo_10.zip` tiene SHA-256 `c45b01da869f7332e1587f488a41b22d5ae143e9c82ba0531c5258d1204ffb17`. El paquete no contiene la base de operación, paquetes instalados ni credenciales.

Las pruebas cubren altas, cambios de rol, suspensión, reactivación, retiro confirmado, accesos simultáneos en dos sedes, pérdida inmediata de permisos en la siguiente operación, protección contra cambios propios, último administrador, separación de coordinación, rechazo de formularios obsoletos y repetidos, fallo de registro y recuperación del catálogo sin reactivar cuentas. Dos conexiones actuaron secuencialmente. Se comprobó por HTTP el HTML servido, etiquetas, estilo de foco, origen, autenticación y caché. No hubo prueba visual en navegador, teclado, lector de pantalla, Windows, dispositivos reales, autenticación del proveedor o carga concurrente. No se inició 11.

## Etapa 02 · 16 de diciembre de 2026 · Recuperación

Base e13e4f2. Node 22.24.0 y 24.24.0, `node --test --test-reporter=tap tests/*.test.mjs`, 166/166 en cada ejecución. Incluye acceso denegado, corrupción, cambios durante el corte, objeto huérfano y restauración SQLite ficticia. Worker Sites original, temporal y retirado, 68/68 en cada corrida local Node 24. Dos intentos reales abortados por 404 y un corte verificado en Chrome. No se verificó el disco, una segunda identidad del proveedor ni recuperación real sobre D1 de producción. [Pruebas, límites y reversión](RECOVERY_RUN.md).

Evidencia [Node 22](evidence/etapa-02c/node22.txt) y [Node 24](evidence/etapa-02c/node24.txt). Parche inverso en copia desechable sobre el árbol probado, reconstrucción y 162/162 en Node 24. Mismo SHA-256 del Worker de la candidata antes y después de la reversión (9e138db2…).

## Etapa 11 · 16 de diciembre de 2026

Sobre c3ce2ec, `node --test --test-reporter=tap tests/*.test.mjs` en [Node 22.24.0](evidence/etapa-11/node22.txt) y [24.24.0](evidence/etapa-11/node24.txt). 171/171 en ambos. Cinco casos nuevos de alta y programación aisladas, colisiones y reintentos, validación y revocación, protección de salas y restauración, formularios HTTP y escape. El parche inverso en copia desechable devolvió 166/166 en Node 24 y el mismo SHA-256 del Worker candidato (9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c).

[Chromium 141](evidence/etapa-11/chromium.txt), Playwright para Python disponible en el entorno, `CHROMIUM_PATH=/tmp/chromium python tests/venues-browser.py`. El primer envío dio 403 por Origin null. Corregido en el servidor local para formularios. Se conserva el rechazo de orígenes nulos y externos. Se precisó un selector ambiguo de prueba. En el recorrido final se comprobó entrada al gestor por Tab y Enter, alta en 1280 × 840, sala y cambios en 375 × 840, verificación desde otra sesión en 320 × 800, denegación entre sedes y alta, suspensión y reactivación de un usuario. Sin desplazamiento horizontal en las vistas medidas y controles de formulario de al menos 44 px de alto. El paquete local extraído repitió 16/16 en ambos Node y el recorrido de Chromium. Sin prueba del iniciador de Windows, dispositivos físicos, Safari, lector de pantalla ni identidad institucional. [Reversión](VENUES.md).

## 2026-12-17 · Publicación 11.1

- Candidata 062d272. Con Node 22.24.0 y 24.24.0, ejecutar en cada versión `node --test --test-reporter=tap tests/*.test.mjs` y `node scripts/build-worker.mjs`. Resultado inicial 171/171 en cada versión, cero omitidas. SHA-256 reproducible en [11.1](RELEASE_11_1.md). La batería anterior de Sites reconstruyó el servidor anterior y pasó 68/68. Para el exportador temporal se ejecutaron por separado seis controles con identidades ficticias sobre el servidor antes de empaquetarlo, con comprobación de no almacenar en caché, rechazo de anónimo, otra cuenta, consulta y POST sin origen, y acceso del titular a pantalla y lector.
- Sites privado. Se corrigió en el ensayo la omisión de sesión en la lectura del sitio privado. La consulta pública conserva acceso anónimo. El titular autenticado ejecutó pruebas con datos ficticios y perfiles simulados de consulta, dulcería y programación. Lectura y 204, denegaciones y suspensión, imagen en R2, estreno con dos horarios, rechazo de edición simultánea, fondo, evento, rango de 8 bytes y recuperación inicial correctos. En Chrome se guardó Navidad en administración y el lobby abierto cambió sin recarga. También volvió al original tras guardarlo. Se retiró el mecanismo de prueba.
- Copia final 164. Se controlaron versiones del inventario y se restauraron 63 entradas en una base local temporal. Historial de interrupciones, límites y resultado de descarga en [11.1](RELEASE_11_1.md). Se revisó que el archivo final tenga el Worker esperado y carezca de herramientas de ensayo o recuperación.
- Sites 29 en Chrome. Vista de 1786 × 801 píxeles CSS. Tres paneles con altura visible y de contenido de 562 px, documento de 1786 × 801 y estado en línea. Se comprobaron los controles de imagen por archivo y URL, siete fondos, imagen propia, redes y patrocinadores sin guardar en producción. La PWA mostró primero la versión anterior. Al pulsar «Actualizar aplicación» aparecieron ambos enlaces a Facebook con imágenes cargadas y «Renta de salas de cine». Al abrirlo se mostraron el Asesor de Espacios y 2617, 2645 y 2514. Se observó la programación actual y ausencia de controles de administración y pantalla completa en la PWA. La ruta de resguardo dejó de servir la utilidad. Sin pruebas físicas ni alta de cuentas reales.
- Tras actualizar la documentación se repitió la batería completa en ambas versiones de Node con 171/171 en cada una. Ambas compilaciones reprodujeron el servidor publicado. Se cotejó la secuencia de las 21 filas originales y se ejecutó git diff --cached --check.

### Seguimiento del ZIP 164

En Chrome se distinguieron los archivos 153, 162 y 164 por nombre y tamaño. El enlace de 164 correspondía a 182 272 856 bytes y 63 entradas comprobadas en origen. La descarga directa del enlace temporal no informó una ruta. Al activar el enlace con el teclado se recibió el evento de descarga y el titular dio acuse. Sin ruta disponible para leer de nuevo el archivo. Se comprobó la consistencia del registro JSON, el bloqueo de nuevas publicaciones, la agenda completa 00–20 y la ausencia de cambios fuera de la documentación.
Regresión del seguimiento con node --test --test-reporter=tap tests/*.test.mjs. Node 22.24.0 y 24.24.0 pasaron 171/171 cada uno. El resultado de estas pruebas no certifica el ZIP local.

## 2026-12-17 · Etapa 11.2 sin publicación

Rama feat/etapa-11-2-2026-12-17, base c1c569e del PR #15. La revisión funcional tiene árbol e90fba08bd4d54ccedfddf26cf147907e508e033. Todo el ensayo se hizo con datos sintéticos y carpetas temporales. Sin archivos del titular.

1. Node 24, pruebas de transporte, recuperación y base central tras extraer utilidades comunes, 33/33. El primer ensayo de continuidad dio 7/9. Una expectativa confundía el indicador de creación con el recibo persistido y el escenario intentaba duplicar una sala antes de comprobar las claves externas. Corregidos ambos casos, 9/9.
2. Se ejecutaron los observadores con temporizador controlado, comprobando reintento tras error, espera de huella independiente y ausencia de duplicados. Sin esperar un día de reloj ni instalar servicios. Ensayos de permisos con dos sedes, suspensión preservada, imágenes, huella incorrecta, corrupción, enlace simbólico, esquema inesperado, referencias perdidas, carreras y cambios de inventario. Primera regresión completa 185/185 en cada versión.
3. Durante la optimización el informe buscaba dos campos en el manifiesto anterior. Fallaron los casos de transporte directo y una medición. Se corrigió la lectura de alcance y procedencia desde la instantánea validada. Recuperación, continuidad y transporte 31/31. Se agregó compatibilidad de generaciones y rechazo de historial duplicado, transporte 10/10.
4. Ejecución final con `node --test --test-reporter=tap tests/*.test.mjs` y `node scripts/build-worker.mjs` en Node 22.24.0 y 24.24.0. 186/186 en cada uno, cero fallos, cancelaciones u omisiones. La versión 22 advirtió sobre API experimentales. Ambos Workers coinciden con 11.1, SHA-256 9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c.
5. `node scripts/ops/measure-continuity.mjs`. Muestra de 63 entradas y 182 124 780 bytes con 52 revisiones anteriores, dos cuentas ficticias, 52 registros y siete objetos de relleno que no son videos reproducibles. Una ejecución local por configuración, sin red, importes de memoria de todo el proceso. Se verificaron las cuatro tablas y siete objetos.

| Ejecución | Tiempo | Máximo de memoria residente |
| --- | ---: | ---: |
| Node 24 antes de procesar por fila | 6661 ms | 1 962 116 KiB |
| Node 24 después | 2710 ms | 234 144 KiB |
| Node 22 después | 3069 ms | 214 180 KiB |

Lecturas de control. Sites 29, de176786073d004f933cd4c8fc53b839414856b2. main bd40330566f3cd1aa742194c357d9d75d435eb88. Reglas 29728507 y 29728566 activas, sin actores exentos. Sin diferencias contra c1c569e en dist, worker, .openai, drizzle, .github, compilador o dependencias. No hubo prueba de cuentas reales separadas, guardado del ZIP del titular en disco, exportación de producción, dispositivos físicos o ejecución diaria desatendida en infraestructura real. Ver [operación y pendientes](CONSOLIDATION.md).

## Etapa 12 · 17 de diciembre de 2026

**Sin publicar.** Linux, base d4414a0, plan 2b7fcff y código 84a2b27 en GitHub. SQLite en memoria, medios de prueba temporales y servidor en 127.0.0.1. Datos de ensayo con reloj inyectado del 18 de enero de 2027. Sin conexión a servicios de producción.

| Comando o comprobación | Resultado observado |
|---|---|
| `node --test tests/pages.test.mjs` | 7/7 en Node 24. Salas, horarios y precios, zonas y año nuevo, alta en un mismo club, carteles, cancelación, reprogramación, revocación, autenticación, consultas inválidas, muestra determinista |
| `node --test --test-reporter=tap tests/*.test.mjs` | 193/193 en Node 22.24.0 y 193/193 en 24.24.0. Cero fallos y cero omitidas |
| `node scripts/build-worker.mjs` en ambos entornos | Mismo SHA-256 que la base, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `python tests/venues-browser.py` | Chromium 141.0.7390.0. Alta de sede, navegación, salas, restricción de acceso y gestión de usuarios |
| `python tests/pages-browser.py` | Chromium 141.0.7390.0 y WebKit 26.5. Anchos 320, 390, 768 y 1280 sin desplazamiento horizontal. Lobby 1280 × 720, 1366 × 768 y 1920 × 1080 sin desplazamiento vertical con el contenido probado. Controles de al menos 44 px de alto. Dos sesiones, cambio de dirección, rotación y suspensión con temporizadores adelantados mediante Playwright |
| Muestra sin conexión | En ambos motores, acceso local con solicitudes externas bloqueadas, después modo desconectado. Logotipo, teclado, cambio de sede y fecha, día vacío y movimiento reducido. Dos generaciones con Node 22 y 24 comparadas con `cmp`. 35 151 bytes, SHA-256 `d16453061a090ff2048bdd78bd62f9b621ed2b1d5820a5eef9ee42d7e99ae506` |

**Incidencias.** El lanzador de Chromium del sistema carecía de ejecutable. Se reutilizaron motores locales mediante `CHROMIUM_PATH` y `WEBKIT_PATH`, sin agregar dependencias. Al repetirse la ejecución se había limpiado el binario temporal de Chromium. Se volvió a extraer del paquete local y se repitieron ambas pruebas de navegador con éxito. En WebKit al redimensionar a 1280 × 720 la página llegó a 752 px de alto. Se ajustaron márgenes y altura del cartel proporcional al área visible y se repitieron ambos motores. WebKit impedía abrir incluso el archivo local con la desconexión simulada desde el inicio. Se permitió solo el archivo al cargar y se desconectó a continuación. Las versiones de Node emitieron avisos experimentales de proxy y SQLite al ejecutar herramientas en 22.

**Lectura local.** Node 24 con `startUsers`, reloj de ensayo a las 18 h UTC, sesión de administración de demo-a, `fetch` secuencial y `performance.now()` hasta consumir el cuerpo. Cuatro recursos por vista sin carteles externos. CSS 6 226 B, JS 3 331 B, PNG 5 291 B. Primer HTML de cartelera 2 353 B en 8,78 ms y lobby 2 581 B en 3,62 ms. Totales respectivos 17 201 y 17 429 B de cuerpos, sin cabeceras ni compresión. Con la versión inicial, 30 solicitudes adicionales por vista devolvieron 204 con cero bytes de cuerpo. Mediana y p95 de 1,16 y 3,11 ms en cartelera, 1,15 y 1,95 ms en lobby. Un sondeo cada 30 segundos equivale a 120 por hora visible, sin contar reconexiones ni cambios de visibilidad. Es una estimación. Estas cifras no miden red pública, concurrencia, dispositivos físicos ni costes del proveedor.

Reversión y uso en [VENUE_PAGES.md](VENUE_PAGES.md). Siguen pendientes las pruebas físicas, de escala y de publicación con acceso real.

## 13 · Distribución editorial · 18 de diciembre de 2026

**Sin publicación.** Base 871663b del PR #17. Plan c641844 y código de ensayo 093f99f. Tras una interrupción del entorno se volvió a obtener la base desde GitHub, se reconstruyó la implementación y se repitieron las pruebas con SQLite local, cuentas temporales y películas ficticias. Los resultados siguientes corresponden a esta nueva ejecución.

| Comprobación | Resultado observado |
|---|---|
| `node --test tests/{distribution,continuity}.test.mjs` | 18/18. Ocho casos de distribución y diez de continuidad. Orden, ciclo de diez películas, envío de una película a veinte sedes, versiones fijadas, sedes del mismo club, rechazo entre sedes, cuenta suspendida, reenvío, conflicto, retiro, HTML escapado y cartelera inalterada |
| Copia integral ficticia | Recuperación en otro directorio de fichas, ciclo, destinatarios, respuesta y bitácora. La copia previa sin extensión siguió funcionando. Se rechazó el esquema ampliado al quitar un índice en una base desechable |
| `node --test --test-reporter=tap tests/*.test.mjs` | Node 22.24.0 y 24.24.0, 202/202 por versión, cero omitidas y cero fallos |
| `node scripts/build-worker.mjs` | SHA-256 igual a la etapa 12 en ambas versiones, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `python tests/distribution-browser.py` | Chromium 141.0.7390.0 y WebKit 26.5. Tres sesiones, envío de tres títulos, aceptación y rechazo independientes, retiro individual, corrección y envío de una película a un único destino. Foco inicial, anchos de 320, 390, 768 y 1280 px sin desbordamiento horizontal y controles visibles de al menos 44 px de alto |
| `python tests/venues-browser.py` y `python tests/pages-browser.py` | Sedes y usuarios en Chromium. Cartelera, rotación, actualización entre sesiones, revocación y muestra de la etapa 12 en Chromium y WebKit |

Medición con `startUsers` y `fetch` de Node 24 sobre bucle local. Un ciclo, dos películas y dos sedes. Treinta lecturas secuenciales por vista, medidas hasta consumir el cuerpo con `performance.now()`. Coordinación usó 5 954 bytes de HTML, mediana de 2,14 ms y p95 de 4,54 ms. Bandeja local de Programación, 1 400 bytes, mediana de 5,37 ms y p95 de 13,66 ms. CSS compartido de 2 212 bytes por separado. No incluye cabeceras, renderizado, concurrencia ni red pública.

Incidencias del desarrollo. Una prueba inicial omitió cargar los perfiles de 11. Se inicializaron antes de distribuir. El selector de película se ajustó a su nombre y rol accesibles y el enlace de propuestas se agrupó con la sede para evitar ambigüedad. El lanzador de Chromium del sistema carecía de binario y un origen de WebKit devolvió 403. Se ejecutaron los motores instalados fuera del proyecto mediante `CHROMIUM_PATH` y `WEBKIT_PATH`. Node 22 avisó del uso experimental de proxy. No se modificaron las dependencias del repositorio.

El recorrido HTML de 17 062 bytes se comprobó por separado antes de la interrupción, con navegación sin conexión en ambos motores. Es una simulación. No se probaron equipos físicos, identidades de producción ni derechos reales. [Uso, límites y reversión](DISTRIBUTION.md).

## 14 · Control de derechos · 18 de diciembre de 2026

**Sin publicar.** Base cce54e9, plan 5916cce, implementación ab48b25 y pruebas 9bca008. Linux, SQLite local, fechas simuladas y datos ficticios. [Procedimiento y reversión](RIGHTS.md).

| Prueba ejecutada | Resultado |
|---|---|
| `node --test --test-reporter=tap tests/*.test.mjs` | Node 22.24.0 y 24.24.0, 216/216 por versión sin fallos ni omitidas. Catorce casos nuevos |
| `node scripts/build-worker.mjs` | Mismo SHA-256 en ambos entornos y en 13, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `tests/rights.test.mjs` | Aceptación, versión, sala, aislamiento, suspensión, precio, fechas, cambio de día local, cupo, repetición, conflicto, retiro, restauración de programación, revocación, enlace del cartel con lector simulado, revisión, error forzado de consumo y muestra determinista |
| `tests/continuity.test.mjs` | Copias de esquemas anteriores y ampliado. Se recuperaron permiso revocado, historial y saldo en una carpeta nueva. Se rechazó una base de ensayo sin la vista de cobertura |
| `python tests/rights-browser.py` | Chromium 141.0.7390.0 y WebKit 26.5. Tres sesiones, propuesta, aceptación, registro, dos funciones, cupo agotado, desconexión, recuperación, revocación y actualización del lobby avanzando el reloj de prueba. Anchos 320, 390, 768 y 1280, foco inicial y controles de al menos 44 px de alto |
| `python tests/venues-browser.py`, `python tests/pages-browser.py` y `python tests/distribution-browser.py` | Sedes y accesos en Chromium. Cartelera y distribución en ambos motores |
| Muestra HTML | Cinco pasos y reinicio con red bloqueada en ambos motores. Node 22 y 24 produjeron 13 179 bytes iguales. SHA-256 `96f8156fb6cee1b330407ee1f832f3f6912759a0485355d5cfc60b7ef3e3c2a4` |

Incidencia. El primer selector de sala de la prueba de navegador agotó el tiempo. Se localizaron sala y entrada por rol y nombre accesible y se repitió todo el recorrido. Se usaron CHROMIUM_PATH y WEBKIT_PATH con motores externos al repositorio. Node 22 emitió advertencias experimentales de proxy y SQLite al generar el ejemplo. Tras las pruebas completas el entorno quedó desconectado durante la sincronización de documentación. Al reconectarse se verificó el árbol de 1442ff3 y se repitió la suite completa. Pasaron 216 de 216 en Node 22.24.0 y 216 de 216 en Node 24.24.0, sin omisiones.

Medición de lectura con Node 24, reloj del servidor en el 18 de enero de 2027 y estado inicial antes de nuevas propuestas. Se hicieron 30 consultas HTTP locales seguidas por ruta, desde fetch hasta consumir el cuerpo. Coordinación usó 1 034 bytes de HTML, mediana 4,36 ms y p95 11,18 ms. Sede A usó 850 bytes, mediana 3,19 ms y p95 6,57 ms. Lobby A usó 2 595 bytes, mediana 5,79 ms y p95 9,49 ms. No incluye CSS, JavaScript, imágenes, renderizado ni red externa. No se midieron concurrencia ni dispositivos físicos. No se utilizaron licencias, contratos ni cuentas reales.

## 15 · Consulta de la red · 18 de diciembre de 2026

**Sin publicar.** Base 7d6b2e3, plan 725d8a1, aplicación 3735ff0 y corrección con pruebas 3409e79. El árbol de trabajo comprobado coincide con GitHub en 8c52874486762d13556b94ccc780a417c86c42a3. Servidor en bucle local, SQLite en memoria y datos ficticios. [Instrucciones y reversión](NETWORK_APP.md).

| Comando o prueba | Resultado |
|---|---|
| `node --test tests/{pages,rights,access}.test.mjs` | 31/31 tras implementar la consulta |
| `node --test tests/network.test.mjs` | 9/9 nuevos. Sedes explícitas, día y zona local, permisos obligatorios, retiro, cancelación, salas suspendidas, filtros de campos, controles HTTP, manifiesto y muestra |
| `node --test --test-reporter=tap tests/*.test.mjs` | 225/225 en Node 22.24.0 y 225/225 en 24.24.0, sin omisiones ni fallos. Repetido tras corregir foco y marca |
| `node scripts/build-worker.mjs` | Mismo SHA-256 en ambas versiones y en 14, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c` |
| `python tests/network-browser.py` | Chromium 141.0.7390.0 y WebKit 26.5. Teclado, 320, 390, 768 y 1280 px, controles de 44 px de alto o más, filtros, retorno por enlace, siguiente función, respuesta tardía, comprobación 204 al avanzar el reloj, desconexión y recuperación. Muestra sin red y reinicio de filtros |
| `python tests/venues-browser.py` | Chromium. Orden de foco, alta, salas, accesos y rechazo entre sedes |
| `python tests/distribution-browser.py`, `python tests/pages-browser.py` y `python tests/rights-browser.py` | Ambos motores. Ciclos, retirada, administración, lobby, permisos, sincronización simulada y muestras |
| `node scripts/central/network-sample.mjs ../Cinema_CCU_Red_15.html` | 23 119 bytes idénticos en ambos Node. SHA-256 `e2c314f9570de43c9ce68d887e0572709b4f87837e048d51a40c96cb36314287` |

Incidencias corregidas. Faltaba el ámbito central explícito al generar la muestra. El enlace de la red desplazó el primer acceso de teclado de Coordinación y se movió detrás de la navegación. Se ajustó la separación del encabezado móvil. El binario temporal de Chromium se recuperó desde la instalación de pruebas. Se sustituyó una espera que requería evaluación prohibida por CSP por un atributo de prueba. Se usaron CHROMIUM_PATH y WEBKIT_PATH externos. Node 22 advirtió del carácter experimental de proxy y SQLite. Tras una desconexión del entorno se recuperaron los registros y se cotejó el árbol en GitHub.

Medición con Node 24, 30 GET secuenciales por ruta en el ensayo con dos sedes, cinco funciones y reloj de servidor el 18 de enero de 2027. Se midió desde fetch hasta consumir el cuerpo. El HTML de 1 823 bytes tardó 1,64 ms de mediana y 9,35 ms p95. La agenda JSON de 802 bytes tardó 5,17 ms de mediana y 9,46 ms p95. La validación 204 de cero bytes tardó 6,31 ms de mediana y 12,95 ms p95. El cliente ocupa 6 639 bytes, la hoja final 4 967, el símbolo 5 291 y el manifiesto 520. Son tamaños sin cabeceras. La medición de latencia precede al ajuste de CSS y al cambio de orden en administración. El 204 conserva el coste de lectura. Sin medición de concurrencia, dispositivos físicos, instalación, lectores de pantalla, red pública o costes de proveedor.

## 16 · Cultura cinematográfica · 18 de diciembre de 2026

**Sin publicar.** PR #20 en 7d3a761, plan 7c284e6, código b41e489 y pruebas 589d88b. Linux, SQLite local y datos ficticios. [Guía, límites y reversión](CULTURE.md).

| Prueba ejecutada | Resultado observado |
|---|---|
| `node --test tests/{culture,continuity}.test.mjs` | 22/22, incluidos los siete formatos, reintentos, edición obsoleta, fechas y zonas, aceptación y retiro de ciclos, control de acceso, HTML como texto, límites HTTP, fallo forzado y recuperación. Se rechazó un esquema sin la vista de publicaciones. |
| `node --test --test-reporter=tap tests/*.test.mjs` | 236/236 en Node 22.24.0 y 236/236 en Node 24.24.0. Once pruebas nuevas. Cero fallos, cancelaciones u omisiones. |
| `node scripts/build-worker.mjs` | Mismo SHA-256 en ambas versiones y en la etapa 15, `9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c`. |
| `python tests/culture-browser.py` | Chromium 141.0.7390.0 y WebKit 26.5. Dos sesiones. Se comprobó que el borrador no se ve, que la publicación aparece, que la edición privada conserva la versión anterior y que la sustitución y el retiro llegan al visitante. Reloj de prueba adelantado 31 segundos, respuesta 204, reconexión, teclado, anchos 320, 390, 768 y 1280 px y altura mínima de 44 px en los controles comprobados. Muestra desconectada, búsqueda sin acentos, filtro de formato, salto a la película y regreso. |
| `python tests/network-browser.py`, `python tests/pages-browser.py`, `python tests/rights-browser.py` y `python tests/distribution-browser.py` | Ambos motores. Agenda, respuestas demoradas, lobby, rotación, modificaciones entre sesiones, licencias, ciclos y permisos. |
| `python tests/venues-browser.py` | Chromium. Registro por teclado, salas, acceso cruzado, suspensión y reactivación. |
| `node scripts/central/network-sample.mjs ../Cinema_CCU_Cultura_16.html --cultura` | Los dos Node produjeron 32 322 bytes idénticos. El HTML recuperado tenía la misma huella SHA-256, `8345ac45ec26727a941b5a608572393b672ae45737cbd8278f97a0ccf9d54772`. |

Incidencia resuelta. El entorno se desconectó durante la primera sincronización. Tras recuperarlo se repitieron las pruebas y se compararon los árboles de GitHub con los locales antes de actualizar la rama. Los motores se indicaron con CHROMIUM_PATH y WEBKIT_PATH fuera del proyecto. Node 22 emitió advertencias experimentales de proxy y SQLite.

Lecturas con Node 24.24.0, 30 solicitudes HTTP locales consecutivas por ruta, desde fetch hasta consumir el cuerpo. Dos sedes, una publicación de 1 799 caracteres y reloj del ensayo el 18 de enero de 2027. Mediana de los tiempos centrales y p95 de rango 29.

| Respuesta | Bytes de cuerpo | Mediana en ms | p95 en ms |
|---|---:|---:|---:|
| Editor de Coordinación | 9 641 | 5,92 | 23,70 |
| Lecturas vigentes | 2 249 | 3,80 | 6,50 |
| Lecturas sin cambios, 204 | 0 | 2,70 | 4,88 |
| Agenda, cinco funciones | 802 | 5,70 | 10,48 |

El cliente de red pasa de 6 639 a 10 143 bytes y el CSS de 4 967 a 6 555. La agenda inicial sigue en 802 bytes. WebKit es un motor de prueba. Quedan pendientes dispositivos físicos, lectores de pantalla, concurrencia, rendimiento en red pública y operación con textos institucionales. Sin pruebas de despliegue.

## 2026-12-20 · Laboratorio 16.1 · Revisión de la publicación privada

Rama `feat/etapa-16-1-laboratorio-2026-12-18`, sobre PR #21 en `c2dc3e6`. GitHub `a7d7c2a` y revisión local `a82fa0c` tienen el mismo árbol `148dffb36cc58aa8337dbbfe693728205b04b235`. El guardado anterior en GitHub se interrumpió antes de actualizar la referencia. Se comprobó el punto de partida y se actualizó la rama sin forzarla. GitHub y Sites mantienen historiales de Git independientes.

### Ejecutadas en aislamiento

Se repitió `node --test --test-reporter=tap tests/*.test.mjs` con cada runtime en Linux. Duraciones del ejecutor de pruebas, sin representar tiempos de carga de la web.

| Runtime | Aprobadas | Fallidas | Omitidas | Duración |
| --- | ---: | ---: | ---: | ---: |
| Node 22.24.0 | 243 | 0 | 0 | 2 167,73 ms |
| Node 24.24.0 | 243 | 0 | 0 | 2 265,32 ms |

Las siete pruebas de `tests/laboratory.test.mjs` están incluidas en los totales. Verifican sesión, origen, separación entre identidades y sedes, dos escrituras concurrentes (una aceptada y otra 409), consulta sin cambios (204), periodos, empalmes, cupos, retiro, distribución, permisos, borradores, lecturas, recursos y escape de texto. D1 se simuló mediante SQLite en memoria. Node 22 indicó el carácter experimental del proxy y SQLite.

**Reproducción ejecutada.** Con ambos motores se ejecutó `node scripts/lab/build.mjs <salida>` y se comparó cada salida con `worker/index.js` del repositorio del sitio mediante `cmp`. El archivo reconstruido, el módulo de la fuente de Sites y la entrada `dist/server/index.js` del paquete local de publicación tienen la misma huella SHA-256 verificada con `sha256sum`.

`b07c5430bc1ccb1fc4df671e0e4991ce251e9c5b4b68ccd2929aeeb75a3b01cd` · 106 958 bytes.

**Navegador de ensayo.** En la vista previa gestionada de Chrome se usó el mismo módulo con identidad ficticia y SQLite temporal. Se dejó visible el lobby de Horizonte. En otra pestaña se cambió El río de papel, Sala 1, de 17:00 y 19:30 a 17:20 y 19:30. El administrador confirmó la revisión 2. Primero se observó el horario anterior. La primera espera del selector agotó su plazo. Sin recarga manual, a los 25,95 segundos desde el inicio del guardado ya se observaba el nuevo horario en el lobby. Es una cota de observación de una ejecución. En la red se comprobaron cinco funciones entre las dos sedes y la permanencia de las 16:30 de Del Valle. La prueba no modificó la base alojada.

**Inspección de Sites.** La versión privada 1 corresponde a la fuente `a435f7cff014a8c39596a930163d6b4a2a886cf1`, con acceso de titular y tabla `lab_v1` en el enlace DB. Se confirmó la correspondencia mediante metadatos, sin consultar filas. No se realizó otra publicación.

**No ejecutadas.** Escritura autenticada desde dos equipos físicos en el laboratorio alojado, prueba en el televisor del CCU, Safari o Chrome en iPhone, restauración alojada ni prueba de carga multisede. [Ensayo pendiente y reversión](LABORATORY.md). Sin avance a 17.

## 20 de diciembre de 2026 · Etapa 17 · Observatorio de públicos

**Versión 2 desplegada solo en el laboratorio privado.** Rama `feat/etapa-17-observatorio-2026-12-20`, base fc6f0e8 del PR #22. Decisiones previas en 62cca14. Código de GitHub 8ff340a7b11c9e5ed76e4f519fbafc6fed48a646, árbol 56f1397eea0eaf6df454ee199014997b744c11cc.

En desarrollo se comprobó la base de 7 pruebas del laboratorio y después 12/12 con `node --test tests/laboratory.test.mjs`. Las cinco nuevas se incluyen en el total siguiente. Comando de regresión antes de publicar con cada binario local en Linux, `node --test --test-reporter=tap tests/*.test.mjs`.

| Motor | Pasaron | Fallaron | Omitidas | Canceladas | Duración |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 22.24.0 | 248 | 0 | 0 | 0 | 1 927,31 ms |
| Node 24.24.0 | 248 | 0 | 0 | 0 | 2 173,32 ms |

- Worker con SQLite local en lugar de D1 alojado. Se comprobaron la hora de término en Puebla, ausencia de datos, cero asistentes, cancelaciones, aforo, corrección, concurrencia (200 y 409), aislamiento por titular y muestra, límites de sede y periodo, salida CSV sin fórmulas activas y conservación de la ficha tras retirar el periodo. Se comprobó que las asistencias no aparecen en las respuestas de cartelera y lobby analizadas.
- Chrome en vista previa local de Sites con identidad simulada. Desde el menú se abrió la muestra de 35 funciones. La primera lectura mostró 31 realizadas, una cancelada, tres pendientes, 1 798 visitas, 55,5 % de ocupación y 91,4 % de cobertura. Capturar 42 de 100 en Del Valle dio 1 840 de 3 340, 55,1 % de ocupación y 94,3 % de cobertura. Al seleccionar Horizonte se obtuvieron 1 189 visitas y 19 de 21 funciones con reporte. No se introdujeron estos valores en la base alojada.
- Revisión estática de accesibilidad. Campos identificados por nombre en Chrome, región de tabla enfocable, indicador de foco de 3 px, progreso con etiqueta y sin animaciones nuevas. Contraste calculado con luminancia relativa de seis pares de texto y fondo entre 6,04 y 11,01 a 1. Contorno azul sobre fondo de papel de 4,21 a 1. Sin recorrido exhaustivo de teclado ni lector de pantalla.
- `node scripts/lab/build.mjs <salida.mjs>` en ambos motores y comparación binaria con la fuente y el módulo del paquete tras `bash scripts/build.sh` y `node scripts/validate-artifact.mjs`. Los cuatro coinciden, 123 471 bytes, SHA-256 `fae36b2b019aa1c6263ea70209f01ce945d0d30c8a33f9b4fe40ad5b070d1c6a`.
- Se renovó la credencial temporal de fuente al solicitarlo el empaquetado. Sites confirmó publicación exitosa de v2, fuente 3c171997dfb1ca3a2c3d86a161d3e9c972a46380, con el mismo identificador de despliegue en la versión guardada y acceso de una cuenta titular sin visitantes externos. Sin consulta de filas, escritura de prueba remota ni migración.

Quedan pendientes la validación en sesión de la persona titular desde dos dispositivos físicos, móvil, TV y prueba de recuperación alojada. No se midió capacidad de producción. [Guía y reversión](OBSERVATORY.md).

## 20 de diciembre de 2026 · 17.1 · Alta de sedes

Versión privada 3 publicada. Base 2db7ed8 del PR #23, decisiones en f1236ce, cambios funcionales en 9e1a5e2cf79248df98ca48ed45cca16eb3cf3bec. Rama feat/etapa-17-1-alta-sedes-2026-12-20. Se comparó el módulo de partida con la fuente v2 de Sites antes de modificarlo.

- Linux y SQLite en memoria. Con `node --test tests/laboratory.test.mjs` pasaron 12/12 antes del cambio, 12/12 tras integrar las vistas y 16/16 al añadir los casos LAB-03. Un ajuste parcial del script local de edición se detuvo al no encontrar la línea prevista en la proyección. Se corrigió el patrón y se volvió a comprobar el conjunto.
- Alta independiente, aislamiento de cuentas y muestra, denegación en perfil local, enlaces preservados, nombre duplicado, identificadores no admitidos, validación de aforos y dos altas simultáneas con resultados 200 y 409. Una sede de una sala rechazó autorización para Sala 2. Tras aceptar y autorizar en Sala 1, el lobby mostró la película en dos horarios sin alterar las otras sedes.
- Chrome en la vista previa local. Se recorrió Sedes → Dar de alta sede, se revisaron las etiquetas y el foco visible con Tab entre los dos aforos. Se creó Cine Río Sur con 87 lugares sin indicar alias. El guardado seleccionó la ficha en la revisión 2. Su enlace abrió el lobby con cero funciones. Estos datos no se enviaron a la base alojada.
- Regresión previa a publicar con `node --test --test-reporter=tap tests/*.test.mjs`. Node 22.24.0 obtuvo 252/252 en 2 100,68 ms y Node 24.24.0 obtuvo 252/252 en 1 926,62 ms. Cero fallos, cancelaciones u omisiones. Se ejecutó `git diff --check`.
- `node scripts/lab/build.mjs <salida.mjs>` en ambos motores, `bash scripts/build.sh` y `node scripts/validate-artifact.mjs`. Comparación binaria con la vista previa y el paquete de Sites. Módulo de 127 366 bytes y SHA-256 4aafc27d2eb38734bf31bf2c431f76a368b8bdd54a4a0e30e0bed0e252e06325.
- Sites confirmó el despliegue y la fuente dd2c8dd1b55310cb39ff8149f3a6d0308af0e268 de la versión 3 con acceso exclusivo del titular. No se probó escritura remota con la cuenta titular, sincronización en equipos físicos, iPhone, lector de pantalla ni restauración alojada. [Uso y reversión](LABORATORY.md).

## 20 de diciembre de 2026 · Auditoría de entradas tras 17.1

Sin despliegue. Base del PR #24 en GitHub 56f6669b60dd2f076d97c1d4546d534689df4512, árbol bfbffd377f8b321c7460aebf97b281d30c7e1119. Se consultaron los metadatos de Sites y se comprobó que las últimas versiones guardadas de laboratorio 3 y CCU 29 tienen despliegue correcto. La compilación con `node scripts/lab/build.mjs <salida.mjs>` coincidió por comparación binaria con el módulo de la fuente privada, SHA-256 4aafc27d2eb38734bf31bf2c431f76a368b8bdd54a4a0e30e0bed0e252e06325. El Worker público local coincidió con la huella registrada en 11.1 y el commit publicado coincide con esa entrega. No se volvió a descargar el paquete de producción.

- `node --test --test-reporter=tap tests/*.test.mjs` en Linux. Node 22.24.0 completó 252/252 en 1 885,42 ms y Node 24.24.0 completó 252/252 en 2 250,90 ms. Sin fallos, omisiones ni cancelaciones. La regresión existente no mide la cobertura de todas las entradas.
- [Ocho observaciones A–H](evidence/INPUT_CHECKS.md) reproducidas en ambos motores. Se enumeraron once variantes de vistas y se contrastaron las acciones de captura con el modelo. Los casos A y B reproducen duplicados, C y D identifican limitaciones de contenido y calendario y E comprueba el retiro de la proyección al revocar el permiso.
- En el primer intento de F la autorización de prueba ya había vencido y el modelo rechazó la programación con 403. Se amplió exclusivamente la vigencia ficticia del permiso hasta el día de consulta. Se confirmó que al reusar sede, sala, día y hora tras retirar el periodo reportado, la nueva película queda fuera del informe y se conserva la ficha histórica. No se constató pérdida de la captura inicial. G y H muestran discrepancias en avances y visibilidad. Se volvió a ejecutar el bloque documentado en los dos motores con `node --input-type=module`.
- Sin acceso a filas alojadas, cambios de administración, prueba física, sesión autenticada de usuario final ni reproducción externa. No se afirma que existan duplicados o registros antiguos en los datos reales. Ver [matriz de entradas](INPUT_AUDIT.md) y [reversión documental](ROADMAP.md).

## 17.2 · 21 de diciembre de 2026 · Puebla

Rama `feat/etapa-17-2-catalogos-2026-12-20`. Base PR #25 en 6dba119. Plan 2542729 y código a8ff735 en GitHub. Árbol funcional 5d99ad8f09f8a253061519e267fd28accdecdfad. Ensayo aislado con datos ficticios.

| Prueba ejecutada | Resultado |
| --- | --- |
| `node --test tests/laboratory.test.mjs` | 16/16 antes y durante la integración. La primera ampliación dejó 20/21 por faltar la conservación del precio original. Tras corregirla, 21/21 y luego 22/22 con las vistas. La prueba nueva de Cultura envió por error la sede vacía del borrador, recibió 403 y se corrigió la preparación de la prueba. Resultado final 24/24. |
| `node --test --test-reporter=tap tests/*.test.mjs` | Regresión intermedia 258/258 en ambas versiones. Regresión final 260/260 en Node 22.24.0 (1.895 s) y 260/260 en 24.24.0 (1.949 s), sin omisiones. Las 24 del laboratorio están incluidas. |
| `node scripts/lab/build.mjs <salida>` en cada versión, `cmp` y `sha256sum` | Worker idéntico de 153 709 bytes, frente a 127 366 de v3. SHA-256 `a7d73528f068d64e9ae9447dfe067c5c0603bb91b2feffeb82524287bf6e09bb`. Son tamaños de archivo, no tráfico de navegador. |
| Chrome en vista local con D1 en memoria | En la compilación intermedia se registró una película, se eligió un ciclo existente y se verificó una propuesta pendiente en ambas sedes. En la final se buscó sin acento, se usaron Tab y Enter, se editó título y sinopsis y se comprobó el título en Cartelera, lobby de Del Valle y dos entradas de la red. Se desplegó la sinopsis. A 1363 px de ancho no hubo desbordamiento horizontal en la búsqueda. Foco visible de 3 px en Editar. |
| Publicación privada | Fuente previa dd2c8dd cotejada por bytes. Git necesitó usar el certificado de confianza del entorno. `bash scripts/build.sh` y `node scripts/validate-artifact.mjs`, archivo de 68 455 bytes. Se comparó el Worker empaquetado con el probado. Sites confirmó éxito, versión 4, fuente `b52346c871015c75e084f173329215d001e79153` y correspondencia del despliegue. Una cuenta titular y cero visitantes externos tras publicar. |

Los ocho casos nuevos cubren sustitución con 45 asistentes, corrección a 46 y 18 en la sustituta sin mezclar resultados, homónimos, permisos, vínculos, archivo, varias sedes, privacidad, aforo, excepciones y tarifas, compatibilidad v3 y actividad asociada. El laboratorio simula los roles. El ensayo no certifica múltiples operadores. No se probaron dispositivos físicos, Safari, Android, iPhone, lector de pantalla, servicios de medios externos, escritura remota ni restauración alojada. No se usaron registros institucionales. [Procedimiento de reversión](CATALOGS.md).

## 22 de diciembre de 2026 · NAV-01 · Inicio y Volver

### Comprobación posterior en la dirección privada · 22 de diciembre

Rama `docs/cierre-17-2-verificacion-privada` sobre `737897e` del PR #27. Se comprobó el sitio activo v5 desde Chrome con la sesión titular, sin enviar formularios de escritura. Esta pasada completa la comprobación de navegación que faltaba en el registro inicial de abajo.

| Recorrido ejecutado en la versión alojada | Resultado observado |
| --- | --- |
| Cartelera → Catálogos → Películas, Ciclos, Cineclubes, Distribuidores, Responsables y Tarifas | Se abrieron las seis vistas. Volver desde Tarifas recuperó Responsables. Inicio recuperó Cartelera de Coordinación. |
| Distribución → Derechos → Cultura → Sedes → Dar de alta sede | Se abrió el formulario. Volver recuperó Sedes. Desde Observatorio también se regresó a Sedes. |
| Del Valle → Perfil de sede → lobby → cartelera de la sede → Volver → Inicio | Regreso al lobby y después a la cartelera de Del Valle en el perfil de sede. |
| Perfil de Del Valle → Red → Mañana → Cultura cinematográfica → Volver tres veces | Se recuperaron Mañana, Hoy y el perfil de Del Valle en ese orden. |
| Chrome a 390 × 844 píxeles CSS | Inicio regresó desde la cartelera y la red al perfil local. En Coordinación, Volver desde Salas recuperó Sedes. Sin desbordamiento horizontal en las vistas medidas. Se restableció la ventana de 1786 × 857. |

Se repitió `node --test --test-reporter=tap tests/*.test.mjs` en la base exacta de 17.2. Pasaron 264/264 en Node 22.24.0 (3,213 s) y 264/264 en Node 24.24.0 (3,535 s), sin omisiones. `node scripts/lab/build.mjs <salida>`, `cmp` y `sha256sum` comprobaron igualdad en ambos motores con la copia de la fuente Sites `7a7e577` citada abajo. Los cinco ensayos posteriores de escalabilidad pertenecen a otra rama.

No se validaron escrituras alojadas, sesiones de varios operadores, dispositivos físicos ni lectores de pantalla. El cierre afecta a la navegación y a la disponibilidad de pantallas en el laboratorio. No altera los límites documentados en [Catálogos](CATALOGS.md). Para deshacer este cierre documental, cerrar el borrador o revertir su commit en rama. No se requiere un despliegue.

### Registro inicial de la corrección

Rama `fix/17-2-navegacion-laboratorio` sobre el PR #26 en baea901. GitHub 6ca7c5c registra el alcance y f9b6cfc la corrección. El Worker inicial coincidió por bytes con la fuente privada v4, b52346c. Se recuperó la rama después de las desconexiones del 21 de diciembre y se verificó el estado real antes de escribir.

- `node --test --test-reporter=tap tests/laboratory.test.mjs`. Base 24/24. Primera implementación 27/27. La primera prueba interactiva detectó un fallo al regresar de la cartelera de Del Valle al lobby. Inicio apuntaba al perfil de Coordinación. Se corrigió conservando hasta veinte rutas internas por pestaña y el contexto del panel, sin almacenar campos de POST. Resultado final 28/28, incluido un caso sin la API Navigation y otro sin almacenamiento de sesión.
- `node --test --test-reporter=tap tests/*.test.mjs`. Primera regresión 263/263 en ambos motores. Regresión tras corregir el perfil 264/264 en Node 22.24.0 (2.560 s) y 264/264 en Node 24.24.0 (2.733 s), sin omisiones. Los 28 casos del laboratorio están incluidos. Se comprobaron rutas de administración y edición, los seis tipos de catálogo, perfil de sede, red, cartelera, lobby, controles en un error 404, recursos con autenticación y ausencia de enlaces de navegación en JSON.
- Chrome en vista previa con datos ficticios en memoria. Tras corregir, se recorrió Perfil de sede de Del Valle → lobby → cartelera de sede → Volver → Inicio y se recuperó el perfil de Del Valle. Red → Mañana → Cultura → Volver → Volver → Volver recuperó Mañana, Hoy y el panel de sede. Se comprobó la entrada directa al lobby, la vuelta desde Observatorio a Sedes y dos regresos consecutivos de Cultura a Distribución y Derechos. Se usó Enter desde el alta de sede y Ciclos. Los dos enlaces midieron 44 px de alto en el panel. No hubo desbordamiento horizontal en las vistas observadas.
- `node scripts/lab/build.mjs <salida>`, `cmp` y `sha256sum`. Ambos motores generaron el mismo Worker de 160 338 bytes. El archivo probado en Chrome y el extraído del paquete tras `bash scripts/build.sh` y `node scripts/validate-artifact.mjs` coincidieron, SHA-256 `d317d2d2c9fa7ff145cda2d3fedf094990b318d2ed1e8ebdd16e6590c9284722`.
- Sites confirmó éxito en el laboratorio privado v5 y la correspondencia del despliegue con la fuente `7a7e5778ed06f1a9aab4b965983aa4b0247a7da5`. Un titular, cero visitantes externos. No se hizo una sesión de navegación en la URL alojada, ni pruebas físicas de TV, iOS, Android o lector de pantalla. No se escribieron datos de prueba en el alojamiento.
- Reversión. Usar un commit inverso de f9b6cfc en una rama independiente. Con autorización específica, restaurar la versión privada 4, comprobar la audiencia y volver a probar la cartelera y la red. No hay migración ni se requiere borrar datos. La reversión no se ejecutó.

## 2026-12-22 · Etapa 18 · Escalabilidad local

Rama `test/etapa-18-escalabilidad-2026-12-22` sobre `737897e` del PR #27. Plan `0761c74` y pruebas `86aa6da`. Linux x64, SQLite 3.54.1 en memoria. El ensayo importa el Worker y añade exportaciones de funciones para preparar el escenario. Usa Request/Response dentro del proceso, un origen .invalid y el adaptador de prueba. El Worker compilado sin las exportaciones coincide por bytes con la copia de Sites privada v5, SHA-256 `d317d2d2c9fa7ff145cda2d3fedf094990b318d2ed1e8ebdd16e6590c9284722`.

| Comando ejecutado desde la raíz | Node 22.24.0 | Node 24.24.0 |
| --- | --- | --- |
| `node --test --test-reporter=tap tests/{central,laboratory}.test.mjs` antes del código | Sin pasada separada | 44/44, 665 ms |
| `node --test --test-reporter=tap tests/scalability.test.mjs` | Incluida en la regresión | 5/5, 3 244 ms |
| `node scripts/lab/scale.mjs` | [5 escalas](evidence/scale-v22.json) | [5 escalas](evidence/scale-v24.json) |
| `node --test --test-reporter=tap tests/*.test.mjs` | 269/269, 4 836 ms | 269/269, 5 666 ms |
| `node scripts/lab/build.mjs <ruta-temporal.mjs>` y `cmp` contra la compilación de partida | Idéntico | Idéntico |

Primera pasada exploratoria en Node 24 con 1, 10, 25 y 50 sedes. Después se agregó el caso de dos y su horizonte de 180 días. En cada runtime, red y lobby devolvieron los horarios esperados y 204 sin cambios. Se verificó el precio tras cada edición, la invalidación por revisión, la respuesta 413 sin alteración del último estado y la recuperación de una sede en el prototipo relacional. El comando de escala emite JSON por salida estándar. Los identificadores aleatorios tienen longitud fija. Los tiempos y páginas de SQLite pueden variar.

Las pruebas automatizadas caracterizan la v5. Que pasen incluye detectar sus límites. La aceptación de un mes falló para 10, 25 y 50 sedes. A dos sedes dejaron de caber las capturas del día 148. Con una revisión común solo se aceptó una de las escrituras simultáneas. No se ejecutó carga remota, medición de gastos, prueba física, migración ni restauración de D1/R2. Node 22 emitió avisos de SQLite y agente de proxy experimentales. [Métricas y decisiones](SCALABILITY.md).

Control documental mediante `git diff --check`, 21 filas consecutivas de la agenda 00–20, verificación de enlaces del informe, huella del Worker y comparación de resultados estructurales de los JSON. Para revertir, cerrar el borrador sin fusionar o revertir los commits de la entrega del más reciente al más antiguo en una rama nueva. Los ensayos locales se descartan al salir del proceso.

## 18.1 · 22 de diciembre de 2026 · Aislamiento de sedes

Base #28 en 2899165, plan e44de6c y corrección 39243a2 en `feat/18-1-aislamiento-sedes`. Incluye el cierre documental de 17.2 del #29. Linux x64, SQLite 3.54.1 en memoria, identidades ficticias y solicitudes internas al Worker. Sin despliegue.

| Ejecución | Resultado |
| --- | --- |
| `node --test --test-reporter=tap tests/{laboratory,scalability}.test.mjs` antes de intervenir | 33/33 en Node 24.24.0, 3,123 s |
| `node --test --test-reporter=tap tests/laboratory.test.mjs` durante la integración | Se detectaron la declaración repetida de readLab y una fecha local sin inicializar. Tras conectarlas, 22/28. Se corrigieron el alcance de la captura, la detección de conflictos antes de validar, el rechazo de permisos de otra sede y la preparación del registro antiguo. Después 28/28. |
| `node --test --test-reporter=tap tests/{isolation,laboratory}.test.mjs` | 37/37 en Node 24. Las siete comprobaciones nuevas iniciales pasaron. Se añadieron la fecha original de la muestra y un fallo simulado al insertar el informe. El lote revirtió también la revisión. |
| `node --test --test-reporter=tap tests/*.test.mjs` | Node 22.24.0, 278/278 en 31,904 s. Node 24.24.0, 278/278 en 26,562 s. Cero fallos y cero omitidas. Node 22 avisó del carácter experimental de SQLite y el agente de proxy. |
| `node scripts/lab/scale.mjs` por runtime | El primer borrador tenía un salto de línea mal escapado. Tras corregirlo, la pasada exploratoria y las dos ejecuciones finales completaron las cinco escalas y el caso de 180 días. [Resultados y límites](ISOLATION.md). |
| `node scripts/lab/build.mjs <archivo.mjs>`, `cmp` y `sha256sum` | Ambos motores generaron 169 696 bytes frente a 160 338 de v5. SHA-256 `5432ca0acc32d39f4680d45e2b290f8263060f934aa9cfba4ce40c838f6a4403`. El paquete de ensayo en directorio temporal pasó `bash scripts/build.sh` y `node scripts/validate-artifact.mjs` con los scripts de la copia Sites. Se cotejó el contenido empaquetado. |
| Comparación local de respuestas con la v5 | Se importaron ambos Workers con bases de datos independientes y el mismo usuario ficticio. Se compararon los cuerpos de 17 GET tras eliminar solo las versiones variables de 64 caracteres. Coincidieron la portada, sedes y alta, salas, catálogos, distribución, derechos, cultura, observatorio, muestra y CSV, perfil de Del Valle, red, cartelera y lobby de Del Valle y ambos JSON de red. |

La suite de escala envía 12 000 altas de asistencia por ejecución entre los seis casos, además de las correcciones de recuperación. Se comprobó que las consultas 204 no seleccionan los documentos, que los errores de permisos no conceden acceso a otra sede y que un informe duplicado revierte la importación completa. El control relacional de programación sigue ejecutándose aparte. La preparación de v5 ahora crea su fila antigua antes de arrancar el Worker para ejercitar la conversión real en memoria.

No se efectuaron pruebas en D1 alojado, R2, dispositivos, navegador de la candidata, lectores de pantalla ni sesiones de usuarios reales. Tampoco se ejecutó una migración remota. Los cambios de visibilidad de enlaces se comprobaron en el HTML del perfil asignado. Reversión, restricciones y posibles regresiones de rendimiento en [ISOLATION.md](ISOLATION.md).

## 18.1 · Publicación privada del 23 de diciembre de 2026

Rama `ops/18-1-validacion-privada-2026-12-23`. Código `90be551` del PR #30. Solo se documenta la operación en GitHub. La publicación utiliza el Worker de esa revisión sin cambios funcionales.

| Prueba ejecutada | Resultado |
| --- | --- |
| `node --test --test-reporter=tap tests/*.test.mjs` | 278/278 en Node 22.24.0, 29,607 s. 278/278 en Node 24.24.0, 26,578 s. Cero omitidas. |
| `node scripts/lab/build.mjs <archivo.mjs>`, `cmp` y `sha256sum` | Ambos archivos y el Worker del paquete coincidieron con SHA-256 `5432ca0acc32d39f4680d45e2b290f8263060f934aa9cfba4ce40c838f6a4403`. |
| Comparación y publicación | La copia inicial de Sites en 7a7e577 coincidió con la v5. Tras un error de certificado Git se usó el certificado de confianza del entorno sin desactivar la verificación. Solo cambió worker/index.js en la fuente del laboratorio. `bash scripts/build.sh` y `node scripts/validate-artifact.mjs` completados. Archivo de 73 138 bytes. Sites confirmó versión 6 activa, despliegue correcto y fuente 085e9e7. |
| Chrome sobre la dirección alojada | Panel de Coordinación, lobby, Inicio, Observatorio, muestra independiente, perfil de Del Valle y red. La red mostró cinco funciones en dos sedes. El panel ajeno a la muestra permaneció en revisión 2. |
| Escrituras en la muestra independiente | Dos pestañas guardaron simultáneamente con la misma identidad y revisión 1, en sedes distintas. Se reabrieron ambos informes con revisión individual 2 y se conservaron 48 de 120 y 59 de 80. La revisión de la muestra llegó a 3. Una tercera pestaña con la primera revisión mostró el aviso de conflicto y no incrementó la revisión. |
| D1 y registros | lab_v1 mantuvo las dos filas y las revisiones visibles. lab_head mostró tres ámbitos incluyendo la muestra, lab_venue seis filas y lab_report 32 informes exclusivamente de muestra. Se comprobaron los enlaces de los 12 periodos, las 32 claves únicas y 1 798 asistencias ficticias. La consulta de errores de los diez minutos previos devolvió cero eventos. |

Sin prueba alojada entre dos cuentas distintas. Una sola persona titular, sin editores, grupos ni visitantes externos. Sin carga masiva alojada, dispositivos físicos, restauración remota ni copia completa de los documentos anteriores. [Condiciones y reversión](ISOLATION.md).

## 24 de diciembre de 2026 · Validación de acceso de 18.1

- En Sites se comprobó la v6 activa. Al consultar de nuevo la audiencia tras las invitaciones autorizadas, seguía privada, con la cuenta titular, dos visitantes externos y ningún editor adicional. No consta recepción del correo ni inicio de sesión por esta comprobación. No se copiaron credenciales o roles de la versión pública.
- Se recuperaron los archivos de la rama en e7ea14c. La primera compilación local de la copia parcial falló por faltar dist/scripts/media-signature.js. Se recuperó el archivo de la misma revisión y se verificó su contenido contra GitHub. Node 24.24.0, `node --test --test-reporter=tap tests/{laboratory,isolation}.test.mjs` antes del cambio 37/37. Después 39/39 en 1,612 s, sin omisiones. Las dos pruebas adicionales comprueban acceso por sede, CSV, escritura, revocación y continuidad del otro operador y Coordinación, con identidades sintéticas y SQLite en memoria.
- `node scripts/lab/build.mjs check.mjs`, `cmp` y `sha256sum` confirmaron que el Worker conserva la suma registrada el 23 de diciembre. No se repitió la suite completa ni Node 22 en esta comprobación.
- D1 conservaba los tres ámbitos y las revisiones observadas antes de la invitación. Sin asignación compartida activa. Pendiente la prueba con dos sesiones reales. [Alcance y reversión](ISOLATION.md).

## 24 de diciembre de 2026 · ID-01

Revisión documental sobre dd21e56. Se comprobaron las tres alternativas, la referencia entre requisitos y hoja de ruta, la conservación de las 21 etapas de 00 a 20 y la ausencia de cambios en los textos anteriores. Para revertir, cerrar el borrador sin fusionar o revertir el commit documental en una rama independiente.

Pruebas funcionales pendientes para la implementación, con datos ficticios.

- Completar tres altas independientes, una por tipo, sin pedir datos adicionales de identificación. Verificar los ceros iniciales y el cambio de tipo.
- Rechazar en el servidor la ausencia de valor, los espacios en blanco, los tipos desconocidos y el envío de más de un identificador.
- Comprobar que el identificador no permite iniciar sesión, cambiar de rol ni consultar datos de otra sede.
- Verificar instalación y consulta sin identificación y ausencia del dato en las vistas públicas, QR, URL, exportaciones de asistencia y registros técnicos.

## 18.2 · Preparación y alta de ensayo · 24 de diciembre

Base parcial del PR #32. El primer arranque no encontró la muestra multisede y los recorridos de cultura y derechos. Se recuperaron los originales de la misma revisión. Al completar la copia, 134/135 y, al restaurar el recorrido de derechos, 13/13 en su archivo. El Worker de partida coincide con la huella de v6.

En Node 24.24.0 se ejecutó `node --test --test-reporter=tap tests/{access,venues,laboratory,isolation,pages,network,distribution}.test.mjs`. Primera pasada 78/79. Una comprobación prohibía incluso el nuevo script externo local que limpia el campo. Se permitió exclusivamente ese elemento y se añadió el caso de reutilización sin recaptura. Segunda pasada 80/80.

## 18.2 · Aplicaciones y publicación privada · 24 de diciembre de 2026

Revisión de código `abc68c4` sobre `51e7350`. Copia parcial verificada del repositorio. Se ejecutaron los 13 archivos disponibles para este alcance, no toda la batería histórica. Orden reproducible en un checkout completo con Bash y cada versión de Node.

```sh
node --test --test-reporter=tap tests/{access,apps,central,culture,distribution,isolation,laboratory,network,pages,rights,scalability,users,venues}.test.mjs
node scripts/lab/build.mjs /tmp/cinema-lab.mjs
sha256sum /tmp/cinema-lab.mjs
```

- Primer recorrido de integración 67/67. Regresión final Node 22.24.0 y 24.24.0, 141/141 en cada uno sin omisiones. Incluye identificación, aislamiento simulado, derechos, suspensión, creación y edición, iconos, red, carteleras y escalabilidad. No mide capacidad del servicio alojado.
- Comparación binaria idéntica, SHA-256 `13faf0b155114acb410e96101bc65df8a77265133851ac52d38ea585882d9076`. El Worker pasó de 169 696 a 241 100 bytes sin comprimir. Incluye el módulo QR local MIT, entregado al generar el QR. No es peso de transferencia de la página. La base v6 coincidió con `5432ca0acc32d39f4680d45e2b290f8263060f934aa9cfba4ce40c838f6a4403`.
- Chromium local temporal. El ejecutable inicial no estaba disponible y se volvió a extraer antes de repetir el recorrido. Crear Aurora con icono, abrir sus detalles, leer su QR mediante jsQR y comprobar destino exacto. Cambiar de tipo de identificación limpia el valor. Cero errores de instalabilidad en Aurora, Horizonte y red, con ámbitos separados. Sin desbordamiento horizontal en esas tres vistas, lobby Del Valle y Sedes a 320 × 640, 390 × 844 y 1366 × 768. La navegación sin conexión devolvió el aviso 503 previsto. Se corrigió el contraste del enlace de sede y se comprobó el foco, texto blanco y altura de 44 px. Se repitieron las dos regresiones y el recorrido tras el ajuste.
- En la fuente privada, `bash scripts/build.sh` y `node scripts/validate-artifact.mjs` validaron el módulo. Sites confirmó despliegue v7 exitoso, misma política privada y dos visitantes. Lectura de lab_head con secuencias 1, 2 y 3 antes y después. No se modificaron registros para probar la versión alojada.
- En Chrome con sesión autorizada, abrir la red y las dos sedes. Se observaron 5 funciones en conjunto, 3 en Horizonte y 2 en Del Valle, y «Instalar ahora» en las tres. En Sedes se generaron tres QR de 540 px con enlaces de descarga. En Catálogos → Responsables se vieron ambos roles y los tres tipos de identificación. La lectura del QR y las escrituras se probaron solo en local. Sin instalación física, sin verificación institucional ni validación cruzada de cuentas alojadas.

## 18.3 · 28 de diciembre · Preparación

La comparación SHA-256 del Worker reconstruido de la base `ffa11e6` y la fuente privada de v7 fue idéntica. Tras añadir el almacenamiento y la proyección se ejecutó `node --test --test-reporter=tap tests/{apps,network,laboratory,isolation}.test.mjs` en Node 24.24.0. Pasaron 53 de 53. Esta pasada aún no ejercita la captura de la portada.

### 18.3 · Resultado de la candidata local

Segunda pasada de los mismos cuatro archivos tras integrar la captura, 53/53. Se agregaron tres pruebas de identidad en tests/apps.test.mjs. Pasaron 8/8 en ese archivo. La regresión abarcó los 13 archivos disponibles en la copia de trabajo. No equivale a toda la batería histórica del repositorio.

```sh
node --test --test-reporter=tap tests/{access,apps,central,culture,distribution,isolation,laboratory,network,pages,rights,scalability,users,venues}.test.mjs
node scripts/lab/build.mjs /tmp/ccu-18-3.mjs
sha256sum /tmp/ccu-18-3.mjs
```

- Node 22.24.0 y 24.24.0, 144 de 144 en cada versión, sin omisiones. Los dos Worker coincidieron byte por byte. SHA-256 `3687820a4cc40742231171dff6f60389f82d8c1ab23cf14991a7e62abaeaf6ea`. De 241 100 a 251 976 bytes sin comprimir, 10 876 adicionales. No es una medición de tráfico de red.
- Chromium local y SQLite en memoria. En la sede Horizonte de ensayo se seleccionó un PNG de prueba, se cambió el encuadre, se guardó y se comprobó el JPEG de 1440 × 480 servido por el Worker. La presentación apareció en una sola ficha de red. Del Valle siguió sin portada. Se sustituyó la foto, cambió su URL de recurso y después se retiró. Dos recorridos satisfactorios. Se abrió «Prepara tu visita» con Enter. Sin desbordamiento horizontal en el editor, la aplicación y la red a 320 × 640, 390 × 844 y 1366 × 768.
- El recorrido de 18.2 también se repitió en local con una sede nueva. El QR leído correspondió a su ruta. La desconexión simulada devolvió el aviso 503 previsto. Sin medición de instalación física ni prueba entre cuentas alojadas. Pendiente validar la escritura y restauración de fotos en D1 alojado. Sin uso de datos institucionales.

Antecedente anterior a la recuperación. Se rechazó la creación del commit remoto. La rama remota permanece en la base del PR #33, `ffa11e6`. Se conserva la implementación local `c4744c8` y se prepara un parche contra esa base. Sin PR nuevo ni despliegue de 18.3.

### 18.3 · Recuperación verificada el 28 de diciembre de 2026

Cinema_CCU_18_3.zip (SHA-256 c7ff8cc61718255ad3745fefb90c5187858378d0a9d70c44f9e82b2606a22015) contiene un parche conjunto, sin los objetos originales de c4744c8 y 9306e62. La base de ambas ramas fue ffa11e6. Se comprobó el parche antes de aplicarlo, su aplicación inversa en seco y git diff --cached --check. Los 19 archivos recuperados producen el árbol 39c6a5aaf0a4ee6ad046e11e47444a98d847e9c5 del commit 065eda3 en GitHub.

El Worker generado desde la base coincide byte por byte con worker/index.js de Sites v7 (091f054). Se repitieron los comandos anteriores con Node 22.24.0 y 24.24.0. En ambos pasaron 144/144 y se reprodujo el SHA-256 de la candidata. En una copia aislada de v7 con el Worker candidato, bash scripts/build.sh y node scripts/validate-artifact.mjs validaron el módulo y su exportación fetch.

La revisión de Sites indicó cero visitantes externos. Se mantiene en pausa 18.1 sin alterar accesos. No se repitió el recorrido visual anterior ni se hicieron pruebas físicas, escrituras alojadas o despliegues. Permanecen pendientes la restauración por sede y las verificaciones indicadas en IDENTITY_18_3.md.

Batería completa adicional con node --test --test-reporter=tap tests/*.test.mjs en Linux. Node 22.24.0 y 24.24.0 pasaron 289/289 cada uno, sin fallos, cancelaciones ni omisiones. Incluye los 144 casos anteriores y simulaciones locales de hasta 50 sedes. Estas simulaciones no miden la capacidad del servicio alojado.

### 18.3 · Publicación privada v8 · 28 de diciembre de 2026

Sobre 682e2fd se recompiló el Worker y se cotejó con la candidata de las dos versiones de Node. Pasaron 19/19 con Node 24.24.0 y `node --test tests/apps.test.mjs tests/isolation.test.mjs`. En Sites cambió únicamente worker/index.js respecto a 091f054. Se ejecutaron bash scripts/build.sh y node scripts/validate-artifact.mjs. Fuente cbefe851e541950e11d888ed134628d0e1182829, despliegue appgdep_6b32ceec06948191b22647a52ece70c2 exitoso. Política de acceso sin cambio, cero visitantes externos. Lectura de lab_head antes y después idéntica en las filas obtenidas (secuencias 1, 2, 3). Producción continúa en v29.

Chrome autenticado. Red con 5 funciones en 2 sedes, Horizonte con 3 y Del Valle con 2. Coordinación → Sedes mostró los campos de portada, encuadre, nombre corto, presentación, llegada y accesibilidad. La vista previa reflejó el texto de prueba, que se retiró sin guardar. Al abrir los tres apartados de QR aparecieron tres lienzos de 540 × 540 y sus enlaces de descarga. Chrome registró mensajes de cierre de canal asíncrono de origen sin determinar, sin impedir estas comprobaciones.

Sin carga ni restauración de fotos en D1 alojado, lectura física de QR, instalación en dispositivos o contraste entre cuentas. Mantener 18.1 en pausa. Reversión a v7 conforme a IDENTITY_18_3.md con autorización independiente y resguardo de medios.
