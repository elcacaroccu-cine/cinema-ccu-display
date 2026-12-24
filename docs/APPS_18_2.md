# 18.2 · Aplicaciones por sede y de la red

## Plan previo · 24 de diciembre de 2026

Rama feat/18-2-aplicaciones-sede sobre 9737709 del PR #32. Continúa la verificación de 18.1. La audiencia del laboratorio v6 incluye dos visitas externas. Los tres ámbitos de D1 siguen con revisiones 1, 2 y 3. Sin prueba de nuevas sesiones ni asignación compartida. No inferir identidad por el orden de los registros.

Objetivo. Aplicar MUL-01 a MUL-03, HIS-11, HIS-15 a HIS-19 e ID-01 en un ensayo privado. Cada sede activa debe disponer de un enlace permanente de instalación y un QR sin recaptura de horarios. Nombre, mapa, logotipo, color y redes dependen de la sede. Una segunda instalación permite explorar la red. Conservar las rutas anteriores y los permisos. No publicar nuevas sedes fuera del laboratorio.

Dependencias y coste. Reutilizar el Worker, la consulta de derechos, SQLite/D1, el manifiesto de la red, los estilos y el control de versión. Usar un generador QR local con licencia MIT, cargado solo para generar el código. Sin terceros que reciban el destino ni servicios de pago. Prever una lectura de identidad gráfica al instalar y almacenamiento independiente de los iconos. Comprobar el tamaño final antes de publicar.

Riesgos. Mezclar sesiones, compartir datos internos, conservar cartelera sin derechos vigentes o instalar la sede equivocada. Limitar la aplicación al ámbito de su alias, sin controles administrativos ni caché de datos privados. Solo datos de identificación ficticios. Verificar presencia y formato básico sin confirmar identidad institucional ni conservar el número. Preservar fichas anteriores y asignaciones existentes.

Reversión. Cerrar el borrador o revertir en otra rama. Antes de cualquier retroceso alojado, detener escrituras, guardar y verificar una copia de las tablas y los iconos y conciliar cambios de versión. No eliminar registros ni retirar accesos con el retroceso del código. Requiere autorización independiente. Sin inicio del piloto.
