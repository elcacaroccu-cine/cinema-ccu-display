# Registro de cambios y decisiones

## 2026-12-11 — Protocolo permanente (etapa documental)

- Se incorpora `AGENTS.md` con reglas de preservación, ramas, commits, pruebas reales, seguridad, reversión y cierre de etapa sin avance automático.
- Se crean ROADMAP, REQUIREMENTS, CHANGELOG y TESTS; requisitos históricos separados de pendientes y propuestas multisede.
- Se registran divergencia GitHub/Sites, publicación automática de Pages al modificar main y ausencia de protección reportada para main.
- No se modifica código de aplicación, dependencia, workflow, esquema, dato operativo o despliegue. No se implementa multisede.
- Rama: `docs/protocolo-multisede-2026-12-11`. GitHub parte de `bd40330566f3cd1aa742194c357d9d75d435eb88`; copia documental local sobre fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad`. No se igualan las bases ni se transfieren funciones en esta etapa.
- Decisión: este protocolo prevalece sobre instrucciones antiguas de publicar directamente del README. `PRUEBAS.md` se conserva como registro histórico del modo local.
- Validación y resultados de esta ejecución: [TESTS.md](TESTS.md). Reversión: cerrar revisión sin fusionar; tras una integración autorizada, revertir el commit documental en nueva rama, con revisión. Sin migración de datos.
- Pendientes: incorporar protocolo a main mediante entrega autorizada, protección técnica de ramas, conciliación de fuentes, actualización de manuales y pruebas físicas. No se ejecutan automáticamente.

## Referencias históricas conservadas

No son nuevas publicaciones ni pruebas repetidas por esta entrada; identifican código disponible para comparación.

| Referencia | Contenido identificado |
| --- | --- |
| GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88` | Recuperación del arranque PWA y primera activación del service worker; main consultado en esta etapa |
| Sites `65fe28f95de6e551aaecdf43e7a238cd71918888` | Corrección de arranque móvil en la fuente Sites |
| Sites `795222aea9e4bf45c1792576942e608dcdfe0e93` | Diseño editorial y referencias externas de la PWA |
| Sites `aa7533b3cde5cd9f20106639177b40bafc5cb640` | Estrenos por periodo, administración independiente, iconos originales y pruebas asociadas |
| Sites `66096606b8cbcdd107422efe7b4d981834a11cad` | Ajuste de contraste en enlaces de administración; base local examinada |

## Plantilla de próximas entradas

- Fecha y zona horaria; etapa autorizada; rama y commit.
- Problema, comportamiento resultante e IDs de requisitos.
- Dependencias/riesgos identificados antes del cambio y decisión adoptada.
- Archivos modificados y efecto sobre datos/API/caché.
- Comandos y resultados reales enlazados a TESTS.md; errores y pendientes explícitos.
- Reversión comprobada o pendiente; estado de revisión y publicación.
- Cierre de etapa, sin asumir autorización para continuar.
