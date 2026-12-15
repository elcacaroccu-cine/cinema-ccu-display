# Protocolo permanente de Cinema CCU

Vigente desde el 11 de diciembre de 2026. Alcance: todo este repositorio y sus entregas. Objetivo: evolucionar hacia una plataforma multisede para Expansión Cinematográfica BUAP y cineclubes asociados, preservando Cinema CCU.

## Reglas obligatorias

1. Conservar todas las funcionalidades y los requisitos históricos aprobados. Leer [requisitos](docs/REQUIREMENTS.md), [hoja de ruta](docs/ROADMAP.md), [cambios](docs/CHANGELOG.md) y [pruebas](docs/TESTS.md) antes de intervenir. No confundir un requisito pendiente con una función implementada.
2. Trabajar en una rama independiente por etapa, con commits identificables (`docs:`, `fix:`, `feat:`, `test:`). Revisar estado Git y respetar cambios ajenos. No escribir directamente en `main`, producción, catálogo real, usuarios reales ni infraestructura productiva. No forzar referencias ni reescribir historia compartida.
3. Antes de modificar código, registrar objetivo, requisitos afectados, dependencias, riesgos, compatibilidad de datos, coste previsto y reversión en los documentos correspondientes. Revisar la diferencia entre el código fuente de Sites y GitHub antes de cualquier sincronización. No sobrescribir una versión con otra suponiendo que son equivalentes.
4. Después de cada cambio coherente, ejecutar las pruebas pertinentes y documentar comandos, entorno, revisión examinada, resultados reales, errores, limitaciones y pendientes en `docs/TESTS.md`. No anunciar una prueba manual, física, de integración o despliegue que no se haya ejecutado. Una inspección estática no equivale a una prueba funcional.
5. Actualizar requisitos, avances, decisiones y cambios de la etapa. Entregar un informe breve: cambios, pruebas, resultados, pendientes, archivos y commit/rama. Detenerse al finalizar la etapa; no comenzar automáticamente la siguiente. La aprobación histórica para publicar no autoriza futuras publicaciones bajo este protocolo.
6. Preparar revisión mediante pull request sin fusionar automáticamente. Una fusión o despliegue requiere autorización explícita para esa entrega y comprobar antes qué automatizaciones dispara. `pages.yml` publica al recibir cambios en `main`: incluso una fusión documental puede provocar publicación.
7. Evitar duplicación innecesaria de código, dependencias e infraestructura. Reutilizar lo existente; justificar una nueva dependencia por beneficio, mantenimiento, licencia, seguridad y coste. No refactorizar áreas ajenas a la etapa.
8. Priorizar seguridad, rendimiento, mantenimiento, accesibilidad, bajo coste y compatibilidad. Validar permisos en servidor, proteger secretos y datos personales, limitar archivos y peticiones, conservar CSP y aislamiento de datos. No usar datos reales para pruebas destructivas ni publicar tokens en código, registros o evidencias.
9. Mantener independientes lobby, administración y PWA. Preservar agrupación por película/sala, horarios, periodos, actualización compartida, respaldos, medios e identidad oficial. Verificar regresiones afectadas y accesibilidad (teclado, foco, contraste, nombres accesibles, tamaño y movimiento) cuando cambie la interfaz.
10. Documentar reversión antes de entregar. Revertir mediante un nuevo commit en rama, nunca mediante borrado de historia. Un retroceso de código no revierte la base de datos ni los medios: las migraciones requieren respaldo y procedimiento específico, probado en entorno aislado.
11. Abrir cada informe de entrega con el estado de publicación y lo que puede ver el usuario. Distinguir los cambios escritos, las pruebas ejecutadas y la versión pública verificada. Reservar «listo para usar» para lo comprobado en la dirección o el entorno de uso solicitado. Si solo existe en una rama o en pruebas, indicarlo desde la primera línea. Esta regla de comunicación no autoriza publicar.

## Precedencia y límites

Este protocolo sustituye las instrucciones antiguas del README que proponen subir directamente a `main` o publicar de forma automática. Las indicaciones históricas de `PRUEBAS.md` describen versiones anteriores, no certifican el estado actual. Las instrucciones expresas posteriores del responsable del proyecto prevalecen.

Este archivo establece el procedimiento; no configura por sí mismo protecciones de ramas ni controles del proveedor. La incorporación a la rama principal y las protecciones técnicas quedan pendientes de una etapa autorizada. No cambiar workflows ni permisos del repositorio como efecto secundario de una tarea documental.
