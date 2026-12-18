# Etapa 16 · Cultura cinematográfica y formación de públicos

## Decisiones previas al desarrollo · 18 de diciembre de 2026

Base de GitHub 7d3a761 del PR #20. La entrega se limita a la macroetapa 3 y al ensayo local. Se conservan HIS-01–19 y MUL-01–06, en especial la consulta informativa, las identidades separadas y los respaldos. Sin escritura en Sites, GitHub Pages, Worker o cuentas reales.

- Objetivo. Dar contexto a una película, preparar una conversación de cineclub y ofrecer actividades formativas. Siete formatos de texto con firma, créditos, fuentes y etiquetas. Permitir buscar y filtrar desde la red de 15. Conservar la cartelera como inicio de la aplicación.
- Dependencias. Directorio de ensayo, perfiles de 11, fichas y ciclos de 13, horarios autorizados de 14 y servidor de 15. Usar la misma base SQLite y ampliar la verificación de 11.2. Ningún paquete, servicio, vídeo ni coste contratado.
- Riesgos. Evitar exposición de borradores, enlaces de sede indebidos, textos vencidos, confusión de versiones, pérdida de una edición concurrente e inserción de HTML. Restringir la edición a Coordinación. Permitir vista previa, publicación explícita y retiro. Separar la autorización de un texto del permiso de proyectar una obra. Sin perfiles del público ni analítica.
- Compatibilidad. Tablas aditivas en el ensayo. Mantener copias anteriores y probar recuperación y rechazo de esquemas incompletos. Los medios y páginas privadas siguen fuera del módulo. La red solo presenta textos vigentes de los destinos habilitados. Una edición en borrador conserva la publicación anterior.
- Reversión. Cerrar el borrador sin fusionar y detener el servidor de memoria. Para revertir una integración posterior, guardar y comprobar la copia ampliada, revertir los commits por orden inverso en otra rama y probar con una copia previa en una carpeta independiente. Conservar el respaldo ampliado. Nunca abrirlo con una versión que desconozca las tablas. No hay migración de producción.
