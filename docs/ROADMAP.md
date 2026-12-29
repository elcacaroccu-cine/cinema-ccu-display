# Hoja de ruta — Cinema CCU

Fecha de corte: 2026-12-22, America/Mexico_City. Responsable de aprobación: titular del proyecto. Protocolo: [AGENTS.md](../AGENTS.md).

## Macroetapas y puertas de salida

Estas seis macroetapas agrupan la agenda original 00–20; no la sustituyen ni autorizan saltos. El número «1» de macroetapa y el «01» de agenda se distinguen explícitamente.

| Etapa | Alcance | Entrega verificable | Estado |
| --- | --- | --- | --- |
| 0 · Gobierno del repositorio | Protocolo, inventario histórico, dependencias, riesgos y pruebas de referencia | Documentos en rama independiente y revisión sin publicación | Etapa 00 entregada en PR #1, pendiente de integración autorizada |
| 1 · Conciliación y diagnóstico | Comparar GitHub, fuente Sites y despliegues; elegir fuente de verdad; revisar README y automatizaciones | Plan de conciliación sin pérdida de funciones, propuesta de protección de ramas y entorno de pruebas | Auditoría 01 conservada; conciliación candidata de etapa 03 en revisión, sin publicar |
| 2 · Diseño multisede | Sedes, salas, cineclubes, permisos centrales/locales, catálogo compartido y programación por sede | Modelo, contratos API, amenaza de acceso cruzado, migración, presupuesto y reversión propuestos | [Propuesta de 08](MULTISITE_ARCHITECTURE.md) con ensayos de referencia. Decisiones físicas pendientes |
| 3 · Implementación aislada | Incrementos pequeños del modelo y permisos; preservar sede Cinema CCU | Pruebas de aislamiento entre dos sedes, regresión y migración/reversión en datos de prueba | En revisión. [Laboratorio privado](LABORATORY.md) con dos sedes ficticias |
| 4 · Piloto | Cinema CCU y una sede asociada autorizada | Validación de operadores, TV, iPhone/Safari/Chrome, Android, accesibilidad y costes observados | Pendiente |
| 5 · Expansión gradual | Incorporación de sedes aprobadas | Manual operativo, respaldo independiente, monitoreo y aceptación por sede | Pendiente |

Finalizar una etapa no autoriza la siguiente. No se promete calendario ni coste sin medir alcance, volumen y servicios. Las funciones históricas pendientes siguen registradas en [REQUIREMENTS.md](REQUIREMENTS.md); no se pierden ni se incorporan automáticamente a una entrega.

## Agenda original 00–20 y correspondencia

Agenda recuperada del historial «Viabilidad de expansión cinematográfica» del 11 de diciembre de 2026. Se conservan secuencia, temas y objetivos; la columna de macroetapa es una correspondencia de planificación, no una renumeración. Las etapas transversales pueden apoyar varias macroetapas.

La fila 17 conserva el hito del Observatorio en la v2. La revisión 17.2 quedó verificada en el [laboratorio privado v5](LABORATORY.md).

