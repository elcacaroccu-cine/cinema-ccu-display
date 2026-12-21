# Qué se puede registrar en Cinema CCU

Revisión del 20 de diciembre de 2026 sobre el PR #24, commit 56f6669. Solo diagnóstico. No se modificaron la aplicación ni los datos alojados. Se compararon dos productos independientes. Lo disponible en uno no se transfiere automáticamente al otro.

| Entorno | Fuente verificada en Sites | Alcance comprobado |
| --- | --- | --- |
| Laboratorio privado v3 | dd2c8dd1b55310cb39ff8149f3a6d0308af0e268 | Administración de ensayo, cartelera y lobby por sede, red, cultura y Observatorio. Código del Worker reproducido localmente y datos ficticios en memoria. |
| Cinema CCU público v29 | de176786073d004f933cd4c8fc53b839414856b2 | Panel del CCU, lobby y aplicación informativa. Revisión del código de la entrega [11.1](RELEASE_11_1.md) y comprobaciones de funciones locales. Sin iniciar sesión ni escribir en producción. |

## Lo que conviene corregir primero

1. **Proteger los informes cuando cambia la programación.** Reservar una identidad permanente por función. Una corrección del reporte conserva esa identidad. Una película sustituta necesita otra. Si ya hay un reporte, pedir una decisión explícita al reprogramar. Conservar la ficha histórica y evitar que las visitas de una obra pasen a otra.
2. **Dar de alta las películas y los ciclos una sola vez.** Poder corregir la ficha antes de enviarla, distinguir homónimos por año, avisar de coincidencias y retirar sin perder el historial. Seleccionar el ciclo desde Distribución y Cultura. Separar la creación de una película del envío a una sede.
3. **Completar el directorio.** Registrar un cineclub una vez, asociar varias sedes, gestionar sus salas, designar responsables y poder suspender una sede o sala sin borrar funciones. La cuenta titular del ensayo no permite delegar. Para probar la red con otros operadores se necesitan autorizaciones por sede verificadas en servidor.
4. **Habilitar excepciones por fecha.** Permitir que una función se cancele o se reprograme sin retirar todo el periodo. Diferenciar el cambio en la cartelera de la anotación estadística. Una cancelación en el Observatorio solo afecta al informe.
5. **Unificar lo que se acepta y lo que se muestra.** Corregir la diferencia entre Vimeo y YouTube y el criterio de visibilidad de registros antiguos. Probar con la misma entrada en las dos vistas. Hasta entonces usar YouTube para los avances y marcar expresamente Activo en productos y próximos estrenos.

## Laboratorio privado v3

En esta tabla, Coordinación y Perfil de sede son simulaciones bajo una misma cuenta. Los estados describen la versión alojada según el código cotejado. Los controles de los prototipos centrales no se cuentan como opciones disponibles en el laboratorio.

| Lo que se muestra | Entrada actual | Qué se puede corregir o retirar y qué falta |
| --- | --- | --- |
| Cineclub o institución | Coordinación → Sedes, campo de texto | Se cambia en cada ficha. Falta un directorio compartido. Un cambio de nombre no se propaga a las otras sedes del mismo cineclub. |
| Sede, ubicación, enlace | Sedes → Dar de alta sede | Alta y edición disponibles. El enlace se genera o se define al crear y se conserva al renombrar. Falta suspender, reactivar o archivar. |
| Salas y aforo | Sedes → Editar | Se pueden configurar una o dos salas y añadir la segunda por aforo. Faltan nombres propios, más salas y suspensión. Los registros antiguos no reciben aforo inventado. |
| Hora de la sede, marca y contacto | Zona fija de Puebla e identidad común de Cinema CCU | El reloj se calcula. No hay selección de zona, logotipo local, contacto, indicaciones de acceso o mapa por sede. |
| Responsable y permisos de administración | Selector de perfil de ensayo | Falta asignar usuarios a una sede y revocar su acceso real. No confundir los derechos de exhibición con el acceso de personal. |
| Película, año y duración | Distribución → Crear película → Enviar a la sede | Permite crear o elegir una película. Falta corregir o archivar la ficha central. Dos altas iguales producen opciones indistinguibles. |
| Póster, ficha ampliada y avance | El lobby privado genera una ilustración con el título | Sin carga de póster ni campos de clasificación, sinopsis, premios, TMDB o tráiler en esta versión. Esos controles sí existen en la operación pública del CCU. |
| Ciclo de la función | Texto libre obligatorio en cada propuesta | El administrador y el Observatorio usan el texto. Falta alta reutilizable, edición, vigencia, orden, imagen y vínculo con Cultura. El nombre no llega a la tarjeta de la red ni al lobby. |
| Propuestas de exhibición | Coordinación → Distribución, una película y una sede por envío | Se puede aceptar. Faltan rechazo, devolución, retiro de propuesta y envío conjunto a varias sedes desde esta vista. |
| Versión, sala, vigencia, límite de funciones y precio máximo | Derechos → Nuevo permiso para una propuesta aceptada | Se crea y revoca. Las versiones se eligen de tres opciones fijas. Corregir requiere otro permiso. Faltan titular o distribuidor, referencia de autorización y condiciones documentales. |
| Periodo, horario y precio | Cartelera → Programar función | Permite editar y retirar el periodo. Admite una jornada o un rango, uno a cinco horarios diarios y cero como entrada libre. Se repiten todos los días sin excepciones. No hay tarifas por tipo de asistente. |
| Lecturas y actividades | Cultura → Nueva lectura | Formato, autoría, texto, etiquetas, créditos, fuentes, obra, destino y vigencia. Se puede editar, publicar y retirar. Faltan ciclo vinculado, hora, lugar e inscripción propia para una actividad. Las fechas de visibilidad no son el horario de un evento. |
| Asistencias, aforo disponible y cancelaciones | Observatorio → Capturar o Corregir, tras la hora de término | Guarda el último resultado y la revisión. El aforo registrado se sugiere y puede ajustarse. El informe necesita distinguir funciones sustituidas. No existe bitácora completa de valores anteriores. |
| Películas, precios y contenidos comerciales de cada sede | Solo se programa la película en el ensayo | Dulcería, anuncios de próximos estrenos, evento especial en bucle, cabecera, QR, fondos, patrocinadores y redes carecen de configuración por sede. Debe definirse qué se hereda de la red y qué se modifica localmente. |
| Consulta y recuperación de versiones | Revisión de escritura para detectar conflictos | El número de revisión no permite restaurar la agenda. No hay panel de restauración por sede. El CSV del Observatorio cubre solo su informe. |

