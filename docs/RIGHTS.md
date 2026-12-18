# Etapa 14 · Autorizaciones de exhibición

## Plan previo · 18 de diciembre de 2026

**Sin publicar.** Rama `feat/etapa-14-derechos-2026-12-18` desde cce54e9 del PR #18. Ensayo local con registros y referencias ficticias. Conservar la agenda 00–20, HIS-01–19, el bloqueo de publicación y la separación entre coordinación y sede. No iniciar 15.

- MUL-01–03, MUL-05–06, HIS-01–03, HIS-05–07 y HIS-11–14. Una propuesta aceptada no concede permiso. Coordinación registra por obra y revisión, sede, versión, sala, fechas locales, modalidad de entrada y número de funciones. Programación o administración local elige horarios y precio dentro de esa cobertura. Retiro de propuesta, revocación y vencimiento deben impedir nuevas reservas y ocultar funciones y carteles sin borrar el historial.
- Dependencias. Catálogo, periodos y transacciones de 09, roles de 10, salas de 11, copias integrales de 11.2, páginas de 12 y entregas de 13. Usar SQLite de ensayo, sin proveedores, migraciones productivas ni paquetes nuevos. Coste de filas por permiso, función e historial, validación de lecturas y copias.
- Riesgos. Reenvío, doble consumo, confusión de revisiones o sedes, horarios sin permiso, enlace directo al póster, referencias privadas, visualización obsoleta y restauraciones. Validar en servidor y en una sola transacción. Mantener compatibilidad de copias anteriores y aislar los permisos sintéticos de los ejemplos originales.
- Validación. Dos motores, Node 22 y 24, conflictos, límites, retirada, aislamiento, fecha de la sede, recuperación local, consultas y exclusión de datos sensibles. No constituye verificación de contratos, reproducción audiovisual ni autorización jurídica.
- Reversión. Detener el proceso de ensayo. Separar cualquier copia de red ampliada. Revertir los commits de 14 en orden inverso en una rama nueva y abrir con ella un corte anterior compatible. No eliminar tablas ni restaurar programación para intentar anular revocaciones. Repetir pruebas y comparar el Worker. No hay escritura en producción.

## Operación del ensayo

Ejecutar `node scripts/central/users.mjs` en una terminal privada con Node 22 o 24. Abrir la dirección local en perfiles separados con las claves temporales. Cerrar con Ctrl+C descarta los datos. No usar información real.

1. Coordinación envía una película o ciclo desde **Distribución cinematográfica**. La sede acepta desde **Propuestas**. El título queda pendiente de permiso.
2. En **Derechos de exhibición**, coordinación elige la propuesta aceptada y registra versión, sala, titular, folio y partida, fechas, modalidad de entrada y cupo. Elige una versión del catálogo o escribe una nueva. Una etiqueta nueva no verifica duración, idioma ni archivo. El nombre del titular y el folio se reservan a coordinación.
3. La sede abre **Derechos** desde su inicio. Administración o Programación elige un día o un periodo diario de hasta 366 días, uno a cinco horarios distintos separados por comas y precio en MXN. Por ejemplo, dos horarios en un día consumen dos funciones. El periodo entero se confirma o se rechaza. El precio cero requiere modalidad gratuita o mixta.
4. Consultar la fecha elegida en la cartelera y el lobby. Coordinación puede revocar el permiso con motivo y confirmación. La siguiente consulta retira las funciones, el cartel y las referencias de próxima fecha. Al retirar la propuesta editorial se bloquea la misma cobertura.
5. Para reproducir el recorrido, ejecutar `node scripts/central/rights-sample.mjs ../Cinema_CCU_Derechos_14.html` con una ruta nueva fuera de Git. El HTML muestra cinco estados calculados con el servidor de datos ficticios y enlaces internos. No envía datos.

## Decisiones y límites

- Registro de condiciones declaradas por coordinación. No verifica autenticidad, titularidad ni alcance jurídico. No se almacenan documentos ni se distribuyen copias audiovisuales. La aceptación de una propuesta no equivale a una licencia. Cada permiso cubre una obra y revisión, una versión, una sala y una sede. La referencia debe distinguir partidas. Se acepta de una a diez mil funciones o una selección expresa sin límite.
- Se evalúa la fecha local de inicio de cada función, con extremos inclusivos. Es posible anunciar funciones futuras autorizadas. Una vez pasado el último día local, el permiso vence. El cupo se descuenta al programar. Cancelar o mover una función no reintegra saldo. Si cambian su hora, fecha, edición, precio, sala o revisión, pierde la cobertura original. Los registros previos conservan su lugar en la programación interna. Para liberar un horario ocupado se necesita cancelar la función original. No hay renovación automática.
- La bitácora y el consumo están separados de los respaldos individuales del calendario. Un fallo al guardar el consumo revierte la programación y su revisión en la misma transacción. La copia integral de red incluye las tablas y vistas adicionales. Una copia integral anterior a una revocación necesita reconciliación antes de cualquier reapertura.
- El servidor de ensayo inicia con tres permisos sintéticos para los diez horarios históricos del ejemplo de enero. Solo se cargan en memoria para ese ejemplo. Un programa importado sin cobertura no se muestra en las vistas de 14. La vigencia se revalida en cada consulta, incluso para carteles. Las herramientas de ensayos previos sin la extensión conservan su comportamiento.
- El lobby consulta cada 30 segundos mientras está visible. Al detectar desconexión o fallo de validación oculta las fichas hasta comprobar conexión. Los tiempos dependen del navegador. Esto no elimina copias ya descargadas ni controla equipos de proyección. No se cambió la versión pública de Sites, Worker, PWA ni GitHub Pages.
