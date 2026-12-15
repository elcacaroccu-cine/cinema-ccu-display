# Etapa 08 · Arquitectura de la red de cineclubes

**Sin publicar.** Propuesta para revisión en la rama `feat/etapa-08-2026-12-15` del 15 de diciembre de 2026. Parte del PR #8 en `bad4c9669b06fe70ce4a40dc6f5337da59ddfa6f`. No hay alta real de sedes, migraciones ni cambios en la aplicación, el lobby o la administración.

## Plan previo al ensayo

- **Objetivo.** Resolver en el diseño el hallazgo A07 y los criterios MUL-01–06. Una obra puede compartirse entre Cinema CCU y un cineclub. Cada sede controla sus salas, precios, funciones, cartelera y medios. Se conservan HIS-01–19, UX-01–03 y ADM-01–07.
- **Dependencias.** Reutilizar las reglas de exhibición, la API y los entornos en memoria del repositorio. Probar el contrato propuesto con datos ficticios y dos contextos separados. La etapa 08 diseña las fronteras. La construcción de la base central corresponde a 09.
- **Riesgos.** Mezclar personas o archivos entre sedes, publicar sin autorización, duplicar obras homónimas, perder IDs o cambiar horarios al transformar datos antiguos. Aislar también la caché, las revisiones, los respaldos y las bitácoras. No extender por defecto el cargo de titular del CCU al resto de la red.
- **Coste y compatibilidad.** Sin contratación, infraestructura, paquetes, escrituras remotas o nuevas dependencias. Proyectar el volumen de consultas desde la cadencia existente y documentar supuestos. Se mantiene el acceso de una sola sede durante la transición.
- **Reversión.** Rechazar el borrador o revertir en otra rama el commit de diseño y pruebas. Comparar el Worker regenerado y la suite anterior. La prueba se limita a copias temporales, sin tocar la base ni los archivos operativos. El procedimiento de transición futura exige respaldo y restauración real verificada.
- **Bloqueos.** La etapa 02 sigue abierta. El trabajo en esta rama no autoriza publicar ni aplicar cambios a Sites, Pages, permisos o proveedores.

## 1. Cómo trabajaría la red

Expansión Cinematográfica BUAP mantiene una ficha de cada obra. Un cineclub elige una versión de esa ficha y agrega sus funciones. El título, la ficha técnica y los materiales autorizados se pueden reutilizar. Cada sede decide qué sala utilizará, en qué fechas, a qué hora, en qué versión y con qué precio. Un cambio en el cineclub no debe mover las funciones del CCU.

**Ejemplo ficticio.** En el [caso que usan las pruebas](examples/multisite.json), una obra, *El río de papel*, alimenta tres programas y diez funciones. Aunque las dos sedes tengan una Sala 1, cada pantalla recibe su propia cartelera.

| Sede y sala | Versión | Fechas de enero de 2027 | Horas locales | Entrada | Funciones |
| --- | --- | --- | --- | --- | ---: |
| Cine A · Sala 1 | Subtitulada | 17 al 19 | 17:00 y 19:30 | $50 | 6 |
| Cine A · Sala 2 | Doblada | 18 al 20, excepto el 19 | 16:00 | Libre | 2 |
| Cineclub B · Sala 1 | Subtitulada | 18 | 18:00 y 20:00 | $25 | 2 |

El 18, el lobby A muestra dos fichas y el B una. En cada ficha se agrupan los horarios de la sala correspondiente. El campo de versión está en el ejemplo de diseño. Mostrarlo y editarlo en pantalla será trabajo posterior. No se ha añadido a los formularios actuales.

```mermaid
flowchart TD
  F["Obra compartida"] --> V["Revisión editorial aprobada"]
  V --> A["Programación del cine A"]
  V --> B["Programación del cineclub B"]
  R1["Salas y permisos de A"] --> A
  R2["Salas y permisos de B"] --> B
  A --> PA["Publicación de A"]
  B --> PB["Publicación de B"]
  PA --> CA["Lobby y PWA de A"]
  PB --> CB["Lobby y PWA de B"]
```

