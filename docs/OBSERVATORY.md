# Observatorio de públicos · Etapa 17

## Decisiones previas a la implementación

El objetivo es conocer la asistencia registrada y qué parte de la programación tiene reporte. El punto 17 de la agenda se interpreta como medición descriptiva de alcance. Las visitas repetidas cuentan varias veces. El tablero no identifica personas, mide aprendizaje ni demuestra efectos causales.

Base en GitHub fc6f0e8 del PR #22. El módulo construido desde esa revisión coincide byte por byte con la fuente de Sites a435f7c del laboratorio privado v1. Se usarán los periodos, autorizaciones, identidades y controles de revisión del laboratorio y su D1. El único workflow de Pages se dispara al cambiar main o por ejecución manual. El trabajo permanece en una rama independiente.

- Riesgos de doble conteo y de pérdida al reprogramar. Identificar cada función por sede, sala, fecha y hora local, conservar su ficha al reportar y permitir correcciones bajo la revisión vigente. La sede de ensayo usa la hora de Puebla.
- El perfil es una simulación elegida por el titular. No permite delegar acceso seguro a operadores. Restringir la vista de sede y calcular resultados en servidor. No almacenar nombres de visitantes ni exportar identificadores de cuenta. Evitar fórmulas activas en CSV.
- Compatibilidad y coste. Añadir datos opcionales al documento del laboratorio al guardar. Muestra independiente, sin migración de registros de 16.1, sin cuentas adicionales ni dependencia nueva. El límite de 400 000 bytes por documento y las lecturas de D1 desaconsejan usar este formato para una red productiva.
- Reversión. Revertir por commit en rama. Si se requiere retirar la función, recuperar la versión privada 1 con autorización, mantener la base aislada y conservar las capturas. El cambio de código no deshace datos. Nunca sustituir la cartelera pública ni borrar tablas.