| Etapa original | Tema / objetivo conservado | Macroetapa relacionada | Estado |
| --- | --- | --- | --- |
| 00 | Protocolo permanente de desarrollo | 0 Gobierno | Entregada: PR #1, `6c86790`; sin fusionar |
| 01 | Auditoría integral — conocer el estado real | 1 Diagnóstico | Entregada para revisión: [AUDIT.md](AUDIT.md); cierre sin implementación |
| 02 | Respaldo y entorno de desarrollo — proteger la operación | 1 Diagnóstico; soporte 3 Implementación | Cierre técnico y custodia confirmada de 153 · [Corte 164 verificado en origen y descarga con acuse del titular](RELEASE_11_1.md) |
| 03 | Corrección de errores pendientes — estabilizar página y app | 1 Diagnóstico / 3 Implementación | Conciliación y UX-03 en Sites 29 |
| 04 | Optimización de rendimiento — reducir carga y consumo | 1 Diagnóstico / 3 Implementación | [Rendimiento](PERFORMANCE.md) en Sites 29 |
| 05 | Optimización del administrador — reducir trabajo operativo | 1 Diagnóstico / 3 Implementación | [ADM-01–07](ADMINISTRATION.md) en Sites 29 |
| 06 | Auditoría PWA — estabilidad Android/iOS | 1 Diagnóstico / 4 Piloto | [UX-01 y UX-02](PWA_AUDIT.md) en Sites 29 · validación física pendiente |
| 07 | Seguridad informática — proteger datos | 1 Diagnóstico / 2 Diseño / 3 Implementación | [Seguridad](SECURITY.md) en Sites 29 |
| 08 | Arquitectura multisede — preparar expansión | 2 Diseño multisede | [Diseño y nueve ensayos aislados](MULTISITE_ARCHITECTURE.md) · sin publicación |
| 09 | Base de datos central — evitar duplicación | 2 Diseño / 3 Implementación | [Ensayo local](CENTRAL_DATABASE.md) · sin publicación |
| 10 | Administración de usuarios — permisos | 2 Diseño / 3 Implementación | [Panel y permisos en ensayo local](USER_ACCESS.md) · sin publicación |
| 11 | Gestor de sedes — crear cineclubes | 3 Implementación | [Gestor local de cineclubes, sedes y salas](VENUES.md) · En revisión, sin publicar |
| 12 | Generador de páginas — carteleras automáticas | 3 Implementación | [Carteleras por sede](VENUE_PAGES.md) · En revisión, sin publicar |
| 13 | Distribución cinematográfica — películas y ciclos | 2 Diseño / 3 Implementación | [Distribución editorial](DISTRIBUTION.md) · En revisión local, sin publicar |
| 14 | Control de derechos — autorizaciones | 2 Diseño / 3 Implementación | [Control de derechos](RIGHTS.md) · En revisión local, sin publicar |
| 15 | Aplicación multisede — red de consulta | 3 Implementación | [Aplicación de consulta](NETWORK_APP.md) · En revisión local, sin publicar |
| 16 | Cultura cinematográfica — contenidos | 3 Implementación | [Cultura cinematográfica](CULTURE.md) · En revisión local, sin publicar |
| 17 | Observatorio de públicos — impacto | 2 Diseño / 3 Implementación | [Laboratorio privado v2](OBSERVATORY.md) |
| 18 | Pruebas de escalabilidad — crecimiento | 3 Implementación / 4 Piloto | [Pruebas locales ejecutadas](SCALABILITY.md) · capacidad mensual insuficiente desde 10 sedes ensayadas |
| 19 | Prueba piloto — validación | 4 Piloto | Pendiente |
| 20 | Producción y documentación — liberación | 5 Expansión gradual | Pendiente; requiere autorización de publicación |

La etapa 01 incluye únicamente diagnóstico de rendimiento, seguridad, operación y PWA. No adelanta las implementaciones de 03–07 ni la arquitectura definitiva de 08. La auditoría original permanece intacta; etapa 03 prepara GitHub como fuente de verdad candidata, sin cambiar lo publicado. La etapa 02 fue autorizada el 12 de diciembre. Su puerta de salida permanece abierta por respaldo integral D1/R2, restauración verificada, protección efectiva y staging autenticado. Una instrucción posterior autoriza 03 exclusivamente en aislamiento; no autoriza publicar ni cerrar 02.

## Dependencias y riesgos identificados antes de cambios

Inspección de la fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad` y del árbol GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88`.

