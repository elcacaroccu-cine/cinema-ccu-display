# Requisitos conservados y evolución multisede

Fuente: instrucciones aprobadas del titular en el historial de Cinema CCU y revisión del repositorio al 2026-12-11. Ninguna omisión autoriza eliminar una función existente. Agregar IDs nuevos; no borrar requisitos para hacer pasar una entrega. Cambios de alcance deben quedar aprobados y registrados en CHANGELOG.md.

## Referencias y significado de estados

- **S**: fuente Sites examinada, commit `66096606b8cbcdd107422efe7b4d981834a11cad`.
- **G**: GitHub main examinado, commit `bd40330566f3cd1aa742194c357d9d75d435eb88`.
- **Presente**: se identificó implementación; no certifica todos los dispositivos ni servicios reales. Pruebas ejecutadas: [TESTS.md](TESTS.md).
- **Pendiente**: solicitud conservada sin implementación completa comprobada.

GitHub y Sites no son equivalentes. Los archivos indicados pueden existir solo en S; antes de modificar, localizar la versión correspondiente. La etapa 01 verifica por muestreo las versiones ya publicadas, sin publicar ni modificar el catálogo operativo. Véase [AUDIT.md](AUDIT.md) para diferencias por archivo, limitaciones y trazabilidad de pruebas. Ningún estado «Presente» se eleva a certificación física por esta auditoría.

## Operación e identidad existentes

| ID | Requisito y aceptación que debe preservarse | Estado / referencia |
| --- | --- | --- |
| HIS-01 | Una imagen por película, fecha y sala con todos los horarios; salas distintas separadas, etiqueta «Sala» visible | Presente S/G; `dist/scripts/screenings.js`, tests/screenings.test.mjs |
| HIS-02 | Capturar de 1 a 5 funciones individuales con fecha/hora/sala, editar sin perder datos; entrada libre o precio | Presente S/G; movie-form.js, screenings.js |
| HIS-03 | Cine estreno por periodo inclusivo, 1–5 horas, días de semana y excepciones; periodo independiente por sala; no capturar cada fecha | Presente S, no G; premiere-form.js, tests/premieres.test.mjs; límite actual 366 días |
| HIS-04 | Buscar película/TMDB y conservar título, año, clasificación, sinopsis, premios, póster, tráiler y referencias; permitir corrección manual | Presente S/G; panel.js, store.js; integración real TMDB pendiente de esta revisión |
| HIS-05 | Subir, sustituir y quitar póster local cuando falte en línea; optimizar sin deformar, conservar en respaldo y al editar | Presente S/G; poster.js, movie-form.js; JPEG/PNG/WebP hasta 10 MB de entrada |
| HIS-06 | Lobby con hoy/mañana/tercer día, rotación, controles, dulcería/precios y avances con alternativa ante error | Presente S/G; main.js; reproducción externa no garantizada |
| HIS-07 | Fondo claro, lectura a distancia, horarios y hora visibles, sin crecimiento de página por sinopsis larga | Presente S/G; display.css, screen-fit.js, text-scroll.js; TV física pendiente |
| HIS-08 | Franja de cabecera entre «En pantalla» y «Agenda», tamaño fijo, imagen completa sin estirar; carga, reemplazo y botón quitar con publicación compartida | Presente S/G; presentation.js; medida actual de diseño TV 800 × 86 px, imagen recomendada 1600 × 172 px; sustituye recomendación histórica 1600 × 144. El escalado cambia los píxeles físicos |
| HIS-09 | QR inferior derecho editable, imagen propia, enlace y texto libre editable; destino original Facebook Salas de Cine de Arte | Presente S/G; presentation.js; cambiar enlace no reescribe el destino codificado en la imagen QR |
| HIS-10 | Evento especial imagen/video en loop hasta detener desde administración; URL YouTube en loop; volver al catálogo sin perderlo | Presente S/G; special-event.js, event-youtube.js, API/R2; permisos/autoplay/codecs dependen del navegador |
| HIS-11 | Publicar desde computadoras autorizadas y reflejar cambios en lobby y PWA; detectar conflicto de revisión, no confirmar falsamente un guardado | Presente S/G; shared-store.js, published.js, catalog.js; consulta periódica 30 s y reanudación de app |
| HIS-12 | Administración independiente del lobby, no requerir reiniciar para entrar; conservar enlace antiguo | Presente S, no G; `/admin/`, entry.js; `/?admin=1` redirige |
| HIS-13 | Alta/edición/desactivación de usuarios y roles; validar en servidor; nunca permitir escritura anónima | Presente S/G; worker/api.js, security.js; no confundir PIN local legado con identidad del servicio compartido |
| HIS-14 | Respaldos JSON, historial, restauración autorizada, protección de datos frente a conflictos | Presente S/G; drizzle, tests/security.test.mjs; usuarios y bytes de R2 no se restauran con JSON |
| HIS-15 | PWA informativa instalable sin Administración/Pantalla completa, búsqueda, películas, horarios, salas, eventos y dulcería | Presente S/G; dist/app; instalación física iOS/Android pendiente |
| HIS-16 | Arranque Safari/Chrome iPhone resistente a almacenamiento bloqueado; offline público con fecha/aviso y recuperación de red | Código presente S/G; startup.js, catalog.js, sw.js; corrección física iPhone no certificada |
| HIS-17 | Identidad oficial Cinema CCU e iconos correctos; estética editorial inspirada en MUBI; imágenes sin deformar | Diseño e iconos recientes presentes S, no G; dist/app; icono instalado puede requerir renovación del acceso |
| HIS-18 | Enlaces externos fiables a TMDB/IMDb para ampliar información, atribución y sin token privado en PWA | Referencias editoriales presentes S; references.js; no inventar información faltante |
| HIS-19 | Compatibilidad con funciones individuales, datos antiguos y respaldos existentes | Presente S/G con diferencias de versión; no convertir ni eliminar fichas existentes automáticamente |

