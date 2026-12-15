# Etapa 03 — conciliación y estabilización aislada

Inicio: 2026-12-12, America/Mexico_City. Base exacta: PR #3 `5b372a01612e41a43768b030491e3108bc503608`. Rama `reconcile/etapa-03-2026-12-12`. GitHub será fuente de verdad **candidata**, sin modificar main, Sites ni datos operativos. Etapa 02 permanece abierta; la autorización específica permite 03 únicamente en aislamiento. No se inicia 04.

## Plan, dependencias y riesgos previos al código

1. Recuperar base exacta de PR #3 y contrastar los 37 archivos de la matriz de etapa 01 contra los respaldos G/S. Incorporar mejoras S preservando HIS-01–19; no repetir auditoría ni exportaciones fallidas.
2. Implementar exclusivamente UX-03: tres contenedores semánticos y visuales, con estilo común, fondo claro, distribución y tamaños del lienzo conservados. Registrar UX-01/02 y ADM-01–07 en etapas futuras.
3. Ampliar solo herramientas de ensayo si hace falta: datos ficticios, API/almacenamiento en memoria y red externa bloqueada. No introducir identidad de prueba en el Worker productivo ni usar datos del respaldo privado.
4. Ejecutar regresión Node 22/24, reconstrucción reproducible, compatibilidad con datos anteriores, sincronización/eventos simulados y comprobaciones visuales disponibles. Medir recursos y HTTP local; mantener AUDIT.md intacto como línea base histórica.
5. Entregar evidencias, reversión y PR en borrador sobre etapa 02; nunca fusionar/publicar.

| Dependencia o riesgo | Tratamiento previsto |
| --- | --- |
| G carece de exhibition, admin independiente e iconos recientes | Importar conjunto coherente de S, incluidos validador, formularios, rutas y pruebas; no mezclar contratos incompatibles |
| Dos copias de screenings.js y aliases de iconos | Conservar rutas públicas/offline; evaluar generación desde fuente común sin romper precache. No añadir framework |
| Worker generado contiene assets | Reconstruir, comparar hashes en Node 22/24; no editar bundle manualmente |
| CSS de TV tiene lienzo fijo y textos desplazables | Estilo acotado a columnas del lobby; no ampliar lienzo, reducir horarios ni recortar controles |
| Código frontend apunta a servicios reales | Ensayo con sustitución de origen solo en respuesta local y CSP restrictiva; no conectar TMDB/YouTube/proveedor real |
| Administración necesita identidad de Sites | Simulación de navegador/HTTP con fixture exclusivamente local; no equivale a staging autenticado ni prueba OAuth |
| Respaldo integral y protección efectiva pendientes | Publicación bloqueada en workflow de la candidata; main, permisos e infraestructura intactos; etapa 02 abierta |
| Nuevos requisitos multisede | Registrar alcance por sede y permisos previstos, sin introducir migraciones/entidades ni implementar funciones fuera de UX-03 |

Coste: ningún servicio contratado, ninguna dependencia de runtime nueva. Reversión prevista: cerrar PR sin fusionar y detener preview; tras integración futura autorizada, revertir commits de etapa 03 en nueva rama, sin retroceder backend productivo sobre datos modernos. No requiere restauración de datos porque solo se usan fixtures.

Estado inicial: en ejecución. Resultados, diferencias resueltas y límites se completarán con evidencia real.

## Resultado de la etapa — 14 de diciembre de 2026

Entrega candidata terminada para revisión, **sin despliegue**. La frase «estado inicial» anterior registra el plan previo, no el estado de cierre. Se parte exactamente de `5b372a01612e41a43768b030491e3108bc503608`; no se incorporan datos del respaldo privado de etapa 02. Las ramas de archivo se conservan intactas.

### Matriz y decisiones de conciliación

La matriz original de etapa 01 contiene 91 rutas: 54 iguales, 20 modificadas y 17 exclusivas de Sites. Se resolvieron las **37 diferencias** a nivel de candidata; no significa que los despliegues estén conciliados. [Matriz completa](evidence/etapa-03/reconciliation-matrix.json): ruta, SHA y bytes G/S/candidata, decisión y motivo.

