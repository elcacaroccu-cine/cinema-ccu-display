# Etapa 07 · Protección de datos

## Plan previo al cambio · 15 de diciembre de 2026

Rama `feat/etapa-07-2026-12-15` sobre el PR #7, `530e0fa06dd5ce462bc52fae16a803872664abe2`. Trabajo defensivo local sobre HIS-10–16, HIS-19 y ADM-01–07, conservando HIS-01–19 y UX-01–03. Las mejoras de renta y Facebook de 06 siguen en la rama de revisión. Ninguna autorización de publicación se presume.

- **Objetivo.** Reducir datos privados en las respuestas, restringir el ámbito de confianza en la identidad de Sites (A06), evitar altas duplicadas o ediciones que reactiven accesos retirados, validar tipo y tamaño antes de escrituras y proteger el acceso a medios (A08). Verificar historial y controles en cada solicitud.
- **Dependencias.** El proveedor debe validar la identidad y sustituir las cabeceras antes del Worker. El origen esperado es el actual de Sites. La API local solo admite la identidad simulada de pruebas con datos sintéticos. SQLite en memoria representa las consultas y lotes. R2 se simula con objetos locales. No conectar con producción, identidades reales, TMDB, D1 ni R2 reales.
- **Riesgos.** Restringir dominios puede cerrar la administración en un futuro alojamiento o staging. Se deberá revisar su frontera antes del traslado. Preservar lecturas públicas de la PWA y Pages, programas anteriores, permisos de edición y carga JSON de respaldo. Los archivos heredados con tipos no admitidos exigirán revisión. Mantener los límites históricos de películas, presentaciones, video y respaldos.
- **Coste y compatibilidad.** Sin servicios, paquetes, tablas ni migraciones. Limitar trabajo antes de leer cuerpos y evitar copias de medios donde sea posible. Medir la respuesta pública en el entorno local. No resolver A05 cambiando el límite de catálogos sin respaldo y un contrato de alojamiento verificado.
- **Reversión prevista.** Cerrar el borrador si se rechaza. Si se integrase, revertir el commit en una rama nueva, repetir compilación y suites, comprobar el hash anterior y revisar permisos antes de cualquier entrega futura. Los cambios reales de acceso y archivos requerirían una recuperación separada. No modificar datos para ensayar la reversión.
- **Puertas.** 02 abierta por respaldo integral D1/R2, restauración verificada, protección de ramas y staging autenticado. Sin despliegues, cambios en main o workflows. 08 queda fuera del alcance.