| Dependencia / situación | Riesgo | Tratamiento requerido |
| --- | --- | --- |
| GitHub y fuente Sites divergen | Una publicación desde GitHub puede perder funcionalidades recientes | Comparar archivos y despliegues; conciliar en etapa separada con regresión |
| GitHub `main` reporta `protected: false`; Pages publica en push a main y permite ejecución manual | Fusión documental puede disparar despliegue; protocolo no impide técnicamente un push | No fusionar ni ejecutar workflow; proponer protección y separación CI/despliegue en etapa 1 |
| README y PRUEBAS.md mezclan modo local, Supabase y servicio compartido | Un operador podría usar instrucciones obsoletas | Aplicar AGENTS.md; actualizar manuales con alcance explícito en etapa 1 |
| JavaScript ESM y Node para tests/build, sin paquetes npm declarados | Compatibilidad con versiones de Node y navegadores; SQLite de Node experimental | Registrar versión exacta; CI declara Node 22, ejecución actual usa Node 24; validar ambos antes de cambiar CI |
| Worker, D1 y R2; identidad proporcionada por Sites | Dependencia del proveedor, autenticación y almacenamiento; mover a estático no sustituye backend | Preservar contratos, autenticación y respaldos; probar en entorno aislado |
| Un catálogo JSON y revisión global; membresías sin sede | Conflictos globales, crecimiento y falta de aislamiento multisede | Diseñar partición/permisos y migración antes de añadir sedes; no inventar un tenant solo en cliente |
| Historial de 100 revisiones y 1000 operaciones en la misma D1 | No protege ante pérdida completa de la base; JSON no contiene bytes de videos | Diseñar respaldo independiente y recuperación de medios; no presentarlo como resuelto |
| TMDB, imágenes remotas y YouTube | Disponibilidad, cuota, derechos, autoplay y codecs externos | Conservar alternativas locales, atribución, límites y mensajes de fallo; no prometer reproducción universal |
| Service worker y almacenamiento del navegador | Código/iconos antiguos, caché bloqueada o borrada | Versionar caché, mantener recuperación de arranque y probar actualización/offline |
| Copias de utilidades y programación en lobby/PWA; Worker generado | Divergencia de reglas si se edita solo una copia | Revisar pruebas de equivalencia; evaluar reutilización sin añadir dependencias por defecto |
| URLs, CORS/CSP y zona de Puebla presentes en código | Cambiar dominio o sede puede bloquear recursos o alterar fechas | Inventariar configuraciones antes de parametrizarlas; conservar fechas civiles |
| Pantallas físicas y aplicaciones móviles | Pruebas de Node no detectan reflejos, suspensión del televisor o fallos WebKit reales | Matriz física pendiente; no afirmar compatibilidad total |

## Decisiones históricas de etapas 00–01

- Solo documentación y pruebas locales; sin cambios de aplicación, esquema, datos, dependencias, configuración o producción.
- Mantener dos referencias de código explícitas. La rama documental de GitHub parte de su `main`; no incorpora código reciente de Sites. Los mismos documentos se conservan en una rama local sobre la fuente Sites.
- No fijar todavía proveedor nuevo, framework, estructura multisede ni plan de pago.
- Conservar el historial de requisitos y distinguir implementación inspeccionada de validación en dispositivos reales.

## Reversión

Si la revisión no se acepta, cerrar el PR sin fusionar: producción permanece intacta. Si posteriormente se integra, crear una rama desde el estado entonces vigente, aplicar `git revert <commit-documental>`, revisar y probar; no empujar directamente a main. Revertir documentación no requiere migración. Cualquier publicación posterior requiere autorización y revisión de los disparadores de Pages.

## Decisiones de etapa 02 — entrega parcial

- Ramas de respaldo G y S separadas; no conciliación ni cambios funcionales publicados.
- Herramientas locales fuera de dist, sin dependencias nuevas, con validación de alcance e integridad; consulta anónima aislada y tests de escritura ficticios.
- Datos personales preservados fuera de Git. Recuperación del subconjunto disponible comprobada y marcada parcial; D1/R2 completos pendientes.
- Rama de revisión `ops/etapa-02-respaldo-2026-12-12` sobre PR #2. Reversión, dependencias y límites en [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md). Esta decisión histórica no autorizaba etapa 03 ni publicación; la instrucción posterior autoriza únicamente la ejecución aislada de 03.

## Decisiones de etapa 03 — conciliación candidata

- Rama independiente sobre PR #3 `5b372a0`, con matriz de 37 diferencias G/S resueltas y preservación de HIS-01–19. [RECONCILIATION.md](RECONCILIATION.md) documenta decisiones, evidencia y reversión.
- UX-03 es el único requisito nuevo implementado. UX-01/02 se asignan a 06; ADM-01–07 a 05, con criterios por sede registrados, sin migración.
- Publicación de esta candidata bloqueada mediante `if: false` en su job Pages y [RELEASE_GATE.json](RELEASE_GATE.json). El workflow de main y la configuración del proveedor no cambian; protección global sigue pendiente.
- Entorno de prueba con catálogo/identidad ficticios en memoria y conexiones externas bloqueadas. No se repiten exportaciones fallidas de 02 ni sondeos productivos de 01.
- Mantener AUDIT.md y evidencia de 01 como referencia para 04. No iniciar 04 automáticamente al entregar 03.

Cierre de ejecución 03 (2026-12-14): candidata con UX-03 y conciliación de 37 diferencias; 84/84 pruebas por runtime Node 22/24 y cuatro builds iguales. Evidencias y reversión en [RECONCILIATION.md](RECONCILIATION.md). Entrega en borrador para revisión; 02 abierta y toda publicación bloqueada. No se inicia 04.

