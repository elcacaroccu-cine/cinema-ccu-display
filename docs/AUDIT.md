# Auditoría integral — etapa 01

Fecha: 11 de diciembre de 2026, America/Mexico_City. Alcance autorizado: diagnóstico y documentación; protocolo del PR #1, commit `6c86790602dea921afec1abf52de527b9b602804`. No se modifica aplicación, esquema, catálogo, usuarios, infraestructura, dependencias ni despliegues. No se fusiona a `main`.

**Conclusión:** Cinema CCU tiene una base funcional y pruebas automatizadas útiles, pero dos versiones públicas distintas, un catálogo monolítico pesado y protección insuficiente del proceso de publicación. Conviene proteger y respaldar antes de conciliar; todavía no es una plataforma multisede. Esta entrega propone la fuente de verdad y las siguientes decisiones; no las implementa ni autoriza otra etapa.

## 1. Alcance, método y límites

Se compararon árboles Git por SHA, fuentes completas, configuración, migraciones y suites de ambas bases; se hicieron GET anónimos a páginas/API públicas, lectura de metadatos del proveedor y registros operativos, y apertura de la PWA en navegador. Los tests usan SQLite en memoria y simulaciones. No se probaron escrituras reales, altas de usuarios reales, restauraciones, autenticación adversarial, carga masiva ni dispositivos físicos. No se exportan datos personales, credenciales, cookies o registros crudos del proveedor.

Dependencias y riesgos identificados antes de cambios documentales: divergencia de fuentes; `main` sin protección; despliegue por push; identidad inyectada por Sites; D1/R2 operativos; caché PWA y consumidores antiguos. Mitigación aplicada: rama documental sobre el protocolo, lecturas remotas y pruebas locales aisladas. Coste contratado: ninguno. Reversión: sección 12.

Tipos de evidencia: **M** medición/observación ejecutada; **I** inspección estática; **E** estimación explícita; **P** pendiente/no verificable con el acceso disponible. Los resultados detallados están en [TESTS.md](TESTS.md). Evidencia conservada:

- [Árbol remoto de GitHub](evidence/etapa-01/github-tree.json), con tamaños y SHA de los 74 blobs.
- [Comparación completa por archivo](evidence/etapa-01/source-comparison.json): 91 rutas, ambos SHA/tamaños y estado.
- [Sondeos HTTP](evidence/etapa-01/http-baseline.json): ruta, estado, bytes transferidos/decodificados, tiempos, cabeceras públicas y comparación con fuente; sin cuerpos de API.
- [Resumen de recursos del Worker](evidence/etapa-01/worker-summary.json): muestras numéricas anonimizadas, no estadísticas de toda la operación.
- [Resultados de pruebas de cierre](evidence/etapa-01/test-results.json) y registros del runner por base/runtime.

## 2. Fuentes y versiones realmente servidas

