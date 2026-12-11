# Pruebas, evidencias y reversión

## Reglas de registro

Registrar fecha (America/Mexico_City), revisión fuente, rama, runtime, comando, resultado, duración cuando exista, limitaciones y evidencias. Usar **ejecutada / fallida / no ejecutada / inspección estática**; no convertir una expectativa en resultado. Después de cambios de código ejecutar la selección pertinente y regresión afectada; antes de proponer una entrega ejecutar la suite completa disponible. No modificar producción para probar.

## Ejecución documental — 2026-12-11

Entorno: Linux, Node `v24.24.0`, npm `11.21.3`. No se instalaron dependencias. Las pruebas usan SQLite en memoria y simulaciones de navegador/API; no son pruebas físicas ni una auditoría de penetración. El workflow existente declara Node 22; esa versión no se ejecutó en esta etapa.

| Base de código | Procedimiento | Estado |
| --- | --- | --- |
| Fuente Sites `66096606b8cbcdd107422efe7b4d981834a11cad` más documentos | `npm test` en rama documental | Ejecutada: 68/68 pasan, 0 fallos, 0 omitidas; salida 0; 1823.43 ms |
| GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88` más documentos idénticos | Reconstrucción de archivos por SHA del árbol remoto, seguida de `npm test` | Ejecutada: 57/57 pasan, 0 fallos, 0 omitidas; salida 0; 1603.47 ms |
| Cinco documentos nuevos | Enlaces Markdown locales, estructura y `git diff --check --cached` | Resultado registrado en la sección de control documental |

La diferencia de cantidad de pruebas entre ambas bases refleja diferencias de código; no significa que GitHub incluya estrenos por periodo o el diseño reciente. El test PWA compila el Worker y prueba sus respuestas localmente. Una compilación exitosa no es un despliegue.

La ejecución emitió la advertencia experimental de `node:sqlite`, sin fallos. No se ejecutaron nuevas pruebas manuales, dispositivos físicos, endpoints productivos, migraciones remotas ni despliegues durante esta etapa. No hay fallos en las suites ejecutadas; los riesgos de despliegue y compatibilidad pendientes siguen abiertos.

### Control documental

Ejecutado el 2026-12-11 a las 12:22 CST (America/Mexico_City): `git diff --check --cached` terminó con salida 0. Un comprobador Python verificó los cinco documentos, sus ocho enlaces relativos, títulos principales y cierres de bloques de código; también verificó que el cambio preparado contiene exclusivamente AGENTS.md y los cuatro documentos solicitados. Se compararon los 74 blobs de la copia de GitHub con sus SHA remotos: todos coincidieron. Esta comprobación permite atribuir las 57 pruebas al código de esa base; no atribuye a GitHub las 68 pruebas de Sites.

Los registros de terminal se resumieron arriba con resultados y duración reales. La comprobación documental se repite después de registrar los resultados; no sustituye las pruebas funcionales ni modifica su alcance.

## Matriz de regresión

| Área | Archivos de pruebas | Alcance / límites |
| --- | --- | --- |
| Funciones, salas, pósters, persistencia | `tests/screenings.test.mjs`, `tests/display.test.mjs` | Calendario, agrupación, límites, errores de almacenamiento y legado; no TV real |
| Usuarios locales | `tests/users.test.mjs` | Altas, roles, PIN, último administrador y concurrencia; no certifica identidad real del proveedor |
| Publicación compartida, cabecera, QR y eventos | `tests/shared-api.test.mjs`, `tests/published.test.mjs` | Dos clientes simulados, permisos, revisión, eliminación/reemplazo y catálogo público |
| Seguridad, respaldo y medios | `tests/security.test.mjs` | Validación, origen, autorización, cabeceras, restauración, atomicidad y retención; D1 simulada con SQLite |
| YouTube | `tests/event-youtube.test.mjs` | URLs y parámetros de loop; no reproducción real ni permisos del titular |
| PWA y recuperación móvil | `tests/pwa.test.mjs` | Manifiesto/iconos, caché, almacenamiento fallido, rutas Worker, ausencia de controles privados |
| Estrenos por periodo (solo S) | `tests/premieres.test.mjs` | 15 días, salas independientes, excepciones, bisiestos, edición, publicación, permisos y restauración |
| Referencias externas (solo S) | `tests/references.test.mjs` | Enlaces e identidad de proveedor; no disponibilidad de páginas externas |

## Pruebas manuales y de integración pendientes

- Instalación y actualización real en iPhone Safari/Chrome y Android, incluidos icono del sistema, caché antigua, modo privado y regreso de suspensión.
- TV del lobby: resolución efectiva con barras del navegador, sinopsis extensa, todos los horarios, cabecera 800 × 86 de diseño, QR legible y contraste/reflejos reales.
- Dos computadoras reales con usuarios/roles de prueba en entorno aislado: alta, sesión, publicación, conflicto, revocación y actualización del lobby.
- TMDB con credencial autorizada; YouTube permitido y bloqueado; MP4/WebM con codecs soportados; carga/cambio/parada de eventos.
- Accesibilidad manual: teclado, lector de pantalla, foco, contraste, zoom y movimiento reducido; rendimiento/coste bajo carga y conexiones lentas.
- Restauración desde respaldo externo de D1 y bytes de R2; aislamiento entre sedes. No existe aún implementación multisede que certificar.
- Estado del despliegue GitHub Pages frente a su fuente y el Site. Leer una rama no acredita que ese commit esté servido al público.

## Procedimientos reproducibles

En la rama y revisión correctas, sin credenciales de producción:

```sh
node --version
npm --version
npm test
git diff --check
git status --short
```

Para cambios de Worker se puede ejecutar `node scripts/build-worker.mjs`; revisar el resultado antes de incluirlo. Para UI, `npm run dev -- --port 4173` ofrece vista previa pública, sin identidad administrativa simulada. No introducir rutas de prueba ni bypass de autenticación en entregas.

## Reversión y comprobación posterior

Entrega documental: cerrar PR sin fusionar mantiene producción intacta. Si ya se integró con autorización, crear rama de reversión, ejecutar `git revert <SHA-del-commit-documental>`, revisar que solo cambian documentos y repetir controles pertinentes. La fusión puede disparar Pages: no realizarla automáticamente.

Futura entrega funcional: registrar previamente revisión de código, esquema, revisión de catálogo y ubicación del respaldo independiente; comprobar compatibilidad hacia atrás y recuperación en un entorno aislado. Revertir código no restaura D1 ni R2. Conservar el estado reemplazado y comprobar lectura pública, permisos, horarios y actualización desde otro cliente. No ejecutar restauración real como parte de esta etapa.
