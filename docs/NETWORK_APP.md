# 15 · Aplicación multisede de consulta

## Alcance previo al desarrollo · 18 de diciembre de 2026

Base del PR #19 en GitHub, revisión 7d6b2e3. Objetivo de la macroetapa 3 para MUL-01–03, MUL-05–06, HIS-01–03, HIS-11–13 y HIS-17–19. Comparar carteleras, filtrar por sede, día, película y entrada libre y consultar horarios, versión, sala, dirección disponible y zona local. La vista informativa queda fuera del administrador, el lobby y la aplicación instalada del CCU.

- Depende de las sedes de 11, la proyección de 12, la distribución de 13 y los permisos de 14. Solo servidor temporal en bucle local con autenticación de ensayo, SQLite en memoria y datos ficticios. El visitante de prueba representa al público.
- Evitar exposición accidental de sedes nuevas mediante selección explícita del servidor. Excluir cuentas, contratos, identificadores internos e imágenes privadas. Reutilizar la proyección con derechos y exigir su presencia. No conceder permisos de administración para consultar.
- Evitar horarios retirados, confusión de fechas y respuestas tardías. Revalidar al volver, descartar respuestas antiguas y ocultar funciones si falla la comprobación. Sin almacenamiento de la agenda en el dispositivo. La muestra portátil solo incluye ficción fija y se identifica como tal.
- Sin cambios de esquema, migraciones, servicios, paquetes ni coste contratado. Medir coste de lectura local por consulta y separar pruebas de dispositivos físicos. Conservar todas las rutas y controles existentes. Sin sincronización con Sites ni cambios en el Worker.
- Reversión en aislamiento. Detener el proceso y cerrar el PR sin fusionarlo. Si se incorporara en otra rama, revertir allí los commits del PR del más reciente al más antiguo y repetir la regresión de 14. La memoria del ensayo se descarta al cerrar el proceso. No hay transformación de datos persistentes que deshacer.
