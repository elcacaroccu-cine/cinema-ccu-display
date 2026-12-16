# Etapa 11 · Gestor de sedes y cineclubes

## Plan previo · 16 de diciembre de 2026

Sin publicar. Rama feat/etapa-11-2026-12-16 sobre c3ce2ec del PR #13. Conservar la agenda 00–20, HIS-01–19, UX y ADM. Atender MUL-01–06 con alta de cineclub y sede, varias sedes por cineclub, salas, zona y administrador inicial. Solo se autoriza la prueba local con identidades y datos ficticios. No iniciar el generador de páginas de la etapa 12.

Reutilizar SQLite, transacciones, programación, control de usuarios y servidor local de 09–10. Sin dependencias ni costes nuevos. Altas parciales, permisos cruzados, doble envío, horarios desplazados y pérdida de actividad son riesgos. Prevenirlos con validación en servidor, claves estables, revisión por ámbito y restricciones contra cambios de sala en uso. Ensayar en memoria, con perfiles adicionales sobre los dos casos anteriores, sin migrar bases reales. Revertir cerrando el proceso y revirtiendo el commit en una rama nueva. El ensayo descarta datos al salir. No usar para capturar operación.

## Incidencia de navegador y plan de corrección

La prueba HTTP simulada incluyó Origin correcto. En Chromium el primer POST real de formulario devolvió 403, con Origin null y Sec-Fetch-Site same-origin. La política no-referrer del ensayo suprimía la procedencia. Cambiar únicamente el modo de formularios locales a same-origin. Mantener la denegación de Origin nulo o externo, credenciales efímeras y la política previa para JSON. Repetir flujos de usuarios y sedes en navegador además de Node. No afecta a dist ni a los servicios públicos.

## Uso del ensayo

Con Node 22.24 o 24.24, en una terminal privada interactiva, ejecutar `node scripts/central/users.mjs`. Abrir la dirección local mostrada e ingresar como `coordinacion` con la contraseña temporal de su fila. Seleccionar **Cineclubes y sedes** y luego **Crear sede**. Indicar un cineclub nuevo o elegir uno existente, nombre, dirección, identificador sin espacios, zona horaria, sala, aforo y responsable del directorio, por ejemplo `apoyo`. No introducir datos reales.

En otro perfil del navegador ingresar como `apoyo`. Abrir la nueva sede y **Datos de la sede y salas**. Modificar dirección, aforo, añadir, pausar o reactivar salas. Para terminar, cerrar las ventanas y pulsar Ctrl+C en la terminal. El servidor escucha en la interfaz local con puerto y claves efímeros. No hay conexión al directorio institucional.

## Alcance y conservación

- Se reutilizan la lista de identidades y los permisos de la etapa 10. Solo coordinación crea sedes y cineclubes. La persona responsable debe pertenecer al directorio local de prueba y ser distinta de coordinación. La administración no se hereda entre sedes de un mismo cineclub.
- Un alta escribe en una sola transacción el cineclub si falta, la sede, el perfil, la primera sala, la cuenta responsable y el registro de la operación. En las dos sedes anteriores se conserva cada clave. El alias es único y el huso queda fijo para evitar reprogramaciones. El aforo es un entero de 1 a 100 000 en el ensayo. Las salas heredadas no tienen aforo inventado.
- Los formularios vuelven a comprobar el permiso en servidor antes de aceptar reintentos, rechazan datos imprevistos y separan la revisión de altas de red de los cambios de cada sede, los permisos y la cartelera. La confirmación se muestra una vez tras el guardado. Las funciones y copias de programación no pueden reactivar una sala pausada. Solo se permite pausar salas sin funciones vigentes ni históricas sin cancelar, manteniendo al menos una activa.
- El esquema se crea vacío solo para este ensayo. Los respaldos selectivos de programación siguen limitados al contenido de la sede. Conservar por separado perfiles y bitácoras en cualquier futuro plan de migración. No hay migración productiva, persistencia del directorio, eliminación de cineclubes ni publicación de páginas. Usar otra rama para revertir el commit si se integra. [Pruebas](TESTS.md).