## Solicitudes pendientes o parcialmente cubiertas

| ID | Solicitud conservada | Criterio pendiente |
| --- | --- | --- |
| PEN-01 | Evitar suspensión durante operación de lobby | No se identificó uso de Wake Lock en scripts inspeccionados; evaluar soporte y ajustes de TV. No prometer controlar la suspensión del sistema desde la web |
| PEN-02 | Ubicación en CCU, comercios, hospitales, gasolineras, restaurantes, hoteles, comida rápida y transporte por Cúmulo de Virgo/Atlixcáyotl | Diseño, fuentes verificables, rutas actuales, accesibilidad y privacidad; sin directorio local implementado. Geolocalización hoy está deshabilitada por Permissions-Policy |
| PEN-03 | Distribución móvil | PWA es el alcance aprobado de implementación; aplicaciones nativas/tiendas no entregadas ni autorizadas automáticamente por este documento |
| PEN-04 | Imagen arbitraria que llene una franja conservando todo su contenido y proporción | Se conserva completa con márgenes si la proporción difiere; llenar sin márgenes exige recorte o rediseño. No afirmar que cualquier imagen cumple los tres objetivos a la vez |
| PEN-05 | Versión/idioma/subtítulos distintos por sala | Separación por sala existe; revisar necesidad de un campo explícito de versión/idioma sin perder descripciones actuales |
| PEN-06 | Unificación GitHub/Sites y operación móvil/TV certificada | Conciliación y pruebas físicas de etapa separada; preservar correcciones recientes |

## Objetivo multisede aprobado; criterios propuestos por validar

El objetivo es una plataforma para Expansión Cinematográfica BUAP y cineclubes asociados. Estos criterios guían el diseño; no afirman implementación ni aprobación de una arquitectura concreta.

| ID | Criterio de diseño propuesto |
| --- | --- |
| MUL-01 | Identificar sede y salas; catálogo cinematográfico reutilizable con programación y periodos independientes por sede |
| MUL-02 | Definir acceso central y local; autorización del servidor y aislamiento de lecturas privadas, escrituras, medios, respaldos y auditoría entre sedes |
| MUL-03 | Lobby, administración y consulta pública por sede; identidad institucional configurable sin duplicar aplicaciones |
| MUL-04 | Migrar Cinema CCU sin pérdida de funciones, IDs, medios, horarios, usuarios autorizados o historial; reversión probada |
| MUL-05 | Medir coste por sede, volumen, tráfico, almacenamiento, conflictos y tiempo de actualización antes de escalar |
| MUL-06 | Accesibilidad y compatibilidad con iOS/Android/escritorio/TV; confirmar zona horaria y operación de cada sede |

No implementar MUL-01 a MUL-06 durante la etapa documental. Toda etapa deberá citar los IDs afectados y su evidencia de aceptación.

## Trazabilidad de auditoría 01

| Requisitos conservados | Hallazgos de AUDIT.md | Validación o pendiente |
| --- | --- | --- |
| HIS-01–05, HIS-12, HIS-17–19 | A01, A10, A11 | Diferencias G/S y suites separadas; conciliación sin pérdida pendiente |
| HIS-06–11, HIS-15–16; PEN-01, PEN-04 | A04, A09, A12, A13 | Lectura pública y caché inspeccionadas; TV/iPhone y Core Web Vitals no certificados |
| HIS-13–14 | A02, A03, A05, A06, A08 | Autorización local y 403 anónimo verificados; altas/respaldos reales no alterados |
| PEN-02–03, PEN-05–06 | A01, A07, A12 | Solicitudes pendientes conservadas, sin contratación o ampliación automática |
| MUL-01–06 | A07 y sección 7 | Obstáculos identificados; modelo/migración/aislamiento aún no implementados |

No se añaden servicios ni se eliminan requisitos históricos como resultado de la etapa 01. Los criterios propuestos de mejora requieren aprobación en su etapa correspondiente.

## Trazabilidad de etapa 02

| Requisitos conservados | Entrega | Límite / aceptación pendiente |
| --- | --- | --- |
| HIS-10–16, HIS-19; MUL-04 | Copias separadas de G/S, manifiestos, verificación, restauración local; 10 casos nuevos | No cambia funciones de lobby, administrador o PWA; copia productiva parcial |
| HIS-13–14; MUL-02 | Datos privados fuera de Git; preview sin identidad ni escrituras; rechazo de corrupción y rutas inseguras | No se prueba OAuth real ni aislamiento multisede; exportación completa D1/R2 pendiente |
| PEN-06; MUL-04–06 | Fuentes conservadas sin conciliación; pruebas G/S en Node 22/24 | Staging autenticado, TV/iOS/Android y migración multisede siguen pendientes |

Criterios de cierre 02: preservar código y esquema; exportar D1 y R2 íntegros con evidencia de consistencia; verificar recuperación local/aislada de todas las filas y medios; disponer de entorno de pruebas que no escriba en producción; documentar custodia, frecuencia y reversión. [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md) identifica lo cumplido y las brechas. Ningún requisito histórico se elimina ni se declara resuelto por el simulacro ficticio.

## Requisitos nuevos autorizados — etapas 03, 05 y 06

