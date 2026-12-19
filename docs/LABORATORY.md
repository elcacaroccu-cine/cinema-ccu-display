# Laboratorio 16.1

## Antes de implementar

Base PR 21, árbol 1ccad074ed20d9cbeea32004cbe0a864767c768c. El sitio nuevo no tenía versión ni fuente de Cinema. No se sincroniza sobre Sites v29 ni se escribe en main (Pages publica al cambiar main). La rama independiente no dispara ese despliegue.

El servidor anterior depende de node:sqlite y disco local. El Worker de prueba usará su propia D1 y la identidad de Sites. Se reutilizan el validador de periodos, los componentes de sede y lobby, la aplicación de red y los formatos editoriales. El adaptador ejercita un subconjunto de 08–16. No es migración del motor transaccional ni prueba de usuarios reales. Sin nuevos paquetes, servicios de pago, medios reales ni acceso a producción. El coste variable depende de solicitudes, sondeos y lecturas/escrituras del laboratorio.

Riesgos y controles previstos. Escrituras simultáneas con revisión condicional, proyección separada de lectura, validación en servidor, aislamiento por identidad, cuotas y periodos acotados. Solo material ficticio. Datos incompatibles con producción por diseño.

Reversión. Conservar la base de ensayo. Desactivar el acceso al ensayo o volver a publicar la versión privada anterior compatible si existe. En Git revertir por commit independiente en la rama de revisión. Nunca apuntar la aplicación pública a esta base ni borrar tablas para deshacer cambios de código.
