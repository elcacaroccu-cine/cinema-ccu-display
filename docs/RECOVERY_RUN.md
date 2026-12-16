# Etapa 02 · Recuperación integral · 16 de diciembre de 2026

## Plan previo y límites

Excepción autorizada por el responsable el 16 de diciembre de 2026. Preparar una exportación temporal, exclusiva de la cuenta propietaria y de solo lectura en Sites 24 (`f63a5660ebbe738245bb15fc6f45e517c26bf4e4`). Ensayar antes en un sitio independiente privado con datos inventados, probar recuperación, retirar la exportación y comprobar el retorno al código previo. No tocar main, cuentas, programación real, esquema ni archivos de operación. Sin publicación de la candidata del PR #12. No conservar copias de datos personales en el repositorio.

HIS-10–16, HIS-19, MUL-02/04. Dependencias de la identidad administrada, las cuatro tablas D1 y el inventario paginado R2, incluidas versiones y metadatos. Riesgos de cambios durante la lectura, filas voluminosas, sesiones vencidas, descargas incompletas, consumo de memoria y exposición del respaldo. Rechazar una exportación incoherente, acotar lecturas, validar contra el origen y comprobar los bytes recuperados. Archivo privado en el equipo de la cuenta propietaria. Sin proveedores adicionales. Detener el proceso si no se valida la identidad. Reversión mediante retirada de los cambios temporales en una nueva versión del mismo origen, conservando sus recursos y el acceso previo.

## Resultado observado · revisión 153

Se cubrieron los cuatro controles técnicos del corte. La custodia permanente del archivo descargado requiere confirmación del titular. Sigue bloqueada la publicación de la candidata.

| Control | Evidencia | Alcance |
| --- | --- | --- |
| Protección | Relectura de GitHub, reglas 29728507 y 29728566 activas, sin excepciones de actor | main exige PR, sin mínimo de aprobaciones, sin borrado ni actualización forzada. Dos ramas históricas bloqueadas. main sigue en bd40330. |
| Ensayo autenticado | Sites privado independiente, cuenta propietaria autenticada por el proveedor, D1 y R2 propios | Alta y lectura ficticias en las cuatro tablas, carga y recuperación de un medio, control de metadatos y restauración temporal de 6 entradas, 3 161 bytes. Denegaciones, roles y revocación probados con identidades simuladas localmente. No hubo segunda cuenta física. |
| Copia lógica D1 y R2 | Versión temporal 25, revisión 153, 147 304 917 bytes | 1 catálogo, 41 versiones anteriores, 2 miembros, 41 entradas de auditoría y 7 objetos. Inventarios cotejados antes y después de leer, paginación y control de versiones. No es una instantánea transaccional entre servicios. Excluye secretos e identidades externas. |
| Recuperación | 52 entradas del ZIP real, leídas con CRC y restituidas en una base IndexedDB nueva, releídas con tamaño y SHA-256 y eliminadas de la base temporal | Recuperación de bytes y JSON. La reconstrucción relacional en SQLite con claves foráneas y archivos se probó con datos ficticios. No se importaron datos de personas en el laboratorio ni se sobrescribió producción. |

Los primeros dos intentos se detuvieron ante respuestas 404 intermedias durante la puesta en servicio. Solo el tercero alcanzó la verificación. El navegador indicó inicio de descarga en el equipo del titular. No proporcionó la ruta ni comprobación del archivo final en disco. Conservar en almacenamiento privado cifrado además de una copia independiente y verificar ambas antes de depender de ellas.

## Retirada ya ejecutada

La excepción fue exclusiva para la recuperación. El servidor temporal 25 (5dfd07b) exigía identidad propietaria, origen y plazo. No hay importación de estos módulos en el Worker habitual. Se publicó la versión 26 (0d9ac60) desde el árbol original de 24. Ambas versiones comparten el árbol Git `843b68a28a54ad0c6513683a714747256ab17955` y el SHA-256 de archivo publicado `6642514e6309826197b0fd2a16d9a891b2c372f37f0c922c3973c7ce38be7872`. En una pestaña nueva la ruta retirada mostró «No encontrado». No se fusionó ningún PR ni se cambió el código de la candidata pública. No volver a activar la versión temporal como reversión.

## Recuperar en frío

En un equipo privado y sin red, comprobar el ZIP, extraer en un directorio nuevo fuera del repositorio y ejecutar con Node 22.24 o 24.24 desde esta rama:

```sh
node scripts/ops/export/unpack.mjs "/ruta/extraida" "<sha256 de inventario.json guardado por separado>" "/ruta/nueva"
```

Verificar que se informa integridad correcta y cotejar conteos y medios. La herramienta rechaza inventarios alterados y destinos preexistentes. Requiere espacio para varias copias. Mantener fuera de Git el ZIP, su inventario y los directorios generados. Una recuperación sobre los servicios reales requeriría autorización, un nuevo corte y ensayo de migración con control de escrituras. Para retirar las herramientas, revertir el commit en otra rama, revisar y conservar los respaldos y protecciones de manera independiente.