| ID | Requisito conservado y aceptación prevista | Etapa / estado |
| --- | --- | --- |
| UX-01 | Botón «Renta de salas de cine» en PWA; Asesor de Espacios, extensiones **2617, 2645 y 2514**. No inventar teléfono base | 06 · implementado y probado en candidata aislada |
| UX-02 | Icono oficial Facebook junto a «Sigue conversando en Facebook» y acceso adicional visible; reutilizar URL existente | 06 · implementado y probado en candidata aislada |
| UX-03 | Contenedores independientes para cartelera, dulcería y tráiler; mantener estética, identidad, proporciones, distribución, legibilidad y uso de pantalla; sin bordes excesivos ni desbordamientos | 03 · implementado en candidata aislada, pendiente de revisión |
| ADM-01 | Cargar imágenes locales de dulcería JPEG, PNG, WebP y otros rasterizados compatibles; conservar URL, validar tipo/firma y convertir de forma segura los formatos admitidos | 05 · implementado en candidata aislada |
| ADM-02 | Fondos prediseñados: Navidad, Año Nuevo, Reyes, Amor y Amistad, Día de las Madres, Fiestas Patrias y Día de Muertos | 05 · implementado en candidata aislada |
| ADM-03 | Carga, vista previa, sustitución y eliminación de fondos personalizados | 05 · implementado en candidata aislada |
| ADM-04 | Mostrar dimensiones recomendadas, proporción, formatos, peso máximo y modo de ajuste de cada imagen en administración | 05 · guías ampliadas en candidata aislada |
| ADM-05 | Gestor dinámico de redes sociales sin editar código | 05 · implementado en candidata aislada |
| ADM-06 | Gestor de patrocinadores con nombre, logo, enlace, ubicación, orden y visibilidad | 05 · implementado en candidata aislada |
| ADM-07 | Vigencia programada de fondos/patrocinadores y retorno automático al estado predeterminado | 05 · implementado en candidata aislada |

Preparación multisede: estas configuraciones deberán tener propietario/alcance por sede, permisos de servidor, IDs estables, orden determinista y zona horaria explícita. La futura vigencia debe resolver inicio/fin, conflictos y predeterminado por sede; no inferir autorización global desde la UI. Medios separados de metadatos, sin añadir Base64 al catálogo. Esto es un contrato de planificación, **no una migración ni aislamiento multisede implementados**. HIS-01–19 permanecen íntegros.

## Evidencia de candidata 03

HIS-01–19 conservados en la candidata conciliada, sin cambiar los estados históricos de S/G de las tablas anteriores. La matriz de cobertura y sus límites está en [RECONCILIATION.md](RECONCILIATION.md); 84 pruebas pasan en cada runtime Node 22/24. UX-03 queda entregado para revisión, sin despliegue; UX-01/02 y ADM-01–07 continúan en las etapas asignadas. No se certifican dispositivos físicos, proveedores reales ni aislamiento multisede. La protección efectiva de ramas y el staging autenticado son también criterios obligatorios de cierre 02.

## Etapa 04 · Criterios de rendimiento

- HIS-01–19 y UX-03 permanecen vigentes. El lobby y la PWA deben conservar el último catálogo válido, evitar recibir su cuerpo si la revisión coincide y reflejar cambios en la siguiente consulta correcta, incluida la recuperación de conexión. Mantener la cadencia nominal visible de 30 s, la fecha de Puebla y las rutas públicas anteriores.
- Mantener filtrado anónimo, aislamiento de administración, compatibilidad de medios y copia sin conexión. Comparar descargas, solicitudes, almacenamiento y tiempos en aislamiento según [el plan](PERFORMANCE.md). Sin migraciones ni despliegues.

## Etapa 05 · Criterios de aceptación

Comprobar ADM-01–07 según [el plan de administración](ADMINISTRATION.md), incluyendo autorización, aislamiento de imágenes nuevas, datos heredados, recuperación, vigencia y navegación sin descargas repetidas. UX-01/02 continúan reservados para 06.

### Trazabilidad de la candidata 05

- ADM-01 y ADM-04 se verificaron en Dulcería, formularios de imagen y API. ADM-02 y ADM-03 se probaron en el selector y el lobby. ADM-05 y ADM-06 se comprobaron en vistas públicas y administración. ADM-07 se probó con fechas inclusivas, expiración, orden y revalidación por día de Puebla.
- [Alcance, restricciones y medidas](ADMINISTRATION.md) · [Resultados y pendientes](TESTS.md). Sin activación en producción. El modelo opcional sigue limitado al catálogo de Cinema CCU.

## Etapa 06 · Criterios de revisión

Verificar UX-01 y UX-02, apertura y navegación en pantallas estrechas, permisos públicos, manifiesto, instalación, renovación, retorno a primer plano, fallas de red y almacenamiento. Preservar HIS-15–19. Separar las pruebas de navegador de la validación física pendiente en PEN-06 y MUL-06. [Plan](PWA_AUDIT.md).

### Resultado en la candidata de 06

- **UX-01.** En «Cinema CCU», «Renta de salas de cine» despliega información del Asesor de Espacios y las extensiones 2617, 2645 y 2514. Se conserva el texto si falta JavaScript. Sin marcación automática ni teléfono base supuesto.
- **UX-02.** El icono de Facebook aparece en la cabecera y junto a «Sigue conversando en Facebook». Los dos enlaces conservan la dirección aprobada. Se respetan el QR editable, los enlaces configurables de ADM-05 y el identificador de instalación.
- **HIS-01–19, PEN-03/06, MUL-06.** Regresión local, controles públicos y renovación comprobados según [evidencia](PWA_AUDIT.md). Pendientes dispositivos reales, lector de pantalla y validación operativa. Mantener la URL y las extensiones como datos propios del CCU al diseñar la configuración por sede. Sin tiendas ni migraciones.

