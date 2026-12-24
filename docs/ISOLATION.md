# 18.1 · Asistencia y edición por sede

## Plan previo · 22 de diciembre de 2026

Base #28, 2899165. Conservar también el cierre documental de 17.2 del #29. Regresión inicial 33/33 del laboratorio y la prueba de escala en Node 24. El Worker base coincide con la copia de Sites v5. El flujo Pages está deshabilitado en la candidata y solo apunta a main para push.

Objetivo. Cumplir los criterios pendientes de [18](SCALABILITY.md) sin activar cuentas, desplegar ni iniciar el piloto. Solo datos ficticios. Reutilizar el Worker, los validadores de calendario, los formularios de 17.2 y SQLite local. Sin dependencias o servicios nuevos. D1 necesitaría lotes atómicos, JSON de SQLite e índices. Crece el número de filas y se conserva la copia antigua. No se presupone ahorro facturado.

Diseño. Separar el catálogo común, una fila por sede y un informe por función. Usar la secuencia como marca de lectura y comprobar la última revisión del ámbito afectado dentro de la misma transacción que escribe. Los cambios comunes requieren la última versión global. Consultar la versión publicada antes de armar el contenido de la pantalla. Resolver permisos en el servidor a partir de la identidad autenticada y configuración privada. Verificar dos operadores sintéticos sin cambiar el acceso de Sites.

Riesgos. Cruce de sedes, duplicación de informes históricos, sustituciones de películas, capturas en conflicto, respuestas 204 tras un cambio de fecha, lecturas costosas y migración parcial. Repetir las cargas de 30 y 180 días, verificar errores y probar recuperación selectiva. Mantener la muestra independiente y la cuenta titular de v5.

Reversión. Cerrar el borrador o revertir los commits en orden inverso en rama nueva. No modificar la tabla anterior durante la importación. Tras cualquier uso futuro con escrituras, volver a v5 directamente dejaría cambios fuera. Antes se requiere detener escrituras, respaldar todas las tablas, reconciliar y verificar en aislamiento. No compactar a la fuerza si excede el límite anterior. Sin autorización para migrar la instancia alojada.

## Implementación candidata

**Solo en rama.** La v5 sigue en el laboratorio privado. La comparación inicial tomó el Worker de la copia de Sites en 7a7e577 y la base de GitHub del PR #28. No se han modificado la instancia alojada, los permisos de Sites, la infraestructura ni los datos reales.

### Qué guarda cada tabla

| Tabla | Datos | Criterio de edición |
| --- | --- | --- |
| lab_v1 | Copia anterior si existe | Lectura para importar. La candidata no actualiza sus filas. |
| lab_head | Catálogos comunes, cultura y revisiones del espacio del titular | Las ediciones de alcance común requieren la secuencia actual. |
| lab_venue | Una fila por titular y sede con salas, propuestas, permisos y periodos | La última modificación de la sede y la de datos comunes deben ser anteriores o iguales a la revisión del formulario. |
| lab_report | Una fila por titular, sede y función informada | Se usa la identidad histórica de fecha, hora, sala, periodo y permiso. El informe conserva la versión y los datos capturados. |

La secuencia compartida ordena los cambios. Una edición de la sede A puede avanzar la secuencia sin invalidar un formulario abierto en B. El guardado verifica de nuevo las revisiones en SQL. Cada lote usa una marca aleatoria de la operación para que una actualización rechazada no deje escrituras posteriores. Un fallo intermedio revierte el lote completo. El resultado 409 mantiene la protección frente a ediciones simultáneas de la misma sede. Aún puede haber conflicto entre dos funciones distintas de una misma sede.

Los cambios de programación, aceptación de propuestas, permisos, salas, suspensión e informes admiten la separación por sede. Las altas de sedes, cambios de ficha institucional, ediciones de catálogo, envíos de distribución y cultura pueden afectar a registros compartidos y conservan el control global. El límite de 400 000 bytes se aplica a cada documento de ámbito propio. El historial ya no se suma al catálogo. El tamaño de los catálogos comunes, el de cada sede y los lotes grandes de Coordinación siguen necesitando supervisión.

### Permisos y navegación

En ausencia de configuración compartida, cada identidad autenticada trabaja en su propio espacio privado de ensayo. El perfil de sede de la persona titular sigue siendo una simulación. En el ensayo de colaboración se utiliza la configuración privada de servidor `LAB_ACCESS`. Contiene `owner` con el identificador transformado del titular y `operators` con el mapa del identificador transformado de cada operador a una sede. Se emplea la misma función de identificación que en la v5. La prueba solo utiliza identificadores sintéticos.

