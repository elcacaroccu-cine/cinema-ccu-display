# Etapa 02 — respaldo y entorno aislado

> Estado vigente al 16 de diciembre de 2026 en [Recuperación del corte 153](RECOVERY_RUN.md). Los apartados anteriores en el tiempo describen los intentos históricos.

Fecha: 2026-12-12, America/Mexico_City. Rama `ops/etapa-02-respaldo-2026-12-12`, sobre auditoría PR #2 (`bdfef5a`). Objetivo autorizado: proteger la operación y preparar desarrollo aislado. No fusionar, desplegar, modificar datos remotos o iniciar etapa 03.

## Plan y riesgos registrados antes de implementar herramientas

Requisitos afectados: HIS-10–16, HIS-19 y preparación MUL-04. La aplicación publicada, migraciones, bindings y workflows se conservan. Las herramientas nuevas estarán fuera de `dist/` y no se empaquetan en el Worker.

| Dependencia/riesgo | Tratamiento de etapa 02 |
| --- | --- |
| GitHub G y Sites S diferentes | Mantener referencias y probar herramientas en ambas bases; no conciliar código funcional |
| Lecturas D1 de catálogo/historial truncadas por el conector | No certificar ni restaurar esos payloads; buscar exportación íntegra por ruta autorizada |
| Exportación administrativa JSON no incluye usuarios, historial ni bytes R2 | Inventariar por dominio y declarar alcance; no llamar completo a un JSON de cartelera |
| Datos de miembros/auditoría personales | Copias privadas fuera de Git; documentación pública solo conteos, hashes y limitaciones |
| R2 sin herramienta de inventario/exportación en esta conexión | Registrar brecha; no interpretar ausencia de acceso como bucket vacío |
| Vista previa existente llama API productiva | Crear vista local solo lectura, sin red externa; no usar `npm run dev` como entorno aislado |
| Restauración accidental sobre un destino existente | Herramientas sin red, destinos nuevos y vacíos, comprobación de integridad antes de crear restauración |
| Fuentes/artefactos/secretos | Registrar hashes de código/esquema; conservar secrets por gestión del proveedor, nunca escribirlos en Git |
| Coste | Node y SQLite ya disponibles; cero dependencias nuevas o servicios contratados |

Implementación prevista: formato de copia con inventario y SHA-256, verificación que distingue completo/parcial, restauración únicamente en carpeta local nueva, simulacro con SQLite y medios ficticios, y vista previa local con conexiones externas bloqueadas. Se reutilizan migraciones y lógica existentes. Datos reales se preservan sin reescribirlos; ensayos de escritura usan fixtures.

Reversión prevista: detener proceso local y cerrar PR sin fusionar. Los directorios de ensayo pueden conservarse o retirarse por separado; nunca borrar backups originales para revertir código. Si posteriormente se integra, `git revert` en rama nueva y nueva revisión. No se necesita tocar producción para deshacer etapa 02.

Estado de entrega: **parcial, puerta de salida 02 abierta**. Herramientas y respaldo de código preparados; recuperación completa de datos productivos todavía no acreditada. No se inicia 03.

Decisión de preservación de código: crear referencias de respaldo separadas de main. Para Sites, conservar los archivos fuente exactos de `6609660` en una rama de archivo de GitHub; excluir únicamente `dist/server/index.js`, generado, y exigir que su reconstrucción coincida por SHA-256. Esta rama de archivo no se fusiona ni se publica y no concilia la rama funcional. Mantener el commit origen y manifiesto de hashes para no confundir historias Git distintas.

## Resultado y cobertura real