## Etapa 07 · Criterios de protección de datos

- HIS-13/14. Validar identidad, origen, rol y actividad en servidor. Separar altas, ediciones y retiros, conservar la cuenta propietaria, evitar cambios silenciosos y mantener la bitácora atómica.
- HIS-10/11/15/16, ADM-01–07. Conservar la lectura pública limitada y la actualización compartida. Verificar permisos de medios, tipos, límites y caché. Evitar respuestas privadas en otros orígenes.
- HIS-01–19. Preservar periodos, horarios, formularios, archivos y respaldos anteriores. Sin migraciones. [Riesgos y reversión](SECURITY.md).

### Evidencia de 07 en la rama de revisión

Sin publicación. La matriz de roles y las restricciones de lectura y escritura están en [SECURITY.md](SECURITY.md). Se ejecutaron 123 pruebas por runtime y el flujo de accesos con ventanas simultáneas en dos motores. La autenticación del proveedor, R2 y D1 reales y el aislamiento entre sedes siguen pendientes. Las funciones de la etapa 06 se conservan en esta rama.

## Etapa 08 · Criterios del diseño en revisión

MUL-01–06 guían el contrato de arquitectura y la comprobación con datos ficticios. La propuesta preserva HIS-01–19 y las decisiones de UX-01–03 y ADM-01–07. Ningún requisito se considera operativo por aparecer en el diseño. [Alcance y reversión](MULTISITE_ARCHITECTURE.md).

| Criterio | Evidencia limitada a 08 | Pendiente de implementación o validación |
| --- | --- | --- |
| MUL-01 | Una ficha editorial fijada, tres programas, dos sedes y diez funciones. Dos salas con el mismo nombre en sedes distintas | Identidad editorial central, versiones de exhibición y salas persistentes |
| MUL-02 | Roles, cambios de revisión, bitácora y medios en contextos separados. Recuperación en destino vacío | Consultas y restricciones dentro de una misma base, gestor de permisos y restauración vinculada al destino |
| MUL-03 | Vistas actuales agrupadas con funciones existentes, nombre local en QR de ensayo y caché por ruta | Selector, configuración por cineclub y rutas reales. Mantener identidad del CCU |
| MUL-04 | Reensamblaje de muestra antigua sin pérdida y recuperación local de un archivo y cuatro tablas sintéticas | Exportación y recuperación integral de operación, migración y retroceso con escrituras posteriores |
| MUL-05 | Medición en un contexto, 31 consultas estables y proyección para 1, 10 y 25 sedes | Coste efectivo, memoria y tiempo entre guardado y pantalla en carga real |
| MUL-06 | Dos fechas locales para el mismo instante. Criterios de foco, identificación y compatibilidad | Validación física, lector de pantalla, configuración local y cambio de sede en red intermitente |

Un programa compartirá la referencia de la obra y conservará precio, sala, horarios y vigencia locales. El contrato de futuras funciones para CINEMA NEXUS requiere IDs estables, cambios versionados, cancelaciones y recuperación por cursor. No hay integración ni venta habilitada.

## Etapa 09 · Criterios de la base central en aislamiento

MUL-01–06. Comprobar en una misma base el catálogo compartido, la programación local, claves de sede, roles de prueba, archivos externos, historial, revisiones, restauración selectiva y cambio de día. Conservar la operación histórica y hacer explícitas las limitaciones de integración. [Plan, dependencias y reversión](CENTRAL_DATABASE.md).

| ID | Evidencia de 09 en SQLite local | Pendiente |
| --- | --- | --- |
| MUL-01 | Una obra, dos ediciones, aceptación editorial por programa, claves compuestas, salas y horarios independientes | Gestión editorial completa y política de identidad externa |
| MUL-02 | Permiso local antes de cada edición, bitácora, claves de reintento, archivos separados y restauración selectiva | Autenticación real, permisos centrales y validación de API |
| MUL-03 | Proyección diaria contrastada con agrupadores existentes de lobby y PWA | Activar cada vista por sede e integrar administración e identidad |
| MUL-04 | Base vacía protegida, IDs estables y reversión local. Copia por sede con manifiesto registrado | Migración, respaldo independiente y recuperación de operación |
| MUL-05 | 143 360 bytes en la muestra sin imágenes. Consulta diaria indexada y conflicto de revisión comprobado | Capacidad, contención y costes en infraestructura representativa |
| MUL-06 | Hora de México y Hermosillo, detección de huecos y repeticiones en cambios de hora | Confirmar configuración de cada sede y validar dispositivos reales |

Ver [pruebas de la etapa](TESTS.md). El modelo cubre la programación ficticia. La interfaz y el servicio anterior se mantienen sin migraciones.

## Reanudación 02 · 2026-12-16

HIS-10–16, HIS-19 y MUL-04. Protección efectiva comprobada para main y las dos ramas históricas. Copia separada y recuperada de GitHub y Sites 24. Metadatos recuperables y autenticación local con datos de ensayo. Faltan exportación completa, restauración y autenticación independientes en el proveedor. [Controles](BACKUP_AND_RECOVERY.md).

## Etapa 10 · Administración por sede · 2026-12-16

