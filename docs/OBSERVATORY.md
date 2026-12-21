# Observatorio de públicos · Etapa 17

## Decisiones previas a la implementación

El objetivo es conocer la asistencia registrada y qué parte de la programación tiene reporte. El punto 17 de la agenda se interpreta como medición descriptiva de alcance. Las visitas repetidas cuentan varias veces. El tablero no identifica personas, mide aprendizaje ni demuestra efectos causales.

Base en GitHub fc6f0e8 del PR #22. El módulo construido desde esa revisión coincide byte por byte con la fuente de Sites a435f7c del laboratorio privado v1. Se usarán los periodos, autorizaciones, identidades y controles de revisión del laboratorio y su D1. El único workflow de Pages se dispara al cambiar main o por ejecución manual. El trabajo permanece en una rama independiente.

- Riesgos de doble conteo y de pérdida al reprogramar. Identificar cada función por sede, sala, fecha y hora local, conservar su ficha al reportar y permitir correcciones bajo la revisión vigente. La sede de ensayo usa la hora de Puebla.
- El perfil es una simulación elegida por el titular. No permite delegar acceso seguro a operadores. Restringir la vista de sede y calcular resultados en servidor. No almacenar nombres de visitantes ni exportar identificadores de cuenta. Evitar fórmulas activas en CSV.
- Compatibilidad y coste. Añadir datos opcionales al documento del laboratorio al guardar. Muestra independiente, sin migración de registros de 16.1, sin cuentas adicionales ni dependencia nueva. El límite de 400 000 bytes por documento y las lecturas de D1 desaconsejan usar este formato para una red productiva.
- Reversión. Revertir por commit en rama. Si se requiere retirar la función, recuperar la versión privada 1 con autorización, mantener la base aislada y conservar las capturas. El cambio de código no deshace datos. Nunca sustituir la cartelera pública ni borrar tablas.

## Uso en el laboratorio privado v2

1. Entra al laboratorio con la cuenta titular. En el menú de administración abre **Observatorio** y pulsa **Probar con datos de muestra**. La franja indica «Muestra independiente · Datos ficticios». Los cambios se conservan en esa muestra. La semana de ejemplo queda fijada al primer acceso.
2. En **Reporte por función**, elige **Capturar** junto a una función pendiente. Comprueba la sede, la sala y la hora. Escribe el aforo disponible y las asistencias. Ambos valores son enteros. El aforo va de 1 a 100 000 y la asistencia de 0 al aforo. Pulsa **Guardar asistencia**.
3. Si se realizó sin asistentes, escribe cero. Si se suspendió, elige **Marcar cancelada** y confirma. Esto solo afecta al informe. Para rectificar, pulsa **Corregir**. Se conserva el último resultado con su número de revisión. Si otra pestaña guardó antes, recarga y revisa los valores antes de volver a editar.
4. Filtra por sede, fechas, película, ciclo o sala y pulsa **Aplicar**. Usa **Limpiar** para volver a los valores iniciales. **Descargar CSV** incluye todas las filas que corresponden a los filtros, aunque cada página solo muestre 15. El archivo usa UTF-8 con marca inicial y separador de coma.
5. **Volver a mis funciones** consulta la programación del laboratorio. Por defecto muestra siete días hasta hoy, con horario de Puebla. El máximo es de 366 días inclusive. Una función aparece cuando terminó según su duración. Si solo hay funciones futuras el listado estará vacío.

## Cómo interpretar los números

| Indicador | Cálculo y alcance |
| --- | --- |
| Asistencias | Suma de visitas de funciones realizadas. Se desglosa según la tarifa anunciada. Una misma persona que asiste dos veces suma dos visitas. |
| Ocupación | 100 × asistencias / suma de aforos de funciones realizadas. Así, las salas con mayor aforo pesan más. |
| Realizadas | Funciones con aforo y asistencia reportados, incluso con cero visitas. |
| Cobertura | 100 × (realizadas + canceladas) / total de funciones incluidas. Permite saber cuánto falta por reportar. |

El guion indica ausencia de base para el cálculo. No se atribuyen ceros a reportes pendientes. Las cancelaciones se excluyen de la ocupación. Los reportes guardados conservan la ficha original aunque se retire el periodo. Las funciones retiradas sin reporte dejan de contarse. Si se reutiliza la misma combinación de sede, sala, fecha y hora, prevalece la ficha ya registrada. No se guarda una bitácora de los valores anteriores.

## Almacenamiento y reversión

El despliegue no ejecuta una migración. En la tabla existente lab_v1, el campo opcional attendance se incorpora al guardar el primer reporte. El ejemplo utiliza otra clave por titular. La base privada permanece separada de la operación pública. Antes de cualquier reversión autorizada, exportar los reportes que se quieran conservar de ambos espacios. El CSV es un informe, no un respaldo completo. Restaurar la fuente de la v1 en una revisión nueva, verificar que la agenda y los permisos siguen disponibles y mantener la misma base. La v1 carece de vista de reportes. Para recuperarla se requiere volver a desplegar la v2 compatible. No se ejecutó una reversión alojada.
