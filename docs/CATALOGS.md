# 17.2 · Catálogos y administración integral

## Decisiones previas

La base es el PR #25 en 6dba119. El Worker reconstruido coincide con la fuente privada v3 dd2c8dd, SHA-256 4aafc27d2eb38734bf31bf2c431f76a368b8bdd54a4a0e30e0bed0e252e06325. El workflow de Pages está bloqueado y esta rama no lo dispara. Autorizada exclusivamente la publicación en el laboratorio privado tras las pruebas, conservando el acceso del titular. No se sincronizará el catálogo del CCU.

Reutilizar el documento D1 del ensayo, las verificaciones de revisión, los formularios, las vistas compartidas y el calendario de estrenos. Adaptar las fichas anteriores en memoria sin escritura por consulta ni migraciones masivas. No inventar usuarios, contratos ni aforos. Mantener el límite conjunto de 400 000 bytes por identidad, sin dependencias de pago o proveedores adicionales. Mantener los archivos binarios fuera del catálogo.

Riesgos principales. Los cambios de duración pueden causar empalmes. Las excepciones deben aplicarse por igual en el cálculo de cupos, lobby, red y reportes. Los cambios de nombre o de programa no deben transferir asistencias ni romper enlaces. Un nombre de responsable no acredita identidad ni crea una cuenta. Probar con datos ficticios, verificar perfiles, conflictos, contenido privado y lectura de la versión anterior.

Reversión. Usar un commit inverso en otra rama. Ante un fallo alojado, detener ediciones, conservar la base y los informes y solicitar autorización para recuperar una versión compatible. La v3 ignora excepciones y referencias nuevas. No reactivar escrituras con la versión antigua sobre documentos actualizados. El código por sí solo no recupera datos. Sin cambios en la operación pública ni en main.

## Versión privada 4 · 21 de diciembre de 2026

La publicación de Sites corresponde al Worker de GitHub a8ff735. Se conservó el acceso de la cuenta titular. No se cambió el producto público ni se escribieron registros de prueba en la base alojada. La versión anterior se describe en [el diagnóstico de entradas](INPUT_AUDIT.md).

### Qué se registra y dónde se utiliza

| Entrada | Uso y límites |
| --- | --- |
| Catálogos → Películas | Título, año y duración. Clasificación, sinopsis, premios, ID numérico de TMDB, póster HTTPS y enlace a YouTube o Vimeo opcionales. El ID genera una liga de consulta en la red. No hay búsqueda remota, carga de archivos ni reproducción incrustada en este módulo. |
| Catálogos → Ciclos | Nombre, presentación, imagen, orden y fechas descriptivas. En Distribución se reutiliza el ciclo y en Cultura se vincula una lectura. La vigencia ejecutable corresponde al permiso y a la programación. |
| Catálogos → Cineclubes y Responsables | Se comparte un cineclub entre sedes y se asignan responsables ficticios. Cambiar el nombre del cineclub actualiza las sedes asociadas. No se crean cuentas. |
| Sedes → Editar o Salas | Contacto, mapa y logo por enlace HTTPS. Alta de salas, nombre, aforo y suspensión reversible. El enlace de la sede y los identificadores de las salas se mantienen al renombrar. La suspensión oculta la oferta de la vista de consulta. No representa una cancelación estadística. |
| Distribución | Una propuesta de película y ciclo para una o varias sedes. Los destinos se validan juntos. Se puede aceptar, rechazar o retirar una propuesta pendiente. La aceptación se hace por sede. |
| Catálogos → Distribuidores y Derechos | Asociar titular, referencia y condiciones internas al permiso. Para corregir el permiso hay que revocarlo y emitir otro. Los datos internos quedan fuera de las vistas de consulta. |
| Catálogos → Tarifas y Cartelera | Seleccionar precio manual o tarifa. El nombre y precio se copian en el periodo. Al editarlo se puede conservar la tarifa anterior. El precio está sujeto al máximo autorizado. |
| Cultura | Añadir fecha, hora, lugar, enlace de registro, película y ciclo. Guardar el borrador y publicar en el ensayo son acciones separadas. |

Para ensayar, crear una ficha, pulsar **Distribuir**, seleccionar el ciclo y marcar los destinos. En cada sede aceptar en **Distribución**, crear el permiso en **Derechos** y programar en **Cartelera**. Usar solo enlaces de prueba sin datos privados, pues los servidores de imágenes reciben solicitudes de los navegadores.

### Calendario e informes

En **Editar función** se eligen días de la semana. Para suspender un día se agrega su fecha en **Días sin funciones**. Para modificar solo una jornada se indica la fecha seguida por todos los horarios que deben quedar, por ejemplo `2027-01-08 16:00, 19:30`. Las excepciones se calculan en los cupos, las consultas y la asistencia. La cancelación en Observatorio solo describe el resultado de la función.

La clave de cada función combina sede, sala estable, fecha, hora, periodo y permiso. La captura congela título, año, ciclo, sala y acceso. Las sustituciones que afectan informes al editar requieren confirmación. Retirar un periodo conserva los informes capturados. Una corrección de asistencia incrementa su revisión. Una función retirada antes de su captura no crea por sí sola un informe histórico.

Al leer v3 se conservan nombres de ciclo o cineclub por coincidencia literal. Los informes se vinculan cuando existe una coincidencia única de sede, sala, fecha, hora y película. Sin correspondencia clara permanecen separados. No se puede reconstruir información ya perdida en v3 ni distinguir retrospectivamente repeticiones idénticas sin identificador. La adaptación se guarda con la siguiente escritura válida por revisión. No se ejecutó una migración sobre cuentas alojadas.

### Alcance pendiente

La autenticación de varios operadores, la delegación por sede y los datos institucionales requieren una entrega autorizada aparte. La dulcería, los próximos estrenos y los reproductores del sistema público no se cambiaron. El catálogo del laboratorio no importa esos datos ni publica en el CCU. No se comprobó una restauración de D1 alojada en esta etapa. Rige la reversión descrita al inicio.