## Etapa 04 · 15 de diciembre de 2026

[Ahorro en consultas y precarga](PERFORMANCE.md) sobre el PR #4. La excepción posterior al informe de 03 autorizó únicamente los tres paneles UX-03 en Sites v24 (`f63a566`). La etapa 02 sigue abierta por respaldo D1/R2, restauración verificada, protección efectiva de ramas y staging autenticado. La publicación de 04 sigue bloqueada. La etapa 05 queda pendiente.

## Etapa 05 · 15 de diciembre de 2026

[Guía de operación y comparativa](ADMINISTRATION.md). Gestores, medios, vigencia y reducción de solicitudes en la rama de etapa 05. Agenda 00–20 conservada. La etapa 02 permanece abierta por respaldo integral D1/R2, restauración verificada, protección efectiva de ramas y staging autenticado. Publicación bloqueada. La etapa 06 queda pendiente.

## Etapa 06 · 15 de diciembre de 2026

[Auditoría de la PWA](PWA_AUDIT.md) sobre el PR #6. Renta, Facebook, acceso sin conexión, arranque y actualización probados en aislamiento. Pendientes los teléfonos físicos y las mediciones de campo. La etapa 02 sigue abierta por respaldo integral D1/R2, restauración verificada, protección efectiva de ramas y staging autenticado. La excepción de UX-03 en Sites se limitó a los tres paneles. Publicación bloqueada. La etapa 07 sigue pendiente.

## Etapa 07 · 15 de diciembre de 2026

**Sin publicar.** [Protección de datos](SECURITY.md) sobre el PR #7. Validación local de roles, membresías, exposición pública, archivos y controles del Worker. El resultado no modifica la aplicación que ve el público. En particular, renta y los nuevos accesos a Facebook de 06 permanecen en revisión. La excepción de 03 solo cubría los paneles de Sites.

Continúan pendientes el respaldo integral D1/R2, la restauración verificada, la protección efectiva de ramas y el staging autenticado de 02. Se requiere autorización de publicación independiente. La agenda 00–20 sigue vigente y 08 queda pendiente.

## Etapa 08 · 15 de diciembre de 2026

**Sin publicación.** [Arquitectura propuesta](MULTISITE_ARCHITECTURE.md) y [ejemplo de dos sedes](examples/multisite.json) sobre la base del PR #8. Las pruebas de contrato reutilizan dos contextos independientes de la aplicación actual. El resultado no habilita sedes reales, una base central, nuevos permisos ni una interfaz nueva.

La etapa 02 sigue abierta por respaldo D1/R2 integral, restauración verificada, protección efectiva y staging autenticado. La etapa 09 queda pendiente de autorización. Mantener la agenda 00–20, la separación de vistas y la compatibilidad de Cinema CCU.

## Etapa 09 · 15 de diciembre de 2026

**Sin publicar.** [Base central de ensayo](CENTRAL_DATABASE.md) sobre el PR #9. En las macroetapas 2 y 3 se comprobó el modelo de programación en tablas compartidas con dos sedes ficticias, incluida la recuperación selectiva. No modifica la interfaz del lobby, el administrador ni la PWA. La migración real y la integración siguen pendientes.

La etapa 02 continúa abierta por respaldo D1/R2 integral, restauración verificada, protección efectiva de ramas y staging autenticado. Publicación bloqueada. Se conserva la agenda 00–20 y la etapa 10 queda sin iniciar.

## Etapa 10 · 16 de diciembre de 2026

**Sin publicar.** [Usuarios y permisos por sede](USER_ACCESS.md) en entorno local, con servidor y formularios de ensayo sobre el PR #11. Altas, roles, suspensión, reactivación, retiro, bitácora y protección del último administrador. Se mantiene la separación del lobby, PWA y administrador. Pendientes el directorio real y las pruebas del proveedor.

La etapa 02 sigue abierta. Protección de ramas verificada el 16 de diciembre. Todavía se necesitan la exportación completa D1/R2, la restauración integral y staging autenticado del proveedor. La etapa 11 permanece sin iniciar.

## Etapa 02 · 16 de diciembre de 2026 · Recuperación