| Grupo | Decisión y comportamiento preservado |
| --- | --- |
| Periodos: `screenings.js` de lobby/PWA, `premiere-form.js`, `movie-form.js`, `panel.js`, `worker/security.js`, pruebas | Incorporar el conjunto de S: periodos inclusivos independientes por sala, días/excepciones, 1–5 horarios, validación del servidor y fichas individuales antiguas. No migrar datos |
| Administrador: `dist/admin/*`, `entry.js`, `main.js`, `shared-store.js`, builder | Conservar `/admin/` independiente y redirección del enlace antiguo `?admin=1`; lobby público separado |
| PWA: CSS/JS/HTML, manifiesto, SW, referencias, logos e iconos | Conservar diseño editorial, identidad original, arranque tolerante a almacenamiento bloqueado, caché pública y enlaces TMDB/IMDb |
| Cabecera/QR: assets de S | Conservar recursos existentes y edición compartida; no introducir imágenes Base64 en catálogo |
| `dist/index.html` | S + UX-03: tres secciones con nombres accesibles y clase compartida; conservar hijos, controles y orden |
| `dist/styles/display.css` (igual en G/S; cambio autorizado adicional) | Una regla reutilizada por las tres columnas: fondo claro, borde discreto, 10 px interiores; no modificar proporciones del grid ni lienzo TV |
| README | Conservar información de S, advertir bloqueo de publicación y documentar preview ficticia |
| `scripts/build-worker.mjs` | S + orden lexicográfico explícito del recorrido; cuatro builds idénticos |
| `dist/server/index.js` | Regenerar desde fuentes; ignorar en Git en vez de conservar una segunda fuente de verdad |

De los 36 archivos fuente transferidos, 33 quedan idénticos a S; tres llevan ajustes explícitos (`README`, `index.html`, builder). El archivo 37 es el Worker generado. Las herramientas y documentos de etapas 00–02 se conservan; la ampliación del sandbox no altera el modo de restauración de solo lectura. No se identificó otra corrección funcional confirmada que justificara cambios adicionales en esta etapa.

**Fuente de verdad candidata:** esta rama de GitHub conserva la unión revisada de funciones S y protocolo G. Sites y main siguen siendo versiones independientes operativas. No se ha apuntado ningún despliegue a la candidata. D1/R2 siguen fuera de esta conciliación de código.

### Cobertura histórica y límites

| Requisitos | Evidencia ejecutada / alcance |
| --- | --- |
| HIS-01–03, HIS-19 | `screenings`, `premieres`, `reconciliation`: agrupación, fechas inclusivas, salas/periodos independientes, hasta cinco horas, exclusiones y compatibilidad sin mutar fichas antiguas |
| HIS-04–05, HIS-18 | `references`, `security`, `shared-api`: URLs, validación de imágenes/catálogo y referencias; servicios TMDB reales y carga visual de archivos no ejercidos |
| HIS-06–09 | `display`, `published`, `reconciliation`; lobby Chrome 1280×720/1920×1080, cabecera, QR, precio y texto largo; TV física y legibilidad a distancia pendientes |
| HIS-10 | `event-youtube`, `shared-api`, `reconciliation`: activar/detener imagen/YouTube, almacenamiento ficticio y retorno sin pérdida; autoplay/codecs/reproducción externa no probados |
| HIS-11–14 | `users`, `security`, `shared-api`, `recovery`, `reconciliation`: roles, conflictos, respaldo y HTTP ficticio. Edición visual de precio 25→31 observada en otra pestaña del lobby; no certifica OAuth ni recuperación integral productiva |
| HIS-15–17 | `pwa`, `references`, `reconciliation`: datos/caché/identidad, límites de almacenamiento; PWA Chrome a 320/375 px sin desbordamiento horizontal. Instalación física y Safari/iPhone pendientes |

### UX-03 y observación adaptable

Tres contenedores independientes conservan la distribución 1,55 : 0,8 : 1, el lienzo TV de 1280×760, los carteles, controles y tamaños tipográficos. No se agregaron librerías, imágenes, peticiones ni temporizadores para UX-03. La sinopsis extensa sigue usando el desplazamiento interno existente, por lo que no cambia la altura de página. Esto no significa que todo un texto largo sea visible simultáneamente.

En Chrome remoto se usaron iframes de dimensiones CSS conocidas, **no emulación física**. A 1280×720 las columnas terminan en y=678,316 px y no desbordan el viewport; a 1920×1080 terminan en y=1017,474 px. En ambos casos `scrollHeight=clientHeight=562` dentro de cada panel antes del escalado. PWA 320×568 y 375×667: anchos efectivos 305/360 px por barra de scroll, sin exceso horizontal. Administrador 768×1024: ruta independiente y guardado ficticio operativos. [Registro](evidence/etapa-03/browser-observations.json).

### Eficiencia medida; no es una optimización de etapa 04

