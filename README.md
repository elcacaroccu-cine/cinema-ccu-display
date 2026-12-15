> **Candidata en revisión — publicación bloqueada.** Este checkout incorpora la conciliación de etapa 03; no representa lo publicado. No seguir instrucciones históricas de push a main o despliegue. Consultar [AGENTS.md](AGENTS.md), [conciliación](docs/RECONCILIATION.md) y [respaldo](docs/BACKUP_AND_RECOVERY.md). Etapa 02 abierta: D1/R2 integral, restauración, protección efectiva de ramas y staging autenticado pendientes. Los apartados inferiores conservan el historial funcional y no autorizan operaciones remotas.

# Cinema CCU · Pantalla y Cartelera Digital

Cartelera para el vestíbulo de las Salas de Cine de Arte del Complejo Cultural Universitario BUAP. La primera apertura en modo local carga un simulacro con fechas relativas a Puebla. Las funciones, clasificaciones y precios del ejemplo sirven para pruebas. Los logotipos provienen del proyecto Cinema CCU v0.7. Los carteles y productos de muestra son ilustraciones, no materiales oficiales de las películas.

![Simulacro de la pantalla a 1920 × 1080](preview-1920x1080.png)

## Abrir en la computadora de cabina

1. Descomprime el proyecto. Abre una terminal en la carpeta que contiene este README.
2. En Windows con Python instalado ejecuta `py -m http.server 8000 --bind 127.0.0.1 --directory dist`. En macOS o Linux sustituye `py` por `python3`.
3. Abre http://localhost:8000 en Chrome o Edge. Usa F11 para pantalla completa y zoom de 100 % para el monitor de 1920 × 1080.
4. Pulsa F2 o **Administrar**. En el primer acceso elige nombre y PIN de administrador (6–12 dígitos). No hay credenciales predeterminadas. Usa HTTPS en una instalación remota para poder administrar.
5. Cerrar la ventana de administración termina la sesión. Conserva el PIN y un respaldo del contenido antes de borrar los datos del navegador.

## Usar la pantalla y cargar contenido

La cartelera recorre todas las funciones en orden de hora antes de pasar al siguiente día. Cada ficha de hoy dura 35 segundos y las de mañana y tercer día duran 14. Elegir un día detiene el avance de la cartelera durante 45 segundos. Los productos cambian cada 8.5 segundos. Las flechas permiten avanzar manualmente. **Pausar rotación** permite leer la pantalla detenida.

En **Cartelera** crea una ficha por película. En **¿Cuántas funciones tendrá?** elige de 1 a 5 e indica fecha, hora y sala para cada función. Al editar, puedes aumentar o reducir la cantidad y guardar todos los horarios juntos. Las funciones antiguas conservan sus datos y se pueden ampliar desde el mismo editor. Selecciona **Entrada libre** para sustituir el precio. **Editar** recupera la ficha completa, **Guardar cambios** la actualiza y **Cancelar edición** limpia el formulario. En **Dulcería** ingresa categoría, precio, descripción e imagen. Desmarca **Activo** para retirar el producto de la pantalla sin perder su ficha. En **Próximos estrenos** captura fecha, etiqueta y enlaces. Los enlaces de imagen pueden apuntar a HTTPS o a recursos del propio sitio. En Cartelera y Próximos estrenos también puedes usar **Subir póster desde mi computadora**, con JPG, PNG o WebP de hasta 10 MB. Se muestra una vista previa y la imagen se optimiza al guardar. El archivo subido tiene prioridad sobre la URL. Usa **Quitar póster actual** sin seleccionar un archivo nuevo para retirarlo. Los pósters subidos se incluyen en los respaldos y se conservan dentro de la ficha tanto en modo local como en nube. En modo local consumen el espacio del navegador; si se agota, se informa el error y se conservan los datos anteriores.

Los trailers usan reproducción silenciada para pantallas automáticas. Aceptan watch, youtu.be, shorts, live o embed, con tiempos en segundos o minutos. Al terminar un avance se pasa al siguiente. Un error o falta de respuesta presenta el póster y un mensaje. La reproducción depende del navegador, la red y los permisos del titular del video. Un límite de cuatro minutos evita que un reproductor atascado bloquee la rotación.

## Usuarios y respaldos locales

Desde el acceso inicial, **+ Gestionar usuarios** requiere autenticación de Administrador. **Cambiar mi PIN** exige la identificación del usuario y su PIN actual. El Administrador puede dar de alta, editar, cambiar rol o PIN, desactivar y eliminar cuentas. Debe quedar un Administrador activo. El alta múltiple admite una persona por línea en formato `nombre | rol | PIN`. Si una línea falla, se cancela el lote.

