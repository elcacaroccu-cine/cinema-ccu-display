# Etapa 12 · Generador de carteleras por sede

## Plan previo · 17 de diciembre de 2026

Trabajo aislado en feat/etapa-12-carteleras-2026-12-17 desde d4414a0 del PR #16. Mantener la versión 29 de Sites, la puerta de publicación cerrada y la agenda 00–20. Sin servicios, credenciales externas, migraciones ni cambios en main, Pages o flujos. Sin distribución de películas ni gestión de derechos de las etapas 13–14.

- MUL-01–03, MUL-05–06, HIS-01–03, HIS-05–07, HIS-11–13, HIS-17 y HIS-19. Una plantilla para cada alias, vinculada a la sede y al cineclub. Consultar por día, generar una vista de lobby, enlazar ambas desde la administración y reflejar cambios sin copiar carteleras. Una sede sin programación tendrá su propia página vacía.
- Reutilizar las transacciones, proyecciones, roles, datos de ensayo, validadores, identidad visual y servidor local de 09–11. Evitar datos de otra sede, imágenes privadas, fechas de otra zona, inyección de HTML, vistas obsoletas y asignación de administradores por URL. Solo lectura y permisos comprobados en cada solicitud de ensayo. No habilitar acceso público real ni dar por autorizados derechos de exhibición.
- Medir peso, tiempo de respuesta, compatibilidad y separación de datos con ensayos locales en Node y navegador. Sin dependencias nuevas de ejecución. Preparar una muestra descargable de las páginas generadas con datos ficticios para revisión sin conexión.
- Reversión. Detener el proceso local, descartar la muestra si se desea y revertir los commits de 12 en una rama nueva. Comparar el Worker reconstruido con 11.2 y repetir pruebas. No hay nuevo esquema ni datos reales que revertir.
