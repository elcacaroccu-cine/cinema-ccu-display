# Etapa 12 · Generador de carteleras por sede

## Plan previo · 17 de diciembre de 2026

Trabajo aislado en feat/etapa-12-carteleras-2026-12-17 desde d4414a0 del PR #16. Mantener la versión 29 de Sites, la puerta de publicación cerrada y la agenda 00–20. Sin servicios, credenciales externas, migraciones ni cambios en main, Pages o flujos. Sin distribución de películas ni gestión de derechos de las etapas 13–14.

- MUL-01–03, MUL-05–06, HIS-01–03, HIS-05–07, HIS-11–13, HIS-17 y HIS-19. Una plantilla para cada alias, vinculada a la sede y al cineclub. Consultar por día, generar una vista de lobby, enlazar ambas desde la administración y reflejar cambios sin copiar carteleras. Una sede sin programación tendrá su propia página vacía.
- Reutilizar las transacciones, proyecciones, roles, datos de ensayo, validadores, identidad visual y servidor local de 09–11. Evitar datos de otra sede, imágenes privadas, fechas de otra zona, inyección de HTML, vistas obsoletas y asignación de administradores por URL. Solo lectura y permisos comprobados en cada solicitud de ensayo. No habilitar acceso público real ni dar por autorizados derechos de exhibición.
- Medir peso, tiempo de respuesta, compatibilidad y separación de datos con ensayos locales en Node y navegador. Sin dependencias nuevas de ejecución. Preparar una muestra descargable de las páginas generadas con datos ficticios para revisión sin conexión.
- Reversión. Detener el proceso local, descartar la muestra si se desea y revertir los commits de 12 en una rama nueva. Comparar el Worker reconstruido con 11.2 y repetir pruebas. No hay nuevo esquema ni datos reales que revertir.

## Resultado y uso

**Sin publicar.** La etapa 12 crea páginas de consulta en el servidor local de ensayo de las etapas 10 y 11. Se generan al pedirlas a partir de la sede registrada. El alta no copia programación ni requiere crear carpetas. La muestra independiente es una fotografía interactiva de datos ficticios, sin editor ni sincronización.

1. En una terminal privada, ejecutar `node scripts/central/users.mjs` con Node 22 o 24. Usar la dirección de bucle local y la clave temporal que aparecen en esa terminal. No compartir, registrar ni reutilizar las claves.
2. Como `coordinacion`, abrir **Cineclubes y sedes** y seguir **Ver cartelera** o **Ver lobby**. También se accede desde la ficha de una sede autorizada. Una nueva sede sin programación aparece vacía. No hay un editor nuevo de películas en esta entrega.
3. En la consulta, elegir 18 de enero de 2027 para comparar los ejemplos. En `/cartelera/demo-a/?fecha=2027-01-18` se presentan las dos salas con tres horarios. En `/cartelera/demo-b/?fecha=2027-01-18` se presentan dos horarios a $25. **Pantalla de lobby** cambia de modo. Sin fecha en la dirección, la vista sigue el día local. Una fecha explícita sigue fija.
4. Para ver un cambio, abrir otra sesión con la administración de esa sede, editar la dirección y guardar. Volver a la vista visible. El intervalo de consulta es de 30 segundos. Detener el proceso con Ctrl+C elimina los datos en memoria.
5. Para crear la muestra en un archivo nuevo fuera del repositorio, ejecutar `node scripts/central/pages-sample.mjs ../Cinema_CCU_Carteleras_12.html`. Abrir el HTML en un navegador con JavaScript. **Cambiar de sede** conserva fecha y modo. Las tres fechas representan el 18–20 de enero de 2027. El reloj sigue la hora real de la zona correspondiente.

## Diseño, límites y verificación

- El servidor valida el permiso de coordinación o la asignación activa de la sede antes de consultar datos o devolver 204. Los perfiles sin acceso y los alias desconocidos reciben 404. Los permisos de medios siguen siendo independientes. Solo Administración y Programación locales ven archivos asociados a las funciones de ese día. Se exige coincidencia de sede, fecha, identificador y huella. Una imagen ausente o no autorizada se sustituye por una ilustración CSS. La muestra incorpora una sola copia del símbolo institucional fuera del catálogo.
- La misma plantilla agrupa horarios compatibles por película, revisión, sala, versión, tarifa y cartel. Consulta y lobby no incluyen controles de gestión. La vista del lobby rota fichas cada 12 segundos con pausa, avance y retroceso. Si el usuario prefiere movimiento reducido, empieza en pausa.
- La huella identifica modo, fecha, sede y contenido visible. Una consulta sin cambios devuelve 204, aunque el servidor recalcula la proyección. Un cambio recarga la vista al salir del formulario en el siguiente sondeo. Una denegación retira la página. Una desconexión conserva la última información visible con aviso y difiere la detección de revocaciones hasta recuperar conexión. Las pestañas ocultas dejan de sondear y comprueban al volver.
- El ensayo no replica el lobby completo de Sites ni convierte las rutas en enlaces públicos. No hay persistencia tras el cierre, permisos reales, caché pública ni disponibilidad distribuida. Verificar en piloto textos extremos, cinco horarios, teléfonos y TV reales, escala, costes y perfiles de publicación. Mantener los controles de 11.2 y el bloqueo de salida. Para revertir, aplicar el plan previo en orden inverso de commits.
