# Etapa 06 · Cartelera instalable

## Plan previo · 15 de diciembre de 2026

Base del PR #6 en `7a9592fc0d6f8f4cc3e20d72266bf4b86dc079a7`, rama `feat/etapa-06-2026-12-15`. Alcance de la agenda 06 y hallazgo A12 de la auditoría. Mantener los requisitos HIS-01–19, la revalidación de 04 y los enlaces y patrocinadores de 05. Incorporar UX-01 y UX-02 en la PWA informativa, sin controles administrativos. Sin cambios al servidor productivo, GitHub Pages, Sites o a los datos de usuarios.

- **Dependencias.** HTML público, módulos ES, manifiesto relativo, identidad original de Cinema CCU, icono principal de Meta, caché de recursos y copia pública v1. La API compartida puede devolver 200 o 204. Sin paquetes ni servicios añadidos a la aplicación. Navegadores temporales de prueba fuera del repositorio.
- **Riesgos.** Arranque bloqueado por una API opcional, reanudación sin consulta, copia vencida mientras no hay red, pérdida de foco, desbordamiento en móviles y actualización incompleta de la caché. Preservar la separación de orígenes, la política de contenido y las exclusiones de administración, medios y credenciales. No cambiar identificador ni ámbito de instalación. Evitar cualquier teléfono base supuesto.
- **Medición.** Registrar la base antes de cambiar la aplicación. Usar SQLite en memoria y recursos locales, WebKit y Chromium en perfiles móviles, instalación del service worker, lecturas con fallas, actualización y navegación. Repetir suites con Node 22 y 24. Separar emulación de instalación física. Mantener los resultados históricos.
- **Reversión prevista.** Descartar el borrador si se rechaza. Para retirar cambios integrados, revertir el commit en una rama nueva, regenerar el Worker y comprobar la versión anterior. En un futuro despliegue controlar la nueva activación de la caché y conservar la copia pública v1. Sin migraciones. La etapa 02 sigue abierta y bloquea publicar.

### Ajuste a partir de los primeros ensayos

En WebKit 26.5 con registro del service worker bloqueado, se confirmó la escritura de `offline-catalog.json` y se observó que la entrada desaparecía tras recargar el contexto de prueba. Con registro habilitado se recuperó. Se probará IndexedDB como almacenamiento preferente de la única copia pública nueva. Cache Storage v1 seguirá disponible para leer las copias anteriores y como alternativa si falla IndexedDB. Se elegirá la fecha más reciente al recuperar, con espera limitada, sin incluir administración ni credenciales. El retroceso de versión conserva la base local, aunque la versión anterior solo lee v1. Esto no sustituye la prueba con dispositivos físicos.

### Navegación sin servidor

La apertura desde la raíz del manifiesto funcionó al detener el servidor local. En WebKit fallaron la recarga desde la cartelera y la apertura directa de `/app/#acerca`. Se normalizará únicamente el fragmento de navegación al consultar los recursos precargados, manteniendo la ruta, el origen y el rechazo de consultas. Se ensayarán de nuevo los enlaces internos y la renovación desde v6.

## Resultado para revisión

Se compararon la base del PR #6 y la candidata sobre el mismo catálogo sintético. El alcance es la PWA pública en `/app/`. No hay acceso al administrador desde la app. No se reprodujo el incidente en el teléfono original. Los fallos de laboratorio demuestran condiciones que podían impedir el arranque o la lectura, sin establecer la causa de todos los incidentes en iPhone.

| Situación inducida | Base 05 | Candidata 06 |
| --- | --- | --- |
| Apertura normal | 3 fichas | 3 fichas |
| El constructor de IntersectionObserver lanza una excepción | Sin fichas, carga detenida | 3 fichas y navegación por anclas |
| Sin replaceChildren | 3 fichas con error de actualización | 3 fichas sin ese error |
| Cache Storage bloqueado | Lectura en línea sin copia | Lectura y copia en IndexedDB |
| Ambas opciones de almacenamiento bloqueadas | Sin medición conjunta | 3 fichas con aviso de copia no guardada |
| Primera consulta sin red, HTML ya cargado | Aviso de indisponibilidad | Aviso de indisponibilidad y reintento disponible |
| Segunda visita con petición detenida, a 1.9 s | Todavía cargando | 3 fichas con fecha y aviso de comprobación |
| Sin servidor tras instalación, enlace con fragmento | Sin medición de la base | Falló en la primera candidata de WebKit. Corregido y repetido en ambos motores |
| Actualización v6 a v7 | v6 instalada | Aviso visible, una recarga tras aceptar, v1 conservada |

[Base](evidence/etapa-06/base.json) · [Candidata](evidence/etapa-06/candidate.json) · [Móvil](evidence/etapa-06/mobile.json) · [Ancla directa](evidence/etapa-06/fragment.json) · [Renovación](evidence/etapa-06/upgrade.json)

### Uso y decisiones

