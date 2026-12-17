# Etapa 11.2 · Continuidad y preparación multisede

## Plan previo · 17 de diciembre de 2026, Puebla

Rama feat/etapa-11-2-2026-12-17 desde c1c569e del PR #15. Incluye el seguimiento local de la descarga del corte 164, recuperado del índice de Git y contrastado con el árbol 6cf6fa0. La notificación de descarga no acredita una relectura del disco. El Worker de Sites 29 conservado para comparación tiene SHA-256 9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c. No se sincronizan fuentes ni se publica.

- HIS-10–14, HIS-19, MUL-01–06. Automatizar la captura, comprobación y recuperación diaria en aislamiento. Preparar controles de permisos y aislamiento antes de integrar la red. No se inicia el generador de páginas de 12.
- Dependencias. Reutilizar lector, inventario, recuperación SQLite, permisos y datos ficticios de etapas anteriores. Node 22.24 y 24.24, sin paquetes adicionales. Las capacidades de alojamiento consultadas exponen D1 y R2. No se identificó una operación nativa de copia integral programada. Una tarea sobre la página publicada carecería de un lector privado y de un destino independiente autorizados. La herramienta temporal de 11.1 permanece retirada.
- Riesgos. Lecturas concurrentes, divulgación de datos, enlaces simbólicos, acumulación de copias, archivos dañados, reactivación de cuentas suspendidas y confusión entre simulación y custodia efectiva. Usar una ubicación privada externa al proyecto, comprobar inventarios, medios y base recuperada, aislar cada intento y conservar el último corte válido. No modificar permisos ni usar credenciales o datos reales.
- Coste. Solo recursos locales de ensayo. Sin contratos, acciones de GitHub, nuevos destinos externos ni cambios en el servicio. Las copias diarias y las pruebas de restauración consumen espacio adicional.
- Reversión. Detener el proceso local, conservar los cortes externos y revertir los commits de esta etapa en una rama nueva. Sin migraciones, sin alterar la publicación 29 ni habilitar el flujo de Pages. Si un control falla, mantener bloqueada la publicación multisede.