| Rol | Permiso |
| --- | --- |
| Administrador | Todas las secciones, usuarios, TMDB y respaldos |
| Programación | Cartelera y próximos estrenos |
| Dulcería | Productos y precios |
| Consulta | Lectura de las tres secciones de contenido |

Los datos y los hashes de PIN con sal individual y PBKDF2 viven en localStorage. El modo local sirve para una computadora de confianza. Cada navegador tiene sus propios datos. El respaldo JSON cubre el contenido; los PIN y las cuentas no se exportan. Restaurar reemplaza el catálogo local. La pantalla se actualiza entre pestañas del mismo origen.

## Configurar TMDB

En **Configuración / TMDB**, ingresa un API Read Access Token de TMDB. Se conserva en sessionStorage de esa pestaña. No lo agregues al repositorio. En **Cartelera** o **Próximos estrenos**, abre **Buscar película en TMDB** e indica título y opcionalmente año. Elige una coincidencia, revisa los campos y guarda. El importador solicita metadatos en español de México y consulta trailers en inglés cuando faltan en español. Conserva URLs de imagen en lugar de descargar archivos. El acceso directo desde navegador permite inspeccionar el token en esa pestaña. Para un servicio compartido conviene trasladar la consulta a una función de servidor.

## Conectar Supabase

1. Crea un proyecto de prueba y ejecuta **SUPABASE_SETUP.sql** una vez en un esquema nuevo desde SQL Editor. Crea movies, candy, upcoming y profiles. Cada fila de contenido guarda id UUID y payload JSONB.
2. En Authentication crea usuarios de correo y contraseña. Copia su UUID. Desde el editor de tablas agrega una fila a profiles con ese id, el rol escrito exactamente como en la tabla anterior y active=true. Crea primero el Administrador. Gestiona identidades, contraseñas administrativas y roles desde la consola de Supabase. El cambio de la contraseña propia está disponible en la aplicación.
3. En **dist/config/settings.js** cambia mode a 'cloud', url a la Project URL y key a la **publishable key** o **anon key**. Estos dos valores son públicos. Nunca incluyas service_role, secret keys, contraseña de PostgreSQL, JWT signing secret ni tokens administrativos.
4. Publica de nuevo e inicia sesión con correo y contraseña. Ingresa funciones de prueba. En una ventana privada verifica la lectura pública y que los inactivos no se muestren. Un usuario sin perfil activo carece de permisos de escritura. RLS verifica el rol en la base de datos y bloquea que el cliente cambie su propio perfil.
5. Los datos de demostración permanecen en el navegador anterior. La base en nube comienza vacía. Verifica la matriz de permisos con cuentas de prueba antes de capturar datos de operación. El cliente actualiza la pantalla cada 30 segundos. Si una sesión caduca, vuelve a identificarte.

## Publicar

**GitHub Pages.** Crea un repositorio vacío y sube este árbol a la rama main. En Settings → Pages elige GitHub Actions. Ejecuta **Cinema CCU Pages** en Actions o empuja un commit a main. El flujo ejecuta las pruebas y despliega dist. Usa la URL publicada en el resumen del despliegue. Si partes del ZIP, inicializa Git con `git init -b main`, agrega los archivos, crea el primer commit, agrega el remoto de tu repositorio y ejecuta `git push -u origin main`.

**Cloudflare Pages o Netlify.** Importa el repositorio como sitio estático, sin comando de compilación y con directorio de publicación **dist**. No requiere dependencias para servir la aplicación. Para cambiar cartelera entre dispositivos configura primero el modo nube.

## Estructura y verificación

- dist/index.html, styles, scripts, assets y config contienen la aplicación.
- SUPABASE_SETUP.sql contiene el esquema y las políticas de acceso.
- tests/display.test.mjs cubre roles, persistencia de edición, cinco usuarios, desactivación, cambio de PIN, altas múltiples, calendario y normalización de enlaces.
- Ejecuta `npm test` con Node 22 o posterior. No requiere npm install.
- preview-1920x1080.png es la captura del navegador durante el simulacro. En la prueba de título largo, el pie terminó en el píxel 1079 y el documento midió 1920 píxeles de ancho. En la prueba de avance próximo el encabezado cambió del 3 al 8 de noviembre y se mostró el respaldo ante el bloqueo de reproducción.

## Alcance de esta versión

