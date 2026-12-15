# Etapa 09 · Base central de programación

**Sin publicación.** Rama `feat/etapa-09-2026-12-15` sobre el PR #9, `7ed85edf18df7ae11d078fa98bec8b4fab115a55`. Prototipo de almacenamiento local independiente del servicio en operación.

## Plan previo al código · 15 de diciembre de 2026

- **Objetivo.** Comprobar MUL-01–05 y la parte horaria de MUL-06 con dos sedes dentro del mismo archivo SQLite. Compartir la obra y sus revisiones. Separar programas, salas, funciones, precios, medios, bitácoras, revisiones y copias por sede. Conservar la agrupación HIS-01–03 y la compatibilidad HIS-11, HIS-13–16 y HIS-19.
- **Dependencias.** Node 22 y 24, SQLite incorporado, reglas de fechas y horarios existentes, unidades monetarias en centavos y ejemplo ficticio de 08. Sin paquetes adicionales. El esquema de ensayo irá fuera de `drizzle`, del Worker y de las carpetas públicas. No ejecutar migraciones contra datos existentes.
- **Riesgos.** Confundir IDs locales, combinar homónimos, perder IDs al mover una función, reutilizar una revisión ajena, aceptar escrituras simultáneas obsoletas o restaurar en otra sede. Usar claves compuestas, transacciones, roles de ensayo, revisiones y registros de cambios. Rechazar fechas locales inexistentes o ambiguas. Los medios se mantienen fuera de la ficha.
- **Compatibilidad.** Preservar el contrato y artefacto de la aplicación anterior. Conservar HIS-01–19, UX-01–03 y ADM-01–07. No adelantar altas de usuarios o sedes, pantallas, derechos o integración con taquilla. Las membresías ficticias solo sirven para probar el alcance de los datos.
- **Coste.** Medir tamaño de un archivo de ejemplo, filas y planes de consulta. Sin compras, cuentas, proveedores ni datos reales. No extrapolar capacidad remota desde resultados en memoria.
- **Reversión.** Ejecutar con datos temporales, ensayar restauración selectiva, comprobar aislamiento e integridad, aplicar el parche inverso en otra copia y repetir la suite y el hash de la base. Si se rechaza, cerrar el borrador. Si se integra más adelante, revertir por commit en una rama nueva. No afectar la instalación anterior.
- **Bloqueos.** La etapa 02 sigue abierta por respaldo D1/R2 completo, restauración verificada, protección efectiva de ramas y staging autenticado. Sin autorización de publicación.

## Resultado y reproducción

**Solo ensayo local.** El [esquema](../scripts/central/schema.sql) usa doce tablas estrictas en un único archivo SQLite. El [repositorio de datos](../scripts/central/store.mjs) no está conectado a ninguna URL. No se crean bases persistentes al ejecutar la [demostración](../scripts/central/rehearse.mjs). Desde la raíz, con Node 22.24.0 o 24.24.0, ejecutar

```sh
node scripts/central/rehearse.mjs
node --test --test-reporter=tap tests/central.test.mjs
```

Se crea una carpeta temporal nueva. El proceso abre una base vacía, carga el [ejemplo de 08](examples/multisite.json), obtiene la proyección diaria y el plan de consulta, revisa la integridad e imprime JSON. Al terminar elimina la carpeta. No acepta una ubicación de base, credenciales o parámetros remotos. Para reproducir el resultado se comparan las salidas públicas del ensayo. Los UUID y las fechas internas de auditoría varían.

| Muestra del 18 de enero de 2027 | Sala | Versión | Horas locales | Entrada |
| --- | --- | --- | --- | --- |
| Cine A | Sala 1 | Subtitulada | 17:00 y 19:30 | $50 MXN |
| Cine A | Sala 2 | Doblada | 16:00 | Libre |
| Cineclub B | Sala 1 | Subtitulada | 18:00 y 20:00 | $25 MXN |

