# Registro de cambios y decisiones

## 2026-12-11 — Protocolo permanente (etapa documental)

- Se incorpora `AGENTS.md` con reglas de preservación, ramas, commits, pruebas reales, seguridad, reversión y cierre de etapa sin avance automático.
- Se crean ROADMAP, REQUIREMENTS, CHANGELOG y TESTS; requisitos históricos separados de pendientes y propuestas multisede.
- Se registran divergencia GitHub/Sites, publicación automática de Pages al modificar main y ausencia de protección reportada para main.
- No se modifica código de aplicación, dependencia, workflow, esquema, dato operativo o despliegue. No se implementa multisede.
- Rama: `docs/protocolo-multisede-2026-12-11`. GitHub parte de `bd40330566f3cd1aa742194c357d9d75d435eb88`; copia documental local sobre fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad`. No se igualan las bases ni se transfieren funciones en esta etapa.
- Decisión: este protocolo prevalece sobre instrucciones antiguas de publicar directamente del README. `PRUEBAS.md` se conserva como registro histórico del modo local.
- Validación y resultados de esta ejecución: [TESTS.md](TESTS.md). Reversión: cerrar revisión sin fusionar; tras una integración autorizada, revertir el commit documental en nueva rama, con revisión. Sin migración de datos.
- Pendientes: incorporar protocolo a main mediante entrega autorizada, protección técnica de ramas, conciliación de fuentes, actualización de manuales y pruebas físicas. No se ejecutan automáticamente.

## 2026-12-11 — Etapa 01: auditoría integral

- Se entrega [AUDIT.md](AUDIT.md): comparación por archivo/funcionalidad entre G, S y dos despliegues, arquitectura, seguridad, almacenamiento/respaldos, operación administrativa, rendimiento, costes hipotéticos y obstáculos multisede.
- Se conservan la agenda 00–20 y su correspondencia con seis macroetapas en ROADMAP; se añade trazabilidad de HIS/PEN/MUL sin suprimir requisitos.
- Evidencias nuevas en `docs/evidence/etapa-01/`: árbol y SHA, matriz de 91 archivos, 24 sondeos HTTP de cierre, metadatos de despliegue, resumen anonimizado de CPU/tiempo del Worker y logs de las cuatro suites. No se incorporan catálogo, usuarios, tokens ni logs privados crudos.
- Dependencias y riesgos revisados antes de cambios: diferencias entre fuentes, push a main activa Pages, identidad dependiente de Sites y respaldo no independiente. Medida aplicada: documentación sobre rama del protocolo, sin reconciliar código ni modificar infraestructura.
- Resultado: 68/68 tests de S y 57/57 de G pasan en Node 22.24.0 y 24.24.0; detalle real en TESTS. LCP/INP/CLS no medidos, PageSpeed devolvió 429. TV/iOS, recuperación real y facturación permanecen pendientes.
- Hallazgos prioritarios: divergencia funcional, main sin protección, imágenes incrustadas en catálogo de 3,08 MB descargado cada 30 s, falta de respaldo independiente acreditado y límites D1 por confirmar. No se declara incidente o explotación comprobada.
- Decisión propuesta: GitHub será fuente de código revisado después de conciliación autorizada; hoy S conserva funciones adicionales y D1/R2 de Sites son los datos/medios operativos. No se aplica esa conciliación en esta entrega.
- Rama `audit/etapa-01-2026-12-11`, sobre protocolo remoto `6c86790`; revisión en borrador apilada sobre `docs/protocolo-multisede-2026-12-11`. Copia local documental sobre S; no confundir su commit con la base funcional remota.
- Archivos: AUDIT, ROADMAP, REQUIREMENTS, CHANGELOG, TESTS y evidencia adjunta. AGENTS heredado intacto. Cero cambios funcionales, dependencias, esquema, datos, workflows o publicaciones.
- Reversión: cerrar PR sin fusionar; tras futura integración autorizada, revertir únicamente este commit documental mediante nueva rama y revisión. Producción no necesita restauración por esta entrega.
- Etapa 01 cerrada para revisión. Etapa 02 no iniciada; no avance automático.

## 2026-12-12 — Etapa 02: respaldo y entorno local, entrega parcial

- Se crean tres herramientas locales (`scripts/ops/recovery.mjs`, `fixture.mjs`, `sandbox.mjs`) y diez pruebas (`tests/recovery.test.mjs`). Reutilizan migraciones, API y adaptador existentes. Sin paquetes nuevos ni cambios de aplicación, esquema, workflow o datos remotos.
- Se conservan G en `backup/github-main-2026-12-12` y S en `backup/sites-source-2026-12-12` (`fd68882`). Noventa fuentes de S verificadas por SHA contra GitHub; Worker reconstruido idéntico. Estas ramas de archivo no se fusionan.
- Se guarda de forma privada un respaldo **parcial**: catálogo público revisión 145, dos miembros y 33 operaciones. Restauración local verificada; catálogo privado completo, historial y R2 pendientes. No se publican datos personales.
- Herramientas rechazan corrupción, archivos no inventariados, esquemas distintos y destinos existentes. Restauración parcial requiere opción explícita; preview loopback de solo lectura con servicios externos bloqueados. No sustituye staging autenticado.
- Regresión: Sites 78/78 y GitHub 67/67 pasan en Node 22.24.0 y 24.24.0; reconstrucción limpia S 68/68 en Node 24.24.0. Un error inicial en el método de prueba Host fue corregido y documentado. Véase [TESTS.md](TESTS.md).
- Documentación actualizada: ROADMAP, REQUIREMENTS, CHANGELOG, TESTS; nuevo [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md) y evidencias de etapa 02. Se preserva agenda 00–20.
- Rama `ops/etapa-02-respaldo-2026-12-12`, revisión en borrador sobre `audit/etapa-01-2026-12-11`, heredando protocolo sin fusionarlo a main. La copia local mantiene base S; el PR mantiene base G y no transfiere funciones entre ellas.
- Reversión: detener servidor local y cerrar PR; conservar backups. No hay restauración productiva que deshacer. Puerta de salida 02 abierta por respaldo integral y staging pendientes. No se inicia 03.

## Referencias históricas conservadas

No son nuevas publicaciones ni pruebas repetidas por esta entrada; identifican código disponible para comparación.

| Referencia | Contenido identificado |
| --- | --- |
| GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88` | Recuperación del arranque PWA y primera activación del service worker; main consultado en esta etapa |
| Sites `65fe28f95de6e551aaecdf43e7a238cd71918888` | Corrección de arranque móvil en la fuente Sites |
| Sites `795222aea9e4bf45c1792576942e608dcdfe0e93` | Diseño editorial y referencias externas de la PWA |
| Sites `aa7533b3cde5cd9f20106639177b40bafc5cb640` | Estrenos por periodo, administración independiente, iconos originales y pruebas asociadas |
| Sites `66096606b8cbcdd107422efe7b4d981834a11cad` | Ajuste de contraste en enlaces de administración; base local examinada |

