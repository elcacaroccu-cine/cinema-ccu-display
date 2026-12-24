# Laboratorio 16.1

## Antes de implementar

Base PR 21, árbol 1ccad074ed20d9cbeea32004cbe0a864767c768c. El sitio nuevo no tenía versión ni fuente de Cinema. No se sincroniza sobre Sites v29 ni se escribe en main (Pages publica al cambiar main). La rama independiente no dispara ese despliegue.

El servidor anterior depende de node:sqlite y disco local. El Worker de prueba usará su propia D1 y la identidad de Sites. Se reutilizan el validador de periodos, los componentes de sede y lobby, la aplicación de red y los formatos editoriales. El adaptador ejercita un subconjunto de 08–16. No es migración del motor transaccional ni prueba de usuarios reales. Sin nuevos paquetes, servicios de pago, medios reales ni acceso a producción. El coste variable depende de solicitudes, sondeos y lecturas/escrituras del laboratorio.

Riesgos y controles previstos. Escrituras simultáneas con revisión condicional, proyección separada de lectura, validación en servidor, aislamiento por identidad, cuotas y periodos acotados. Solo material ficticio. Datos incompatibles con producción por diseño.

Reversión. Conservar la base de ensayo. Desactivar el acceso al ensayo o volver a publicar la versión privada anterior compatible si existe. En Git revertir por commit independiente en la rama de revisión. Nunca apuntar la aplicación pública a esta base ni borrar tablas para deshacer cambios de código.

## Prueba de la versión privada 1

La persona titular puede abrir el laboratorio desde dos equipos de confianza con la misma cuenta. Usar únicamente datos de prueba. Mantener la sesión personal fuera de pantallas de acceso público. Los perfiles de Coordinación y Sede son simulaciones dentro de la sesión y no crean cuentas ni permisos reales.

1. Abrir la raíz del laboratorio en el primer equipo. Seleccionar Cineclub Horizonte. Anotar la revisión, la fecha, la sala y los horarios originales de una película vigente.
2. En el segundo equipo, abrir la misma sede y pulsar «Abrir lobby». Dejar esa página visible, en la fecha de hoy, con conexión. Comprobar la película durante su turno de rotación.
3. En el primer equipo, pulsar «Editar», cambiar una hora sin empalmar funciones y guardar. Comprobar el mensaje de guardado y el aumento de revisión. Si aparece un conflicto, volver a leer la programación antes de aplicar el ajuste.
4. Sin recargar el lobby, observar la siguiente consulta automática, prevista cada 30 segundos, más la latencia y el turno de rotación. Comprobar el mismo horario en «Aplicación de la red» y que Del Valle conserve sus funciones.
5. Restaurar el horario inicial desde la edición y verificar ambas vistas. Registrar navegador, equipo, sede, tiempos observados y cualquier error, sin credenciales. Si el cambio no se ve, comprobar primero la cuenta, sede, fecha, vigencia, permiso y conexión.

| Vista | Ruta dentro del laboratorio |
| --- | --- |
| Administración | `/` |
| Consulta de sede | `/cartelera/horizonte/` o `/cartelera/valle/` |
| Lobby | `/cartelera/horizonte/lobby/` o `/cartelera/valle/lobby/` |
| Red | `/red/` |
| Cultura | `/red/#dia=cultura` |

## Alcance y límites

Cada identidad empieza con dos sedes y dos películas ficticias, periodos de 30 días y permisos de 90 días desde la primera carga. Los ejemplos vencen. Revisar fechas y derechos antes de atribuir una cartelera vacía a un fallo de sincronización. Para agregar otra película, proponerla en Distribución, aceptarla en la sede, autorizar la sala y versión en Derechos y programar de uno a cinco horarios diarios en Cartelera. Cultura separa el borrador de la publicación con vigencia.

El Worker usa la tabla propia `lab_v1` y una revisión global por identidad. Dos escrituras sobre la misma revisión no pueden reemplazarse silenciosamente. El estado del ensayo se limita a 400 000 bytes por identidad. La implementación agrupa la información en un documento por identidad. No usarla como modelo de permisos compartidos ni como respaldo del catálogo. El laboratorio conserva la consulta por sede y red, con arte de ejemplo. El lobby comercial, sus medios, TMDB y sus usuarios siguen fuera del ensayo.

## Reproducibilidad y recuperación

