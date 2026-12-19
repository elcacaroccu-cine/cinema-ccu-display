# Etapa 16 · Cultura cinematográfica y formación de públicos

## Decisiones previas al desarrollo · 18 de diciembre de 2026

Base de GitHub 7d3a761 del PR #20. La entrega se limita a la macroetapa 3 y al ensayo local. Se conservan HIS-01–19 y MUL-01–06, en especial la consulta informativa, las identidades separadas y los respaldos. Sin escritura en Sites, GitHub Pages, Worker o cuentas reales.

- Objetivo. Dar contexto a una película, preparar una conversación de cineclub y ofrecer actividades formativas. Siete formatos de texto con firma, créditos, fuentes y etiquetas. Permitir buscar y filtrar desde la red de 15. Conservar la cartelera como inicio de la aplicación.
- Dependencias. Directorio de ensayo, perfiles de 11, fichas y ciclos de 13, horarios autorizados de 14 y servidor de 15. Usar la misma base SQLite y ampliar la verificación de 11.2. Ningún paquete, servicio, vídeo ni coste contratado.
- Riesgos. Evitar exposición de borradores, enlaces de sede indebidos, textos vencidos, confusión de versiones, pérdida de una edición concurrente e inserción de HTML. Restringir la edición a Coordinación. Permitir vista previa, publicación explícita y retiro. Separar la autorización de un texto del permiso de proyectar una obra. Sin perfiles del público ni analítica.
- Compatibilidad. Tablas aditivas en el ensayo. Mantener copias anteriores y probar recuperación y rechazo de esquemas incompletos. Los medios y páginas privadas siguen fuera del módulo. La red solo presenta textos vigentes de los destinos habilitados. Una edición en borrador conserva la publicación anterior.
- Reversión. Cerrar el borrador sin fusionar y detener el servidor de memoria. Para revertir una integración posterior, guardar y comprobar la copia ampliada, revertir los commits por orden inverso en otra rama y probar con una copia previa en una carpeta independiente. Conservar el respaldo ampliado. Nunca abrirlo con una versión que desconozca las tablas. No hay migración de producción.

## Guía de revisión

### Muestra para lectura

Abrir `Cinema_CCU_Cultura_16.html` con un navegador con JavaScript. El archivo se genera desde la raíz del proyecto con `node scripts/central/network-sample.mjs ../Cinema_CCU_Cultura_16.html --cultura`. Debe ser una ruta nueva fuera del repositorio. Sin la opción se conserva el recorrido inicial de 15.

La muestra fija el 18 de enero de 2027 y usa dos cineclubes ficticios. Contiene un texto curatorial, un ensayo, un material didáctico y una actividad formativa. Buscar «fotografia» encuentra el material sobre luz y reflejos. Abrir el texto del ciclo «El tiempo del agua» y elegir «Buscar en cartelera» busca «El río de papel». Se conserva el día elegido. El botón busca por título y los horarios se mantienen sujetos a las reglas de 14. El archivo es una muestra cerrada, sin cuentas ni posibilidad de modificar la red.

### Ensayo de edición

1. Ejecutar `node scripts/central/users.mjs` desde una terminal privada. El proceso muestra la dirección local y las claves temporales. Abrir dos sesiones independientes con los usuarios ficticios `coordinacion` y `visitante`. El servidor empieza sin textos y se descarta al detenerlo.
2. En Coordinación, elegir «Cultura cinematográfica» y «Crear contenido». Indicar formato, título, firma pública, texto y fechas. Se pueden añadir créditos, fuentes en texto plano, etiquetas, sede, película con revisión fija y ciclo. La edición admite hasta 5 000 caracteres. Solo esta ruta acepta formularios de hasta 65 536 bytes. Se mantiene el máximo de 4 096 en las demás.
3. Guardar el borrador, revisar la vista previa y confirmar «Publicar en el ensayo». En la otra sesión, abrir «Consultar la red de cineclubes» y «Cultura cinematográfica». El enlace directo del ensayo es `/red/#dia=cultura`. Usar fechas que incluyan el día local actual para ver la lectura.
4. Editar y guardar de nuevo. Mientras la corrección sea un borrador, el visitante verá la edición publicada. Una publicación nueva sustituye la anterior de inmediato y después se aplica su vigencia. Para mantener una edición anterior hasta la fecha de relevo hay que conservar la nueva como borrador y confirmarla ese día. «Retirar publicación» oculta la edición pública en la siguiente consulta y conserva el historial.

## Decisiones y límites

- Formatos disponibles. Texto curatorial, ensayo, perfil de dirección, historia del cine, entrevista, material didáctico y actividad formativa. La agenda de un taller se describe en el cuerpo. Sin registro de asistentes.
- La firma es pública. El identificador del operador, las claves internas, los folios y los borradores permanecen privados. El servidor controla los permisos de Coordinación. Se solicita confirmación editorial y se rechazan cambios con revisión obsoleta. La comprobación de autoría y de permisos sobre los textos es humana.
- Las fechas de visibilidad son inclusivas. El servidor usa el reloj local de cada sede. La fecha elegida para consultar funciones no adelanta la publicación de lecturas. Un ciclo requiere aceptación y entrega vigente por destino. Una obra enlazada a un ciclo debe coincidir con la revisión ofrecida. Un texto puede existir independientemente de la autorización para proyectar la película.
- La vista activa revalida cada 30 segundos y al volver a primer plano. La desconexión detectada oculta las lecturas hasta revalidar. El intervalo efectivo depende del navegador. La agenda conserva su propia versión. Los textos vigentes se cargan juntos solo al entrar a la sección. La búsqueda opera en el dispositivo. Conviene evaluar paginación y recuperación de la posición de lectura antes de ampliar el catálogo.
- La comprobación de copias reconoce el esquema ampliado y los anteriores. Se verificó la recuperación de una publicación con nueva edición privada y de una retirada. [Resultados de laboratorio](TESTS.md). No se alteró la base de datos del servicio público.