## Plantilla de próximas entradas

- Fecha y zona horaria; etapa autorizada; rama y commit.
- Problema, comportamiento resultante e IDs de requisitos.
- Dependencias/riesgos identificados antes del cambio y decisión adoptada.
- Archivos modificados y efecto sobre datos/API/caché.
- Comandos y resultados reales enlazados a TESTS.md; errores y pendientes explícitos.
- Reversión comprobada o pendiente; estado de revisión y publicación.
- Cierre de etapa, sin asumir autorización para continuar.

## 2026-12-14 — Etapa 03: conciliación candidata y UX-03, sin publicación

- Base exacta PR #3 `5b372a01612e41a43768b030491e3108bc503608`; rama independiente `reconcile/etapa-03-2026-12-12`. Se preservan protocolo y agenda 00–20; no se modifica main ni Sites.
- Conciliadas 37 diferencias G/S: 36 fuentes incorporadas desde respaldo S, con tres ajustes explícitos, y Worker regenerado fuera de Git. Se conservan periodos independientes, administrador separado, identidad oficial, PWA, sincronización y datos anteriores (HIS-01–19).
- UX-03 implementado con tres contenedores semánticos y un estilo compartido en lobby; distribución/lienzo/controles conservados. +548 bytes crudos, +144 gzip respecto a S; ninguna petición o dependencia nueva para UX-03.
- Solo herramientas de ensayo ampliadas: preview con fixtures en memoria y servicios externos bloqueados; identidad sintética no incluida en Worker. Restauración privada mantiene loopback/solo lectura. Orden del builder determinista.
- Publicación de candidata bloqueada explícitamente en `pages.yml`, con pendientes en `RELEASE_GATE.json`. Esto no altera ni protege la configuración remota vigente de main. Etapa 02 permanece abierta por respaldo integral D1/R2, recuperación, protección de ramas y staging autenticado.
- UX-01/02 registrados en 06 y ADM-01–07 en 05; no implementados. Alcance multisede preparado en requisitos, sin migraciones.
- Validación real: 84/84 Node 22.24.0 y 84/84 Node 24.24.0; cuatro builds idénticos; 40 HTTP locales 200; Chrome adaptable y edición ficticia comprobados. Un fallo inicial de expectativa corregido; límites explícitos en [TESTS.md](TESTS.md).
- [RECONCILIATION.md](RECONCILIATION.md) contiene decisiones, matriz, riesgos y reversión; AUDIT.md y evidencias 01/02 se mantienen intactos. [Inventario de archivos](evidence/etapa-03/changed-files.json).
- Reversión: detener preview y cerrar PR sin fusionar; eventual integración se revierte mediante nuevo commit en rama con pruebas. Sin datos productivos que deshacer. Etapa 03 entregada para revisión; no se inicia 04.

