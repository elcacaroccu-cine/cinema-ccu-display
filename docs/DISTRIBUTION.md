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
