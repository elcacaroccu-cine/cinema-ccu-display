# Etapa 13 · Distribución de películas y ciclos

## Plan previo · 17 de diciembre de 2026

**Sin publicación.** Rama `feat/etapa-13-distribucion-2026-12-17` sobre 871663b del PR #17. Mantener el protocolo, la agenda 00–20, los controles de 11.2, las páginas de 12 y los requisitos históricos. No cambiar el código desplegable, las automatizaciones ni la infraestructura. No iniciar la etapa 14.

- Alcance de ensayo. Coordinación registra fichas y correcciones editoriales, selecciona una obra o un ciclo ordenado y lo ofrece a una o varias sedes. Cada sede responde por separado. Retiro editorial por destino con historial. La ficha no incluye copia audiovisual, autorización de exhibición ni publicación. Sin escribir programas, precios, salas ni funciones.
- Dependencias. MUL-01–03, MUL-05–06, HIS-01–03 y HIS-11–14. Usar catálogo y revisiones inmutables de 09, cuentas y roles de 10, perfiles de 11, copia de red de 11.2, cartelera de 12 y el servidor de ensayo. Sin dependencias ni servicios nuevos. Coste local de filas, formularios, historial y copias de SQLite.
- Riesgos. Filtración de propuestas privadas, cambios editoriales retroactivos, destinos duplicados, reenvío de formularios y respuestas vencidas. Verificar permisos en cada operación, fijar revisiones, usar transacciones e identificar solicitudes repetidas. Registro de distribución separado de la actividad de programación.
- Compatibilidad. Extensión opcional del esquema de ensayo. La copia de red de 11.2 valida un inventario exacto. Ensayar tanto la variante previa como la ampliada, rechazar extensiones parciales y comprobar la restauración real de la base ficticia antes de entregar.
- Reversión. Detener el servidor temporal. Conservar una copia íntegra de cualquier ensayo persistente por separado. Revertir los commits de 13 en orden inverso en una rama nueva y comprobar las pruebas contra una copia anterior compatible. Nunca borrar tablas para simular una reversión. Las propuestas de 13 requieren el lector ampliado. Ningún cambio en D1, R2, catálogo o usuarios reales.

## Pruebas previstas

Verificar distribución de una obra y de un ciclo, respuestas independientes, sedes ajenas, usuarios suspendidos, reintentos, conflicto, retiro, cambios de revisión, cartelera inalterada, respaldos de ambas variantes, navegación adaptable y regresión en Node 22 y 24.

## Uso en la rama · 18 de diciembre de 2026

**Solo en el servidor temporal.** Desde la raíz, ejecutar `node scripts/central/users.mjs` en una terminal privada con Node 22 o 24. Usar la dirección local mostrada y las cuentas de prueba en perfiles de navegador separados. Las claves se generan al arrancar. No compartir la terminal. Ctrl+C cierra el proceso y descarta la sesión.

1. En `coordinacion` abrir **Distribución cinematográfica**. Registrar fichas con título y año. El ejemplo inicial incluye *El río de papel*. La detección de posibles duplicados compara título normalizado y año entre las revisiones vigentes.
2. En **Nueva propuesta** elegir una película sin nombre de ciclo o de dos a diez películas con nombre, en el orden deseado. Seleccionar de una a veinte sedes. El servidor valida la operación completa antes de confirmarla. Las sedes nuevas no heredan envíos anteriores.
3. En `operador` para la sede A o `admin-demo-b` para la B abrir **Propuestas** junto al nombre de la sede. Aceptar o rechazar. Cada sede responde una sola vez. Los perfiles de Dulcería y Consulta no ven las bandejas.
4. En coordinación, pulsar **Actualizar propuestas** y consultar **Seguimiento**. Para retirar una propuesta en una sede, abrir **Retirar para esta sede**, marcar la casilla y confirmar. Se conserva la respuesta histórica. Una corrección de ficha requiere una nueva propuesta para llegar a los destinatarios.

## Decisiones y límites

- Cada envío conserva el orden y las revisiones de las fichas por referencia. La sede ve únicamente la propuesta dirigida a ella. No se comparten listas de miembros ni respuestas de otras sedes.
- Se validan los permisos de nuevo dentro de cada transacción. Repetir una solicitud con la misma clave y contenido devuelve la revisión registrada. Un contenido distinto con esa clave o un formulario vencido devuelve 409. Actualizar y revisar antes de reenviar. El formulario de ensayo no guarda borradores.
- La bitácora conserva actor, solicitud, huella, fecha, operación, referencias y revisión de cada cambio confirmado. La revisión central cambia también ante respuestas locales. Las revisiones de bandeja solo avanzan por entregas y decisiones propias. El retiro editorial no cancela funciones ni gestiona derechos.
- La copia integral de red incluye `offers`, `offer_films`, `deliveries` y `distribution_log`. La verificación compara el inventario exacto con el modelo anterior o ampliado. El respaldo de programación individual conserva su alcance anterior.
- El ensayo carga el catálogo y el historial completos. Antes de un piloto hay que resolver derechos, entrega de materiales, coincidencias de título y año, permisos reales, paginación y pruebas físicas. Los límites por propuesta son provisionales.
- La muestra HTML entregada por separado es un recorrido ficticio de dos sedes con decisiones precalculadas. No contiene acceso al servidor ni se usa para validar permisos.