## 2026-12-15 · Etapa 04 en revisión

- Se registra la excepción puntual del 14 de diciembre para los tres paneles de Sites v24. No autoriza publicar la etapa 04.
- Se incorpora revalidación opcional por revisión para lobby y PWA. La API omite el cuerpo en coincidencia y mantiene la lectura completa anterior. El lobby evita sondeos superpuestos y ocultos. La PWA reutiliza datos y reduce archivos de precarga. Administración, esquema, medios y permisos se conservan.
- Se añaden diez pruebas, mediciones reproducibles y verificación local de edición entre vistas. [Resultados, riesgos y reversión](PERFORMANCE.md). Etapa 02 abierta, sin fusión ni despliegue.

## 2026-12-15 · Etapa 05 en revisión

- ADM-01–07 en [administración](ADMINISTRATION.md). Imágenes locales y URL de producto, siete fondos, imagen propia, guías de archivo, redes, patrocinadores y calendario de Puebla. Gestores nuevos solo para administración.
- La navegación aprovecha la lectura de la sesión durante 60 s. Un flujo de edición de precio pasó de 11 a 5 solicitudes. Se mantienen comprobaciones de revisión y permisos en servidor.
- Se amplía la comprobación de medios en inventarios de respaldo e historial. Se conservan el esquema, las referencias anteriores y la revalidación pública. Sin cambios de proveedor ni datos reales.
- [Regresión y reversión](TESTS.md). 104/104 en cada versión de Node. PR para revisión aislada. La etapa 02 sigue abierta.

## 2026-12-15 — Etapa 06 · PWA informativa

- Sobre el PR #6 (`7a9592f`), en `feat/etapa-06-2026-12-15`. Añadidos el botón de renta con las tres extensiones y dos accesos a Facebook. La identidad de Cinema CCU y el manifiesto se conservan.
- La ayuda de instalación y la consulta de renta funcionan aunque falle el módulo de cartelera. Se toleran fallas de observación de secciones y de almacenamiento. Se revalida al volver a la aplicación.
- Copia pública en IndexedDB con lectura y alternativa v1, aviso durante esperas y caché de recursos v7. Se corrigió la recarga sin servidor desde enlaces de sección. El medidor cuenta todos los grupos de precarga.
- [Auditoría y reversión](PWA_AUDIT.md) y [pruebas](TESTS.md). Sin dependencias nuevas de aplicación, despliegue, cambios de proveedor o escritura de datos reales. 02 abierta y 07 pendiente.

