# Etapa 05 · Administración de Cinema CCU

## Plan y decisiones previas · 15 de diciembre de 2026

Rama `feat/etapa-05-2026-12-15` desde el PR #5, `7ea045e`. Reducir solicitudes repetidas al abrir administración, cambiar de sección y editar. Cubrir ADM-01–07 manteniendo HIS-01–19, UX-03 y revalidación de 04. El diagnóstico de [AUDIT.md](AUDIT.md) se conserva. Solo ensayos ficticios en loopback. La etapa 02 sigue abierta y bloquea cualquier despliegue.

- **Dependencias.** Formulario compartido de administración, permisos y revisión en Worker, historial D1, medios en R2, lobby y PWA. Sin paquetes nuevos en aplicación, tablas adicionales ni contratación. Usar un bloque opcional de configuración por catálogo, separado de cabecera y QR. Conservar referencias históricas.
- **Imágenes.** Para nuevas cargas de esta etapa, validar, decodificar, reducir sin deformar y enviar bytes rasterizados por separado. Guardar solo la referencia. Mantener la entrada por URL en dulcería. Verificar en servidor tipo, tamaño, permisos, existencia del objeto y referencia publicada. No borrar bytes al retirar una imagen del catálogo porque puede estar en historial. Una carga no confirmada puede quedar sin referencia. Revisar inventario antes de cualquier limpieza.
- **Vigencia.** Fechas inclusivas de Puebla. Un fondo seleccionado con retorno al fondo claro original. Patrocinadores simultáneos ordenados por posición y un identificador estable. Mostrar únicamente elementos publicados y vigentes. Evitar que el 204 de la etapa 04 impida el cambio de día. Fallback de lectura sin conexión al vencer una promoción.
- **Seguridad.** Solo Administración gestiona fondos, redes y patrocinadores. Administración y Dulcería pueden subir imágenes de producto. Preservar revisión optimista, verificación de origen y autorización en cada escritura. Reutilizar en memoria la lectura de una sesión durante la navegación. Comprobar conflictos y recarga explícita. Las futuras sedes necesitarán su propia autorización y espacio de medios.
- **Coste y límites.** Cada archivo confirmado ocupa un objeto y requiere operaciones de escritura, validación y lectura. El JSON por sí solo no respalda los bytes de R2. Probar la inclusión de medios actuales e históricos en el inventario de recuperación. El coste productivo depende de tráfico y retención. No usar datos reales.
- **Reversión prevista.** Cerrar el borrador si se descarta. Si ya se integró, crear rama y revertir el commit con git revert, reconstruir y repetir pruebas. Antes de un eventual retroceso operativo respaldar y verificar D1/R2, conservar objetos e historial y elegir un estado compatible. La versión previa desconoce los nuevos medios y configuraciones. La reversión de código no restaura datos.

## Guía de la candidata

Abrir `/admin/` en la copia de ensayo. «Guardar y publicar» actualiza el catálogo de ese entorno. En esta etapa la administración compartida se simuló en memoria.

| Apartado | Qué puede hacer el equipo |
| --- | --- |
| Dulcería | Abrir un producto o agregarlo, cargar una foto o escribir una URL HTTPS, revisar la vista previa y guardar. «Quitar imagen» conserva el resto de la ficha. La última fuente seleccionada sustituye la anterior. |
| Fondos | Elegir el original, uno de siete diseños o una imagen propia. El selector muestra Navidad, Año Nuevo, Reyes, Amor y Amistad, Día de las Madres, Fiestas Patrias y Día de Muertos. Se puede reemplazar o quitar el archivo guardado. La miniatura ilustra el diseño. |
| Redes sociales | Agregar nombre y enlace HTTPS, cambiar el orden, ocultar o quitar y guardar. Se muestran en la PWA junto al área de QR. La URL del QR permanece independiente. |
| Patrocinadores | Agregar nombre, logo, enlace HTTPS, ubicación, orden, visibilidad y fechas. Elegir cabecera del lobby, pie del lobby, aplicación o pie y aplicación. En cada espacio del lobby se alternan cada 12 s, respetando la pausa y el foco. El anuncio de cabecera ocupa la franja del reloj, separado del banner del ciclo. |

Los tres apartados nuevos requieren el rol Administrador. Dulcería admite además su rol específico. Las acciones de edición del servidor vuelven a comprobar origen, identidad, permisos y revisión. Si otra persona guarda primero, la edición se rechaza con 409. Conservar el texto propio antes de pulsar «Recargar administración» y volver a aplicar el cambio sobre la ficha reciente.