Corte 153. Las cuatro comprobaciones técnicas de 02 quedan registradas. Falta la confirmación de custodia física y sigue bloqueada la publicación. Los estados de las entradas anteriores son históricos. [Pruebas, límites y reversión](RECOVERY_RUN.md).

## Etapa 11 · 16 de diciembre de 2026

**Sin publicar.** Sobre el PR #13, macroetapa 3. [Gestor de sedes](VENUES.md) comprobado en el entorno de ensayo. Se conserva la agenda 00–20 y se detiene el trabajo antes de 12. La autorización de recuperación del corte 153 no incluye desplegar esta rama.

## Entrega 11.1 · 17 de diciembre de 2026

[Publicación verificada en Sites 29](RELEASE_11_1.md) del alcance 03–07. La tabla recoge el estado vigente y las anotaciones anteriores conservan su contexto histórico. Se mantienen 08–11 en aislamiento y 12 sin iniciar. La autorización puntual se agotó con esta entrega.

## 11.2 · Consolidación de la operación · 17 de diciembre de 2026

[Copias y controles de salida](CONSOLIDATION.md) probados en aislamiento, con recuperación diaria de la red local y de transportes entregados al proceso. Sin activación de tareas en Sites. 08–11 siguen sin publicar. Se conservan los 21 puntos originales y la etapa 12 permanece pendiente.

## 12 · Carteleras automáticas por sede · 17 de diciembre de 2026

**Sin publicar.** La administración de ensayo enlaza las páginas de consulta y lobby de cada sede. La muestra HTML permite comparar dos sedes ficticias sin iniciar un servidor. [Alcance y reversión](VENUE_PAGES.md). Las etapas 08–12 permanecen aisladas. Se mantienen los controles de [11.2](CONSOLIDATION.md) y los 21 puntos de la agenda. Detenerse antes de 13.

## 13 · Distribución cinematográfica · 18 de diciembre de 2026

**Sin publicar.** [Propuestas de películas y ciclos](DISTRIBUTION.md) entre coordinación y sedes de ensayo. La aceptación es editorial. Se mantiene la agenda 00–20 y el bloqueo de publicación multisede. La autorización de exhibición y la entrega de copias audiovisuales quedan fuera de la entrega. Se detiene el trabajo antes de la etapa 14.

## 14 · Control de derechos · 18 de diciembre de 2026

**Sin publicar.** [Autorizaciones por obra, revisión, sede, sala y versión](RIGHTS.md) en el servidor de ensayo. La aceptación editorial sigue separada del permiso. Se conservan los controles de 11.2 y los 21 puntos de la agenda. No se inicia 15.

## 15 · Aplicación multisede · 18 de diciembre de 2026

**Sin publicar.** Se comparan funciones autorizadas de dos sedes ficticias en una [consulta de red](NETWORK_APP.md) independiente. Se conserva la agenda 00–20, los controles de 11.2 y la aplicación pública actual. Quedan pendientes el alta de sedes para consulta real, la validación en dispositivos y una decisión de integración. La etapa 16 sigue sin iniciar.

## 16 · Cultura cinematográfica · 18 de diciembre de 2026

**Sin publicar.** La red de ensayo incorpora lecturas, actividades y un editor para Coordinación. [Guía y reversión](CULTURE.md). Se comprobaron versiones, vigencia por sede, retiro y recuperación de contenidos. La aplicación pública vigente, el lobby y los controles de 11.2 permanecen sin cambios. Se conservan los 21 puntos y se detiene el trabajo antes de 17.

## 16.1 · Laboratorio privado de cartelera · 18 de diciembre de 2026

Ensayar la programación y las lecturas entre dispositivos en dos sedes ficticias. [Alcance y vuelta atrás](LABORATORY.md). Deriva de 08–16 y no adelanta 17. Se conserva la agenda original 00–20 y la separación de 11.2.

**Corte del 20 de diciembre.** Sites publicó la versión 1 de 16.1 el 19 de diciembre, privada para la persona titular. El laboratorio reúne un subconjunto de los módulos de 08–16. Las referencias a ensayos locales anteriores describen esas entregas originales. La aplicación pública continúa aparte. Se verificó la actualización automática entre pestañas en la vista previa. Sigue pendiente el ensayo en dos equipos físicos con la misma cuenta. [Evidencias](TESTS.md). En ese corte aún no se había iniciado la etapa 17.

