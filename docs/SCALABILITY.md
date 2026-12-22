# Etapa 18 · Crecimiento de la red

## Decisiones previas

La pregunta es si una programación mensual con asistencia puede sostenerse al añadir sedes. Reutilizar el Worker de laboratorio v5, su adaptador local D1 con SQLite en memoria, el calendario, las capturas del Observatorio y el almacén relacional de ensayo. Solo código de prueba y documentación. No cambiar contratos, datos, dependencias, límites o versiones alojadas. Sin compras, alta de servicios ni solicitudes externas.

Probar 1, 10, 25 y 50 sedes, dos salas, dos horarios diarios por sala y 30 días de capturas individuales. Comprobar el tamaño real serializado, el primer rechazo, la integridad de la última escritura válida, lecturas de lobby y red, tiempos locales, registros en conflicto y recuperación de una sede. El umbral de prueba para sostener el mes es que se guarde el 100 % de sus informes sin pérdidas. Es una carga de referencia, no una promesa sobre el número de sedes.

Riesgos. Una revisión por titular puede provocar conflictos entre sedes distintas. La respuesta sin cuerpo puede leer todo el catálogo. Una fixture pequeña subestima el peso de los materiales. Usar consultas internas, identidades ficticias y almacenamiento desechable. No extrapolar latencia local a la infraestructura ni convertirla en tiempo de pantalla. Reversión por commit inverso en otra rama. No hay migración, proceso persistente ni necesidad de restaurar datos alojados.

## Resultado del 22 de diciembre de 2026

**Sin despliegue.** La v5 admite el mes de ensayo de dos sedes. No se recomienda abrir un piloto con operadores reales. La escritura de una sede puede invalidar el formulario de otra, el vínculo de datos sigue siendo la cuenta titular y el historial deja de caber incluso con dos sedes. El control relacional se ejecutó por separado.

### Capacidad del Observatorio

Cada sede programa dos películas ficticias compartidas, cada una en una sala, con dos horarios diarios. Cuatro informes diarios por sede. Un ciclo, una lectura, identificadores de 36 caracteres para ofertas, permisos y programas, sin archivos ni sinopsis extensas. El periodo comprende los 30 días anteriores y otros 30 a partir de hoy en Puebla. Se añadió la escala de dos sedes prevista en la agenda y se repitió con 180 días anteriores y permiso suficiente para el periodo ampliado.

| Sedes | Días solicitados | Bytes sin informes | Bytes necesarios en total | Informes que caben / requeridos | Días completos | Bytes tras la última alta válida | Siguiente alta |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 30 | 2 608 | 42 807 | 120 / 120 | 30 | 42 807 | Mes cubierto |
| 2 | 30 | 3 957 | 84 356 | 240 / 240 | 30 | 84 356 | Mes cubierto |
| 10 | 30 | 14 749 | 416 748 | 1 150 / 1 200 | 28 | 399 958 | HTTP 413 |
| 25 | 30 | 34 984 | 1 039 983 | 1 089 / 3 000 | 10 | 399 754 | HTTP 413 |
| 50 | 30 | 68 709 | 2 078 708 | 989 / 6 000 | 4 | 399 979 | HTTP 413 |
| 2 | 180 | 3 957 | 486 356 | 1 182 / 1 440 | 147 | 399 918 | HTTP 413 |

Medición UTF-8 de JSON completo con asistencia 45 y aforo 100. Se generaron los registros con el calendario de la v5, se calculó el punto de corte por tamaño y se precargó hasta un registro antes. Se envió al Worker el último formulario admisible y, cuando quedaban registros, el siguiente. Se comprobó la igualdad de todos los informes aceptados y la conservación exacta del documento y revisión tras los cuatro rechazos por ejecución. Los totales sobre 400 000 bytes se calcularon en memoria. No se enviaron miles de formularios ni se agotó un servicio alojado. La capacidad varía con los textos, los periodos, las altas y el historial.

### Edición y consulta

En cada tamaño se alternó el precio de una película 30 veces. El lobby de la sede modificada recibió la nueva versión y el precio correcto. En los casos multisede, el de la sede vecina conservó la versión y respondió 204. Al guardar a la vez desde la misma revisión, una sola petición recibió 200. Las demás recibieron 409 y se comprobó que el cambio aceptado permaneció guardado sin modificar las películas vecinas.

| Sedes | Peticiones en la misma revisión | Conflictos 409 | Lecturas de documento por ráfaga de pantallas sin cambios |
| ---: | ---: | ---: | ---: |
| 1 | 2 | 1 | 2 |
| 2 | 2 | 1 | 4 |
| 10 | 10 | 9 | 20 |
| 25 | 25 | 24 | 50 |
| 50 | 50 | 49 | 100 |

Son colisiones intencionadas con una sola identidad y dos ventanas de la misma sede en el caso individual. En los demás se utilizó una ventana por sede. La proporción de conflictos en uso cotidiano sigue sin medirse. Los perfiles simulados de una cuenta tampoco prueban la colaboración entre cuentas.

### Tiempo local en milisegundos

