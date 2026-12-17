# Publicación intermedia 11.1 · Cinema CCU

## Plan previo · 16 de diciembre de 2026, Puebla

El titular autorizó publicar las correcciones 03–07 tras los controles y confirmó que conserva el ZIP del corte 153. No hay autorización para fusionar a main, migrar datos ni desplegar la red multisede. Rama release/etapa-11-1-2026-12-16 sobre 062d272 del PR #14. Se conserva la agenda 00–20 sin iniciar 12.

- HIS-01–19, UX-01–03, ADM-01–07. Comparar la versión 26 (0d9ac60) con el código de la candidata de la etapa 07. Seleccionar las vistas, Worker y compilador de esa etapa. Sin trasladar ensayos 08–11, exportadores, credenciales, automatizaciones ni pruebas de desarrollo a los recursos públicos.
- Dependencias y riesgos. Mismo origen de Sites, identidad del proveedor, secreto de titular, D1 y R2. Sin migración ni compras. No sobrescribir la programación ni modificar permisos de producción. Riesgo de publicar una dirección del sitio equivocado, caché antigua o un esquema incompatible. Verificar origen, árbol, manifiesto, migraciones, respuesta pública y código reconstruido. La rama de GitHub conserva su bloqueo general.
- Probar en Node 22 y 24 y en el sitio privado con datos de prueba y origen sustituido, identidad de titular y permisos diferenciados. Comprobar lectura, edición, recuperación, acceso a imágenes y limitación de permisos. Contrastar los respaldos y renovar la verificación del corte antes de la salida. Solo lecturas con autenticación de titular para la copia. Retirar la herramienta temporal.
- Reversión. Ante un fallo de acceso, contenido o autorización, volver a desplegar la versión guardada 26, nunca el exportador temporal. Verificar su archivo y volver a revisar las tres vistas. No restaurar tablas sobre datos reales. Si cambió el catálogo, bloquear escrituras de mantenimiento y evaluar compatibilidad de medios con el titular. Para retirar la documentación revertir el commit en una rama nueva.

## Resultado del 17 de diciembre de 2026 · Puebla

**Publicación comprobada en Sites, versión 29.** [Lobby](https://cinema-ccu-display.diosdelcine.chatgpt.site/) · [Administración](https://cinema-ccu-display.diosdelcine.chatgpt.site/admin/) · [Aplicación](https://cinema-ccu-display.diosdelcine.chatgpt.site/app/). La revisión del catálogo era 164 inmediatamente antes y después del despliegue. El número de versión de Sites identifica el código y es independiente del número de revisión del catálogo.

### Procedencia y límites

- La comparación entre bad4c96 del PR #8 y 062d272 del PR #14 no cambió las vistas, Worker, compilador ni migraciones. Se cotejaron 80 archivos de la candidata con la preparación de Sites, incluido el servidor reconstruido. Se revisaron por separado las variantes de origen y credenciales del ensayo privado. Frente a 26 cambiaron 31 archivos en Sites. Se conservaron los enlaces a D1 y R2, las migraciones y la política de acceso pública.
- Commit de Sites de176786073d004f933cd4c8fc53b839414856b2. SHA-256 del paquete 9299ae005ea03e2492da7983c209edaf0a15e3d7a5f69ee20f873c8f385d1419. SHA-256 del Worker 9e138db230bace087bf2eef652d560c10c791eea2374c815919e7a252353788c. Se excluyeron las rutas temporales, el origen de ensayo y el código central 08–11.
- El PR documental conserva el bloqueo de nuevas publicaciones. Esta excepción se agota con Sites 29. Sin cambios de main, Pages, automatizaciones, roles ni registros de producción por parte del equipo de publicación. Sin servicios contratados.

### Controles y recuperación

1. El titular confirmó la custodia de la copia 153. Se revisaron las reglas activas 29728507 y 29728566 sin excepciones de actor. El ensayo privado autenticado usó D1 y R2 independientes. Solo el titular tuvo una sesión real. Los otros roles se ejercitaron con identidades ficticias. El ensayo quedó sin su ruta de prueba y con el fondo original.
2. Las versiones 27 y 28 habilitaron temporalmente la misma lectura restringida al titular con caducidad. Se descartaron lecturas incompletas por 404, 403 y edición durante la operación. Los cortes correctos 153 y 162 quedaron superados por cambios en la programación. El corte final 164 abarca 1 catálogo, 52 versiones históricas, 2 miembros, 52 registros de actividad y 7 archivos. Se recuperaron y cotejaron 63 entradas en IndexedDB temporal, 182 272 856 bytes. Sin importar datos reales a otra sede. La prueba cubre la recuperación lógica de los bytes y el JSON. La reconstrucción relacional con datos ficticios se describe en [RECOVERY_RUN](RECOVERY_RUN.md).
3. El navegador presentó el enlace de descarga de la copia 164. La solicitud se interrumpió sin confirmar el guardado en disco. Queda pendiente constatar esa segunda custodia. La verificación previa no demuestra que el archivo se conserve después de cerrar la pestaña. No se publicaron datos del respaldo en GitHub.
4. La consulta de la ruta temporal tras publicar devolvió «No encontrado». Se comprobó la actualización de la PWA desde la versión anterior. Usar «Actualizar aplicación» cuando se ofrezca. Volver a abrir el lobby y el administrador si se conservaron pestañas con el código anterior. No borrar datos del navegador.

### Reversión operativa

Si hay fallos de acceso o lectura, volver a la versión 26 de Sites, commit 0d9ac60f0fdea38f41782d50cf2309359dc6a125. Evitar 25, 27 y 28, que incluyen herramientas temporales. Antes de reanudar ediciones con el administrador anterior, comprobar la compatibilidad de los datos nuevos de presentación y preservar el último corte. Verificar la revisión actual, los medios, la sesión y las tres vistas, incluida la caché instalada. El retroceso de código conserva D1 y R2. No se ejecutó una reversión de 29 ni una prueba física de TV, Android o iPhone.

## Seguimiento de la descarga · 17 de diciembre de 2026

Objetivo y límites. Recuperar la copia ya verificada del corte 164 desde la pestaña privada original. Evitar confundirla con 153 o 162 y conservar el archivo fuera del repositorio. Sin nueva exportación, cambios de producción, compras ni permisos adicionales. Para corregir este registro, revertir únicamente el commit documental mediante otro commit en la rama.

Resultado posterior al punto 3. Se identificó Cinema_CCU_D1_R2_rev164.zip por revisión, 63 entradas y 182 272 856 bytes. Chrome notificó el evento de descarga y el titular dio acuse. Se registra la descarga por separado de una verificación del archivo en disco. Chrome no proporcionó la ruta final. No se hizo una nueva lectura del ZIP descargado. La comprobación de integridad corresponde al archivo generado en la pestaña privada.
