# 15 · Aplicación multisede de consulta

## Alcance previo al desarrollo · 18 de diciembre de 2026

Base del PR #19 en GitHub, revisión 7d6b2e3. Objetivo de la macroetapa 3 para MUL-01–03, MUL-05–06, HIS-01–03, HIS-11–13 y HIS-17–19. Comparar carteleras, filtrar por sede, día, película y entrada libre y consultar horarios, versión, sala, dirección disponible y zona local. La vista informativa queda fuera del administrador, el lobby y la aplicación instalada del CCU.

- Depende de las sedes de 11, la proyección de 12, la distribución de 13 y los permisos de 14. Solo servidor temporal en bucle local con autenticación de ensayo, SQLite en memoria y datos ficticios. El visitante de prueba representa al público.
- Evitar exposición accidental de sedes nuevas mediante selección explícita del servidor. Excluir cuentas, contratos, identificadores internos e imágenes privadas. Reutilizar la proyección con derechos y exigir su presencia. No conceder permisos de administración para consultar.
- Evitar horarios retirados, confusión de fechas y respuestas tardías. Revalidar al volver, descartar respuestas antiguas y ocultar funciones si falla la comprobación. Sin almacenamiento de la agenda en el dispositivo. La muestra portátil solo incluye ficción fija y se identifica como tal.
- Sin cambios de esquema, migraciones, servicios, paquetes ni coste contratado. Medir coste de lectura local por consulta y separar pruebas de dispositivos físicos. Conservar todas las rutas y controles existentes. Sin sincronización con Sites ni cambios en el Worker.
- Reversión en aislamiento. Detener el proceso y cerrar el PR sin fusionarlo. Si se incorporara en otra rama, revertir allí los commits del PR del más reciente al más antiguo y repetir la regresión de 14. La memoria del ensayo se descarta al cerrar el proceso. No hay transformación de datos persistentes que deshacer.

## Cómo probarla

1. Ejecutar `node scripts/central/users.mjs` en una terminal privada, entrar en la dirección local indicada y usar la identidad desechable `visitante`. Las claves cambian al reiniciar. Elegir «Consultar la red de cineclubes». La ruta es `/red/` y necesita la sesión del ensayo.
2. En «Otra fecha» elegir el 18 de enero de 2027. En la base inicial aparecen cinco funciones de «El río de papel» en dos sedes. «Entrada libre» deja la función doblada en la Sala 2. La fecha real del servidor puede dejar el día actual sin funciones. Al vencer un permiso, tampoco se publica su historial.
3. Para probar sin servidor, generar un archivo nuevo fuera del repositorio con `node scripts/central/network-sample.mjs ../Cinema_CCU_Red_15.html` y abrirlo en un navegador con JavaScript. La muestra fija el reloj el 18 de enero de 2027 a las 18 h UTC. Agrega «Cinco lunas de agosto» por el circuito de propuesta, aceptación, autorización y programación. Incluye seis, cuatro y tres funciones respectivamente en tres días consecutivos. No cambia al modificar el ensayo.

## Decisiones y límites

- El servidor habilita expresamente demo-a y demo-b por sus claves internas. Crear una nueva sede o pertenecer al mismo cineclub no la incorpora. Para el piloto falta definir quién aprueba cada ficha y su dirección pública. Los horarios se leen en una sola transacción con el mismo instante, aplicando el día civil de cada zona. El servidor conserva la autenticación y el aislamiento de todas las rutas previas.
- La vista usa una proyección de 12 con el control de 14 obligatorio y sin identidad con permisos de medios. La selección de campos excluye datos de cuentas, revisiones, archivos, folios y motivos de retiro. Las tarjetas agrupan horarios y distinguen precios, salas y versiones. Las imágenes privadas no se reutilizan. Si no hay funciones se ofrece la próxima fecha autorizada cuando exista.
- El manifiesto local hereda los iconos oficiales. Su alcance, inicio e identidad son relativos a /red/. No se registra otro service worker. Los filtros de texto y entrada libre operan en memoria. La dirección conserva sede y día en el fragmento. Cualquier integrante del ensayo puede ver la misma selección editorial. Un filtro de pantalla nunca concede permiso sobre la administración de una sede.
- Una solicitud por día elegido devuelve el conjunto habilitado. Al estar visible se repite cada 30 segundos. Una huella de la proyección completa permite responder 204. Se descartan resultados de una selección anterior y se ocultan funciones al detectar desconexión, ocultar la pestaña o fallar la consulta. El tiempo máximo de espera por petición es de 12 segundos. La revocación se refleja al revalidar. El intervalo depende del navegador.
- La respuesta 204 ahorra transferencia y aún requiere leer las sedes. En este ensayo se recorre cada sede habilitada y se agrupa en memoria. Antes de ampliar la red conviene medir concurrencia, definir paginación y optimizar la invalidación por sede. No se ha realizado una prueba de escala. [Resultados](TESTS.md).