## 2026-12-15 — Etapa 07 · Protección de datos

**Sin publicar.** Rama `feat/etapa-07-2026-12-15` a partir del PR #7, `530e0fa`. No se tocó la versión pública de Sites ni main.

- El Worker valida origen, identidad, actividad y roles. Se ajustaron los datos del panel por permiso y se limitaron los campos anidados públicos.
- Altas, ediciones y retiros de acceso usan operaciones diferenciadas con registro atómico. Duplicados y ediciones de cuentas retiradas reciben aviso de conflicto.
- Validación y límites por operación. Los medios de eventos se consultan por selección y tipo, con comprobación de lectura parcial, metadatos y visibilidad.
- Las pruebas y el medidor usan datos ficticios. [Resultados](TESTS.md) y [riesgos, límites y reversión](SECURITY.md).
- El protocolo exige comunicar desde el inicio qué está publicado, qué se ha probado y qué sigue en revisión. No cambia los permisos de publicación.

## 2026-12-15 — Etapa 08 · Arquitectura multisede

**Sin publicar.** Propuesta de diseño en `feat/etapa-08-2026-12-15` sobre el PR #8, `bad4c96`. Sin cambios en aplicación, API operativa, base de datos, workflows, proveedores o datos del público.

- Se describen catálogo editorial reutilizable, responsabilidades locales y centrales, salas, programas, funciones, revisiones, medios, permisos y condiciones de distribución.
- Se proponen contratos versionados, continuidad de las rutas de Cinema CCU, integración futura con NEXUS, capacidad, riesgos y transición reversible.
- Se agregó un ejemplo sintético y nueve pruebas aisladas. La base central, los nuevos endpoints y el piloto quedan pendientes. [Informe](MULTISITE_ARCHITECTURE.md) y [evidencias](TESTS.md).

## 2026-12-15 · Etapa 09 · Base central de programación

**Sin publicar.** Rama `feat/etapa-09-2026-12-15` sobre `7ed85ed` del PR #9. Ensayo con dos sedes ficticias en un archivo compartido. Una misma película admite versiones de exhibición distintas y cada programa fija la revisión editorial que acepta. Se preservan IDs al mover una función, se controlan cruces, reintentos y revisiones, y se recupera contenido de una sola sede.

- Añadidos `scripts/central/{schema.sql,store.mjs,rehearse.mjs}`, `tests/central.test.mjs`, [diseño y reversión](CENTRAL_DATABASE.md) y evidencias en `docs/evidence/etapa-09/`. Actualizados ROADMAP, REQUIREMENTS, CHANGELOG y TESTS.
- 148/148 casos en cada versión de Node, incluidos 16 nuevos. Reversión en copia local con 132/132. Sin dependencias nuevas, cambios de vistas, despliegue, proveedores, usuarios reales o migraciones.
- La etapa 02 mantiene bloqueada la publicación. La propuesta requiere revisión y la etapa 10 permanece pendiente.

## 2026-12-16 · Reanudación de la etapa 02

**Sin publicar.** Activadas y verificadas dos reglas de protección sobre tres ramas. Recuperadas fuentes independientes de GitHub y Sites 24. En `scripts/ops` se conserva el inventario de medios y se añade un entorno autenticado de prueba con credenciales aleatorias, solo en loopback. Se reutiliza el adaptador de `tests/support.mjs`. Nuevos casos en `tests/recovery.test.mjs`. La recuperación auténtica de D1/R2 y el staging del proveedor siguen pendientes. [Límites y reversión](BACKUP_AND_RECOVERY.md).

## 2026-12-16 · Etapa 10 · Usuarios y permisos por sede

**Sin publicar.** Rama `feat/etapa-10-2026-12-16` sobre `fcec21d`. Panel local de administración de miembros y registro de cambios por sede. Reutiliza roles, validación del permiso local y autenticación de ensayo. Los formularios aceptan UTF-8 y solo confirman operaciones guardadas. Sin cambios en dist, Worker, D1, R2, usuarios reales o despliegues.