| Requisito | Verificación aislada | Pendiente |
| --- | --- | --- |
| HIS-13 y MUL-02 | Alta, cambio de rol, suspensión, reactivación y baja por identidad estable. Coordinación separada de la administración local. Último administrador protegido | Directorio institucional, política de coordinación e identidad real |
| HIS-14 y MUL-04 | Revisión independiente, reintentos, historial local y revocación conservada al restaurar películas | Migración y recuperación integral con cuentas de prueba del proveedor |
| MUL-01 y MUL-03 | Dos sedes, mismo operador, permisos distintos y formularios privados sin cambios públicos | Vincular vistas reales y probar en dispositivos |

[Procedimiento y límites de la etapa 10](USER_ACCESS.md). Continúan vigentes HIS-01–19 y la agenda 00–20.

## Etapa 02 · 16 de diciembre de 2026 · Recuperación

HIS-10–16, HIS-19 y MUL-04. Recuperación lógica de las cuatro tablas y siete objetos. Se verificó la identidad del propietario en un sitio privado independiente. Exigir custodia confirmada y nueva validación antes de publicar. [Pruebas, límites y reversión](RECOVERY_RUN.md).

## Etapa 11 · 16 de diciembre de 2026

MUL-01–06, HIS-13 y HIS-14. Alta transaccional de cineclub, varias sedes por cineclub, dirección, alias y zona estable por sede. Administración inicial y permisos locales comprobados por identidad. Salas independientes con aforo y disponibilidad. Revisión de formularios separada de roles y de programación. Sin acceso entre sedes por compartir cineclub. Persistencia, migración y directorio institucional pendientes. [Alcance](VENUES.md).

## Estado al 17 de diciembre de 2026 · 11.1

La excepción autorizada cubre una publicación de 03–07 en Sites. Los requisitos anteriores y HIS-01–19 se conservan. UX-03 se observó en el lobby. UX-01 y UX-02 se comprobaron en la PWA tras actualizarla. ADM-01–07 se incluyen en la entrega, con inspección de controles en producción y pruebas de escritura limitadas al ensayo privado. El detalle de cobertura y sus límites figura en [TESTS](TESTS.md) y [11.1](RELEASE_11_1.md). Las pruebas físicas siguen pendientes. Las funciones multisede 08–11 se mantienen aisladas.

Seguimiento de 11.1. Distinguir entre comprobación de integridad en origen, descarga con acuse del titular y relectura independiente en disco. Para 164 se observaron las dos primeras. [Evidencia](RELEASE_11_1.md).

## Etapa 11.2 · 17 de diciembre de 2026

- HIS-10–14 y HIS-19. Conservar el lector anterior y controlar antigüedad, integridad de medios, historial y restauración por versión. Un día sin entrada comprobable debe generar fallo y conservar el corte anterior.
- MUL-01–04. Respaldar toda la red de prueba, verificar claves, funciones locales y roles después de recuperar. Rechazar sedes sin administrador, cruce de acceso entre sedes y contenido corrupto. La recuperación no activa cuentas en el directorio real.
- MUL-05–06. Medir tiempo y memoria, programar por fecha de Puebla y comprobar el límite de medianoche. Conservación de los datos de cada zona. Dispositivos físicos pendientes.
- El [procedimiento 11.2](CONSOLIDATION.md) delimita los pendientes de activación externa, permisos de operador y validación previa a cualquier publicación.

## Etapa 12 · Carteleras por sede · 17 de diciembre de 2026

Aceptación parcial en el [generador de ensayo](VENUE_PAGES.md). La aplicación desplegada conserva sus requisitos históricos.

| Requisitos | Evidencia | Pendiente |
|---|---|---|
| MUL-01–03, HIS-01–03, HIS-05–07 | Dos páginas de lectura por alias desde el registro de sede, incluso sin funciones. Se comparten películas y se distinguen salas, ediciones, tarifas, periodos, exclusiones y carteles. Administración separada. | Acceso público, permisos de publicación e identidad institucional configurable en el despliegue multisede |
| HIS-11–13, HIS-17, HIS-19, MUL-02 | Dos sesiones de prueba verifican cambios y revocación. Se excluyen directorios de usuarios y rutas de medios privados. Se conserva el símbolo de Cinema CCU. | Usuarios reales, staging autenticado y verificación en dispositivos |
| MUL-05–06 | Pesos y tiempos de lectura locales, zona por sede, navegación por teclado y rotación pausada con movimiento reducido | Carga simultánea, costes del proveedor y pilotos físicos |

Sin migración MUL-04, distribución, admisión de contenido público ni activación de otra PWA. La entrega no sustituye la dulcería, los eventos, los tráilers ni los demás módulos de Cinema CCU.

## 13 · Distribución de películas y ciclos · 18 de diciembre de 2026

Alcance de [ensayo editorial](DISTRIBUTION.md) derivado de las etapas 08–12. Los límites de tamaño son decisiones de implementación para esta prueba.

| Referencia | Comportamiento en aislamiento | Pendiente |
|---|---|---|
| MUL-01–03, HIS-01–03 | Ficha central de título y año con revisiones. Una película o un ciclo ordenado para destinos explícitos. Se conservan los envíos previos y la programación de las sedes | Condiciones de exhibición, versiones de copia, autorizaciones y entrega de materiales |
| MUL-02, HIS-11–13 | Coordinación propone y retira por destino. Administración o Programación responden localmente. Permisos vigentes, revisión, registro y reintentos. El lobby y la PWA quedan independientes | Usuarios y carga en entorno autenticado. La bandeja se actualiza por solicitud |
| HIS-14, MUL-05–06 | Copia de red anterior o ampliada, restauración aislada y rechazo de esquema incompleto. Pruebas y mediciones locales | Piloto físico, continuidad del proveedor, escala y paginación |