## 17 · Observatorio de públicos · 20 de diciembre de 2026

Sobre el PR #22 en fc6f0e8. Ensayo de medición agregada por función y sede. [Decisiones, riesgos y reversión](OBSERVATORY.md). La autorización de publicación se limita al laboratorio privado tras las pruebas. Se conserva el pendiente físico de 16.1.

**Entrega de la etapa 17.** Sites confirmó la versión 2 privada para la cuenta titular. La muestra de dos sedes permite ensayar la captura, corrección, comparación y exportación sin tocar la agenda existente. [Pruebas y límites](TESTS.md). El uso con dispositivos físicos sigue pendiente. Se conserva el alcance de ensayo y se detiene el trabajo antes de la etapa 18.

## 17.1 · Alta de sedes en el laboratorio · 20 de diciembre de 2026

Extender el ensayo de 16.1 y 17 con el alta que faltaba en la sección Sedes. Base 2db7ed8 del PR #23. Se conserva el alcance de los 21 puntos originales. [Decisiones previas y reversión](LABORATORY.md). Solo se autoriza publicar en el laboratorio privado tras pruebas, sin incorporar registros reales. No iniciar la etapa 18.

**Entrega 17.1.** Sites confirmó la versión privada 3 con el registro de sedes ficticias y sus enlaces. [Instrucciones](LABORATORY.md) y [pruebas](TESTS.md). Sin cambios de producción ni avance a la etapa 18.

## Revisión de entradas de 17.1 · 20 de diciembre de 2026

Contrastar lo visible con los formularios, guardado y retiro disponibles en las versiones privadas y públicas. Base 56f6669 del PR #24. Verificar en memoria con el Worker local del laboratorio. Evitar cambios en datos o en la aplicación, altas reales y conexiones a bases alojadas. El riesgo principal es atribuir a la versión publicada funciones que solo existen en prototipos. Sin servicios nuevos ni cambios de esquema. Reversión mediante commit inverso de la documentación en otra rama. Se mantiene el orden 00–20.

[Resultado y prioridades](INPUT_AUDIT.md). Se localizaron brechas en identidad de funciones, películas, ciclos, directorio, programación, contenidos por sede y equivalencia de vistas. Quedan propuestas para revisión. No implementadas en este corte.

## 17.2 · Catálogos y administración integral · 20 de diciembre de 2026

Partir del PR #25 en 6dba119. Atender los hallazgos de [entradas](INPUT_AUDIT.md) en el laboratorio privado. Priorizar la identidad de la función, el registro de películas, ciclos, directorio, derechos, precios y excepciones. Conservar la agenda 00–20 sin iniciar 18. [Alcance y reversión](CATALOGS.md).

**Entrega 17.2 · 21 de diciembre de 2026.** Publicada únicamente la versión 4 del laboratorio privado. Incluye seis catálogos, gestión de salas, distribución por destinos, excepciones de calendario e historial separado por función. [Alcance real](CATALOGS.md) y [resultados](TESTS.md). Se conservan los límites de acceso y los pendientes institucionales. Sin iniciar la etapa 18.

### 17.2 · Revisión de navegación · 21 de diciembre de 2026

**Cierre de 17.2 · 22 de diciembre.** Navegación verificada en la v5 alojada desde Chrome, incluidas las vistas del perfil de sede y la red. [Evidencias](TESTS.md). Solo documentación sobre el PR #27. El alcance se limita al laboratorio privado.

Sobre el PR #26, baea901. Verificar Inicio y Volver en el laboratorio, también en páginas abiertas por enlace directo. La versión privada 4 carece de controles uniformes entre administración, red, cartelera de sede y lobby. El cambio de día y Cultura sustituye el historial de la red. La fuente v4 y el Worker generado coinciden byte a byte. Sin avanzar a 18. Publicar únicamente con autorización para esta corrección.

**22 de diciembre de 2026.** NAV-01 publicado en el laboratorio privado v5. La revisión se mantiene sobre 17.2. Sin avance a la etapa 18, cambios en producción ni apertura a otras cuentas.

### Etapa 18 · Pruebas de escalabilidad · 22 de diciembre de 2026

Base PR #27 en 737897e, laboratorio v5 cotejado por bytes con la copia de Sites. Medir por separado el Worker de ensayo y el prototipo relacional. La hipótesis de 08 usa 1, 10 y 25 sedes. Se añade 50 como prueba de crecimiento, sin fijarlo como meta institucional. No enviar tráfico a servidores ni habilitar cuentas o un piloto. [Plan y reversión](SCALABILITY.md).