Evidencia en [administración](../scripts/lab/admin.js), [guardado y proyección](../scripts/lab/model.js), [rutas](../scripts/lab/worker.js), [asistencia](../scripts/lab/observatory.js), [captura](../scripts/lab/observatory-view.js), [plantilla por sede](../scripts/central/pages.mjs) y [lector de red](../scripts/central/network-client.js). Hay trabajo reutilizable en los prototipos de [usuarios](USER_ACCESS.md), [sedes](VENUES.md), [distribución](DISTRIBUTION.md), [derechos](RIGHTS.md) y [cultura](CULTURE.md).

## Cartelera pública del CCU v29

| Información | Entrada en el administrador del CCU | Límite o riesgo |
| --- | --- | --- |
| Películas y estrenos | Cartelera y Cine estreno. Título, año, clasificación, sinopsis, premios, póster, referencia, avance, sala, fechas, horarios y precio. Hay edición y eliminación. | El estreno sí permite días y excepciones. Sala es texto libre, sin catálogo de aforos ni campo separado de idioma o versión por función. No hay casilla de visibilidad de película como la de productos. |
| Referencia y búsqueda de película | Configuración / TMDB y campo «TMDB ID» | El campo admite también una liga de IMDb, aunque el nombre no lo indica. La clave de búsqueda se configura por pestaña. |
| Próximos estrenos y avances | Próximos estrenos o ficha de película | Se edita el enlace y se puede desactivar un anuncio. El validador acepta Vimeo, pero los dos lectores solo reconocen YouTube. Falta un control editorial específico del orden de los avances. |
| Dulcería | Nombre, categoría, precio, descripción, imagen, activo | Se edita y elimina. Categoría es texto libre. Si falta el valor de activo en datos antiguos, el lobby y la aplicación usan reglas distintas. También afecta a los anuncios. |
| Evento especial | Activar, sustituir o detener imagen, video o YouTube | Un evento de pantalla a la vez. Falta agenda de eventos independientes con hora, duración, ubicación y publicación programada. |
| Cabecera y código QR | Cabecera y QR, imagen, descripción, visibilidad, texto y enlace | Cambiar el enlace de clic no cambia lo codificado en la imagen. El lobby requiere imagen y la aplicación requiere enlace. El texto vacío tiene una alternativa automática en la aplicación. |
| Fondos y patrocinadores | Fondos, Patrocinadores, imágenes, ubicación, orden y vigencia según el elemento | Configuración del CCU. Sin asignación por sede. |
| Redes y accesos de Facebook | Redes sociales administra la lista adicional de la aplicación | Los dos accesos principales de Facebook tienen la URL fija en el HTML. Cambiar la lista no actualiza esos dos enlaces. |
| Información pública y renta de salas | Nombre, marca, textos institucionales, Asesor de Espacios y extensiones 2617, 2645 y 2514 fijos | Falta una ficha institucional de contacto editable. Los horarios del reloj y los indicadores de actualización se calculan. |
| Usuarios y respaldo | Usuarios, roles y estado. Respaldos e historial del catálogo | Son controles del CCU. No crean responsables del laboratorio. Una recuperación del catálogo no restaura cuentas ni todos los archivos de medios. |

Evidencia en [panel](../dist/scripts/panel.js), [periodos](../dist/scripts/premiere-form.js), [cabecera y QR](../dist/scripts/presentation.js), [imagen institucional](../dist/scripts/branding-form.js), [lobby](../dist/scripts/main.js), [aplicación](../dist/app/app.js), [contactos fijos](../dist/app/index.html) y [validación de fichas](../worker/security.js).

## Qué se calcula sin otra captura

- El día, la hora, las fechas relativas y la vigencia dependen del calendario y la zona horaria.
- La película destacada de la aplicación pública sale de la agenda. La agrupación de horarios procede de la película, fecha y sala. Las entradas libres del laboratorio se deducen del precio cero.
- Las funciones realizadas, la ocupación, el desglose por modalidad y la cobertura se calculan a partir de programación y asistencia. Las visitas con tarifa anunciada no son ingresos comprobados.
- La revisión, la fecha de actualización, los contadores y las páginas del informe los genera el sistema. Las etiquetas de navegación y los avisos técnicos no necesitan formularios de alta.

## Criterio para próximas entregas

Antes de considerar cubierto un dato operativo, crear un registro ficticio desde el formulario, comprobarlo en cada vista prevista, corregirlo, comprobar una segunda sede sin cambios y retirarlo sin alterar el historial. Verificar el caso vacío, los permisos y la captura simultánea. Documentar qué procede de la red y qué se puede sobrescribir en una sede. Ningún punto de esta revisión autoriza despliegues ni abre la etapa 18.

[Pruebas y casos reproducibles](evidence/INPUT_CHECKS.md) · [Registro de ejecución](TESTS.md)