**Calendario.** Se programa un fondo a la vez. Si una fecha se deja en blanco, el intervalo queda abierto por ese extremo. Antes y después se ve el original. Cada patrocinador tiene su propio periodo. Al vencer, desaparece y los demás conservan su orden. Máximo 12 redes y 12 patrocinadores, orden ascendente de 0 a 999 y desempate por ID estable. El servidor calcula el día en America/Mexico_City y solo publica la configuración vigente. Las consultas con revisión y día anterior reciben el estado completo aunque nadie haya editado. La PWA puede retirar un elemento vencido de la copia local. Para conocer nuevas activaciones se necesita conexión.

### Guía de imágenes

| Uso | Tamaño recomendado | Proporción y ajuste |
| --- | --- | --- |
| Producto | 1104 × 800 px | 69:50, completo |
| Fondo | 1920 × 1080 px | 16:9, recorte centrado y velo claro para lectura |
| Patrocinador | 600 × 240 px | 5:2, logo completo |
| Póster | 800 × 1200 px | 2:3, proporcional |
| Cabecera | 1600 × 172 px | 400:43, completa en 800 × 86 |
| QR | 900 × 900 px | 1:1, completo |
| Evento especial | 1920 × 1080 px | 16:9, completo con márgenes |

Los tres primeros usan entrada de hasta 10 MB y 32 megapíxeles, JPG, PNG o WebP. GIF, BMP y AVIF dependen del decodificador del navegador. Se convierten en imagen fija de hasta 768 KiB. Se conserva el límite existente de 10 MB para póster, cabecera y QR en JPG, PNG y WebP. El evento conserva 50 MB y sus formatos anteriores.

## Implementación y resultados

El catálogo admite un campo opcional `branding`. Los medios de producto, fondo y logo se guardan con identificadores aleatorios bajo `images/{candy,background,logo}` en el almacén de objetos. El JSON contiene referencias. No se migraron imágenes históricas ni se introdujeron nuevos datos de catálogo. El inventario de respaldo contempla las referencias del catálogo y de las versiones anteriores. El servidor exige que el objeto esté vinculado y visible para el público, salvo lectura por un editor autorizado. La respuesta pública del archivo permite caché privada durante 60 s. Retirar la referencia no elimina archivos históricos o copias ya descargadas.

En la prueba de Chromium se midieron las llamadas a la API del administrador desde la apertura hasta guardar un precio de $25 a $35. Se excluyeron scripts, estilos y medios. La copia privada vive en memoria hasta 60 s y se invalida al guardar o recargar. Al expirar, la próxima navegación vuelve a consultar.

| Acción | [PR #5](evidence/etapa-05/base.json) | [Etapa 05](evidence/etapa-05/candidate.json) |
| --- | ---: | ---: |
| Abrir | 4 | 2 |
| Entrar a Dulcería | 2 | 0 |
| Editar | 2 | 0 |
| Guardar y releer | 3 | 3 |
| Total | 11 | 5 |

El ahorro fue de seis solicitudes (54,5 %) en este flujo. No se cronometró a operadores. En el escenario de rendimiento de 04 con datos ficticios y sin medios nuevos, se conservaron 1 respuesta completa y 30 vacías (7 841 bytes de cuerpo). Con una edición hubo 2 completas (15 682 bytes) y 29 vacías. La precarga PWA creció de 17 a 19 recursos y de 284 337 a 288 208 bytes. El Worker creció de 5 320 052 a 5 366 705 bytes y de 3 852 359 a 3 867 788 bytes gzip. Las nuevas imágenes implican peticiones adicionales cuando se muestran.

[Pruebas](TESTS.md) · [Interfaz](evidence/etapa-05/chromium.json) · [Conversión y conflicto](evidence/etapa-05/extra.json) · [Rendimiento 22](evidence/etapa-05/performance22.json) · [Rendimiento 24](evidence/etapa-05/performance24.json)

**Pendientes.** Confirmar rendimiento y límites del proveedor, autenticación y comportamiento en dispositivos físicos en un entorno autorizado. El respaldo JSON no sustituye una copia con los objetos de R2. El almacenamiento de cargas abandonadas requiere una política de retención que contemple el historial. Falta aislamiento real por sede. No hay autorización de publicación.
