# Etapa 04 · Rendimiento de la cartelera

## Plan previo del 15 de diciembre de 2026

Rama `perf/etapa-04-2026-12-15` sobre `931adaca` del PR #4. Pruebas con datos inventados y SQLite en memoria. Se mantiene [la auditoría original](AUDIT.md). La excepción para publicar UX-03 en Sites v24 el 14 de diciembre se limitó a los tres paneles. La etapa 02 sigue abierta y bloquea la publicación de esta rama.

**Objetivo.** Conservar la cadencia visible de 30 s y la actualización en la siguiente consulta tras una edición. Reducir transferencia repetida, procesamiento del catálogo, escrituras locales y precarga redundante. Comparar con el mismo escenario sintético antes y después. Mantener los requisitos HIS-01–19 y UX-03. No cambiar la interfaz, los permisos ni la identidad.

**Dependencias.** La API incrementa la revisión del catálogo en cada escritura y restauración por historial. El lobby y la PWA leen la proyección pública. El Worker generado comparte la API y conserva CORS para lectura anónima. Cache Storage es opcional. Se mantienen rutas, JSON, esquema D1, R2, medios anteriores e instaladores existentes. Sin servicios, paquetes ni coste fijo adicional.

**Riesgos y mitigación.** Exigir copia válida en memoria para aceptar 204. Pedir datos completos al arrancar, al recuperar una copia de disco o ante revisión inválida. Probar cliente y servidor anteriores, cambio de día en Puebla, latencia, pérdida de red, pestaña oculta, fallas de almacenamiento, conflictos y eventos. La consulta condicional se resuelve en una sola sentencia. No asumir que se ahorra una lectura facturada. Si se restaurara D1 fuera de la API con el mismo número de revisión, habría que recargar los clientes. Una futura sede necesitará su propio espacio de revisiones y caché.

**Reversión prevista.** Cerrar el borrador si se descarta. Para retirar el cambio ya incorporado, crear otra rama y aplicar `git revert` al commit de esta etapa. Regenerar el Worker y repetir la regresión en Node 22 y 24. Comprobar el retorno a 200 completo y la actualización del service worker en un perfil aislado. La copia pública v1 se conserva. No se requiere restaurar bases ni objetos. Cualquier publicación exige autorización separada y cierre de 02.

## Resultado de la candidata

El primer GET público entrega la cartelera completa. En consultas posteriores el cliente envía `GET /api/state?since=7` si tiene en memoria la revisión válida 7. La API compara la revisión en una sola sentencia SQLite con parámetro enlazado. Si coincide, devuelve 204 sin cuerpo y evita llevar el texto del catálogo al Worker, analizarlo y serializarlo. Si difiere, devuelve 200 y la proyección pública habitual. La revisión cero de la semilla, valores duplicados o inválidos y las peticiones anteriores mantienen el comportamiento completo. Se conservan `no-store`, CORS de lectura y autenticación de edición.

- El lobby y la PWA comparten transporte. Al recibir 204 reutilizan los objetos y omiten reconstruir las vistas salvo cambio de día en Puebla. La PWA distingue la última verificación de la fecha de la copia. Reintenta guardar si falló la escritura previa. Si la red falla, conserva en memoria los datos más recientes aunque el disco tenga una versión anterior.
- El lobby permite una consulta simultánea como máximo. El límite de 30 s cubre red y lectura de respuesta. Se suspende el sondeo oculto y se consulta al volver a primer plano o recuperar conexión. El reloj reutiliza el formateador y cambia el texto por minuto. Un servidor anterior puede seguir devolviendo 200. En ese caso se comparan contenidos si repite la revisión.
- La precarga v5 conserva los iconos oficiales y omite tres copias idénticas. Las URL anteriores siguen disponibles en el Worker. No se cambió el administrador, la interfaz, el catálogo inicial ni los flujos de publicación.

## Mediciones controladas

La [auditoría](AUDIT.md) registró 3 075 909 bytes decodificados y una mediana inicial de 2 294 447 bytes transferidos por consulta. Su proyección de 99,12 GB por pantalla al mes suponía 12 horas diarias durante 30 días. Es una referencia histórica. La prueba de esta etapa usa un catálogo ficticio de 7 841 bytes, sin añadir imágenes Base64. Se miden cuerpos sin comprimir en memoria, excluyendo cabeceras, TLS, imágenes externas y video. No se extrapola un porcentaje de ahorro sobre la factura.

| Indicador en ambos entornos Node | Base PR #4 | Candidata | Diferencia |
| --- | ---: | ---: | ---: |
| 31 GET sin edición · cuerpos totales | 243 071 B | 7 841 B | −96,77 % |
| Respuestas completas / vacías | 31 / 0 | 1 / 30 | 30 descargas completas evitadas |
| Escrituras solicitadas a la caché de la PWA | 31 | 1 | −30 |
| 31 GET con edición antes del GET 16 · cuerpos totales | 243 071 B | 15 682 B | −93,55 % |
| Escrituras de caché en la serie con edición | 31 | 2 | −29 |
| Peticiones públicas / SELECT por serie | 31 / 31 | 31 / 31 | Sin cambio |
| Recursos de precarga PWA | 20 | 17 | −3 |
| Suma de archivos de precarga | 310 818 B | 284 337 B | −8,52 % |
| Worker generado | 5 317 562 B | 5 320 052 B | +2 490 B |
| Worker gzip con zlib de Node | 3 851 159 B | 3 852 359 B | +1 200 B |

Tiempos de pared en milisegundos desde la construcción de la petición local hasta leer el cuerpo del Worker. Cada casilla indica mediana y p95 de una sola serie de 31 consultas consecutivas. Incluyen SQLite en memoria. No miden CPU facturada, latencia de red ni tiempo de pintura.

| Entorno | Sin edición, base | Sin edición, candidata | Con edición, base | Con edición, candidata |
| --- | ---: | ---: | ---: | ---: |
| Node 22.24.0 | 0,4435 / 2,8511 | 0,2449 / 0,8468 | 0,4250 / 0,8045 | 0,1447 / 0,6868 |
| Node 24.24.0 | 1,0872 / 4,2193 | 0,1861 / 1,4265 | 1,2154 / 3,1511 | 0,1754 / 1,0074 |

[Base 22](evidence/etapa-04/base22.json) · [Candidata 22](evidence/etapa-04/candidate22.json) · [Base 24](evidence/etapa-04/base24.json) · [Candidata 24](evidence/etapa-04/candidate24.json) · [Navegador](evidence/etapa-04/chromium.json) · [Método y regresión](TESTS.md#etapa-04--2026-12-15)

**Límites.** El ahorro requiere clientes y API compatibles. El primer acceso y cada nueva revisión aún transportan el catálogo completo. Separar imágenes antiguas exige migración de medios y reversión verificadas. El sondeo visible sigue produciendo hasta 43 200 consultas nominales por pantalla bajo el supuesto mensual anterior, más aperturas y reintentos. No se midieron red productiva, lecturas físicas D1, coste efectivo, LCP, INP ni CLS. Las pruebas locales no certifican TV ni teléfonos físicos.