## 2. Decisiones propuestas

**Una aplicación común con dos ámbitos de datos.** Separar el catálogo editorial de los datos de operación. Mantener el Worker, los contratos existentes y un único código por vista. Cada petición local trabaja con una sola sede resuelta por el servidor. La base central se diseñará a partir de claves compuestas y consultas acotadas. La elección física debe quedar condicionada a los límites de almacenamiento y a los resultados de las pruebas de 09.

| Alternativa | Ventaja | Límite y decisión |
| --- | --- | --- |
| Copia completa de la aplicación por cineclub | Separación operativa simple | Duplica fichas y mantenimiento. Descartada como estrategia de expansión |
| Catálogo central y tablas locales compartidas por sede | Reutiliza materiales y facilita la consulta de la red | Omitir un filtro de sede puede mezclar información. Es la propuesta inicial, sujeta a pruebas de claves y consultas |
| Catálogo central y almacén independiente por sede | Facilita restaurar una sede por separado | Aumenta el coste de altas, conexiones, cambios de esquema y reportes. Reservada para necesidades de aislamiento demostradas |

Los ensayos usan dos almacenes temporales separados para comprobar el comportamiento **esperado** aprovechando el código actual. Esto no demuestra que una consulta futura a tablas compartidas aplique correctamente el filtro de sede. El esquema físico y las pruebas contra esa misma base pertenecen a la etapa 09.

### Identificadores y responsabilidades

| Entidad | Clave propuesta | Qué se conserva y quién la modifica |
| --- | --- | --- |
| Red y cineclub | `networkId`, `clubId` | Un cineclub puede gestionar varias sedes. La coordinación aprueba la afiliación. La afiliación no concede acceso operativo |
| Sede | `venueId` permanente, alias público independiente | Nombre, zona IANA, dirección, contactos, imagen, estado y política de publicación. El alias puede cambiar sin reasignar el ID |
| Sala | `venueId + roomId` | Nombre visible, aforo validado y vigencia propios. Se conserva la sala histórica al desactivarla |
| Película | `filmId + filmRevision` | Identidad interna permanente, ficha, créditos, imágenes y referencias externas. TMDB e IMDb son referencias opcionales. Una revisión publicada es inmutable |
| Versión de exhibición | `editionId` ligado a `filmId` | Idioma, subtítulos, formato, duración y materiales de esa copia. No crear otra obra por cambiar de idioma |
| Programa | `venueId + programId` | Apunta a una revisión y una versión en una sala. Contiene periodo o funciones individuales, precio en centavos MXN, entrada libre, estado y ciclo opcional |
| Función | `venueId + screeningId` | Identidad persistente, sala, fecha y hora local, zona horaria, instante resuelto, versión y estado. Conservar el ID al reprogramar la misma función |
| Ciclo y autorización | `cycleId`, `grantId` | El ciclo agrupa obras. La autorización indica las sedes, versiones, fechas y condiciones que cubre. Compartir una ficha no transfiere derechos |
| Membresía | `venueId + principalId` | Identidad estable verificada por el proveedor, rol, estado y revisión de acceso. El correo ayuda a conciliar registros antiguos |
| Información local | `venueId + tipo + id` | Dulcería, presentaciones, QR, contactos de renta, eventos, fondos, patrocinadores, redes y vigencias. Mantener valores predeterminados propios de cada sede |
| Archivo | `scope + ownerId + assetId` | Metadatos, tipo, tamaño, hash y procedencia. Bytes fuera del catálogo. Cada archivo pertenece a la red o a una sede |
| Revisión, bitácora y respaldo | `venueId + revision` o `venueId + backupId` | Control de cambios y restauración exclusivos de cada sede. La ficha editorial mantiene su propio historial |