**Resultado 18.** Incluido también el caso de dos sedes. Un mes de informes cabe en esa escala, con conflicto entre sedes si se parte de la misma revisión. En 180 días se alcanza el límite. Pruebas concluidas, crecimiento sin validar para uso real. Antes del piloto se necesita separar asistencia, revisión y permisos por sede y validar la recuperación de informes. Se mantiene la versión privada 5. Etapa 19 pendiente.

### 18.1 · Correcciones previas al piloto

[Plan de aislamiento](ISOLATION.md). Verificar independencia de programación, permisos y asistencia, recuperación por sede y consultas de versión ligeras en aislamiento. Las etapas 19 y 20 siguen pendientes.

**Resultado 18.1.** Pruebas locales de una a 50 sedes y de recuperación por sede completadas. [Evidencia y condiciones](ISOLATION.md). Pendientes la validación de D1, las identidades en el alojamiento y los dispositivos autorizados. Laboratorio privado v5 y cartelera pública sin cambios. Sin inicio del piloto.

### 18.1 · Validación privada · 23 de diciembre de 2026

[Versión 6 publicada y probada en D1](ISOLATION.md). Comprobada la edición independiente desde una cuenta. Pendiente la comparación alojada entre cuentas autorizadas. La etapa 19 sigue detenida.

**24 de diciembre de 2026 · 18.1.** Acceso de visita autorizado en el laboratorio privado. Faltan la identificación de las sesiones independientes, asignación por sede y comprobación de permisos en el alojamiento. La etapa 19 sigue pendiente.

### 18.2 · Requisito de alta por sede

[ID-01](REQUIREMENTS.md#id-01-para-responsables-y-operadores-de-sede) amplía el alta de la etapa 10. Antes del piloto, verificar que el responsable u operador pueda usar un solo identificador, que se conserven los permisos por sede y que el público pueda instalar y consultar la aplicación sin identificarse. Captura ficticia disponible en el laboratorio v7. Continúa abierta la verificación de la etapa 18.1.

### 18.2 · Aplicación de cada sede y red general

[Laboratorio v7](APPS_18_2.md) publicado y revisado en Chrome. Aplicaciones y códigos QR diferenciados para sedes y red. Pendientes las instalaciones físicas, la validación alojada de escritura de iconos y la comprobación entre cuentas de 18.1. Etapa 19 sin iniciar.

### 18.3 · Identidad por sede

[Candidata probada localmente](IDENTITY_18_3.md) sobre el PR #33. Portada, presentación, nombre corto, datos de visita y continuidad visual en la red. La comprobación de permisos entre cuentas de 18.1 espera el regreso de los colaboradores. Pendientes las pruebas físicas, la escritura alojada de medios y las comprobaciones de recuperación. La etapa 19 continúa sin iniciar.

### Continuidad prevista después de 18.3 · 28 de diciembre de 2026

Propuestas sin iniciar. Se conserva la agenda original 00–20 y sus pendientes.

- **18.4**. Compatibilidad, rendimiento y accesibilidad móvil. Verificar instalación y uso en iPhone, Safari, Chrome y Android con dispositivos reales.
- **18.5**. Respaldo y restauración por sede. Probar en aislamiento la recuperación de programación, iconos, portadas y medios sin alterar otras sedes.
- **18.6**. DEVOCIONARIO CINEMATOGRÁFICO. Publicaciones periódicas de cine de autor, directores, biografías, análisis y formación de públicos. Incluir referencias verificables y distinguir hechos, interpretaciones e hipótesis. Evitar depender de una API de IA de pago para la operación cotidiana.
- **18.7**. Capacitación de colaboradores universitarios con acceso administrativo, contenidos, seguimiento y evaluaciones.
- **18.8**. Simulación operativa de la red, crecimiento, consumo de recursos y costos.

El piloto 19 requiere resolver los pendientes indispensables, incluida la separación efectiva de permisos entre cuentas (18.1 en pausa) y la recuperación verificada. Reservar la liberación definitiva, manuales y documentación final para 20. Mantener una fuente de programación y prever identificadores estables y contratos API versionados para una futura integración con CINEMA NEXUS, sin intervenirlo en esta etapa.