Archivos de implementación en `scripts/central` y `scripts/ops/local-access.mjs`. Pruebas en `tests/access.test.mjs` y evidencias en `docs/evidence/etapa-10`. Actualizados los cuatro documentos de seguimiento y [guía del panel](USER_ACCESS.md).

## Etapa 02 · 16 de diciembre de 2026 · Recuperación

Herramientas aisladas de exportación y recuperación. Se retiró el acceso temporal del servidor en Sites 26, con el mismo archivo publicado que la versión 24. Sin integración del exportador al Worker ordinario. [Pruebas, límites y reversión](RECOVERY_RUN.md).

## Etapa 11 · 16 de diciembre de 2026

**Sin publicar.** Rama `feat/etapa-11-2026-12-16` sobre c3ce2ec. [Gestor de cineclubes y salas](VENUES.md) en scripts/central (esquema, store, venues, venues-view y users). Corrección del envío de formularios en scripts/ops/local-access.mjs. Pruebas de datos, HTTP y navegador en tests/venues.test.mjs y tests/venues-browser.py. Actualizados documentos de seguimiento y evidencias. Sin cambios en la aplicación publicada, usuarios reales ni workflows.

## 2026-12-17 · Entrega intermedia 11.1

Publicada y verificada en Sites 29 la candidata 03–07 para Cinema CCU. Se confirmó la custodia de 153 y se renovó la verificación hasta 164. Se retiraron las herramientas de prueba y exportación. Se observó una actualización pendiente de la PWA y se probó el botón de actualización. Chrome notificó posteriormente la descarga de 164 con acuse del titular. Sin relectura del archivo local. [Decisión, evidencias y reversión](RELEASE_11_1.md). El desarrollo multisede sigue aislado.

## 2026-12-17 · Consolidación 11.2 en revisión

- Se recuperó el registro pendiente de la descarga de 164, sin afirmar una segunda comprobación del ZIP en disco.
- Copia diaria privada de la base local de ensayo y procesamiento diario de transportes ya disponibles. Control de fecha, duplicados, interrupciones, huellas e integridad al restaurar. Se conservaron los modos anteriores.
- Recuperación gradual del historial y verificación por fila. Se redujo el máximo de memoria en la muestra grande. Consulta [evidencia y límites](TESTS.md) y [reversión](CONSOLIDATION.md).
- Sin activación de servicios, conexión productiva de los observadores, migración de datos ni publicación de la red.

## 2026-12-17 · 12 · Carteleras automáticas por sede

**Sin publicar.** Desde la revisión d4414a0 del PR #16. Se agregan enlaces desde la gestión local, lectura por alias con permisos, día según zona, cartelera y lobby con actualización por versión. Se corrige el alto de los carteles al redimensionar en WebKit. La muestra reproducible funciona sin conexión con dos sedes ficticias. [Instrucciones y reversión](VENUE_PAGES.md) y [evidencias](TESTS.md). Sin cambios de datos reales, esquema, dependencias, Worker, automatizaciones ni publicación.

## 2026-12-18 · 13 · Distribución de películas y ciclos

**Sin publicar.** Sobre 871663b del PR #17. Se incorpora la [distribución editorial](DISTRIBUTION.md) al servidor temporal con alta y revisión de fichas, selección ordenada, seguimiento, decisión y retiro por sede. La comprobación de copias de red reconoce ambas variantes del esquema. [Resultados y límites](TESTS.md). Sin infraestructura, acceso real, contenido audiovisual, publicaciones ni dependencias nuevas del proyecto.

## 2026-12-18 · 14 · Autorizaciones de exhibición

**Sin publicar.** Sobre cce54e9 del PR #18. Coordinación registra y revoca permisos de ensayo. Las sedes reservan funciones por día o periodo dentro de la cobertura. Se verifica la cartelera, el lobby, la próxima fecha y el acceso al cartel. Se amplía la comprobación de copias de red y se incluye una muestra sin conexión. [Alcance y reversión](RIGHTS.md) y [pruebas](TESTS.md). Sin cambios en código desplegable, flujos, dependencias ni datos reales.

## 2026-12-18 · 15 · Aplicación multisede