Los identificadores nuevos se asignan una vez y no se reciclan. Los códigos del ejemplo son abreviaturas de prueba. Ninguna clave depende del título, texto de la sala o fecha. Las referencias locales requieren el mismo `venueId` en ambos extremos. Un índice único evita repetir una misma relación. Resolver coincidencias dudosas de películas mediante revisión humana. Un cambio editorial requiere aceptar la nueva revisión en cada sede. Una retirada obligatoria de derechos o de materiales debe invalidar la publicación afectada incluso si la revisión está fijada.

### Reglas de programación y publicación

1. Mantener la captura actual de una a cinco funciones individuales o un periodo inclusivo con hasta cinco horarios diarios, días de semana y exclusiones. Una captura con varias salas se distribuye por sala y conserva el identificador original y el orden. Los horarios iguales en salas distintas son válidos.
2. Validar que la sala pertenece a la sede. Comprobar coincidencias de horario y, con duración confirmada, cruce de intervalos. Cuando falte duración, marcar revisión pendiente. Una fecha ambigua por cambio de hora exige resolución explícita antes de publicar. Mostrar siempre la hora local de la sede.
3. Para cada periodo, materializar las funciones publicadas con IDs persistentes. Una segunda ejecución con el mismo origen no crea funciones duplicadas. Ante una reprogramación conservar la función y su historial. Las funciones retiradas se cancelan de forma explícita, especialmente si ya están vinculadas a boletos.
4. Validar permisos y autorización de exhibición antes de pasar de borrador a publicado. Reservar para 14 la gestión completa de los derechos. No deducir autorización, aforo ni precio de otra sede. Un evento especial solo sustituye temporalmente el lobby de su sede. Al finalizar, se vuelve a la cartelera de esa sede.
5. Una edición válida afecta únicamente la revisión local correspondiente. Un conflicto se comunica al operador y conserva su borrador. Una corrección central aceptada por varias sedes genera un cambio local rastreable por cada aceptación. Una restauración genera una revisión nueva sin retroceder el contador.

## 3. Acceso y protección entre sedes

La identidad se comprueba en el servidor. La ruta identifica la sede solicitada. La membresía vigente determina si el usuario puede actuar en ella. Al cambiar de sede se limpia la información privada de la vista anterior y se vuelve a comprobar la sesión. La pertenencia a dos sedes se representa mediante dos autorizaciones.

| Perfil propuesto | Alcance permitido | Límite |
| --- | --- | --- |
| Coordinación de red | Catálogo común, afiliaciones y asignación de responsables según política aprobada | Requiere autorización local explícita para ver datos privados, restaurar o publicar por una sede |
| Responsable local | Administración, miembros, configuración, respaldos e historial de su sede | Sin atribuciones sobre otra sede ni capacidad para otorgarse privilegios centrales |
| Programación | Películas, ciclos autorizados, próximos estrenos, cabecera y QR de su sede | Sin altas de usuarios ni edición central |
| Dulcería | Productos y medios propios de dulcería | Sin programación ni respaldos |
| Consulta | Listas autorizadas del panel local, de solo lectura | Sin acceso al historial, cuentas o configuración privada |
| Público | Datos y medios publicados de la sede elegida | Sin borradores, correos, bitácoras ni capacidad de escritura |

| Riesgo | Control propuesto | Comprobación necesaria |
| --- | --- | --- |
| Coinciden dos números de sala o de programa | Consultas y relaciones con sede obligatoria. Rechazo si falta el contexto | Forzar coincidencias de IDs entre A y B en la misma base futura |
| Una ventana conserva la sede o el rol anterior | Revalidar la membresía y vincular la revisión a la sede y al recurso | Cambiar de sede con una edición pendiente, revocar y repetir |
| Una imagen, un video o un respaldo se solicita en la sede equivocada | Resolver el propietario del objeto antes de leerlo, incluso con HEAD o rangos. Validar manifiesto y destino antes de restaurar | Comparar archivos con el mismo nombre y comprobar rechazo sin escrituras |
| Una respuesta atrasada sustituye la cartelera recién elegida | Cancelar o descartar la respuesta si cambian sede, vista o generación de la consulta | Alternar A y B en red lenta y sin red en dispositivos físicos |
| Edición central accidental o propagación de un retiro | Fijar revisiones, registrar aceptaciones y revisar cada destino. Distribuir las retiradas de manera verificable | Simular aceptación parcial y retirada con PWA desconectada |
| Reportes o trazas mezclan sedes | Registrar actor, sede efectiva, acción, recurso, revisión y resultado. Separar permisos de lectura y excluir credenciales | Auditar filtros y exportaciones antes del piloto |