| Indicador | Resultado local | Interpretación |
| --- | --- | --- |
| Recursos estáticos, excluyendo Worker | 63 archivos; 3 950 054 bytes; suma gzip 3 790 784 bytes | Inventario en disco, no transferencia inicial del navegador |
| Incremento UX-03 frente a S | +548 bytes sin comprimir; +144 bytes gzip (HTML + CSS) | Mismos recursos y ninguna dependencia adicional |
| Worker generado | 5 317 562 bytes; gzip 3 872 027 | Cuatro builds iguales en Node 22/24; SHA-256 `0fd968823ad947cb293ea6e988e659b1299e3b7f883f6730ddfa7477d98640b5` |
| GET local `/`, `/admin/`, `/app/`, `/api/state` | 40/40 HTTP 200; medianas 2,797 / 0,816 / 0,986 / 1,298 ms | Diez consultas por ruta, fixture en memoria; no latencia productiva ni tiempo de carga visual |
| Estado ficticio | 7 841 bytes; respuesta `no-store` | No comparable al catálogo real; no afirmar reducción productiva |
| Polling | Se conservan 30 segundos | Sin cambios de frecuencia/consulta/caché productivas |
| LCP, INP, CLS, CPU/RAM, solicitudes automáticas de navegador | No medidos en esta etapa | No usar tiempos HTTP como sustitutos |

[Eficiencia](evidence/etapa-03/efficiency.json), [HTTP local](evidence/etapa-03/http-local.json), [builds](evidence/etapa-03/build-results.json). AUDIT.md y su evidencia se mantienen íntegros: catálogo histórico de 3 075 909 bytes decodificados y mediana de transferencia 2 281 093 bytes, sin repetir sondeos productivos. El incremento frente a G proviene fundamentalmente de recursos ya presentes en S, especialmente `ciclo-cuerpos.png` (3 368 263 bytes); queda para evaluar en 04, no se recomprime en 03.

### Pruebas y errores observados

Regresión final: **84/84 en Node 24.24.0** (1 638,411 ms TAP) y **84/84 en Node 22.24.0** (2 200,101 ms TAP). Cuatro reconstrucciones coinciden. [TESTS.md](TESTS.md) conserva comandos, resultados y fallo inicial corregido. Las pruebas usan SQLite/adaptador y R2 en memoria; no se probaron D1/R2 reales, OAuth, TMDB ni YouTube remotos.

Durante QA, el selector por rol `checkbox` no coincidió con un control que la accesibilidad presentaba así; la interacción posterior utilizó texto visible. No se atribuye a fallo del producto. La lectura del iframe desde el documento padre no estaba soportada; se midió mediante locator del propio iframe. El intento inicial de sondeo externo a la sesión de preview recibió conexión rechazada; se sustituyó por un sandbox creado y cerrado dentro del mismo proceso de medición. No se presenta ese intento como medición exitosa.

### Riesgos, pendientes y puerta de publicación

1. **Bloqueante de publicación — etapa 02:** respaldo D1/R2 integral, recuperación completa, protección efectiva de ramas y staging autenticado siguen pendientes. No se repitieron exportaciones fallidas ni se usaron datos reales.
2. **Control limitado a candidata:** `pages.yml` tiene `if: false` y `RELEASE_GATE.json` registra pendientes. Esto impide el job de publicación de esta versión; no protege globalmente main ni cambia sus automatizaciones vigentes. No se debe fusionar esta candidata ni PRs apilados para intentar cerrar 02.
3. **Release futuro coordinado:** desplegar frontend de periodos con Worker antiguo puede rechazar/normalizar campos. Deben validarse conjuntamente antes de habilitar publicación. El artefacto estático de Pages deberá excluir `dist/server/` cuando se habilite; hoy el job está desactivado.
4. **Aislamiento de ensayo:** `npm run dev` usa datos ficticios nuevos e identidad sintética solo en herramientas fuera del bundle. No admite combinarlos con restauración; no sustituye autenticación real. El modo de restauración permanece loopback/solo lectura. El preview gestionado puede escuchar en todas las interfaces únicamente con fixtures desechables.
5. **Deuda conservada:** copia histórica del núcleo `screenings` y aliases de iconos se mantienen por compatibilidad de rutas/precache; una prueba exige igualdad del núcleo y de los bytes de iconos. No se añade otra copia ni dependencia. Generación común y reducción del PNG grande se evalúan en 04.
6. **Fuera de alcance:** UX-01/02 y ADM-01–07 registrados, no implementados. Preparación multisede documental por sede/roles sin crear tablas, usuarios ni proveedores. Pruebas físicas/instalación/offline navegador y Core Web Vitals quedan pendientes.

### Reversión y cierre

Sin integrar: cerrar el PR en borrador, detener preview con `sites-preview stop` (o Ctrl+C fuera del entorno gestionado) y conservar ramas de archivo/evidencias. Si se aprobara integración futura: abrir otra rama desde la revisión integrada y aplicar `git revert <commit-de-etapa-03>`, ejecutar la suite Node 22/24 y revisar la pareja frontend/Worker; nunca usar force-push ni retroceder datos reales. La reversión completa en despliegue **no fue ejecutada**. No hay migración ni datos productivos que deshacer en esta entrega.

La revisión de rama y PR identifica el commit; [inventario de cambios](evidence/etapa-03/changed-files.json). Etapa 03 termina como candidata aislada para revisión. **Etapa 02 sigue abierta; etapa 04 no iniciada.**