Referencias de diseño de OWASP consultadas el 15 de diciembre de 2026 sobre [autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [API REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) y [archivos](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

## Resultado de la rama de revisión

**Sin publicar.** Los controles descritos a continuación se ejecutaron localmente. La versión pública no recibió estos cambios ni los de la etapa 06.

### Permisos y datos

| Identidad | Lectura del panel | Escritura |
| --- | --- | --- |
| Anónima, inactiva o sin rol reconocido | Ninguna. Se mantiene la cartelera pública | Ninguna |
| Consulta | Películas, próximos estrenos y productos, incluidas fichas inactivas del panel | Ninguna |
| Dulcería | Productos | Productos y sus imágenes |
| Programación | Películas, próximos estrenos y presentación | Cartelera, periodos, próximos estrenos, cabecera y QR |
| Administración y titular | Catálogo, presentación, eventos, configuración, miembros e historial | Administración completa salvo modificar al titular mediante membresías |

Se mantienen las listas vacías esperadas por los formularios cuando una sección queda fuera del rol. Cada petición privada comprueba la identidad y la membresía vigentes. Un navegador que ya recibió datos puede conservar una vista anterior en memoria. Una revocación impide nuevas lecturas o escrituras autorizadas con esa membresía, sin borrar las copias ya recibidas.

El Worker compilado usa el origen HTTPS de Cinema CCU en Sites para administración. Los demás orígenes conservan acceso a la cartelera pública. La validación de origen por sí sola no acredita la identidad. Antes de cualquier traslado hay que verificar que el proveedor autentica y sustituye las cabeceras de identidad y que no existe acceso directo al servidor fuera de esa frontera. El ensayo local declara un origen alterno únicamente en la llamada interna con datos ficticios. El navegador no selecciona ese parámetro en el Worker compilado.

Se distinguen alta, edición y retiro según el contrato de los formularios compartidos. Una alta de un correo ya inscrito o una edición de una cuenta que dejó de existir recibe 409. La operación y su registro se ejecutan dentro del mismo lote transaccional. La prueba de fallo de almacenamiento confirmó que no queda un asiento sin cambio. Si dos administradores editan una cuenta que aún existe, sigue sin haber una revisión individual de cada membresía. También queda pendiente distinguir un retiro seguido de una nueva alta del mismo correo cuando hay formularios antiguos abiertos.

### Protección de solicitudes y medios

- Las vistas públicas seleccionan campos de funciones, periodos, redes, patrocinadores y fondos. Los elementos ocultos o vencidos se rigen por las reglas de publicación existentes. Los datos privados de administración no se incorporan a la copia de la PWA.
- Solo se admite JSON de tipo declarado con UTF-8 válido para esas operaciones. Se rechazan tipos y longitudes incompatibles y órdenes de eliminación ambiguas. Límite de miembros de 4 KiB, evento de 16 KiB y configuración visual de 128 KiB. Se conservan 12 MiB para ficha, presentación y restauración, 768 KiB por imagen gestionada y 50 MiB por archivo de evento. Son límites de aplicación, sin garantía sobre tamaños admitidos por el proveedor.
- Se comprueba el tipo de las imágenes antes de leer su contenido y la firma antes de guardar. Los eventos verifican los metadatos para activar y servir archivos. Una consulta HEAD solicita los metadatos. Los rangos de video leen la selección del evento en SQLite, evitando enviar todo el catálogo al Worker. La vista previa privada de evento no concede lectura cruzada a otras páginas. Los archivos publicados conservan la lectura del lobby.
- Si la longitud está declarada se copian los fragmentos directamente al búfer final. El verificador de firma reutiliza el arreglo de bytes. Con longitud desconocida aún puede requerirse una copia para unir fragmentos. No se midieron picos de memoria, codecs, cuotas ni eliminación de archivos huérfanos. Las firmas no certifican por sí solas la integridad de un archivo.
- Las consultas previas de navegador para la API se limitan a la lectura pública de estado. Las respuestas administrativas restringen el uso en otros orígenes, no se guardan en caché y omiten el referente. Se preservan la política de contenido y el bloqueo de marcos.

### Verificación, costes y reversión

[Pruebas y pasos de reproducción](TESTS.md) · [Flujo de accesos](evidence/etapa-07/panel.json) · [Node 22](evidence/etapa-07/performance22.json) · [Node 24](evidence/etapa-07/performance24.json)

El Worker pasó de 5 378 857 a 5 383 342 bytes, un incremento de 4 485 bytes. Con gzip el incremento fue de 1 492 bytes. La precarga programada de la PWA sigue en 20 rutas y 297 494 bytes. En las 31 consultas estables se transfirió un cuerpo de 7 841 bytes y hubo 30 respuestas 204. Con una edición se transfirieron dos cuerpos y hubo 29 respuestas 204. En ambos casos se contaron 31 lecturas de catálogo de las solicitudes públicas. Las medianas locales sin edición fueron 0.2492 ms en Node 22 y 0.2057 ms en Node 24. Son mediciones en memoria, sin latencia real de red. No se contrataron recursos ni se midió facturación.

La prueba de reversión aplicó el parche inverso sobre una copia temporal de la candidata y regeneró el Worker. Se recuperó el SHA-256 anterior `dc7ecb5a3377f43d3cfa70bc0760370812441ab14df49dfc05c2cae5f888acbf` y la suite anterior pasó 112/112 en Node 24. Para una integración futura se requerirían una nueva rama y `git revert <commit-de-07>`, revisión de los controles que se retiran y pruebas completas antes de solicitar autorización. Este ensayo solo comprueba el retroceso del código.

### Pendientes antes de una publicación

1. Resolver los cuatro pendientes de 02 y validar los lotes, la identidad del proveedor, la restauración y los rangos de medios en staging autenticado.
2. Revisar el tamaño de filas y la retención de medios con el proveedor antes de definir cuotas o borrados. Sigue pendiente una política de frecuencia de solicitudes. No se realizaron cambios en la infraestructura.
3. Confirmar una versión de entrega comparada con Sites y obtener autorización expresa. No se probó en producción, en teléfonos o TV físicos ni se realizó una certificación de seguridad. El diseño por sede corresponde a etapas posteriores.