Referencia de diseño sobre contexto de sede, caché y almacenamiento en [OWASP, Multi-Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html). Los controles descritos son criterios de aceptación de la red futura.

## 4. Contratos propuestos para la API

**Estas rutas son especificaciones de diseño. Ninguna se ha instalado.** El servidor resuelve el alias legible de la web al ID estable y valida el ámbito antes de consultar. Los identificadores en un cuerpo no pueden modificar el destino. Se propone una interfaz común versionada con las siguientes operaciones.

| Método y ruta futura | Solicitud y respuesta | Visibilidad |
| --- | --- | --- |
| `GET /api/v1/venues` | Sedes activas con nombre, alias y zona. Paginación por cursor | Pública |
| `GET /api/v1/venues/{venueId}/state` | Proyección pública local, identificador de sede, revisión, día local y próxima caducidad | Pública |
| `GET /api/v1/venues/{venueId}/media/{assetId}` | Comprobar titularidad, enlace activo y visibilidad. HEAD y rangos comparten permisos | Pública si está publicado o privada con autorización |
| `GET /api/v1/films/{filmId}/revisions/{filmRevision}` | Metadatos autorizados de una revisión del catálogo editorial | Personal autorizado |
| `GET /api/v1/venues/{venueId}/admin-state` | Secciones permitidas para el rol local y revisión | Privada, sin caché |
| `POST /api/v1/venues/{venueId}/programs` | ID de obra, revisión, versión, sala, fechas y precio. Requiere clave de idempotencia y revisión local | Programación o responsable local |
| `PATCH /api/v1/venues/{venueId}/programs/{programId}` | Edición condicionada por revisión y solicitud identificable. Devuelve revisión nueva y funciones afectadas | Programación o responsable local |
| `GET /api/v1/venues/{venueId}/history` | Bitácora filtrada por ese ID de sede y paginada | Responsable local |
| `POST /api/v1/venues/{venueId}/restores` | ID del respaldo local verificado, revisión actual y confirmación de destino. Registrar el resultado | Responsable local con autorización de recuperación |
| `GET /api/v1/venues/{venueId}/screenings/changes?cursor=…` | Cambios incrementales de funciones, incluidas cancelaciones, con cursor por sede y consumidor | Integración autorizada de solo lectura |

**Ejemplo parcial de alta.** La solicitud de programación en `demo-a` se envía con una clave de idempotencia nueva y la revisión esperada. El servidor debe resolver los IDs y validar las referencias. La respuesta ilustrativa corresponde al primer periodo del [ejemplo](examples/multisite.json).

```json
{
  "venueId": "demo-a",
  "programId": "p1",
  "filmId": "film-01",
  "filmRevision": 1,
  "editionId": "version-sub",
  "roomId": "r1",
  "priceMxnCents": 5000,
  "period": {
    "start": "2027-01-17",
    "end": "2027-01-19",
    "times": ["17:00", "19:30"],
    "weekdays": [0, 1, 2, 3, 4, 5, 6],
    "excludedDates": []
  }
}
```

