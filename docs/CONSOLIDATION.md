# Etapa 11.2 · Continuidad y preparación multisede

## Plan previo · 17 de diciembre de 2026, Puebla

Rama feat/etapa-11-2-2026-12-17 desde c1c569e del PR #15. Incluye el seguimiento local de la descarga del corte 164, recuperado del índice de Git y contrastado con el árbol 6cf6fa0. La notificación de descarga no acredita una relectura del disco. El Worker de Sites 29 conservado para comparación tiene SHA-256 9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c. No se sincronizan fuentes ni se publica.

- HIS-10–14, HIS-19, MUL-01–06. Automatizar la captura, comprobación y recuperación diaria en aislamiento. Preparar controles de permisos y aislamiento antes de integrar la red. No se inicia el generador de páginas de 12.
- Dependencias. Reutilizar lector, inventario, recuperación SQLite, permisos y datos ficticios de etapas anteriores. Node 22.24 y 24.24, sin paquetes adicionales. Las capacidades de alojamiento consultadas exponen D1 y R2. No se identificó una operación nativa de copia integral programada. Una tarea sobre la página publicada carecería de un lector privado y de un destino independiente autorizados. La herramienta temporal de 11.1 permanece retirada.
- Riesgos. Lecturas concurrentes, divulgación de datos, enlaces simbólicos, acumulación de copias, archivos dañados, reactivación de cuentas suspendidas y confusión entre simulación y custodia efectiva. Usar una ubicación privada externa al proyecto, comprobar inventarios, medios y base recuperada, aislar cada intento y conservar el último corte válido. No modificar permisos ni usar credenciales o datos reales.
- Coste. Solo recursos locales de ensayo. Sin contratos, acciones de GitHub, nuevos destinos externos ni cambios en el servicio. Las copias diarias y las pruebas de restauración consumen espacio adicional.
- Reversión. Detener el proceso local, conservar los cortes externos y revertir los commits de esta etapa en una rama nueva. Sin migraciones, sin alterar la publicación 29 ni habilitar el flujo de Pages. Si un control falla, mantener bloqueada la publicación multisede.

## Resultado y operación

**Solo en ensayo.** La rama prepara copias diarias y valida su restauración local. Sites 29 se conserva. Ningún proceso quedó conectado a D1, R2 ni al directorio institucional. La revisión 164 se descargó con acuse del titular en 11.1. No se leyó el disco de ese equipo en esta etapa.

### Qué hace cada modo

| Modo de scripts/ops/continuity.mjs | Entrada | Salida comprobada |
| --- | --- | --- |
| central / watch-central | Base SQLite de ensayo 09–11 y carpeta de imágenes | Copia coherente de toda la red, incluida la bitácora de acceso, funciones y permisos. Verifica imágenes por sede, claves externas, estructura, integridad y presencia de administrador activo por sede |
| transport / watch-transport | Transporte privado ya extraído del día, con SHA-256 de inventario.json comunicado por un canal independiente | Relectura de cuatro tablas e inventario completo de medios, incluidos los no referenciados. Solo se guarda tras reconstruir SQLite y comprobar las filas y archivos |
| check | Transporte extraído de cualquier fecha, huella de origen y destino nuevo | Recuperación local de control. Acepta la etiqueta histórica sites-24 y la prevista sites-29 además del ensayo |
| restore | Carpeta de copia diaria, huella externa del recibo y destino nuevo | Copia restaurada en una carpeta independiente. No se escribe en la base de origen |
| ensayo, solo como función | Lector de prueba suministrado al proceso, equivalente a las lecturas D1 y R2 | Prueba en aislamiento con inventarios inicial y final. Sin identidad ficticia en el servidor público |

### Instrucciones para un operador autorizado

Ejecutar desde la raíz de la rama con Node 22.24 o 24.24. Usar rutas absolutas y una carpeta diferente por origen, fuera de Git, en un volumen privado cifrado. El directorio de copias y el de huellas deben existir y pertenecer a la cuenta operadora, con modo 0700 en Unix. En Windows comprobar los permisos del volumen con la cuenta de operación. El proceso no cifra por sí mismo. No guardar archivos reales en el repositorio, en los registros de acciones ni en un enlace público.