**Sin publicar.** Sobre el PR #19 en 7d6b2e3. Se añade una [cartelera de red](NETWORK_APP.md) de solo lectura y una muestra portátil. Las sedes conservan sus zonas y permisos. Se mantiene el orden inicial de navegación de Coordinación. La política permite el manifiesto en la entrada de ensayo. Sin cuentas, datos reales, cambios en Sites, Worker, infraestructura, dependencias ni automatizaciones. [Pruebas y límites](TESTS.md).

## 2026-12-18 · 16 · Cultura cinematográfica y formación de públicos

**Sin publicar.** Desde el PR #20 en 7d3a761. [Editor y sección de lectura](CULTURE.md) en el servidor local con borrador, vista previa, programación, sustitución y retiro. Búsqueda y filtros por sede y formato. Se comprueba la recuperación de textos y se conserva el lector de copias anteriores. La muestra añade cuatro piezas originales a dos películas y un ciclo ficticio. [Resultados y limitaciones](TESTS.md). Sin servicios adicionales, integración productiva ni recopilación de datos de asistencia.

## 2026-12-20 · 16.1 · Conciliación del laboratorio privado

**Publicado solo en el laboratorio desde el 19 de diciembre.** El sitio de ensayo emplea las vistas de sede, lobby y red, una agenda por periodos y las lecturas vigentes. Los datos ficticios se separan por identidad y se guardan con control de revisión. La selección de perfil simula la operación de Coordinación y de cada sede.

Se recuperó en GitHub el código pendiente tras la interrupción de la sincronización. El commit funcional `a7d7c2a` reproduce el módulo de Sites `a435f7c`. Se añadieron una guía de ensayo, resultados y límites. Sin cambios en main, despliegues públicos, permisos, datos reales o dependencias. Queda pendiente la prueba en dispositivos físicos. [Guía](LABORATORY.md) y [pruebas](TESTS.md).

## 20 de diciembre de 2026 · Etapa 17 · Observatorio de públicos

**Publicado solo en el laboratorio privado v2.** Se añadió la sección Observatorio al administrador del ensayo. Incluye registro y corrección de asistencia, cancelaciones, filtros por periodo y sede, comparaciones por película o ciclo, exportación CSV y un ejemplo editable de 35 funciones en dos sedes ficticias. La cobertura separa los reportes pendientes de las funciones vacías.

La rama parte del PR #22. El código funcional corresponde a GitHub 8ff340a y la fuente privada de Sites a 3c17199. Sin migración, dependencias adicionales ni cambios en la cartelera pública, el lobby público o la PWA pública. [Guía y reversión](OBSERVATORY.md) · [Resultados](TESTS.md).

## 20 de diciembre de 2026 · 17.1 · Alta de sedes

Publicación exclusiva del laboratorio privado v3. Se sustituyó la lista fija de rutas por una consulta al registro de sedes de la cuenta. Se añadieron el formulario de alta, identificador automático, aforo de una o dos salas, enlaces permanentes y validación de sala al otorgar permisos. Los aforos se sugieren en el Observatorio y quedan fuera de los datos de consulta de la red. Sin carga de registros reales, cambios de permisos, dependencias ni migraciones.

## 20 de diciembre de 2026 · Revisión de entradas de 17.1

Sin publicación. Se documentaron 15 áreas del laboratorio y nueve del sistema público con sus entradas, cálculos, límites de edición y opciones de retiro. Se añadieron [ocho comprobaciones reproducibles](evidence/INPUT_CHECKS.md) y una [propuesta de prioridades](INPUT_AUDIT.md). Sin modificaciones de código operativo, permisos, datos, automatizaciones o versiones alojadas.

## 21 de diciembre de 2026 · 17.2

Publicación privada v4 confirmada en Sites. Se agregaron seis catálogos, búsqueda, edición y archivo reversible. Las sedes comparten fichas y administran salas con aforos independientes. Se incorporaron los destinos múltiples, las condiciones del permiso, las tarifas y las actividades de Cultura. Se corrigieron el cruce de asistencia al sustituir una película, la conservación de la tarifa al editar y la vista del horario excepcional del día. Sin cambios en main, datos reales, permisos de acceso, despliegues públicos ni dependencias. [Guía y reversión](CATALOGS.md).