- Alta válida devuelve 201, por ejemplo `{"venueId":"demo-a","programId":"p1","revision":12,"screeningCount":6}`. Una repetición idéntica de la misma operación devuelve el resultado ya confirmado. Reutilizar su clave con datos diferentes devuelve 409. Vincular esa clave a sede, actor y operación.
- Conservar 403 para denegar acciones privadas y 404 para recursos inexistentes o fuera del ámbito. Devolver 409 para una revisión vencida, 413 para exceso de tamaño, 415 para formato no admitido y 400 para datos inválidos. El cuerpo de error incluirá un código estable y un mensaje comprensible, sin datos de la otra sede.
- La consulta pública devuelve 200 con `venueId`, `revision`, `localDay` y `data`. Devolver 204 únicamente si coinciden sede, versión de la vista, día y revisión y no ha cambiado ninguna vigencia. El cursor debe quedar ligado al ID de la sede. Una copia sin validar exige respuesta completa. Conservar el GET histórico `/api/state` como contrato del CCU, con el formato vigente.
- El servidor aceptará una actualización, la bitácora y la marca de sincronización en la misma transacción. Una edición interrumpida debe poder consultarse de nuevo antes de informar éxito. Si falla una entrega a un consumidor se reintenta por identificador, sin crear otra función.

### Compatibilidad de pantallas y operación

Mantener `/`, `/admin/`, el acceso antiguo `/?admin=1` y `/app/` vinculados al CCU. Las vistas futuras `/s/{alias}/`, `/s/{alias}/admin/` y `/s/{alias}/app/` reutilizarían una misma aplicación. Una sede desconocida o suspendida muestra un aviso, sin redirigir a la cartelera del CCU. Evitar reasignar un alias anterior.

Cada pantalla debe indicar nombre de sede, fecha y hora local. El selector de sede deberá ser utilizable por teclado y lector de pantalla, mantener foco visible y admitir zoom y reducción de movimiento. La PWA pública sigue sin administración. El ID y ámbito actuales de la PWA del CCU se conservan. Hacer explícitos el ámbito del service worker, el almacenamiento de la última copia y la clave por sede y versión. El ensayo solo verifica copias en rutas diferentes. Si se adopta una PWA única con selector en 15, también requerirá una clave por ID dentro de la misma ruta.

El horario se captura en hora civil de la sede y se resuelve con su zona. A las 06:30 UTC del 18 de enero del ejemplo, la fecha local en Puebla ya es 18 y en Hermosillo aún es 17. Por ello el cambio de día y las vigencias de fondos y patrocinadores se calculan por sede. Confirmar la zona durante cada alta. Hermosillo es un caso de prueba, no una sede afiliada.

### Integración futura con CINEMA NEXUS

La cartelera conserva la fuente de programación. Para evitar recapturas, cada consumidor registra la última revisión aplicada por sede y deduplica por `venueId + screeningId + revision`. El contrato de cambios incluirá sala, título, versión, inicio local y UTC, moneda, precio, estado y nuevo cursor. Una cancelación viaja explícitamente. Nunca reasignar boletos por coincidencia de nombre o de hora. Si el cursor caduca, recuperar el conjunto vigente y conciliar antes de reabrir la venta en línea. El sistema de taquilla conserva su operación física local y bloquea venta en línea al perder conexión. Esta propuesta no conecta taquilla, cobros, inventario ni datos de compradores.

## 5. Transición prevista para Cinema CCU