Cada celda muestra el percentil 95 de Node 22 / Node 24. Se midió hasta consumir el cuerpo de la respuesta, con 30 muestras por ruta tras tres de calentamiento. Para editar se cronometraron 30 pares de guardado y lectura inmediata. Cada ráfaga lanzó dos consultas por sede con Promise.all en un mismo proceso. Se muestra el máximo de cinco ráfagas, equivalente al p95 por rango superior en esa muestra.

| Sedes | Lobby 200 | Lobby 204 sin informes | Lobby 204 con los informes admitidos | Red 200 | Red 204 | Guardar y leer lobby | Ráfaga 204 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 12,68 / 6,64 | 4,66 / 4,79 | 2,82 / 3,42 | 6,63 / 2,91 | 3,18 / 3,67 | 22,91 / 12,86 | 2,45 / 3,05 |
| 2 | 4,23 / 7,50 | 2,06 / 1,20 | 4,06 / 1,78 | 2,15 / 5,67 | 2,15 / 3,29 | 23,28 / 7,47 | 5,98 / 1,55 |
| 10 | 48,20 / 8,44 | 4,96 / 2,93 | 8,07 / 15,10 | 4,94 / 4,18 | 3,94 / 3,69 | 6,27 / 12,50 | 33,31 / 16,69 |
| 25 | 5,57 / 4,60 | 2,37 / 6,16 | 8,14 / 5,28 | 4,45 / 5,11 | 3,59 / 5,10 | 7,38 / 8,99 | 58,77 / 60,04 |
| 50 | 8,05 / 4,02 | 2,93 / 2,00 | 8,20 / 16,47 | 10,98 / 12,64 | 15,10 / 13,85 | 8,01 / 7,50 | 155,81 / 215,81 |

Hay variabilidad, incluido el p95 de 48,20 ms en diez sedes. Las cifras no establecen un nivel de servicio ni una ventaja de un runtime. El intervalo de consulta de 30 segundos puede añadir hasta un ciclo en condiciones normales, además de la red y el renderizado. No se midieron la demora física del televisor, la suspensión, el consumo del proveedor ni la concurrencia distribuida.

### Presupuesto de consultas

Proyección del supuesto de [arquitectura, sección 6](MULTISITE_ARCHITECTURE.md). Dos pantallas por sede durante 12 horas diarias, 30 días, consulta cada 30 segundos y tres respuestas completas por pantalla al día incluidas en las consultas. Los tamaños de HTML y JSON son mediciones sin compresión. Las columnas mensuales son estimaciones decimales con el documento inicial constante. El Worker lee el documento común antes de decidir si responde 204. No se contabilizan cabeceras, medios, estáticos, tráfico de administración, reintentos ni facturación.

| Sedes | Agenda de red, bytes | Consultas de lobby al mes | Cuerpos de lobby, MB al mes | JSON inicial leído, GB al mes |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 620 | 86 400 | 0,59 | 0,23 |
| 2 | 1 141 | 172 800 | 1,18 | 0,68 |
| 10 | 5 309 | 864 000 | 5,91 | 12,74 |
| 25 | 13 124 | 2 160 000 | 14,78 | 75,57 |
| 50 | 26 149 | 4 320 000 | 29,56 | 296,82 |

La última columna multiplica bytes del documento por consultas. Representa trabajo lógico sobre datos y crecería con el historial. El cliente recibe cero bytes de cuerpo en 204. En [worker.js](../scripts/lab/worker.js) se observa la lectura anterior a la comparación de versiones. [program.js](../scripts/lab/program.js) recorre los programas para cada proyección.

### Recuperación y decisión

El prototipo de [almacén central](../scripts/central/store.mjs) programó 120, 240, 1 200, 3 000 y 6 000 funciones en SQLite. Usó una obra con dos versiones, dos salas y dos horarios por sala. Se observó uso de índice en el plan de consulta y respuesta vacía al cursor vigente. En cada tamaño se respaldó una sede, se canceló una función y se restauró la sede. Coincidieron su vista del día salvo el incremento de revisión, el recuento global y la vista de la sede vecina cuando existía. Integridad correcta y cero referencias rotas. El manifiesto ocupó 25 900 bytes en cada caso. La restauración se midió una vez por tamaño y runtime, entre 1,658 y 4,003 ms. Este ensayo cubre funciones en memoria, sin asistencia, almacén de objetos ni restauración del proveedor.

Prioridades previas al piloto, pendientes de implementación y nueva validación.

1. **Bloqueante.** Separar los informes por sede y función, conservar sus identificadores históricos y comprobar la migración por recuento y contenido. Repetir los casos de 30 y 180 días y restaurar también la asistencia sin afectar a otra sede.
2. **Bloqueante.** Usar permisos de cuentas independientes y revisión por sede. Exigir que dos ediciones independientes se guarden y que un conflicto sobre la misma función se comunique sin sobrescritura.
3. **Alto impacto.** Comprobar una versión ligera por sede, día y vigencia antes de construir la cartelera. Repetir las ráfagas y medir costes y visibilidad en pantallas autorizadas antes de fijar metas operativas.

[Evidencia Node 22](evidence/scale-v22.json) · [Evidencia Node 24](evidence/scale-v24.json) · [Reproducción y límites](TESTS.md). Conservar la v5 privada. La etapa 19 no se inició.