Las pruebas automatizadas se ejecutaron en modo local. El acceso real a TMDB y la instalación de SQL/RLS en un proyecto Supabase quedan pendientes de credenciales. El simulacro se crea una sola vez; las funciones de ejemplo caducan normalmente al pasar las fechas. Para cargar la cartelera real, edita el calendario en administración. Antes de operar dos pantallas en producción, valida Supabase con dos navegadores, un usuario por rol y el monitor físico del vestíbulo.

No se adjunta una licencia abierta a los logotipos institucionales ni a materiales de terceros.

## Seguridad y vista informativa — diciembre de 2026

La portada pública ya no muestra «Administrar» ni «Pantalla completa». La administración permanece en `https://cinema-ccu-display.diosdelcine.chatgpt.site/?admin=1`, con identidad de ChatGPT y permisos verificados en el servidor. Conocer esa URL no concede acceso. Los eventos tampoco muestran controles administrativos públicos.

- `/api/state` entrega solo campos publicados y fichas activas; `/api/admin-state` requiere una cuenta autorizada. El historial y las restauraciones son exclusivos de Administrador.
- La migración `0001_security_history.sql` agrega instantáneas automáticas de las 100 versiones anteriores y un registro de las últimas 1000 operaciones sobre catálogo y usuarios. El historial comienza con el primer cambio después de esta actualización; no recupera cambios anteriores a su instalación.
- En **Respaldos**, el administrador puede descargar el catálogo, importar JSON o restaurar una versión. Cada restauración guarda primero el estado reemplazado. Los usuarios no se restauran con la cartelera. Los archivos de eventos permanecen en R2; un respaldo JSON no contiene sus bytes.
- La escritura y la copia previa son atómicas mediante un trigger de SQLite/D1. Si la copia falla, la publicación también falla. Se mantiene el control de revisiones para evitar sobrescribir cambios concurrentes.
- El servidor valida campos, tipos, fechas civiles, funciones, URLs, tamaños y firmas de PNG/JPEG/WebP/MP4/WebM. La comprobación de firma no es un antivirus ni una garantía de que todos los códecs funcionen en todas las TV.
- El Site aplica CSP, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, HSTS y política de referencias. GitHub Pages recibe CSP en HTML; sus cabeceras de servidor las controla GitHub. La administración se realiza en el Site protegido, nunca en Pages.
- Los archivos de eventos sin publicar requieren acceso de administrador. No se pueden revocar copias que un tercero ya haya descargado, incluidos archivos previamente servidos con caché prolongada.
- No se modifican las contraseñas, MFA, permisos del proveedor ni sus respaldos internos. Las instantáneas del catálogo son recuperación dentro de la misma base de datos, no un respaldo independiente ante pérdida de esa base.

Pruebas: `node --test tests/*.test.mjs`. Compilación del Worker: `node scripts/build-worker.mjs`. Vista previa: `npm run dev -- --port 4173` (solo lectura pública, sin identidad de administrador simulada).

## Aplicación instalable (PWA)

Enlace público: https://cinema-ccu-display.diosdelcine.chatgpt.site/app/

También disponible en GitHub Pages: https://elcacaroccu-cine.github.io/cinema-ccu-display/app/

Android: abrir en Chrome y pulsar Instalar, o usar el menú del navegador. iPhone/iPad: abrir en Safari → Compartir → Añadir a pantalla de inicio; activar Abrir como app web si aparece.

La aplicación es informativa y no incluye administración ni controles de pantalla completa. Comparte la API pública del lobby y actualiza cada 30 segundos mientras está visible, al regresar a la app y al recuperar conexión. Incluye búsqueda, fechas de Puebla, todas las funciones agrupadas por película y sala, sinopsis, avances, eventos y dulcería. Los cambios de programación se hacen desde la administración habitual.

Guarda el catálogo público tras una descarga correcta. Sin conexión muestra la fecha de esa copia y advierte que puede estar desactualizada. Imágenes externas, videos y YouTube necesitan conexión. El navegador puede borrar la copia si falta espacio o el usuario elimina sus datos. No se almacenan videos ni datos privados.

El service worker solo controla `/app/` y guarda una lista explícita de recursos de la aplicación. No intercepta APIs, administración, consultas con parámetros, archivos privados ni terceros. La descarga del catálogo omite credenciales. Para publicar una nueva versión del código de la app, incrementar el identificador de caché en `dist/app/sw.js`; se ofrece Actualizar aplicación cuando queda una versión en espera.

Manifest e iconos PNG de 192 y 512 px, más Apple de 180 px, con rutas relativas para ambos alojamientos. Las pruebas `tests/pwa.test.mjs` cubren rutas, manifiesto, iconos, agrupación, copia sin conexión, fallos de almacenamiento y exclusión de APIs privadas. La verificación en navegador no sustituye la instalación en dispositivos físicos Android/iOS.