## 14 · Autorizaciones de exhibición · 18 de diciembre de 2026

Criterios de la [prueba de derechos](RIGHTS.md). Se conservan los requisitos anteriores. Las condiciones elegidas son criterios de ensayo pendientes de cotejar con convenios reales.

| Referencias | Verificado en aislamiento | Pendiente |
|---|---|---|
| MUL-01–03, HIS-01–03 | Propuesta aceptada, permiso por título y revisión, versión, sede y sala. Fechas inclusivas, hasta cinco horarios por día, cupo limitado o ilimitado y modalidad de entrada | Acuerdos que compartan límites entre obras o sedes, excepciones contractuales, revisión documental |
| HIS-05–07, HIS-11–13, MUL-02 | Revalidación de pantalla, sala, cartel, cupo, siguiente fecha, retiro y revocación. Separación entre coordinación y programación. Ocultación al detectar desconexión en la pantalla de ensayo | Identidad institucional, aplicaciones desplegadas y pruebas físicas |
| HIS-14, MUL-05–06 | Bitácora, reversión de una reserva incompleta y restauración integral de permisos, consumos y revocaciones | Carga concurrente, escala, reconciliación con convenios y cortes externos antes de iniciar un piloto |

## 15 · Aplicación multisede · 18 de diciembre de 2026

Criterios de [consulta en red](NETWORK_APP.md) para el ensayo. Siguen vigentes HIS-01–19.

| Requisitos | Probado en aislamiento | Pendiente |
|---|---|---|
| MUL-01 y MUL-03, HIS-01–03 | Comparar y elegir sede, buscar título sin acentos, filtrar entrada libre, ver horarios por sala, versión y precio. Fechas relativas en cada zona y fecha concreta en el servidor | Identidad por institución, aprobación del directorio real y catálogo de imágenes públicas |
| MUL-02, HIS-11–13 y HIS-17–19 | Solo lectura. Lista explícita en servidor, revocación, datos mínimos, iconos oficiales y manifiesto limitado a la ruta de ensayo. El visitante carece de acceso a carteleras privadas | Dominio, acceso público, integración con la PWA y decisión de instalación |
| MUL-05–06 | Cambio de día, teclado, controles de 44 px, respuesta tardía, desconexión y retorno en dos motores. Mediciones locales reproducibles | Dispositivos físicos, lectores de pantalla, concurrencia y costes en el proveedor |

Sin migración MUL-04. La aplicación informativa de ensayo nunca sustituye el lobby o el administrador.

## 16 · Cultura cinematográfica y formación de públicos · 18 de diciembre de 2026

Criterios aplicados en el [ensayo editorial](CULTURE.md). Los permisos y límites de esta prueba quedan sujetos a validación institucional. Continúan vigentes HIS-01–19 y MUL-01–06.

| Referencia | Verificado en aislamiento | Pendiente |
|---|---|---|
| MUL-01–03, HIS-04, HIS-11–13 | Siete formatos, firma, créditos, fuentes, etiquetas y asociación opcional a una ficha concreta, un ciclo y una sede. Coordinación edita y retira. Los borradores se mantienen privados. El lector solo recibe los destinos habilitados y vigentes. | Designación de responsables editoriales reales y validación de derechos de los textos |
| HIS-14, HIS-19, MUL-02 y MUL-04 | Control de revisión, repetición segura de peticiones, bitácora y recuperación de copias anteriores y ampliadas. Un fallo de registro revierte la edición. | Migración y recuperación con infraestructura autorizada |
| HIS-15–18, MUL-03, MUL-05–06 | Consulta informativa con búsqueda, filtros, navegación a cartelera y hora local por sede para vigencias. Mediciones locales, teclado, anchos móviles y reconexión. | Validación física, accesibilidad con lector de pantalla, paginación y evaluación con lectores reales |

Las lecturas complementan la cartelera. Las autorizaciones de exhibición, las referencias externas existentes y los datos de programación conservan sus mecanismos originales. La muestra descargable funciona con datos ficticios. Se excluyen perfiles de público, seguimiento de personas y transmisión de películas.

## 16.1 · Cartelera de ensayo

LAB-01. Entorno privado propio con sesión de Sites, operador de prueba y perfiles simulados de coordinación y sede. Datos ficticios persistentes, aislados por identidad y con control de revisiones.
LAB-02. Probar programación por sala y periodo, consulta por sede, lobby, red y cultura. Mantener los componentes compartidos de exhibición, sin conectar el catálogo ni modificar permisos reales.

**Comprobación del 20 de diciembre de 2026.** LAB-01 y LAB-02 se entregan para ensayo privado. Cada identidad dispone de un conjunto de datos independiente. La selección de perfil sirve para simular operaciones del mismo titular. Compartir el enlace no habilita la colaboración entre cuentas. Se comprobó el cambio automático entre vistas en el navegador local. Falta acreditar la sincronización en dos dispositivos físicos sobre la versión alojada. [Procedimiento](LABORATORY.md).

## 17 · Observatorio de públicos · 20 de diciembre de 2026

Alcance de ensayo derivado del punto 17 de la agenda. Se conserva la separación LAB-01/02 y la consulta de red de solo lectura.