Una obra ficticia, una revisión, dos versiones de exhibición y tres programas generan diez funciones contando todas las fechas. El archivo ocupa 143 360 bytes (140 KiB) sin medios. El plan de la consulta diaria usa `schedule` por sede y día e índices en las cuatro uniones. El primer plan ordenaba el último criterio en un árbol temporal. Al incorporar el ID de programa al índice desapareció esa operación. [Salida Node 22](evidence/etapa-09/central22.json) y [salida Node 24](evidence/etapa-09/central24.json) coinciden. Este tamaño incluye páginas fijas e índices. No permite estimar por sí solo coste por sede.

## Decisiones verificables

- **Catálogo compartido.** Identidad estable por obra. Las revisiones no admiten actualización ni eliminación por las operaciones previstas. Una referencia externa opcional normalizada es única. Los homónimos sin referencia se conservan separados. Cada programa apunta a una revisión y una edición de la misma película. La operación `acceptRevision` acepta una revisión posterior en el programa elegido, registra la revisión previa y mantiene los IDs de función. Las pruebas insertan la nueva ficha como dato de ensayo. La edición editorial central todavía carece de interfaz.
- **Agenda.** Claves compuestas por sede, también en referencias de sala, programa y archivo. Se conserva la regla inicial como procedencia y se consulta la lista materializada, con cancelaciones y reprogramaciones. Una captura admite de una a cinco funciones o un periodo con exclusiones y hasta cinco horarios por día. Se rechazan horarios ocupados, cruces con duración conocida e instantes inexistentes o ambiguos. Con duración desconocida se indica revisión pendiente. El control de cruces examina como máximo un día adicional por extremo porque la duración del ensayo está limitada a 24 horas.
- **Cambios.** Cada operación de escritura comprueba una membresía vigente en la sede, aun al repetir una petición. La identidad proviene del entorno de ensayo, nunca se usa un rol declarado en el contenido. Se exige revisión local vigente, salvo reintento idéntico ya registrado por el mismo actor en la misma sede. La huella compara la serialización, por lo que el cliente debe preservar el orden de campos al reintentar. La transacción reúne escritura, avance de revisión y bitácora. La consulta de un día devuelve `null` cuando coinciden sede, versión de vista, día y revisión. Solo sirve para la agenda de prueba, sin vigencias adicionales.
- **Medios.** Imágenes locales JPEG, PNG o WebP con firma y límite de 768 KiB. Se separan por sede y SHA-256 en una carpeta controlada. La base conserva metadatos y referencias. No se incluyen archivos binarios ni imágenes Base64 en la ficha. El ejemplo no acredita decodificación completa, control de cuotas o limpieza de archivos huérfanos.
- **Recuperación.** `backup` registra la huella del manifiesto en la misma base y devuelve el manifiesto y los bytes en memoria. `restore` requiere administración local, misma sede y zona, registro y sumas válidas. Repone archivos ausentes y reemplaza solo medios referenciados, programas y funciones del ámbito en una transacción SQL. Se conservan salas, catálogo, altas, revocaciones y bitácora. La revisión avanza. El sistema de archivos queda fuera de la transacción, de modo que un fallo puede dejar objetos sin referencias. Una copia manipulada, incompleta o ajena se rechaza. Si se pierde la base o su registro de copias hace falta un respaldo independiente.

## Límites y reversión

La prueba se circunscribe a programación. Toda proyección es ficticia. Faltan la integración con el Worker, autorización de red e identidad verificable, publicación por derechos, otras áreas del catálogo, migración de datos anteriores y recuperación integral. No hay activación de rutas ni altas de personas o cineclubes. Los permisos de ejemplo presuponen que el proceso y el directorio son de confianza. El acceso SQL directo queda fuera de ese modelo. La compatibilidad con SQLite local no acredita la semántica de transacciones, concurrencia ni costes de D1/R2.

Para descartar la propuesta sin integrar, conservar la base del PR #9 y cerrar el borrador. En una copia sin cambios ajenos se ensayó el parche inverso de los tres archivos de `scripts/central` y la prueba nueva, seguido de compilación y regresión. El Worker recuperó el mismo hash y pasaron 132 casos. Si la propuesta se integrara, aplicar `git revert` al commit de 09 en otra rama y repetir esas comprobaciones. No se requiere restaurar datos de operación al revertir este ensayo. No aplicar este esquema a instalaciones existentes. [Resultados detallados](TESTS.md).