### Corrección de arranque móvil — diciembre de 2026

La consulta en línea ya no depende de que Cache Storage termine correctamente: abrir, escribir o leer su copia tiene un límite breve y la descarga comienza en paralelo. La primera activación del service worker no recarga la página ni cancela la consulta inicial. Un fallo del almacenamiento del worker permite descargar los recursos por red. Esta actualización de recuperación activa automáticamente la nueva caché v2. Se amplió a 30 segundos el margen de descarga del catálogo y se añadió un aviso independiente de arranque con recarga y enlace alternativo. Las pruebas simulan almacenamiento rechazado o detenido y verifican que el primer arranque no recargue; no equivalen a una prueba física en iPhone.

### Diseño editorial de la aplicación — diciembre de 2026

La ruta `/app/` utiliza una portada de película destacada, identidad roja original de Cinema CCU, fondo blanco de lectura, navegación inferior en pantallas pequeñas, búsqueda y horarios agrupados por película y sala. Los carteles se conservan completos sin estirarlos. La sinopsis completa se abre en cada ficha. El diseño del lobby y la administración permanecen independientes.

Las referencias numéricas de TMDB enlazan a la película exacta; las referencias antiguas de IMDb conservan su destino y etiqueta. Si no hay referencia válida, se ofrece una búsqueda por título claramente identificada. No se expone el token de administración ni se consulta la API de TMDB desde la aplicación pública. Se incluye atribución y logotipo oficial de TMDB obtenido de su dominio themoviedb.org.

Caché de aplicación v3. Verificación: 61 pruebas automatizadas; navegación, búsqueda, horarios y sinopsis en navegador; revisión visual de escritorio y marcos de 375 y 320 px de ancho, sin desbordamiento horizontal de la página. Estas revisiones no sustituyen pruebas físicas en Safari/iPhone ni la instalación en un dispositivo real.

## Cine estreno, administración independiente e identidad oficial

- Lobby: https://cinema-ccu-display.diosdelcine.chatgpt.site/
- Administración: https://cinema-ccu-display.diosdelcine.chatgpt.site/admin/
- Aplicación pública: https://cinema-ccu-display.diosdelcine.chatgpt.site/app/

Los enlaces antiguos `/?admin=1` llevan directamente a `/admin/`. El administrador tiene su propia página, con enlaces para abrir el lobby y la app en otra pestaña; no inicia la rotación, pantalla completa ni eventos del lobby. Mantiene la autenticación y los permisos del servidor.

En **Cine estreno** se registra una ficha por película y sala con primera y última fecha (incluidas), de 1 a 5 horarios diarios, días de la semana y fechas excluidas opcionales. El periodo admite hasta 366 días. Otra sala puede tener su propia ficha y periodo; se conservan búsqueda TMDB, póster propio, sinopsis, avance y precio. Las películas con funciones individuales permanecen en Cartelera.

El campo `movies.exhibition` guarda el periodo sin duplicar registros por fecha. Lobby y app calculan las fechas con las mismas reglas; el servidor valida antes de guardar. No se reescribe automáticamente la programación existente ni se convierten sus fichas.

Los iconos `cinema-icon-180.png`, `cinema-icon-192.png` y `cinema-icon-512.png` reutilizan el símbolo original suministrado, con fondo blanco y proporción conservada. También se actualizan los antiguos nombres de iconos. Caché PWA v4; algunos accesos ya instalados conservan la imagen del sistema y pueden necesitar añadirse de nuevo.

Verificación de esta entrega: 68 pruebas automatizadas, incluyendo periodos de 15 días, salas independientes, excepciones, bisiestos, edición, publicación compartida, permisos, conflictos y restauración; alta y edición del formulario comprobadas en una vista de prueba aislada, sin cambiar el catálogo público.

## Ensayo aislado de la candidata (etapa 03)

Con Node 22/24, `npm run dev` inicia datos ficticios en memoria: lobby `/`, administrador `/admin/` y PWA `/app/`. El administrador usa una identidad sintética de ensayo; las escrituras se pierden al detener el proceso. No conecta a producción ni sirve respaldos reales. En el entorno gestionado usar `sites-preview start <ruta-del-repositorio>` y la URL devuelta. Fuera de él, escucha en loopback. La restauración privada conserva su comando separado y modo de solo lectura; véase `docs/BACKUP_AND_RECOVERY.md`. Esto no es staging autenticado ni autoriza publicar.