| Referencia | Estado comprobado | Implicación |
| --- | --- | --- |
| G: GitHub main `bd40330566f3cd1aa742194c357d9d75d435eb88` | 74 archivos, 986.573 bytes de blobs; 57 tests | Base más antigua que Sites para funciones recientes |
| Protocolo `6c86790602dea921afec1abf52de527b9b602804` | PR #1 abierto, borrador; cinco documentos sobre G | No contiene por sí mismo las mejoras funcionales de Sites |
| S: fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad` | 91 archivos, 9.962.613 bytes, incluido Worker generado; 68 tests | Conserva estrenos por periodo, admin independiente e identidad/editorial recientes |
| GitHub Pages | Run [47903948334](https://github.com/elcacaroccu-cine/cinema-ccu-display/actions/runs/47903948334) exitoso, head G; 8 recursos HTTP muestreados coinciden byte a byte con G; `/admin/` devuelve 404 | Se verificó la versión servida, no solo una rama. La cobertura de hashes es una muestra, no todo el sitio |
| Sites publicado | Versión 23, deployment `appgdep_6b1c2c757d4881918f6d3fa95a631494`, succeeded, 2026-12-11 17:01:47 UTC; fuente S | Seis recursos no HTML muestreados coinciden con S; el HTML recibido incorpora transformación del alojamiento, detallada abajo |
| Servicio compartido | `/api/state` responde desde Sites; D1 binding DB con `catalog`, `members`, `catalog_history`, `audit_log`; R2 binding BUCKET declarado | Pages consume el backend de Sites: no son dos bases independientes. La configuración/ocupación real de R2 no se inspeccionó |

URLs verificadas: [Sites](https://cinema-ccu-display.diosdelcine.chatgpt.site/), [PWA Sites](https://cinema-ccu-display.diosdelcine.chatgpt.site/app/), [Pages](https://elcacaroccu-cine.github.io/cinema-ccu-display/). No se presume que la raíz del dominio de GitHub sea equivalente al subdirectorio del repositorio.

Los metadatos y hashes vinculan razonablemente cada entrega con su fuente; no constituyen una certificación de todos los assets o de cada navegador instalado. El diff de los tres HTML de Sites identifica un script añadido de Cloudflare `cdn-cgi/challenge-platform` al final del body; el resto coincide con la fuente. La consulta del catálogo no publica cambios. La PWA cargó título, sala y cuatro horarios de la película destacada durante la comprobación de navegador.

### Matriz funcional y por archivo

Resultado M: **54 idénticos, 20 modificados y 17 exclusivos de Sites; ninguno exclusivo de GitHub**. Las rutas no citadas a continuación son idénticas; están individualizadas en el JSON. «S» indica contenido adicional que debe preservarse, no una orden de copiarlo a producción.

| Archivo | Diferencia G → S / consecuencia |
| --- | --- |
| `README.md` | Documenta mejoras recientes, pero conserva instrucciones antiguas mezcladas; conciliar manual operativo |
| `dist/app/app.css` | Diseño editorial y navegación móvil reciente |
| `dist/app/app.js` | Portada editorial, referencias y agenda de periodos |
| `dist/app/icon-180.png` | Identidad de icono modificada |
| `dist/app/icon-192.png` | Identidad de icono modificada |
| `dist/app/icon-512.png` | Identidad de icono modificada |
| `dist/app/index.html` | Estructura editorial, marca y atribución |
| `dist/app/manifest.webmanifest` | Referencias a iconos oficiales nuevos |
| `dist/app/screenings.js` | Periodos y agrupación de agenda |
| `dist/app/sw.js` | Versión y recursos precacheados nuevos |
| `dist/index.html` | Entrada del lobby y acceso independiente a administración |
| `dist/scripts/main.js` | Coordinación del lobby y separación de administración |
| `dist/scripts/movie-form.js` | Convivencia de funciones individuales y estrenos |
| `dist/scripts/panel.js` | Apartado estrenos y edición por periodo |
| `dist/scripts/screenings.js` | Expansión inclusiva de fechas, días y excepciones |
| `dist/scripts/shared-store.js` | Integración de campos de estreno en administración |
| `scripts/build-worker.mjs` | Rutas/recursos nuevos incluidos en Worker |
| `tests/pwa.test.mjs` | Verificaciones del diseño/entrada/iconos recientes |
| `tests/security.test.mjs` | Cobertura de seguridad ampliada para periodos |
| `worker/security.js` | Admite y valida `exhibition`; G carece de ese contrato |
| `dist/admin/admin.css` | Solo S: estilo del administrador independiente |
| `dist/admin/admin.js` | Solo S: inicialización independiente |
| `dist/admin/index.html` | Solo S: ruta `/admin/` |
| `dist/app/brand-original.png` | Solo S: marca original |
| `dist/app/brand-symbol-original.png` | Solo S: símbolo original |
| `dist/app/cinema-icon-180.png` | Solo S: alias de icono oficial |
| `dist/app/cinema-icon-192.png` | Solo S: alias de icono oficial |
| `dist/app/cinema-icon-512.png` | Solo S: alias de icono oficial |
| `dist/app/references.js` | Solo S: fichas TMDB/IMDb normalizadas |
| `dist/app/tmdb-logo.svg` | Solo S: atribución visual |
| `dist/assets/ciclo-cuerpos.png` | Solo S: medio estático de cabecera |
| `dist/assets/facebook-qr.png` | Solo S: medio estático QR |
| `dist/scripts/entry.js` | Solo S: conserva acceso legado `?admin=1` |
| `dist/scripts/premiere-form.js` | Solo S: periodo por sala, horas y excepciones |
| `dist/server/index.js` | Solo S, generado y versionado: Worker con assets incrustados; no editar a mano |
| `tests/premieres.test.mjs` | Solo S: regresión de estrenos |
| `tests/references.test.mjs` | Solo S: fichas externas |

Ambas bases contienen publicación compartida, funciones individuales, carga de póster, cabecera/QR editables, eventos imagen/video/YouTube, historial, roles, recuperación del arranque PWA y fondo claro. Eso no certifica dispositivos físicos. Los requisitos HIS-01–19 y PEN-01–06 permanecen en [REQUIREMENTS.md](REQUIREMENTS.md).

### Fuente de verdad y conciliación propuesta, aún no aplicada

1. **GitHub como futura fuente de verdad de código revisado**, con una rama de conciliación que incorpore de manera trazable las mejoras S y el protocolo; no declarar al `main` actual completo. **D1 de Sites como fuente operativa actual del catálogo**, R2 de los videos y Sites del contrato de identidad. Un JSON semilla o caché local no reemplaza esos datos.
2. Antes de conciliar: respaldo independiente de D1/membresías y medios R2, entorno aislado y prueba de recuperación; registrar versiones de esquema, código y catálogo. Corresponde a etapa 02, no ejecutada.
3. Importar diferencias por grupos funcionales, con origen SHA, sin sobrescribir registros activos. Conservar contratos antiguos y revisar consumidores G frente a `exhibition`: un cliente antiguo puede no representar periodos y el validador G no los admite. No retroceder el backend a G sobre datos modernos.
4. Regresión HIS-01–19, fixtures de datos antiguos/nuevos, roles, actualización entre clientes y caché instalada; comparar artefactos construidos, separar fuente y generado, fijar relación commit → artefacto → despliegue.
5. Proponer publicación coordinada solo tras aceptación explícita. Conservar proveedor de identidad y rollback compatible con datos. Ni sincronizar automáticamente Sites→main ni publicar simplemente por fusionar documentación.

## 3. Arquitectura, seguridad y almacenamiento

| Componente | Evidencia I/M y evaluación | Pendiente / recomendación |
| --- | --- | --- |
| Frontend | ES modules sin dependencias npm declaradas. Lobby, admin y PWA comparten reglas parcialmente. `package.json`, `dist/*` | Mantener solución ligera; no se justifica un framework nuevo por esta auditoría |
| Worker | `worker/api.js`, `security.js`, `headers.js`; builder incrusta assets en base64 | S compilado: 5.316.830 bytes, gzip local 3.871.813; G: 447.733 / 228.257. Tamaño del bundle no es descarga de cada visitante. Revisar assets estáticos separados y presupuestos del proveedor |
| D1 | Una fila `catalog.id=1` con JSON y revisión global; SELECT/parse/filtrado/stringify por GET público | Contención, relectura de todo el catálogo y ampliación de memoria; separar películas, programación, medios y sedes solo después de diseñar migración |
| Concurrencia | Escritura con revisión y actualización atómica; tests de conflictos pasan | Evita sobrescritura silenciosa en servidor, pero conflicto global entre actividades/sedes; falta recuperación guiada de borradores |
| Autenticación | Identidad exige headers `oai-authenticated-user-id` y email suministrados por Sites; propietario por env, membresías por email | Depende de edge confiable. En un Worker independiente que aceptara headers del cliente habría riesgo de suplantación: condición de portabilidad, no explotación demostrada. Preferir ID estable y probar revocación/sesiones en entorno aislado |
| Autorización | Roles validados en servidor; evento exclusivo Admin, Programación en cartelera/presentación, Dulcería en productos, Consulta lectura. GET anónimo admin-state/history devuelve 403; me sin identidad | No hay alcance por sede. Ocultar botones no sustituye permisos. No se probó un inicio de sesión real ni alta remota |
| Protección de entrada | Origen exacto en mutaciones, JSON, allowlists, URLs, límites de registros/cuerpo y firma de medios; CSP/HSTS/nosniff/DENY observados | No rate limit aplicativo identificado; límites reales/plataforma y pruebas adversariales pendientes. API pública ACAO `*` es lectura pública, no prueba de fuga privada |
| Catálogo e imágenes | Límite aplicativo 12 MiB, 1500 registros por tabla, imágenes hasta 650.000 caracteres; póster procesado en navegador | 14 data-URI explican 98,9 % del JSON público. Separar recursos de metadatos, cachearlos y deduplicarlos preservando respaldos |
| R2 | Upload con UUID, límite 50 MiB, validación de firma; GET con rangos condicionado a evento activo o administrador | No se encontró eliminación/expiración/cuota por usuario ni recolección de huérfanos. Firma no valida codecs. Uso/retención real y respaldo de bytes no verificados |
| Memoria de upload | `boundedBytes` retiene chunks y crea copia contigua del archivo | E: un video de 50 MiB puede implicar aproximadamente 100 MiB transitorios solo en esos buffers; más Worker/catalogo. No se reprodujo OOM; revisar límite de memoria y streaming |
| Historial y respaldo | Trigger conserva 100 revisiones y 1000 operaciones en misma D1. Exportación/restauración JSON y permisos probados localmente | No es respaldo ante pérdida de D1; no incluye membresías ni bytes R2. No se acreditó copia externa ni ensayo de desastre. Retención se mide en cambios, no días |
| TMDB | Token en sessionStorage del administrador, fetch directo desde navegador; PWA sin token privado; atribución y enlaces en S | Sin timeout/reintentos/cuota central visibles; token debe configurarse por sesión. No se llamó TMDB con credenciales reales; revisar permisos de configuración para operadores |
| Legado | `store.js`, SQL Supabase e instrucciones de modo local conviven con `shared-store.js` usado por panel | Rutas operativas e instrucciones deben distinguirse; no inferir que `mode: local` describe el backend activo. No eliminar legado sin inventario de consumidores |

**Límite D1 por resolver:** la documentación pública del proveedor establece 2.000.000 bytes por string/BLOB/fila, mientras la respuesta pública observada es 3.075.909 bytes y el código permite 12 MiB. La lectura actual funciona. No se ensayó una escritura productiva ni se conoce una excepción del alojamiento administrado; por tanto es una incompatibilidad de límites por investigar, no un fallo de guardado demostrado. No confundir límite HTTP, tamaño de JSON público y configuración contractual real de D1.

## 4. Línea base de eficiencia

### Mediciones ejecutadas

La primera tanda controlada del 11 de diciembre (24 GET, máximo tres simultáneos, `curl --compressed`, sin sesión) produjo:

| Indicador M | Resultado | Interpretación |
| --- | --- | --- |
| `/api/state`, 3 consultas, revisión 136 | 3.075.909 bytes decodificados cada una; transferidos 2.294.449 / 2.294.447 / 2.280.824 bytes | Descarga prácticamente completa aunque no cambia revisión; gzip no resuelve el diseño |
| Contenido público | 38 películas, 13 productos, 3 próximos; 0 películas con periodo en esa muestra | La función de periodos existe en S, pero los registros vivos muestreados no la utilizan |
| Imágenes incrustadas | 14, todas distintas; 3.041.049 bytes de cadenas data-URI | 98,8667 % del JSON; resto 34.860 bytes |
| API mediana TTFB / total HTTP | 3,521764 s / 3,802671 s | Incluye red/proxy de medición; no es tiempo de pantalla ni LCP |
| Conjunto de archivos PWA | S: 305.354 bytes / 20 archivos frente G: 36.937 / 13 | Tamaño en disco no equivale a transferencia completa de primera visita; módulos/imágenes/API se suman según uso |
| JavaScript de PWA, suma de archivos | S 23.567 bytes, G 16.054 bytes | El catálogo, no el JS, domina la transferencia medida |
| Worker, 35 GET `/api/state` de últimos 100 logs | CPU mediana 22 ms, rango 16–66; pared mediana 231 ms, rango 148–453 | Ventana 18:41:07–18:43:58 UTC; muestra no aleatoria, mezcla auditoría/uso. No extrapolar a p95 ni SLA |

Se repitió el sondeo a las 13:58 de Puebla para conservar resultados crudos sanitizados en `http-baseline.json`: revisión 141, mismo tamaño decodificado y conteos; mediana transferida 2.281.093 bytes, TTFB 3,326916 s y total 3,485214 s. El catálogo cambió de revisión por operación externa durante la auditoría; esta auditoría no hizo escrituras. No se mezclan latencias de ambas tandas. Los cuerpos públicos no se guardan como evidencia. Diferencias menores de compresión/latencia entre tandas son esperables.

**LCP, INP, CLS y carga completa: no medidos.** La interfaz de navegador disponible no expuso Performance/PerformanceObserver. Se intentó PageSpeed Insights móvil: HTTP 429 `RESOURCE_EXHAUSTED`, sin reporte. No se solicitó cuota ni contrató servicio. No existe una medición válida de heap, FPS, energía o rendimiento de la TV/iPhone. Futura línea base: navegador instrumentable en entorno de pruebas, primeras visitas y repetidas, red/dispositivo declarados, interacciones representativas y datos de campo p75; objetivos orientativos LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1, no resultados obtenidos.

### Caché, solicitudes y recursos

- **I/M:** API `no-store`; no ruta condicional por revisión/ETag. Los recursos JS de Sites muestreados usan `no-cache` y no devolvieron ETag/Last-Modified; Pages sí devuelve validadores y `max-age=600`. SW precachea shell y usa caché; no sustituye política eficiente del catálogo. Hay dos entradas de HTML (`./` y `./index.html`) y tres pares de iconos idénticos con distintos nombres.
- **I:** PWA cada 30 s mientras visible, con guardia de petición en curso, timeout de red y fallback de almacenamiento. Compara JSON para evitar rerender, pero recibe y escribe nuevamente el catálogo en caché. El lobby consulta cada 30 s sin timeout/guardia equivalentes ni pausa por visibilidad; posibilidad de solicitudes solapadas/respuestas fuera de orden, no reproducida en vivo.
- **I:** Lobby actualiza reloj/fecha cada 550 ms y desplazamiento de texto cada 80 ms; lecturas de geometría y MutationObserver de ajuste pueden provocar trabajo innecesario. Falta presupuestar este coste en TV; no se midió CPU cliente. La consulta continúa durante un evento especial.
- **I:** Imágenes remotas y YouTube añaden conexiones y riesgo de bloqueo; no están incluidos en los 24 sondeos. No se declara número total de requests por sesión. La PWA usa carga diferida y proporciones de imagen, y conserva acceso offline al último catálogo; son medidas positivas.
- **I:** La parte compartida de `screenings.js` de PWA repite 4.782 bytes de la versión de lobby; mantener dos reglas aumenta riesgo de divergencia. Reutilizar mediante módulo común sin introducir dependencia por defecto. La expansión de periodos se recalcula en varias vistas/búsquedas; no existe benchmark válido de peor caso.

### Proyecciones, no facturación ni mediciones de uso

Con 2.294.447 bytes transferidos por consulta (mediana primera tanda), consulta cada 30 s y 12 h/día durante 30 días: 43.200 consultas y **99,12 GB decimales/mes por pantalla**, solo catálogo. 10 pantallas: 991,2 GB; 100: 9,912 TB. A 24 h/día se duplica. Visita visible de 10 min con carga inicial +20 consultas: unos 48,18 MB, antes de imágenes remotas/tráilers. La renovación de 30 s es un intervalo nominal: red, throttling y suspensión pueden excederlo.

| Escenario E, 12 h/día | Solicitudes/mes | CPU a mediana 22 ms | Worker dedicado de pago, estimación USD/mes |
| --- | ---: | ---: | ---: |
| 1 pantalla | 43.200 | 0,9504 millones ms | 5,00 mínimo |
| 10 pantallas | 432.000 | 9,504 millones ms | 5,00 mínimo |
| 100 pantallas | 4.320.000 | 95,04 millones ms | 6,30 aprox. |

Escenario hipotético con 10 M requests y 30 M CPU-ms incluidos, exceso CPU 0,02 USD/M ms; excluye todo otro tráfico, uploads, D1, R2, impuestos y condiciones de Sites. No recomienda cambiar de plan. El plan gratuito estándar de Workers tiene 10 ms CPU por llamada, inferior a la mediana observada; no asumir que sirve para esta operación. Coste real de Sites/Cloudflare: **desconocido**, no cero.

D1: una lectura de fila por poll en código; no se midieron contadores facturables. Cien snapshots del tamaño público actual representarían unos 308 MB de payload, estimación inferior al catálogo privado y sin índices/overhead; no se afirma que haya cien snapshots reales. R2: facturación depende de GB-mes y operaciones, sin egress ordinario; precios publicados cambian en 2027, véanse fuentes. Faltan consumo del bucket, factura, plan, retención y tráfico real para presupuestar expansión.

## 5. Eficiencia administrativa

Conteos **I**, derivados de `panel.js`, `shared-store.js`, formularios y API. No son tiempos cronometrados de operadores. GET adicionales, TMDB y render externo se distinguen de publicaciones.

| Tarea | Operación actual mínima | Fricción / mejora propuesta |
| --- | --- | --- |
| Abrir admin autenticado | Dos llamadas a `data()`; cada una obtiene me y admin-state: 4 GET | Reutilizar resultado inicial; mantener validación del servidor |
| Cambiar sección/editar | Render vuelve a solicitar me + catálogo: 2 GET | Cachear sesión/catálogo con revisión, evitar repetir blobs |
| Película individual, una sala | Una ficha con hasta 5 funciones y un Guardar; POST + render (2 GET): 3 requests de aplicación | Búsqueda TMDB opcional añade consulta y videos es/fallback, normalmente 2–3 GET externos; clasificación/precio y revisión manual siguen necesarios |
| Estreno 15 días, una sala | S: una ficha, fechas inicio/fin, días, horas, excepciones y un Guardar | Evita 15 fichas/guardados diarios. En dos salas son dos fichas/guardados; metadata cinematográfica se repite |
| Ciclo con N películas | No hay entidad ciclo: N fichas/guardados + publicación separada de cabecera; próximos se capturan aparte | Sin borrador conjunto, publicación atómica o reutilización de ciclo; proponer agrupación sin perder fichas actuales |
| Cabecera/QR | Seleccionar/quitar y publicar; POST, GET de verificación y render de 2 GET: 4 | Verificación de persistencia existe. Cambiar URL no cambia el contenido codificado de una imagen QR |
| Evento imagen/video | Upload R2 + guardar evento + verificación + render: 5 requests; detener requiere guardar estado | Cargas abandonadas dejan medios huérfanos; falta biblioteca y limpieza segura |
| Evento YouTube | Pegar URL y publicar; sin upload R2, 4 requests con verificación/render | Reproducción real depende de restricciones/autoplay; no se validó una transmisión real |
| Miembro | POST, actualización interna de data y render: 5 requests | No hay organización por sede ni identidad estable como clave de membresía |

No se detectaron modelos separados de película maestra, ciclo, idioma/versión, derechos, sede o sala normalizada. No hay edición masiva por selección, flujo de borrador/aprobación o importación incremental de programación; restaurar catálogo completo no equivale a esas funciones. La muestra pública usa fichas individuales, por lo que hace falta validar descubribilidad y formación del flujo de estrenos con operadores. La latencia administrativa completa no se midió: depende de autenticación, red, TMDB y tamaño de catálogo privado.

## 6. Lobby, PWA, accesibilidad y compatibilidad

Se conservan fondo claro, ajuste a pantalla, franja fija, texto desplazable, agrupación por sala, edición de QR y evento especial. Existe separación `/admin/` en S, ausente en Pages G. El enlace histórico se conserva en S. La PWA pública no muestra Administración/Pantalla completa.

PWA: manifiesto e iconos oficiales nuevos en S, caché versionada v4 frente v2 en G; recuperación frente a almacenamiento bloqueado y timeout tienen tests. `skipWaiting` y `clients.claim` automatizan activación; la experiencia real de actualización debe probarse entre versiones instaladas. No se certifica que un icono de acceso directo ya instalado se renueve automáticamente. El precache falla como grupo si uno de sus recursos falla; verificar offline desde instalación limpia y desde versión anterior.

Accesibilidad I: salto al contenido, nombres accesibles, foco visible, controles táctiles y proporciones reservadas en PWA. Revisar textos pequeños, contraste en todas las imágenes, foco de diálogos, zoom y lector de pantalla. Desplazamiento automático del lobby no muestra tratamiento equivalente de movimiento reducido; controles de pausa deben comprobarse físicamente. Sin auditoría WCAG completa ni garantía de ausencia de CLS. No se identificó Wake Lock; el navegador no puede garantizar que el televisor nunca suspenda. Geolocalización está deshabilitada por Permissions-Policy, relevante para el directorio futuro solicitado.

## 7. Reutilización y obstáculos multisede

Reutilizables: normalización de funciones/periodos, validación de registros/URLs/medios, adaptación de póster y presentación, parsing YouTube, control de revisión, filtrado público, render de lobby, recuperación offline y fixtures de pruebas. Extraer contratos comunes antes de duplicar aplicaciones para cada cineclub.

Obstáculos concretos: catálogo y revisión únicos; miembros por email sin sede; roles globales; salas de texto libre; medios sin propietario/sede; configuración de marca/presentación/evento global; fechas y zona Puebla codificadas; CORS/URLs de origen vinculados al Site; ausencia de entidades película/función/ciclo/licencia; backups globales y sin recuperación selectiva. No basta añadir un selector de sede al cliente. El aislamiento debe abarcar servidor, consultas, archivos, auditoría, exportaciones y restauración, con pruebas de acceso cruzado.

Propuesta para discusión en etapas 08–14: catálogo cinematográfico compartido + programación por sede/sala + permisos central/local + titularidad y alcance de medios + autorizaciones de exhibición explícitas. No se fija esquema ni proveedor y no se migra ningún dato en etapa 01.

## 8. Gobierno, automatizaciones y trazabilidad

M: GitHub informa `protected: false` en main y rulesets `[]`. No se cambió configuración. No se dispone de evidencia de reglas de aprobación del environment github-pages, permisos administrativos completos o protección de la cuenta; no se afirma que esos controles no existan.

I/M: workflow `pages.yml` activo, Node 22, push a main y ejecución manual; corre tests y publica `dist` entero. No hay workflow de PR en el árbol consultado. Acciones referidas mediante tags, no SHA inmutable. Las pruebas compilan `dist/server/index.js`; al subir `dist` completo puede incluirse el bundle del servidor en Pages. Revisar exclusión de artefactos internos y exposición de fuente; no se detecta por ello un secreto incrustado ni se declara filtración de credenciales. El Site declara cero automatizaciones vinculadas; no significa que no existan cambios manuales externos.

Las respuestas HTML de Pages muestreadas no incluyen CSP, X-Frame-Options ni Permissions-Policy equivalentes a Sites; sí incluyen HSTS. No asumir que las protecciones de `worker/headers.js` se ejecutan al servir archivos estáticos desde Pages. El script inyectado por el alojamiento también debe revisarse frente a CSP en una futura prueba instrumentada; no se demostró que cause los fallos históricos de iPhone.

Recomendaciones: revisión obligatoria, impedir push directo/force/delete a main, CI de PR en Node 22/24 y validación de alcance, despliegue con aprobación separado de documentación, artefactos identificados por SHA, acciones fijadas y secreto solo servidor. Son propuestas; aplicarlas exige una etapa autorizada. El PR de auditoría se apila sobre la rama del protocolo, sin tocar main ni ejecutar Pages.

## 9. Hallazgos priorizados por impacto y esfuerzo

P1 = resolver antes de una conciliación/publicación funcional o expansión; P2 = resolver antes del piloto multisede; P3 = mejora posterior. Esfuerzo relativo: B bajo, M medio, A alto; no son horas presupuestadas. No se comprobó una vulnerabilidad explotada que justifique declarar P0/incidente.

| ID | Prioridad · impacto / esfuerzo | Hallazgo y evidencia | Acción recomendada / aceptación futura |
| --- | --- | --- | --- |
| A01 | P1 · alto / M | Dos versiones públicas, 37 rutas diferentes (M); contrato `exhibition` incompatible hacia atrás (I) | Conciliar en rama con matriz HIS completa y comprobación de artefactos; nunca copiar G sobre S |
| A02 | P1 · alto / B–M | Main sin protección y push dispara Pages (M/I) | Proteger y separar CI/publicación; demostrar PR sin despliegue |
| A03 | P1 · alto / M | Historial mismo D1; backup independiente/R2 no acreditado (I/P) | Respaldar y restaurar D1, miembros y medios en entorno aislado; definir RPO/RTO |
| A04 | P1 · alto / M | 3,08 MB JSON / 2,29 MB transferencia cada 30 s, 98,9 % imágenes (M) | Metadatos pequeños, medios cacheables, revisión/ETag o equivalente; medir ahorro sin perder sincronización |
| A05 | P1 · alto / M | Límites catálogo 12 MiB vs D1 estándar 2 MB no conciliados (I/P) | Confirmar contrato del alojamiento y probar tamaños/crecimiento en aislamiento; diseñar partición |
| A06 | P1 · alto al migrar / M | Autenticación depende de headers confiables de Sites (I) | Documentar frontera y probar rechazo de headers no confiables antes de portar backend |
| A07 | P2 · alto / A | No hay aislamiento por sede y conflicto de revisión global (I) | Modelo de acceso/datos, prueba cruzada entre dos sedes, migración/reversión |
| A08 | P2 · medio-alto / M | R2 sin limpieza/cuota; upload copia buffers de hasta 50 MiB (I/E) | Ciclo de vida seguro, propiedad, límites y medición de memoria/codec |
| A09 | P2 · medio / B–M | Lobby poll sin protección de solapamiento y timers intensivos (I) | Probar red lenta/suspensión y orden de respuestas; presupuestar CPU, optimizar después |
| A10 | P2 · medio / M | Periodos poco usados; ciclos/metadata/salas repetidos y GET redundantes (I/M) | Validar tarea con operadores; entidad compartida y guardados eficientes sin sustituir contratos a ciegas |
| A11 | P2 · medio / M | Duplicación de reglas/iconos, bundle generado y legado operativo mezclado (I/M) | Módulos comunes, artefactos reproducibles, manual por plataforma y exclusión de servidor de Pages |
| A12 | P2 · alto / M | iPhone/TV, instalación, actualización, accesibilidad y Core Web Vitals no certificados (P) | Matriz física y mediciones instrumentadas antes de afirmar compatibilidad/rendimiento |
| A13 | P3 · medio / B–M | TMDB/YouTube sin garantías operativas; token por sesión (I/P) | Timeout/reintento/cuota y flujo de credenciales por rol; fallbacks preservados |

## 10. Pruebas y resultados

Primera ejecución de auditoría: S Node 24.24.0 **68/68**, Node 22.24.0 **68/68**; G Node 24.24.0 **57/57**, Node 22.24.0 **57/57**. Cero fallos/omitidas; 250 ejecuciones en cuatro combinaciones, no 250 casos diferentes. Duraciones y repetición de cierre en TESTS y registros del runner. Verificación de los 74 blobs de G por SHA realizada antes de ejecutar su suite.

GET anónimo privado: dos 403 esperados; el estado público sigue disponible. Apertura PWA en navegador: catálogo visible, no prueba de dispositivo iOS. PageSpeed falló con 429 y no produjo métricas. SQLite emitió advertencia experimental; no se ocultó ni convirtió en fallo de test. No se ejecutaron restauración real, pruebas de penetración/carga, compatibilidad física o consumo completo de una sesión.

## 11. Fuentes oficiales y próximos criterios de aceptación

Consultadas el 2026-12-11. Son referencias de proveedor, no confirmación del plan específico del proyecto:

- [Workers: precios](https://developers.cloudflare.com/workers/platform/pricing/): mínimo de pago y cómputo; 100.000 requests/día y 10 ms CPU por llamada en modalidad gratuita estándar.
- [D1: límites](https://developers.cloudflare.com/d1/platform/limits/) y [precios](https://developers.cloudflare.com/d1/platform/pricing/): límites de fila/base, lectura/escritura, Time Travel estándar 7/30 días según plan. Disponibilidad/configuración efectiva en Sites pendiente.
- [R2: precios](https://developers.cloudflare.com/r2/pricing/): almacenamiento estándar publicado 0,015 USD/GB-mes; aviso de 0,0185 para nuevas suscripciones desde 2027-01-01 y transición de existentes desde 2027-03-15; operaciones A/B y condiciones contractuales adicionales. No convertirlo en factura estimada sin inventario.
- [Core Web Vitals](https://web.dev/articles/vitals): métricas y umbrales; medir en campo p75 cuando exista muestra suficiente.

Próxima etapa propuesta 02: respaldo probado y entorno aislado, inventario contractual y decisión de fuente; aprobación de criterios de aceptación antes de implementar. La agenda original 00–20 se conserva íntegra y se relaciona con macroetapas en [ROADMAP.md](ROADMAP.md). No se inicia etapa 02 por concluir este informe.

## 12. Revisión, archivos y reversión

Rama GitHub `audit/etapa-01-2026-12-11`, nacida del protocolo `6c86790`; PR en borrador contra `docs/protocolo-multisede-2026-12-11`. La copia local auditada de Sites permanece separada: el SHA del commit local documental no representa la base funcional remota. Esta distinción impide introducir accidentalmente código Sites durante una entrega documental.

Cambios: AUDIT nuevo, agenda/estado en ROADMAP, resultados en TESTS, trazabilidad en REQUIREMENTS y CHANGELOG, evidencias sanitizadas. AGENTS se hereda sin cambios. No se modifican README ni instrucciones funcionales en esta etapa; sus correcciones quedan propuestas.

Reversión actual: cerrar PR sin fusionar; no requiere migración y producción queda intacta. Si se acepta después: nueva rama, `git revert <commit-de-auditoria>`, validar que solo se afectan documentos y repetir comprobaciones; no force push. Revisar disparadores antes de cualquier fusión. El resultado de etapa 01 es una auditoría entregada, con límites explícitos, no una autorización para corregir, contratar, migrar o publicar.
