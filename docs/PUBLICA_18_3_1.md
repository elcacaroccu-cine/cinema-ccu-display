# 18.3.1 · Aplicación para visitantes del CCU

28 de diciembre de 2026. Alcance previo a la intervención. Rama independiente desde c1c569e, base de la entrega pública de Sites 29 (de17678). El Worker de esa base recompilado con node scripts/build-worker.mjs coincide byte por byte con la fuente de Sites. La rama multisede se mantiene fuera de esta entrega.

Objetivo. Facilitar la visita al CCU, regresar a la cartelera y compartir la aplicación. Conservar programación, estreno por periodo, carteles, renta, redes, accesibilidad, enlaces y créditos. Añadir una imagen editorial ilustrativa independiente de la película destacada. Respetar los destinos del QR administrable y del lobby. Sin formularios de identidad, cambios de datos ni dependencias de pago.

Riesgos. El mapa abre un tercero solo por acción de la persona. Usar la dirección oficial, sin prometer servicios ni rutas de transporte sin verificar. Evitar que el QR o el enlace compartido incluyan sesiones, búsquedas, rutas de edición o datos personales. Mantener el ámbito de caché de la aplicación y verificar la actualización y el uso sin conexión. Revisar peso, foco y anchos móviles.

La publicación general sigue bloqueada por RELEASE_GATE.json. Antes de desplegar, verificar protección de ramas, nueva copia independiente D1/R2, restauración del corte, ensayo autenticado con roles distintos y autorización específica del titular. Reversión antes del despliegue mediante cierre del borrador o nuevo commit. Después, con autorización, volver al artefacto de Sites 29, comprobar actualización de caché en clientes existentes y revisar app, administración y lobby. No reponer datos por un cambio visual.

## Ajuste de la entrada antes del ensayo

La portada debe abrir el recorrido cultural. Conectar la primera pantalla con la película destacada, los estrenos, la visita y la conversación sobre cine. Usar preguntas editoriales propias sobre montaje, sonido y fuera de campo. Mantener el catálogo como única fuente. Evitar estrenos ficticios y enlaces a fichas ocultas por filtros. Volver al diseño anterior mediante reversión del commit en rama. Se conserva la versión 4 del entorno de recuperación para una reversión autorizada del ensayo, sin modificar sus datos.

### Precios opcionales

Si falta el precio o es inválido, indicar «Precio por confirmar» y mantener la gratuidad explícita. No inferir gratuidad por ausencia del dato. Probar importes y fichas incompletas. Renovar la caché de la aplicación sin afectar el catálogo. La corrección se revierte mediante un commit nuevo. Conservar la fuente de v5 del ensayo.

### Contenidos precargados · 28 de diciembre de 2026

Reemplazar las preguntas sueltas por lecturas vinculadas por título y año a las películas. Ofrecer el archivo editorial aunque la programación del ensayo no coincida. Distinguir trama, interpretación y fuente. Complementar Cómo llegar con un directorio local filtrable, datos de referencia, enlaces de mapa y opciones de transporte. Sin seguimiento de ubicación, API de pago, altas en D1 ni cambios de permisos. Los textos residen en la aplicación, la cartelera sigue en su fuente única. Riesgos de homónimos y de ubicaciones desactualizadas. Comprobar año, no presentar una lectura como función, indicar que se confirme el destino. Volver a v6 del ensayo solo con autorización, comprobar la renovación de la caché y conservar los datos.

## Plan de la versión 8 del ensayo privado · 28 de diciembre de 2026

Partimos del PR 35 en e519eb6 y del ensayo v7 en 7307479. Conservamos la identidad, QR, CSP, medios y catálogo aislados del ensayo. La Agenda integra funciones y actividades del mes, incluidas fechas pasadas aún publicadas. Se reutilizan los periodos, salas, precios y lecturas. Las piezas especiales sin fecha se presentan aparte. El Devocionario reúne las preguntas. Recepción sustituye el enlace de accesibilidad y el directorio ofrece apertura según el teléfono con alternativa web.
Sin migraciones, dependencias nuevas ni coste contratado. Riesgos previstos: duplicar funciones, confundir precio desconocido con gratuidad, mezclar meses o mostrar una copia antigua del navegador. Probar catálogo sintético y comprobar caché, accesos y origen del ensayo. La entrega a otra app depende del equipo y requiere validación física. Reversión mediante commit inverso en rama y, solo con autorización nueva, recuperación de v7 sin tocar datos. Único despliegue autorizado para estos cambios en el ensayo privado.
