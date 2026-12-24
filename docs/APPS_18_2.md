# 18.2 · Aplicaciones por sede y de la red

## Plan previo · 24 de diciembre de 2026

Rama feat/18-2-aplicaciones-sede sobre 9737709 del PR #32. Continúa la verificación de 18.1. La audiencia del laboratorio v6 incluye dos visitas externas. Los tres ámbitos de D1 siguen con revisiones 1, 2 y 3. Sin prueba de nuevas sesiones ni asignación compartida. No inferir identidad por el orden de los registros.

Objetivo. Aplicar MUL-01 a MUL-03, HIS-11, HIS-15 a HIS-19 e ID-01 en un ensayo privado. Cada sede activa debe disponer de un enlace permanente de instalación y un QR sin recaptura de horarios. Nombre, mapa, logotipo, color y redes dependen de la sede. Una segunda instalación permite explorar la red. Conservar las rutas anteriores y los permisos. No publicar nuevas sedes fuera del laboratorio.

Dependencias y coste. Reutilizar el Worker, la consulta de derechos, SQLite/D1, el manifiesto de la red, los estilos y el control de versión. Usar un generador QR local con licencia MIT, cargado solo para generar el código. Sin terceros que reciban el destino ni servicios de pago. Prever una lectura de identidad gráfica al instalar y almacenamiento independiente de los iconos. Comprobar el tamaño final antes de publicar.

Riesgos. Mezclar sesiones, compartir datos internos, conservar cartelera sin derechos vigentes o instalar la sede equivocada. Limitar la aplicación al ámbito de su alias, sin controles administrativos ni caché de datos privados. Solo datos de identificación ficticios. Verificar presencia y formato básico sin confirmar identidad institucional ni conservar el número. Preservar fichas anteriores y asignaciones existentes.

Reversión. Cerrar el borrador o revertir en otra rama. Antes de cualquier retroceso alojado, detener escrituras, guardar y verificar una copia de las tablas y los iconos y conciliar cambios de versión. No eliminar registros ni retirar accesos con el retroceso del código. Requiere autorización independiente. Sin inicio del piloto.

## Resultado del ensayo privado

Versión 7 activa el 24 de diciembre. El Worker generado desde el código de GitHub `abc68c4` es el único cambio del proyecto de Sites (`091f054d8b74519a32495f5c9e48f1930e70347d`). Se comprobó la equivalencia de la base v6 con la compilación de partida antes de sustituirlo. La rama principal de GitHub y la cartelera pública permanecen separadas.

- En [Sedes](https://cinema-ccu-laboratorio.diosdelcine.chatgpt.site/?vista=venues), desplegar «Aplicación y QR de la sede» o «Aplicación y QR de toda la red». El QR se genera en el navegador. El enlace no concede acceso.
- Desde la [red](https://cinema-ccu-laboratorio.diosdelcine.chatgpt.site/red/?app=1), elegir «Aplicación de la sede». Abrir «Instalar aplicación» en el destino deseado. La instalación depende del dispositivo y de la sesión privada. Los datos proceden de la cartelera vigente, sin una segunda captura. Se evita conservar funciones sin conexión.
- En Datos de la sede se admite un color de cuatro, dos enlaces HTTPS e icono propio. Se ajusta un PNG, JPEG o WebP de hasta 2 MB a dos PNG, 192 y 512 px, hasta 80 kB cada uno. Si se quita se usa el icono CCU. Al guardar el primer icono se crea lab_icon, con clave de espacio, sede y tamaño. Incluirla en respaldos. La comprobación de la cabecera y el tamaño de archivo no sustituye una decodificación completa en servidor.
- En Catálogos → Responsables, seleccionar Responsable u Operador. Usar solo un dato ficticio. Se conserva el tipo y se descarta el valor del campo. La reutilización de una persona ya identificada se ensayó en el directorio central local. El catálogo de responsables no crea usuarios de Sites ni asigna permisos.

Pendientes antes del piloto. Comprobar la instalación física y el retorno tras renovar sesión en iOS y Android, validar altas con icono en D1 alojado, acordar el tratamiento institucional de identificadores y terminar la prueba con dos cuentas independientes de la 18.1. No usar información real. Para regresar a v6 se requiere autorización y el procedimiento de reversión anterior, conservando las tablas añadidas.