1. **Antes de mover datos.** Resolver 02. Obtener autorización específica. Comparar el código de Sites con el candidato de GitHub y fijar revisiones, conteos y hashes de la copia consistente. Separar código, catálogo, historial, usuarios, bitácora y medios. El catálogo JSON por sí solo no constituye el respaldo integral.
2. **Conciliar identificadores.** Asignar al CCU un ID permanente. Conservar un mapa de `sede + colección + idAnterior` al programa y a sus funciones. Conservar asimismo IDs de archivos, sala original, orden, estados inactivos y excepciones. Preservar las tablas de correspondencia durante el retroceso. No unir obras automáticamente por título, año o coincidencia externa.
3. **Copiar en entorno aislado.** Importar a un destino vacío. Traducir fichas individuales, múltiples y periódicas sin alterar la fuente. Mantener el original para casos ambiguos. Separar medios con referencia, hash y permisos, sin añadir Base64. Conservar accesos desactivados y no promover responsables locales a coordinación de red.
4. **Comprobar igualdad.** Comparar identificadores y cada combinación de fecha, hora, sala, versión y precio. Verificar excepciones, orden, historial, actores, archivos, visibilidad, cabecera, QR y eventos. Conservar el orden de revisiones. Cualquier diferencia no resuelta impide el cambio. Repetir el ensayo de restauración completa y el de restauración selectiva.
5. **Ensayar lectura paralela.** Comparar respuestas v1 y heredadas con la misma revisión, sin escrituras dobles. Validar físicamente administración, TV, PWA, red intermitente, lector de pantalla y rendimiento. Registrar cuándo se observa un cambio realmente en pantalla.
6. **Cambio futuro autorizado.** Acordar una ventana de edición controlada y una única fuente de escritura. Capturar el último diferencial, comprobar igualdad y cambiar una sede por vez. Si hay mezcla de sedes, pérdida de funciones o divergencia de medios, detener la transición y volver al contrato anterior.
7. **Reversión futura.** Antes de aceptar escrituras nuevas basta devolver el tráfico al origen conservado. Después de aceptarlas, suspender edición de la sede, guardar el diferencial, conciliarlo con el formato anterior en una copia y verificarlo antes de volver. Si algún dato carece de representación, mantenerlo íntegro y detener el cambio. Un revert de Git no revierte D1 ni R2.

## 6. Presupuesto de capacidad

Se proyectan **dos pantallas activas 12 horas por día, durante 30 días por sede**, una consulta cada 30 segundos y tres descargas completas diarias por pantalla. El cuerpo sintético observado fue de 7 841 bytes. Estos supuestos permiten reproducir el cálculo. Quedan fuera móviles, medios, reintentos, cabeceras HTTP y administración.

| Sedes hipotéticas | Pantallas | Consultas mensuales | Cuerpos completos | Datos de catálogo en MB decimales |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 86 400 | 180 | 1.41 |
| 10 | 20 | 864 000 | 1 800 | 14.11 |
| 25 | 50 | 2 160 000 | 4 500 | 35.28 |

Consultas por sede = 2 × 12 × 3 600 ÷ 30 × 30. Volumen de cuerpos = sedes × 180 × bytes de cada cuerpo. Una respuesta 204 aún implica una solicitud y puede requerir lectura de datos. La medición del Worker de 07 dio 31 lecturas para 31 consultas en un contexto individual. La futura base central podría cambiar ese coste. Estas cifras no son capacidad certificada.

El presupuesto de almacenamiento debe sumar catálogo compartido por revisión, bytes únicos de medios autorizados, programas, funciones, índices, historial local y copias independientes. Separar los costes centrales del consumo de cada sede. Antes del piloto medir crecimiento mensual, lecturas y escrituras por operación, bytes de imágenes y videos, consultas de móviles, tasa de conflictos, tiempo de sincronización p95 y tiempo de restauración. Aplicar tarifas verificadas del proveedor en esa fecha. No hay cotización ni gasto contratado en 08.

## 7. Qué quedó demostrado

Los [nueve ensayos](../tests/multisite.test.mjs) usan datos ficticios, el motor actual y funciones de prueba. La [bitácora de pruebas](TESTS.md) distingue resultados y límites. Se verificaron agrupación, referencias explícitas, roles diferentes para la misma persona, revisión local, archivos con la misma clave en contextos separados, caché pública por ruta, cambio de día, recuperación sintética y una conversión reversible de muestra. La API v1, las tablas compartidas, el alta de cineclubes, el control de licencias, NEXUS y la migración real no existen como funciones nuevas de esta entrega.

Para revisar 09 se propone exigir una prueba adicional imprescindible en una misma base con dos sedes, incluidos filtros, claves foráneas, consultas cruzadas, revisión independiente, medios, copia y restauración selectiva. La autorización para iniciar esa etapa sigue pendiente.