- OBS-01. Capturar y corregir totales por función ya terminada, con aforo disponible, sin identificar asistentes. Distinguir cero, pendiente y cancelación. Conservar registros históricos ante cambios de programación.
- OBS-02. Consultar asistencias, ocupación ponderada, funciones realizadas, pendientes, canceladas y cobertura por periodo. Comparar sedes, obras, salas y ciclos. Separar funciones gratuitas de las de tarifa anunciada.
- OBS-03. Exportar detalle filtrado para hoja de cálculo, limitar alcance en servidor y ofrecer una muestra ficticia separada. Sin estadísticas en lobby ni en la PWA informativa.

**Estado OBS-01 a OBS-03.** Implementados para la v2 privada y probados en aislamiento. Cada reporte corresponde a sede, sala, día y hora. Una corrección sustituye los valores y aumenta la revisión. En una sede se comparan los ciclos y en la red se comparan las sedes. Las salas se consultan mediante filtro. La información se limita a visitas agregadas. Quedan fuera el seguimiento individual, el cálculo de ingresos y la operación con usuarios delegados. [Criterios de lectura](OBSERVATORY.md).

## 17.1 · Registro de sedes en el ensayo

LAB-03, MUL-01–03. Coordinación puede dar de alta una sede ficticia con cineclub, nombre, ubicación, identificador estable, una o dos salas y aforo por sala. Conservar Horizonte y Del Valle, sus enlaces y los reportes existentes. Cada alta comienza sin propuestas, permisos ni funciones propios y genera accesos privados para administración, cartelera y lobby. Integrar la sede en la red, los destinos culturales y el Observatorio. Mantener independiente la muestra de 17. No crear cuentas ni sedes institucionales.

**LAB-03 entregado en la versión privada 3.** El identificador se puede generar automáticamente. Un nombre nuevo no altera el enlace. Se comprobó programación independiente con una sala y edición de dos aforos. El laboratorio simula ambos perfiles con un solo titular. Siguen fuera del alcance las altas institucionales, el directorio real y la delegación entre cuentas.

## Control de cobertura de entradas · Revisión de 17.1

Para cada dato operativo visible identificar dónde se da de alta, quién puede corregirlo, cómo se retira sin pérdida de historial y a qué vistas llega. Si se calcula, documentar sus entradas. Separar los textos fijos de interfaz de la información institucional sujeta a cambios. La presencia de un formulario en un prototipo local no acredita su disponibilidad en Sites.

[Inventario de 17.1](INPUT_AUDIT.md). Los pendientes y las propuestas se distinguen de las funciones implementadas. Para preservar HIS-01–19 y MUL-01–06, comprobar que una sustitución no oculta la función nueva ni cambia la atribución de asistencias de la anterior. Registrar también la correspondencia entre el formato que se acepta al guardar y el que cada vista puede presentar.

## 17.2 · Catálogos del ensayo

- CAT-01. Registrar, elegir, editar, retirar y recuperar películas, ciclos, cineclubes, distribuidores, responsables de ensayo y tarifas. Identificador estable, validación en servidor, referencias históricas y detección de coincidencias.
- CAT-02. Asociar salas con nombre y aforo, administrar disponibilidad, contactos y responsables por sede. No conceder acceso a cuentas reales. Reutilizar los registros en Distribución, Derechos, Cartelera y Cultura.
- CAT-03. Proteger los informes de funciones sustituidas, conservar datos anteriores y distinguir ajustes de cartelera de correcciones de asistencia. Permitir días y excepciones individuales, con validación de horarios y cupos según la programación efectiva.
- CAT-04. Comprobar las vistas de lectura, su aislamiento y la trazabilidad de los datos editables, sin transferir información interna de derechos o responsables. Las funciones comerciales del CCU siguen independientes.

**Estado del 21 de diciembre de 2026.** CAT-01–04 implementados en la versión privada 4 con datos de ensayo. [Entradas, dependencias y límites](CATALOGS.md). Roles simulados bajo la cuenta titular. Los enlaces de TMDB y tráiler son consultas externas voluntarias. Los medios y la visibilidad de registros anteriores del producto público quedan fuera de esta publicación.

### NAV-01 · Navegación del laboratorio

**Verificación alojada del 22 de diciembre.** CAT-01–04 y NAV-01 mantienen su alcance de ensayo privado. Se confirmó acceso a los seis catálogos y se probaron Inicio y Volver en Chrome con sesión titular. Las operaciones de escritura y recuperación de registros se probaron únicamente en aislamiento. [Evidencia y límites](TESTS.md).

Ofrecer Inicio y Volver en cada pantalla interactiva. Inicio abre Cartelera en el contexto de sede y perfil de trabajo. Volver recupera la vista interna anterior, incluidas las lecturas y fechas de la red, o una ruta interna segura si se llegó directamente. No incluir controles de gestión en la aplicación pública. Mantener la navegación disponible con teclado y tras un error recuperable.

Se reutilizan el Worker, los estilos y el historial del navegador. Los riesgos son regresar a otra cuenta o sitio, perder filtros, duplicar guardados, mostrar información tras una suspensión o depender del almacenamiento del navegador. Sin servicios ni datos de negocio nuevos. Probar navegación interna y directa con datos ficticios. Para revertir, hacer un commit inverso en rama y, si se autorizó una publicación, solicitar autorización para restaurar la v4 compatible sin alterar D1.

**Estado NAV-01 · 22 de diciembre de 2026.** Incorporado en la versión privada 5. En la misma pestaña se recuerda la procedencia interna, la sede y el perfil del panel. El regreso a la red conserva las fechas y cambios de sección. Los enlaces directos tienen un destino de respaldo. Si el navegador bloquea el almacenamiento de sesión puede usarse la ruta de respaldo en lugar del recorrido exacto. La navegación no guarda borradores ni cambia permisos.

