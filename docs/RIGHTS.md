# Etapa 14 · Autorizaciones de exhibición

## Plan previo · 18 de diciembre de 2026

**Sin publicar.** Rama `feat/etapa-14-derechos-2026-12-18` desde cce54e9 del PR #18. Ensayo local con registros y referencias ficticias. Conservar la agenda 00–20, HIS-01–19, el bloqueo de publicación y la separación entre coordinación y sede. No iniciar 15.

- MUL-01–03, MUL-05–06, HIS-01–03, HIS-05–07 y HIS-11–14. Una propuesta aceptada no concede permiso. Coordinación registra por obra y revisión, sede, versión, sala, fechas locales, modalidad de entrada y número de funciones. Programación o administración local elige horarios y precio dentro de esa cobertura. Retiro de propuesta, revocación y vencimiento deben impedir nuevas reservas y ocultar funciones y carteles sin borrar el historial.
- Dependencias. Catálogo, periodos y transacciones de 09, roles de 10, salas de 11, copias integrales de 11.2, páginas de 12 y entregas de 13. Usar SQLite de ensayo, sin proveedores, migraciones productivas ni paquetes nuevos. Coste de filas por permiso, función e historial, validación de lecturas y copias.
- Riesgos. Reenvío, doble consumo, confusión de revisiones o sedes, horarios sin permiso, enlace directo al póster, referencias privadas, visualización obsoleta y restauraciones. Validar en servidor y en una sola transacción. Mantener compatibilidad de copias anteriores y aislar los permisos sintéticos de los ejemplos originales.
- Validación. Dos motores, Node 22 y 24, conflictos, límites, retirada, aislamiento, fecha de la sede, recuperación local, consultas y exclusión de datos sensibles. No constituye verificación de contratos, reproducción audiovisual ni autorización jurídica.
- Reversión. Detener el proceso de ensayo. Separar cualquier copia de red ampliada. Revertir los commits de 14 en orden inverso en una rama nueva y abrir con ella un corte anterior compatible. No eliminar tablas ni restaurar programación para intentar anular revocaciones. Repetir pruebas y comparar el Worker. No hay escritura en producción.