Al configurar esa lista, una identidad sin asignación no puede entrar. El operador puede responder a propuestas, programar y retirar periodos y registrar asistencia en su sede. Su navegación omite los cambios de perfil y la muestra de Coordinación. Se valida también el ámbito en administración, cartelera, lobby, red, captura y exportación CSV. Suspender una sede bloquea al operador. La autoridad procede de la identidad entregada por la plataforma y la asignación del servidor. Los campos de un formulario no conceden acceso. No se han habilitado invitaciones ni una interfaz para administrar cuentas reales.

### Consultas y ahorro

Para el lobby y la cartelera, la versión se calcula con la ruta, la identidad del espacio, el contexto de acceso, el día local, la fecha seleccionada y las revisiones publicadas común y de sede. La red usa la revisión del conjunto. En una consulta sin cambios el Worker responde 204 con una consulta de metadatos antes de cargar el catálogo. Capturar asistencia no fuerza una recarga del lobby. Se mantiene el intervalo de consulta, por tanto se sigue pagando el coste de una solicitud y del trabajo de resolverla cuando corresponda. Los cambios editoriales comunes pueden invalidar más de una vista.

### Conversión y recuperación

El primer acceso al espacio importa el formato anterior al nuevo esquema en un lote condicionado, incluida la muestra en su espacio independiente. Las claves duplicadas interrumpen la operación sin dejar una importación parcial. Se preservan los identificadores de las sustituciones y el tratamiento del formato anterior. El lector consulta las filas del periodo solicitado o el historial vinculado al programa en edición.

La herramienta local [recovery.mjs](../scripts/lab/recovery.mjs) toma una copia de la programación y los informes de una sede. Verifica formato, titular, sede, suma de control, compatibilidad de catálogo y secuencia de destino antes de reponerla. La suma detecta alteraciones accidentales. Solo se deben usar copias de procedencia confiable. No se expone ninguna ruta de restauración en el Worker. La prueba compara el contenido recuperado y el de una vecina cuando existe. No cubre la pérdida de toda la base, los archivos de R2 ni una restauración remota.

## Resultados en aislamiento

Se conservan los [resultados originales](SCALABILITY.md). Cada captura de 18.1 se envió al Worker en memoria como formulario y se verificó el recuento CSV y el contenido de las filas. El perfil de cuatro funciones diarias por sede reproduce el de 18. El ensayo de seis meses usa 180 días. No se reprodujeron seis meses de tráfico de usuarios.

| Sedes | Días | Capturas que cabían en v5 | Guardadas en la candidata | Conflictos entre sedes antes → ahora |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 30 | 120 | 120 / 120 | Dos ediciones de la misma sede, un 409 en ambas versiones |
| 2 | 30 | 240 | 240 / 240 | 1 → 0 |
| 10 | 30 | 1 150 | 1 200 / 1 200 | 9 → 0 |
| 25 | 30 | 1 089 | 3 000 / 3 000 | 24 → 0 |
| 50 | 30 | 989 | 6 000 / 6 000 | 49 → 0 |
| 2 | 180 | 1 182 | 1 440 / 1 440 | Solo historial ampliado |

Los conflictos se midieron en una ronda simultánea de edición de horarios y precio sobre una misma revisión inicial por tamaño, una petición por sede y una identidad de Coordinación con perfiles simulados. La prueba independiente con dos identidades de sede comprobó tanto escrituras de cartelera como de asistencia. No se crearon cuentas alojadas. Se recuperaron 120 informes en una sede en cada caso mensual y 720 en el ensayo ampliado. Se comprobaron por contenido junto con la programación y la conservación de la sede vecina.

| Sedes | Clientes | Consultas de versión por ráfaga | Consultas de documentos por ráfaga antes → ahora | Máximo de cinco ráfagas en ms, Node 22 / 24 | p95 de lectura sin cambios en ms, Node 22 / 24 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 2 | 2 → 0 | 1,109 / 1,578 | 2,133 / 2,275 |
| 2 | 4 | 4 | 4 → 0 | 6,506 / 4,722 | 0,761 / 2,121 |
| 10 | 20 | 20 | 20 → 0 | 8,839 / 8,188 | 3,325 / 0,848 |
| 25 | 50 | 50 | 50 → 0 | 17,151 / 15,527 | 1,935 / 2,006 |
| 50 | 100 | 100 | 100 → 0 | 54,929 / 34,258 | 2,774 / 7,456 |

El p95 usa las 30 lecturas individuales previas a la captura, tras tres de calentamiento. Los tiempos varían con la carga. En 50 sedes el p95 individual de Node 24 subió de 2,004 a 7,456 ms mientras el máximo por ráfaga bajó de 215,814 a 34,258 ms. No se garantiza una mejora de latencia en todas las rutas. El conteo SQL mide consultas y columnas pedidas, no páginas físicas, coste ni tiempo del proveedor. Los 4,32 millones de sondeos mensuales estimados para 50 sedes se mantienen bajo el supuesto de 18.

### Condiciones antes de un piloto