```sh
node scripts/ops/continuity.mjs central "$BASE_DE_ENSAYO" "$IMAGENES" "$COPIAS"
node scripts/ops/continuity.mjs watch-central "$BASE_DE_ENSAYO" "$IMAGENES" "$COPIAS"
node scripts/ops/continuity.mjs watch-transport "$ENTRADAS" "$HUELLAS" "$COPIAS"
node scripts/ops/continuity.mjs transport "$EXTRAIDO" "$SHA_INVENTARIO" "$COPIAS"
node scripts/ops/continuity.mjs check "$EXTRAIDO" "$SHA_INVENTARIO" "$DESTINO_NUEVO"
node scripts/ops/continuity.mjs restore "$CORTE_DIARIO" "$SHA_GUARDADO" "$OTRO_DESTINO_NUEVO"
```

Las líneas son opciones independientes. El observador de transporte busca en ENTRADAS una subcarpeta con fecha de Puebla AAAA-MM-DD que contenga inventario.json, datos y medios. Busca en HUELLAS un archivo AAAA-MM-DD.sha256 con los 64 caracteres hexadecimales en minúsculas. La huella de origen debe proceder de la operación de exportación. Calcularla a partir de un archivo sospechoso no demuestra su autenticidad. La descarga de 164 no se reutiliza como un nuevo corte.

El proceso continuo intenta la primera copia al arrancar. Mientras permanezca activo, comprueba el cambio de día y reintenta fallos cada 15 minutos, sin solapar operaciones del mismo proceso. Si se reinicia, vuelve a verificar el corte del día existente. Conserva el primer corte válido del día. Para un respaldo extraordinario previo a un despliegue, usar un destino separado. Un fallo sale con código 1 en ejecución única o informa ok=false en vigilancia. El operador debe vigilar estos resultados y la existencia del recibo diario. No hay alarmas externas. Detener con Ctrl+C. Una interrupción abrupta puede dejar directorios .ccu- temporales que nunca deben contarse como copias.

Guardar por separado el campo sha256 del recibo para la restauración. En la red identifica el archivo SQLite, cuyas filas contienen los resúmenes y tamaños de las imágenes. En los transportes identifica el inventario de origen. Una recuperación válida requiere resultado de éxito. Nunca promover un directorio incompleto, una copia de permisos antigua o un recibo sin validar. Revisar las revocaciones posteriores con el directorio vigente antes de habilitar cualquier acceso. El respaldo central cubre imágenes registradas y no cubre archivos huérfanos del directorio de trabajo, identidades externas ni secretos.

### Capacidad y límites

La medición sintética de 182 124 780 bytes equivale a unos 1.27 GB de entradas para siete días si se mantiene ese tamaño. Hay que reservar además espacio para el origen, la reconstrucción temporal, las copias independientes y el crecimiento. No se borran archivos automáticamente. Las pruebas de carga se realizaron en un proceso Node independiente. No deben ejecutarse dentro del Worker público. La comprobación por versión limita la memoria para historiales largos, aunque una sola fila o un video grande deben caber en memoria.

### Controles previos a una futura publicación multisede

| Control | Evidencia de 11.2 | Condición aún necesaria |
| --- | --- | --- |
| Código actual | Sites 29 y Worker idéntico al compilado. Reglas de ramas activas. Sin cambios en Pages | Comparar de nuevo antes de activar e identificar la versión de retorno |
| Respaldo | Observadores locales y restauración ficticia probados, sin persistencia del proceso | Aprobar un lector privado de mínimo privilegio y destino cifrado independiente. Probar frecuencia, retención, alerta de fallo y recuperación desde la copia externa |
| Seguridad de sedes | Dos sedes, imágenes, permisos diferentes, suspensión, rechazo entre sedes y bitácora conservada tras restauración | Sesiones separadas con identidades reales en entorno autenticado. Verificar revocaciones, responsables y acceso de coordinación |
| Migración | Sin cambios de datos. La copia del modelo central usa su esquema actual | Ensayar migración completa desde Cinema CCU, comparar horarios, estrenos, medios y sesiones, medir reversión y fijar ventana de cambios |
| Publicación | Bloqueo general conservado | Pruebas físicas en televisión, iPhone y Android, autorización específica y responsable del retorno |

La autorización puntual de 11.1 se consumió. Esta etapa no crea carteleras por sede ni autoriza su publicación. La reversión del código de ensayo no recupera por sí sola datos, medios o permisos.
