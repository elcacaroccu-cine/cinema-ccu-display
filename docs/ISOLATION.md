# 18.1 · Asistencia y edición por sede

## Plan previo · 22 de diciembre de 2026

Base #28, 2899165. Conservar también el cierre documental de 17.2 del #29. Regresión inicial 33/33 del laboratorio y la prueba de escala en Node 24. El Worker base coincide con la copia de Sites v5. El flujo Pages está deshabilitado en la candidata y solo apunta a main para push.

Objetivo. Cumplir los criterios pendientes de [18](SCALABILITY.md) sin activar cuentas, desplegar ni iniciar el piloto. Solo datos ficticios. Reutilizar el Worker, los validadores de calendario, los formularios de 17.2 y SQLite local. Sin dependencias o servicios nuevos. D1 necesitaría lotes atómicos, JSON de SQLite e índices. Crece el número de filas y se conserva la copia antigua. No se presupone ahorro facturado.

Diseño. Separar el catálogo común, una fila por sede y un informe por función. Usar la secuencia como marca de lectura y comprobar la última revisión del ámbito afectado dentro de la misma transacción que escribe. Los cambios comunes requieren la última versión global. Consultar la versión publicada antes de armar el contenido de la pantalla. Resolver permisos en el servidor a partir de la identidad autenticada y configuración privada. Verificar dos operadores sintéticos sin cambiar el acceso de Sites.

Riesgos. Cruce de sedes, duplicación de informes históricos, sustituciones de películas, capturas en conflicto, respuestas 204 tras un cambio de fecha, lecturas costosas y migración parcial. Repetir las cargas de 30 y 180 días, verificar errores y probar recuperación selectiva. Mantener la muestra independiente y la cuenta titular de v5.

Reversión. Cerrar el borrador o revertir los commits en orden inverso en rama nueva. No modificar la tabla anterior durante la importación. Tras cualquier uso futuro con escrituras, volver a v5 directamente dejaría cambios fuera. Antes se requiere detener escrituras, respaldar todas las tablas, reconciliar y verificar en aislamiento. No compactar a la fuerza si excede el límite anterior. Sin autorización para migrar la instancia alojada.