### Etapa 18 · Criterios de prueba

- ESC-01 / MUL-01, MUL-03, MUL-05. Medir con datos sintéticos el crecimiento del documento, el trabajo por consulta, los cuerpos completos y las respuestas sin cambios. Separar resultados locales de proyecciones y costos facturados.
- ESC-02 / HIS-14, MUL-02. Ensayar escrituras con una misma revisión, actualización visible de la sede correcta y respuesta ante el límite de capacidad. Detectar pérdida o mezcla de datos. Medir la contención entre sedes aun cuando el rechazo sea seguro.
- ESC-03 / MUL-04–06. Verificar programación y recuperación selectiva local con otras sedes activas. Documentar alcance, límites de transferencia de resultados y condiciones que impiden avanzar a un piloto.

**Resultados de 18.** [Capacidad y decisiones](SCALABILITY.md). ESC-01 medido en memoria con proyecciones de tráfico. ESC-02 reprodujo el rechazo seguro de la escritura que rebasa el límite y la contención entre sedes. La capacidad de un mes se satisfizo para una y dos sedes, falló para 10, 25 y 50 en el supuesto ensayado. ESC-03 verificado para programación local. Continúa pendiente recuperar informes, validar operadores independientes y medir en infraestructura autorizada. Estos criterios de salida permanecen abiertos.

## 18.1 · Correcciones de escala

- ESC-04. Particionar por titular y sede. Conservar los informes por función, migrar una sola vez, comprobar la identidad histórica y recuperar una sede sin sustituir sus vecinas.
- ESC-05. Admitir ediciones simultáneas independientes, bloquear revisiones obsoletas del mismo ámbito y validar los permisos por identidad en el servidor en lectura y escritura.
- ESC-06. Resolver las consultas sin cambios mediante una versión que respete la sede, la fecha y el contenido vigente. Preservar las mediciones originales de 18.

**Resultado 18.1.** ESC-04–06 comprobados en aislamiento. Los seis casos de volumen admitieron todos los informes. Las ediciones de sedes distintas se guardaron sin conflictos en las pruebas. La recuperación selectiva preservó las sedes vecinas. Sin validación en el proveedor ni altas de personas reales. [Alcance y reversión](ISOLATION.md).

**23 de diciembre de 2026.** ESC-04 y ESC-05 con verificación parcial en D1 privado v6. Se comprobaron la separación de informes, dos guardados desde una misma revisión y el rechazo de una edición obsoleta. Falta probar dos cuentas alojadas independientes y una recuperación alojada. ESC-06 mantiene la medición local. No se realizó una prueba de carga en el proveedor.

**24 de diciembre de 2026 · ESC-04 y ESC-05.** Comprobar en cada sentido que revocar un operador impide sus lecturas, exportaciones y escrituras y mantiene el acceso del titular y de la otra sede. Cubierto localmente. La comprobación con identidades alojadas continúa pendiente.

## ID-01 para responsables y operadores de sede

**18.2 · Captura de ensayo en el laboratorio v7. Verificación institucional pendiente.**

En el [alta de usuarios de sede](USER_ACCESS.md), la persona responsable u operadora debe identificarse con **uno** de los siguientes datos.

- Número de trabajador
- Matrícula
- CURP (Clave Única de Registro de Población)

El formulario ofrecerá un selector de tipo y un solo campo de texto para el valor. Cada opción será suficiente por sí sola. Conservar los ceros iniciales. Al cambiar de tipo, limpiar el valor anterior. Validar también en el servidor y rechazar altas sin identificación, con más de un identificador o con un tipo desconocido. Confirmar las reglas de formato institucionales antes de aplicarlas.

El dato corresponde a la persona. Mantener separado el identificador interno de la sede. Conservar la autenticación y la asignación de permisos por sede. Conocer el dato no permite entrar ni obtener permisos. Evitar la recaptura de la identificación cuando una misma persona gestione más de una sede, sin revelar el dato a otra sede.

La consulta y la instalación de las aplicaciones informativas, tanto locales como de la red, seguirán sin pedir estos datos. Restringir la consulta del identificador al personal autorizado para verificarlo. Excluirlo de la cartelera, el lobby, los QR, las URL, los informes de asistencia, las exportaciones públicas y los registros técnicos.

Antes de recopilar datos reales, definir la finalidad, los permisos de consulta, el plazo de conservación y el tratamiento de las cuentas existentes. Probar con datos ficticios. Este registro no modifica las cuentas actuales.

## Aplicaciones por sede y general · 18.2

Cada sede activa dispone de su enlace y QR, identidad de instalación, nombre, imagen, color, ubicación, redes y cartelera propia. La aplicación general reúne la programación accesible y enlaza cada sede. Mantener un único origen de programación, la vigencia de derechos y los permisos por sede. No incluir controles administrativos, números de identificación ni datos de sesión en los QR. [Ensayo privado v7](APPS_18_2.md). La apertura pública y las pruebas en dispositivos quedan pendientes.

## Personalización de la aplicación por sede · 18.3

Coordinación puede personalizar el nombre de instalación, la presentación, la fotografía panorámica y los datos de visita de cada sede. Conservar el sello universitario, la identidad de instalación, el enlace, el QR, el icono individual y la programación. Permitir vista previa, encuadre sin deformar, texto alternativo, sustitución y retirada de la portada. La red recoge la presentación y la identidad visual sin duplicar la agenda. Las sedes anteriores siguen funcionando sin llenar campos nuevos. [Criterios y límites](IDENTITY_18_3.md).
