# Etapa 18 · Crecimiento de la red

## Decisiones previas

La pregunta es si una programación mensual con asistencia puede sostenerse al añadir sedes. Reutilizar el Worker de laboratorio v5, su adaptador local D1 con SQLite en memoria, el calendario, las capturas del Observatorio y el almacén relacional de ensayo. Solo código de prueba y documentación. No cambiar contratos, datos, dependencias, límites o versiones alojadas. Sin compras, alta de servicios ni solicitudes externas.

Probar 1, 10, 25 y 50 sedes, dos salas, dos horarios diarios por sala y 30 días de capturas individuales. Comprobar el tamaño real serializado, el primer rechazo, la integridad de la última escritura válida, lecturas de lobby y red, tiempos locales, registros en conflicto y recuperación de una sede. El umbral de prueba para sostener el mes es que se guarde el 100 % de sus informes sin pérdidas. Es una carga de referencia, no una promesa sobre el número de sedes.

Riesgos. Una revisión por titular puede provocar conflictos entre sedes distintas. La respuesta sin cuerpo puede leer todo el catálogo. Una fixture pequeña subestima el peso de los materiales. Usar consultas internas, identidades ficticias y almacenamiento desechable. No extrapolar latencia local a la infraestructura ni convertirla en tiempo de pantalla. Reversión por commit inverso en otra rama. No hay migración, proceso persistente ni necesidad de restaurar datos alojados.