1. Validar en un entorno privado autorizado los lotes transaccionales de D1, el tamaño por petición y respuesta, los índices, la carga de catálogos con medios y la recuperación desde una copia independiente. Ensayar un corte de escrituras durante la importación y verificar que la tabla anterior no cambie. No ejecutar v5 y la candidata en escritura simultánea.
2. Confirmar la identidad suministrada por el alojamiento y el acceso por sede con cuentas de ensayo autorizadas. No ampliar la audiencia del laboratorio sin autorización. Configurar y validar las asignaciones antes de habilitar operadores.
3. Medir las pantallas físicas y los costes observados. Los resultados de este documento proceden de SQLite local y no certifican la plataforma remota. El piloto permanece pendiente.

[Evidencia Node 22](evidence/isolated-v22.json) · [Evidencia Node 24](evidence/isolated-v24.json) · [Procedimiento y pruebas](TESTS.md).

## Validación privada autorizada · 23 de diciembre de 2026

Base de código del PR #30 en 90be551. Alcance restringido al laboratorio, con D1 DB, sin cambiar la audiencia, la cartelera pública, las cuentas o las ramas principales de GitHub. Antes de la publicación hay un titular sin operadores autorizados y dos filas anteriores. El lector de Sites acorta los documentos extensos. No considerarlos una exportación integral. Conservar las filas anteriores, cotejar revisiones y probar el guardado solo en la muestra ficticia si es posible. Sin servicios nuevos. La comparación de permisos de dos cuentas alojadas requiere una segunda identidad ya autorizada. Antes de revertir revisar las escrituras según el procedimiento anterior.

### Resultado de la publicación privada

**Versión 6 publicada el 23 de diciembre de 2026.** La candidata del PR #30 se instaló en el laboratorio privado. La revisión de Sites corresponde a `085e9e79b81aab2fe673b99945f486318f877c60`. Sustituye el estado anterior de la candidata en rama. Se mantuvo la audiencia de la v5, con una única cuenta titular. Ningún cambio en la cartelera pública, usuarios, variables de entorno o la rama main de GitHub.

El primer acceso convirtió las estructuras previas. El lector de D1 mostró dos filas de lab_v1 antes y después. Coincidieron las revisiones y las porciones visibles de los documentos. El lector acorta ambos documentos antiguos, por lo que esta inspección no sirve como copia integral. Los registros nuevos se pudieron revisar completos. Las dos revisiones de partida se conservaron en sus ámbitos correspondientes y la muestra quedó separada.

La validación en Chrome utilizó el formulario de corrección de dos informes de la muestra independiente. Ambos guardados partieron de la misma revisión. Se conservaron cifras y aforos y se incrementaron las revisiones. Un intento posterior con un formulario anterior de la misma sede produjo el aviso de conflicto. No se corrigieron informes ni se editaron funciones fuera de la muestra.

**Pendiente de verificación entre cuentas.** La audiencia solo contiene al titular y la asignación compartida no está configurada. El cambio de perfil de la interfaz permite ensayar una sede con esa misma identidad. Los resultados con operadores distintos siguen siendo locales. Para una verificación de permisos alojada se necesita una segunda identidad autorizada, una asignación explícita a la sede de prueba, la configuración privada del servidor y sesiones separadas. Comprobar la lectura y escritura permitidas, la denegación en la otra sede, el alcance de la exportación CSV y la revocación sin modificar la cartelera pública. No se enviaron invitaciones ni se concedieron permisos.

Reversión. La v5 puede ignorar las escrituras en las nuevas tablas. Detener primero las ediciones, conservar ambas estructuras y extraer los cambios desde la revisión de corte, incluida la muestra. Solo después de verificar una copia reconciliada en aislamiento y obtener autorización para el despliegue, restaurar una versión compatible. La reversión no se ejecutó. [Evidencias](TESTS.md).

## 24 de diciembre de 2026 · Preparación de la prueba de permisos

Objetivo. Ensayar lectura, escritura, exportación y revocación en ambas sedes ficticias de 18.1, sin copiar usuarios, expedientes ni permisos de producción. Se conserva la aplicación v6. Solo se modifica la prueba local con Node y SQLite en memoria. Sin dependencias nuevas ni cambios de esquema.

Riesgo. La autorización para visitar el sitio no otorga un rol compartido. El identificador de una invitación y el correo no sirven para deducir el identificador autenticado dentro del laboratorio. No inferir identidades por el orden de llegada. Comprobar la correspondencia de cada sesión antes de activar la asignación privada. Hasta entonces, cada visitante que entre dispone de un espacio de ensayo propio.

Reversión. Revertir el cambio de pruebas en rama mediante un commit nuevo. La retirada de visitantes se gestiona por separado en la audiencia privada, únicamente bajo autorización. Si se activa la colaboración, revocar también la asignación en el servidor y comprobar la denegación con las sesiones previas. Conservar el acceso del titular y los datos.