Para reconstruir fuera de producción, ejecutar `node scripts/lab/build.mjs /tmp/ccu-lab.mjs` desde la raíz del repositorio. Comparar la huella con [TESTS.md](TESTS.md). La salida es un módulo para Worker. El simulador SQLite se usa solo en pruebas. Conservar el identificador y la base del sitio privado separados de los de producción. La versión 1 es la primera publicación privada. Si hay que retirarla, mantener el acceso restringido y preservar D1. Una reversión del código en GitHub no despublica Sites ni recupera datos modificados. No se ensayó una restauración alojada en este corte.

## 17.1 · Decisiones previas al alta

El formulario de v2 edita dos fichas y el Worker reconoce únicamente dos rutas. La compilación del PR #23 coincide byte a byte con la fuente privada 3c17199. Reutilizar documentos por titular, revisión condicional, páginas y permisos del laboratorio. Conservar la zona de Puebla y las salas numeradas del ensayo. La administración institucional de la etapa 11 continúa en el prototipo local. No trasladar cuentas, permisos ni credenciales.

Prevenir duplicados y colisiones de rutas, altas simultáneas, acceso a una sala inexistente y filtración de datos de aforo. Mantener los enlaces al cambiar el nombre, aceptar documentos antiguos sin aforo y conservar intacta la muestra separada. Sin dependencias o servicios adicionales. Cada sede consume espacio del límite conjunto de 400 000 bytes. El workflow de Pages está bloqueado y esta rama no lo dispara.

Para revertir, usar un commit inverso en otra rama. Si se autoriza retirar el cambio alojado, recuperar la versión privada 2, conservar la base y evitar nuevas ediciones desde esa versión porque sus rutas solo reconocen dos sedes. Volver a la versión compatible para recuperar el acceso a todas las sedes. No borrar datos ni sustituir producción.

### Registro en la versión 3

1. Con la cuenta titular entra en **Coordinación → Sedes → Dar de alta sede**. Si aparece **Perfil de sede**, cambia a Coordinación.
2. Usa un nombre ficticio único, el cineclub o institución, la ubicación y el aforo de la primera sala. Escribe el segundo aforo solo si existe otra sala. El identificador es opcional. Si lo dejas vacío se genera con el nombre. Solo usa letras sin acentos, números y guiones si lo personalizas.
3. Pulsa **Crear sede**. La ficha seleccionada permite editar, abrir el lobby o consultar la cartelera privada. Si cambias el nombre conservarás el enlace. Puedes añadir la segunda sala después. No se permite retirar una sala ya creada desde este formulario.
4. En Coordinación usa **Ir a Distribución** para proponer una película, aceptar la propuesta y autorizar la sala en **Derechos**. Después programa el periodo y los horarios en **Cartelera**. El botón **Administrar sede** simula el perfil local. El cambio de perfil no otorga acceso a otra persona.
5. El Observatorio muestra las funciones terminadas y sugiere el aforo registrado al capturar. La muestra independiente conserva sus dos sedes originales. El laboratorio utiliza hora de Puebla. Para probar entre equipos se requiere la misma identidad titular. No usar información real.

### Versión 4 · Catálogos

Entrar en **Coordinación → Catálogos** para registrar películas, ciclos, cineclubes, distribuidores, responsables ficticios y tarifas. En **Sedes → Salas** se puede añadir, renombrar y suspender salas. Para reutilizar una película entre sedes, pulsar **Distribuir** en su ficha, seleccionar un ciclo y marcar los destinos. Consultar la [guía de registro, programación y captura](CATALOGS.md). El laboratorio solo permite ensayos con la cuenta titular.

### Versión 5 · Volver e Inicio

En la cabecera, **Inicio** abre la cartelera del panel de trabajo. Si entraste desde un perfil de sede, conserva esa sede y el perfil. **Volver** permite desandar las vistas internas recientes en la misma pestaña, incluidos los cambios de día y el paso a Cultura en la red. Guarda tus cambios antes de salir de un formulario.

Al entrar al lobby mediante un enlace directo, **Volver** abre la cartelera de esa sede y conserva la fecha solicitada. Desde Salas permite regresar a Sedes. Al abrir la red directamente, Inicio usa la sede inicial del laboratorio. Si el navegador no permite recordar la ruta, los controles conservan un enlace interno de respaldo.

### Versión 6 · Programación y asistencia por sede

La actualización 18.1 es interna. Para comprobarla, abrir **Observatorio → Probar con datos de muestra**. Elegir un informe de cada sede en pestañas separadas y guardar ambos. Los informes de la muestra son independientes de las funciones del laboratorio. Un formulario antiguo de la misma sede muestra un aviso si alguien ya guardó un cambio. Actualizar y revisar los datos antes de volver a guardar. El cambio de perfil de la cuenta titular sirve para simular la vista local. No otorga acceso a otras personas.