1. En la pestaña **Cinema CCU**, tocar **Renta de salas de cine** para consultar las extensiones. Se puede cerrar con el mismo botón o Escape. El acceso de Facebook también está junto a **Instalar app**. Ambos enlaces abren [Salas de Cine de Arte](https://www.facebook.com/salasdecinedearte/) con aislamiento de la pestaña. No se cargan SDK de seguimiento.
2. La ayuda remite al menú del navegador cuando falta la invitación nativa. En modo instalado se oculta el botón. Se mantienen el identificador relativo, el alcance, los iconos originales de 180, 192 y 512 px y el modo independiente. Referencias de [Apple](https://support.apple.com/es-mx/guide/iphone/iphea86e5236/ios) y [Chrome](https://support.google.com/chrome/answer/9658361?hl=es-419&co=GENIE.Platform%3DAndroid).
3. [Paquete oficial de Meta](https://www.meta.com/brand/resources/facebook/logo/). Se exportó el original vectorial `Facebook_Logo_Primary.ai` a SVG local con pdftocairo. SHA-256 del original `64c6215ccf409d1eeba355388611286d633cb2da28cf959b75840c273e68d241`. Se preservaron la proporción y los márgenes. El icono no sustituye al de Cinema CCU.
4. La petición de red empieza de inmediato. Si en 750 ms sigue pendiente y no hay datos en memoria, se busca una copia pública válida con fecha. Se lee por ruta de aplicación, con límite de 600 ms por operación de almacenamiento. Se muestra la copia como provisional y se espera la respuesta. No se usa la revisión de disco para solicitar un 204. Al recibir una respuesta 204 sobre una copia en memoria ya guardada se evita reescribirla. Se mantiene la consulta cada 30 segundos en primer plano y al volver desde el historial o recuperar la red.
5. Si el módulo no arranca en 9 s se ofrece recargar. La renovación conserva la versión en uso hasta aceptar o cerrar las vistas que la usan. La caché distingue recursos básicos y tres gráficos opcionales. Solo se descarta el fragmento para buscar recursos permitidos. Consultas, API, administración y medios externos quedan fuera. La copia pública no garantiza disponibilidad de pósteres o videos sin conexión. El sistema puede eliminar almacenamiento local.

### Medidas locales

| Indicador | Base 05 | Candidata 06 |
| --- | ---: | ---: |
| Solicitudes de precarga programadas | 19 | 20 |
| Recursos de precarga en disco | 288 208 B | 297 494 B |
| Worker generado | 5 366 705 B | 5 378 857 B |
| Worker con gzip | 3 867 788 B | 3 872 578 B |
| 31 consultas estables, cuerpo acumulado | 7 841 B | 7 841 B |
| Respuestas 204 sin cambios | 30 | 30 |
| Primeras fichas en DOM, mediana | 114.6 ms | 113.7 ms |
| LCP observado, mediana | 172 ms | 160 ms |
| Desplazamiento acumulado observado | 0 | 0 |

La precarga añade 9 286 B (3.22 %) y una ruta. Se suma cada archivo por ruta, incluidos directorio e index.html. No equivale a bytes de red comprimidos. En el ensayo con una edición hubo 2 cuerpos, 29 respuestas 204 y 15 682 B. En ambos escenarios hubo 31 lecturas del catálogo. Las medianas de respuesta estable del Worker en memoria fueron 0.1409 ms en Node 22 y 0.2055 ms en Node 24. No incluyen internet ni D1 remoto. [Medición anterior](evidence/etapa-05/performance24.json) · [Node 22](evidence/etapa-06/performance22.json) · [Node 24](evidence/etapa-06/performance24.json).

Cinco contextos nuevos por versión en Chromium 141, perfil Pixel 5 de 393 × 727, sin limitación de red ni CPU, servidor local. Se observó la inserción de la primera ficha con MutationObserver y el último LCP disponible con PerformanceObserver, hasta 1.3 s tras obtener control del service worker y ver las fichas. Se sumaron desplazamientos sin interacción durante esa ventana. No hubo errores de manifiesto ni de instalabilidad reportados por el protocolo de Chromium. La muestra corta no permite atribuir una mejora de velocidad ni certificar métricas de campo. INP sin medir. [Serie base](evidence/etapa-06/render-base.json) · [Serie de la candidata](evidence/etapa-06/render.json).

### Validación pendiente y reversión

- En un entorno autenticado y autorizado, probar Safari y Chrome en iPhone y Chrome en Android con equipos físicos. Registrar modelo, versión y condiciones. Abrir desde enlace e icono, instalar, rotar, verificar foco, zoom, VoiceOver o TalkBack, pasar al fondo, desconectar y volver. Comprobar cambio de día en Puebla, conexión lenta, almacenamiento limitado y renovación con dos pestañas. Sin certificar TV, tiendas ni accesibilidad completa.
- Para rechazar esta propuesta, cerrar el borrador. Si se integrara, crear otra rama y usar `git revert <commit-de-06>`. Regenerar con `node scripts/build-worker.mjs` y repetir la regresión. En copia desechable se aplicó el parche inverso, se obtuvieron 104/104 en Node 24 y el SHA-256 original del Worker `9e3c93e6bfe970846a07f211d877cad559fd5bf6f75bd52087d50d9ddf8caff1`.
- En un eventual retroceso publicado, confirmar activación del service worker anterior y refrescar en línea para reponer la copia v1. La versión anterior ignora IndexedDB y puede encontrar una copia antigua o ninguna hasta entonces. No borrar bases de usuario. Esta prueba local no incluyó una reversión desplegada.
- Sigue activo [el bloqueo](RELEASE_GATE.json) por la etapa 02. Sin cambios en main, Sites, Pages, D1, R2, usuarios, proveedores ni workflows. Sin iniciar 07.