| Dominio | Copia conservada | Validación / límite |
| --- | --- | --- |
| Código GitHub G | Rama [backup/github-main-2026-12-12](https://github.com/elcacaroccu-cine/cinema-ccu-display/tree/backup/github-main-2026-12-12), commit `bd40330566f3cd1aa742194c357d9d75d435eb88` | Referencia al original; comparte proveedor y cuenta con main |
| Código Sites S | Rama [backup/sites-source-2026-12-12](https://github.com/elcacaroccu-cine/cinema-ccu-display/tree/backup/sites-source-2026-12-12), commit `fd688828e6222b0fb2edcb8bf5cefbc462e11ddd` | 90 archivos fuente idénticos por SHA Git al origen `6609660`; Worker generado recuperado por build idéntico por SHA-256 |
| Catálogo D1 actual | Representación pública, revisión 145: 38 películas, 13 productos y 3 próximos contenidos | **Parcial**: no equivale al payload privado; metadatos privados no exportados |
| Miembros | 2 filas completas leídas por conector | Conservadas de forma privada; lectura no atómica con catálogo |
| Auditoría | 33 filas completas, paginadas 25 + 8 | Conservadas de forma privada; no se publican actores ni destinatarios |
| Historial D1 | Sin payloads íntegros exportados | El conector trunca valores grandes; no se acepta esa lectura como respaldo |
| R2 | Sin inventario ni bytes exportados | Cero medios en la copia **no significa bucket vacío** |
| Secretos / identidad | Excluidos | Deben seguir gestionados por el proveedor; copia de código/datos no recupera por sí sola OAuth o secretos |
| Imágenes externas / YouTube / TMDB | Solo referencias que contenga el catálogo | No se archivan contenidos de terceros ni se certifica su disponibilidad |

El archivo privado `Cinema_CCU_respaldo_PARCIAL_2026-12-12.zip` contiene manifiesto y snapshot de ese subconjunto: 2 296 858 bytes, SHA-256 `9aa284324e2302a9ec424fb61c18e988021bea3b09f78a0df28a20972a5b80b0`. Se verificó el ZIP y se restauró localmente con aceptación explícita del alcance parcial: catálogo 1, miembros 2, historial 0, auditoría 33; SQLite `integrity_check = ok`. El informe conserva `complete:false`. Datos personales y payloads no están en este repositorio.

La reconstrucción de S se hizo en directorio limpio desde objetos locales cuyos SHA se contrastaron con el árbol remoto de respaldo; no fue una segunda descarga completa de todos los blobs remotos. El Worker recuperado mide 5 316 830 bytes, SHA-256 `a4f0a58f0acf26f1950a2ac2633ed95bdf66cfc913b83a44aaefdf2a6d2554b1`. Véanse [manifiesto de código](evidence/etapa-02/source-snapshot.json), [reconstrucción](evidence/etapa-02/source-restore-result.json) y [estado de datos](evidence/etapa-02/backup-status.json).

Las ramas de archivo no están protegidas contra modificación o borrado. El respaldo G no elimina un fallo de toda la cuenta GitHub; S sí queda copiado fuera de Sites. No se afirma inmutabilidad, replicación multirregión ni backup automático.

## Entorno local y ensayo reproducible

Requisitos probados: Node **22.24.0** o **24.24.0**, acceso a los archivos del repositorio; `node:sqlite` sigue marcado experimental por Node 22. No se añaden paquetes al proyecto. Las herramientas reutilizan migraciones `drizzle/`, API existente y adaptador de pruebas. Ejecutar desde la raíz del repositorio; elegir una carpeta privada nueva fuera del repositorio y sustituir `/ruta/privada/ensayo-02` en los comandos:

```sh
node scripts/ops/fixture.mjs /ruta/privada/ensayo-02/entrada
node scripts/ops/recovery.mjs pack /ruta/privada/ensayo-02/entrada /ruta/privada/ensayo-02/respaldo
node scripts/ops/recovery.mjs verify /ruta/privada/ensayo-02/respaldo
node scripts/ops/recovery.mjs restore-local /ruta/privada/ensayo-02/respaldo /ruta/privada/ensayo-02/restaurado
node scripts/ops/sandbox.mjs /ruta/privada/ensayo-02/restaurado 4173
```

Crear primero el directorio padre privado. Lobby: `http://127.0.0.1:4173/`; consulta PWA: `http://127.0.0.1:4173/app/`. Detener con Ctrl+C. No usar el servidor histórico `npm run dev` para ensayos aislados: sus archivos pueden apuntar al servicio productivo.

El nuevo servidor escucha exclusivamente en loopback y sirve SQLite en modo de solo lectura. Rechaza escrituras, orígenes ajenos y cabeceras Host distintas; no transmite identidad recibida. Solo permite `/api/state` y `/api/me` anónimos. Reemplaza el origen productivo en la respuesta local, sin modificar fuentes. CSP bloquea conexiones, imágenes y reproductores externos; añade aviso visible. Por ello TMDB, YouTube, imágenes remotas, login y administración **no se validan visualmente en este entorno**. Tampoco sirve los medios R2 restaurados: su integridad se prueba por bytes. Para escribir, las pruebas usan datos ficticios y SQLite local, sin rutas de bypass de autenticación.

Es una base local de desarrollo/inspección, no un staging completo del proveedor. La prueba automatizada verifica HTTP y cabeceras; no se ejecutó una nueva prueba visual en TV/iPhone ni una captura de tráfico del navegador durante esta etapa. Usar un perfil de navegador separado para no mezclar service workers de otros servidores que hayan ocupado el mismo puerto.

## Contrato y procedimiento de recuperación

`snapshot.json` debe declarar `format: cinema-ccu-snapshot-v1`, procedencia/fecha, consistencia, cobertura de los cinco dominios, brechas, cuatro tablas con todas sus columnas y un inventario de medios. El fixture es el ejemplo ejecutable. `pack` crea un manifiesto `cinema-ccu-backup-v1` con tamaños, SHA-256 y hashes de las migraciones. `verify` rechaza archivos faltantes, adicionales, corruptos, rutas inseguras, enlaces simbólicos y esquemas diferentes. Un JSON truncado no se convierte en backup.

1. Obtener el snapshot completo mediante exportación autorizada del proveedor; conservar original, hora, esquema y procedencia. La herramienta **no extrae D1/R2 remotos** ni convierte automáticamente un dump SQL del proveedor.
2. Preparar la representación de las cuatro tablas e inventario de cada objeto R2 —incluidos objetos no referenciados—, bytes, clave, tipo y metadatos necesarios. Documentar consistencia entre capturas; no declarar `complete` sin comprobar la exportación.
3. Ejecutar `pack` y `verify` en un destino nuevo privado. Los hashes detectan corrupción accidental, **no son una firma de autenticidad**; la declaración de cobertura depende de la evidencia de exportación del operador.
4. Restaurar solo a una carpeta nueva. Por defecto se rechaza un respaldo parcial; `--allow-partial` permite un ensayo consciente y mantiene esa condición en el informe. No usarlo como certificación de recuperación completa.
5. Verificar `restore-report.json`, igualdad de todas las filas, revisiones, membresías, historial, auditoría, integridad SQLite y hashes de medios. Un fallo deja `RESTORE_INCOMPLETE`; no se publica un informe de éxito. Conservar el original para repetir en otro destino.
6. Probar lectura/roles/publicación en un staging completo antes de proponer una restauración real. **No hay comando de restauración productiva en esta entrega.** SQLite local no equivale a un ensayo D1 remoto ni a la recuperación del proveedor de identidad.

La implementación v1 copia bytes y tipo de medios usados por la aplicación; no conserva ni valida todos los metadatos posibles de R2. Una exportación de infraestructura completa debe conservarlos por separado o ampliar el formato antes de declarar recuperación íntegra. No hay compresión/cifrado en `pack`; usar almacenamiento privado y controles de acceso adecuados. Permisos 0700/0600 protegen carpetas/snapshots creados en sistemas POSIX, no sustituyen cifrado. Nunca versionar las copias privadas ni servirlas desde un host público.

## Puerta de salida pendiente y próximos pasos dentro de 02

- Obtener exportación **íntegra** de D1, incluyendo catálogo privado e historial, y un inventario/exportación de R2 con bytes y metadatos. El conector actual no ofrece dump SQL ni inventario R2. La descarga normal desde administración agotó el tiempo de espera sin archivo verificable; la lectura alternativa del documento en el navegador tampoco produjo JSON íntegro y fue descartada. No se diagnostica corrupción del API a partir de esa representación del navegador.
- Preparar una copia coherente y repetir recuperación completa en entorno aislado, incluyendo dependencias de identidad y medios. No se modificó el servicio para añadir un endpoint de exportación.
- Definir destino, custodios, frecuencia, retención y prueba periódica. Propuesta para revisar: copia diaria y antes de cada cambio, 7 diarias y 4 semanales; objetivo RPO de 24 h solo tras automatizar y verificar. **Hoy no hay RPO/RTO productivos acreditados, automatización ni garantía de coste futuro.** Los tiempos del simulacro ficticio no son un RTO de producción.
- El entorno local de consulta y tests no reemplaza un staging autenticado de Worker/D1/R2. Ese componente sigue pendiente de recursos/configuración autorizados; no se contrató ni aprovisionó infraestructura.

## Reversión de esta entrega

Detener el servidor con Ctrl+C y cerrar el PR sin fusionarlo. No se necesita revertir D1, R2, main o un despliegue: no fueron modificados. Conservar las ramas de respaldo y el archivo privado; no eliminarlos para revertir herramientas. Si se autorizara una integración futura, revertir el commit de etapa 02 en una rama nueva y ejecutar la suite; no modificar main directamente. El ensayo de fallo por claves duplicadas comprobó rollback de la transacción SQLite y ausencia de informe de éxito; no es un rollback remoto.

## Aclaración posterior — etapa 03, 2026-12-14

La autorización posterior permite conciliar y probar etapa 03 **solo con fixtures**, manteniendo 02 abierta. Las advertencias anteriores sobre `npm run dev` describen la base de etapa 02: en la candidata 03 ese comando fue reemplazado por preview ficticia aislada. La restauración mediante `node scripts/ops/sandbox.mjs <restaurado>` sigue siendo loopback/solo lectura, no transmite identidad recibida ni permite administración.

El modo nuevo `fixture:true` crea otra base en memoria; `fixtureAdmin:true` solo funciona acompañado de ese modo. Combinarlo con `restoredDirectory`, o exponer un respaldo en todas las interfaces, es rechazado y probado. No se añaden rutas de identidad sintética al Worker ni acceso a servicios reales. El preview gestionado puede exponer exclusivamente fixtures desechables para probar navegador. Este modo no es staging autenticado.

No se repitieron exportaciones fallidas ni se alteraron/copiaron datos reales en etapa 03. Siguen pendientes **exportación integral D1/R2, restauración integral verificada, protección efectiva de ramas y staging autenticado**. El gate en workflow de la candidata no resuelve las protecciones remotas de main. Véanse [RECONCILIATION.md](RECONCILIATION.md) y [TESTS.md](TESTS.md).

## Reanudación del 16 de diciembre de 2026 · plan previo

**Sin publicación.** Partir de `a88c780` del PR #10 en `ops/etapa-02-recuperacion-2026-12-16`. Preservar HIS-10–16, HIS-19 y MUL-04. Recobrar por separado el código de main y la versión 24 de Sites. Descargar solo código versionado, nunca secretos del proveedor. Comprobar restauración en carpetas limpias con manifiestos. No modificar ni sincronizar las dos fuentes.

Ampliar la recuperación existente para conservar los metadatos de medios y comprobar tamaño y SHA-256 declarados al importar. Probar con datos sintéticos una restauración y el acceso autenticado por HTTP local a las operaciones del Worker. Mantener el sandbox de restauraciones privadas en modo de solo lectura. Evitar cabeceras de identidad del cliente, exposición de red y credenciales persistentes. Dependencias limitadas a Node, Git, Python y SQLite ya instalados. Sin nuevos servicios ni cargos.

Ante un fallo, conservar archivos originales y el bloqueo de publicación. Descartar la prueba en su propio directorio o revertir el commit en una rama independiente. Ninguna operación productiva de escritura forma parte del ensayo.

### Resultado del 16 de diciembre · cierre parcial

| Control | Evidencia | Estado |
| --- | --- | --- |
| Protección del código | [Lectura de GitHub](evidence/etapa-02b/github.json). Los tres indicadores `protected` pasaron de falso a verdadero sin modificar los commits. | Activa |
| Copia independiente de fuentes | Archivo privado `Cinema_CCU_Codigo_2026-12-16.zip`, 9 113 300 bytes, SHA-256 `51d6695839b58baf1d56075f5b7dc95822da0ddc812f223cc969c773de86fdc1` | Recuperada y reconstruida en limpio |
| Datos reales D1 y R2 | El conector ofrece páginas de filas con posibles recortes. No hay operación de exportación integral ni inventario de objetos. Solo se localizaron copias parciales del día 12. | Pendiente |
| Recuperación y autenticación | Datos ficticios, restauración SQLite, objetos en memoria y HTTP local con credenciales efímeras | Falta ensayo del proveedor |

GitHub aplica la [regla de main](https://github.com/elcacaroccu-cine/cinema-ccu-display/settings/rules/29728507) sin excepciones de actor. Exige PR y conversaciones resueltas, impide borrado y actualización forzada. Cero aprobaciones externas obligatorias para no depender de un segundo mantenedor. Sigue siendo posible fusionar desde una cuenta autorizada. La [regla de respaldos](https://github.com/elcacaroccu-cine/cinema-ccu-display/settings/rules/29728566) bloquea actualizaciones, eliminación y cambios forzados en las dos ramas históricas exactas. No cubre ramas futuras. Ninguna prueba escribió sobre ramas protegidas. Las reglas son independientes de Git. Revertir el parche no las retira. Para revertir la configuración con autorización, abrir cada enlace, cambiar la aplicación a deshabilitada y verificar las ramas. No se recomienda desproteger las copias.

**Origen de las copias.** `git archive` por separado de GitHub `bd40330566f3cd1aa742194c357d9d75d435eb88` y Sites versión 24 `f63a5660ebbe738245bb15fc6f45e517c26bf4e4` con última publicación informada como exitosa. Los árboles de 74 y 91 archivos son distintos. El ZIP contiene ambos, instrucciones y sumas, sin historial Git, datos operativos ni secretos de autenticación del proveedor. La rama histórica de Sites corresponde a la versión 23 y permanece intacta.

**Qué hace falta para recuperar datos de operación.** Solicitar al titular de la plataforma una exportación coherente y privada de las cuatro tablas, incluidos los campos completos de catálogo e historial, junto al listado paginado de todos los objetos R2, bytes, tamaño, SHA-256, tipo y metadatos. Confirmar identidad de origen, corte, conteos y consistencia. Conservar originales sin alterarlos y sin subirlos a Git. Convertir la copia de trabajo al contrato `snapshot.json` anterior. `size` y `sha256` son opcionales por compatibilidad, pero si se declara uno se exigen ambos y se comparan al empaquetar y verificar. `media-inventory.json` conserva los metadatos declarados al restaurar. La herramienta no prueba que un listado esté completo solo por llevar hashes.

Ejecutar `pack`, `verify` y `restore-local` sin admitir parciales. Contrastar conteos, contenido, historial y objetos con la exportación. Para cerrar 02 falta además un entorno independiente del proveedor con identidad real de prueba y recursos D1/R2 propios. Verificar denegación anónima, roles, revocación, consulta, publicación ficticia, medios y recuperación. No compartir datos reales con el laboratorio de roles, ni agregar accesos de respaldo al Worker público.