## 22 de diciembre de 2026 · Corrección NAV-01 de 17.2

**Cierre verificado en la dirección privada.** Se recorrieron los seis catálogos, el alta sin guardar, Salas y las rutas de retorno entre el panel, el lobby, la cartelera y la red. Se confirmó el perfil de Del Valle y el historial de fechas. Se documenta la prueba sobre la v5 ya publicada. Sin cambio funcional ni nueva publicación.

Sites confirmó la publicación privada v5. Se añadieron **Volver** e **Inicio** en la cabecera del laboratorio. El primer ensayo en Chrome detectó pérdida del perfil local al volver al lobby. Se corrigió y se añadió una prueba de regresión. Las plantillas de consulta usan la navegación nueva solo en el laboratorio. No se modificaron D1, permisos, datos institucionales, dependencias, workflows, main ni la cartelera pública. [Pruebas y reversión](TESTS.md).

## 2026-12-22 · Etapa 18 · Capacidad y concurrencia

- Sin publicación. Cinco escalas locales, historial de dos sedes a 180 días, tráfico estimado, edición simultánea y restauración selectiva de programación. Se añade un ensayo reproducible con cinco pruebas de caracterización y dos juegos de resultados.
- [Decisión](SCALABILITY.md). La revisión compartida y el máximo de 400 000 bytes requieren atención antes de ensayar con operadores reales. El piloto sigue pendiente. Sin cambios de código desplegable, dependencias, permisos o datos.

## 22 de diciembre de 2026 · 18.1 · Aislamiento en la candidata

Se separaron las sedes y los informes, se acotaron los conflictos de edición y se añadió el control de operadores por configuración del servidor. Las consultas de pantallas sin cambios comprueban versiones antes de cargar la programación. Se ensayaron la importación anterior, la restauración selectiva y la concurrencia. La copia anterior se conserva. [Alcance y pruebas](ISOLATION.md). No se publicó ni se modificó ningún acceso alojado.

## 23 de diciembre de 2026 · Laboratorio privado v6

Publicación autorizada de 18.1 con acceso limitado a la cuenta titular. Se verificaron el funcionamiento del panel y el lobby, los informes de la muestra en la base alojada y el manejo de conflictos. Sin cambios en producción. La prueba entre cuentas sigue pendiente. [Registro de pruebas](TESTS.md).

## 24 de diciembre de 2026 · Permisos de ensayo

Se registraron las invitaciones privadas autorizadas y se añadieron dos pruebas de revocación en memoria. Sin cambios en el programa publicado ni en la audiencia de producción.

## 24 de diciembre de 2026 · Identificación de usuarios de sede

Se registró ID-01 para el alta de responsables y operadores. Basta con el número de trabajador, la matrícula o la CURP. El cambio es documental. Las cuentas y los despliegues se mantienen sin cambios. No se recopilaron identificadores.

## 24 de diciembre de 2026 · 18.2 · Solo laboratorio v7

- Aplicaciones informativas independientes de cada sede y de la red. Enlaces, QR descargables, color, redes sociales, icono, instalación y aviso sin conexión.
- Identificación ficticia en altas de responsables u operadores, sin guardar el valor. Solo se comprueba el formato. Se mantienen los accesos existentes.
- Publicación privada autorizada. [Alcance, límites y reversión](APPS_18_2.md). Sin fusión ni publicación general.

## 28 de diciembre de 2026 · 18.3 · Candidata en rama

- Coordinación personaliza y previsualiza la identidad de la sede. El nombre corto aparece en el manifiesto de instalación. La red reutiliza la presentación, el color y el logotipo o icono propio.
- Portadas opcionales de 1440 × 480 px por sede con recorte proporcional. Datos de llegada y accesibilidad en «Prepara tu visita».
- Sin cambios en cuentas, roles, URL de instalación, controles del lobby ni cartelera pública. [Operación y reversión](IDENTITY_18_3.md).

- Publicada en el laboratorio privado v8 sobre 682e2fd. [Verificación y límites](TESTS.md). Producción v29 sin cambios.
