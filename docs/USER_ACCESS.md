# Etapa 10 · Administración de usuarios por sede

**Sin publicar.** 16 de diciembre de 2026. Rama `feat/etapa-10-2026-12-16` sobre el PR #11 en `fcec21d`. La etapa 02 sigue abierta. No se tocan cuentas reales, código público, historial de producción ni configuración de Sites.

## Plan registrado antes de modificar el código

- **Objetivo.** HIS-13/14 y MUL-01–04. Dar alta por identidad estable, cambiar rol, suspender, reactivar y retirar autorización local. Probar una identidad con roles distintos en dos sedes. Mantener la administración independiente del lobby y de la PWA.
- **Dependencias.** SQLite de 09, autenticación HTTP local de la reanudación 02, roles y utilidades de presentación existentes, sin dependencias ni servicios nuevos. La pantalla de prueba utilizará HTML semántico y formularios del servidor.
- **Riesgos.** Impedir autopromoción, pérdida del último administrador, reintentos duplicados, edición obsoleta, aceptación de identidad por cabeceras del cliente y filtración de cuentas entre sedes. Probar que los permisos se releen antes de actuar y que recuperar películas no recupera accesos retirados.
- **Decisiones del ensayo.** Identidades ficticias verificadas por un directorio local. El responsable local gestiona su sede. Coordinación puede designar o retirar responsables identificados sin recibir por ello acceso a la programación ni al padrón privado. No se gestiona la estructura de sedes. Versionar accesos por separado para no invalidar la cartelera ni publicar información de cuentas.
- **Coste y reversión.** Registro en SQLite por cambio de acceso, sin tráfico remoto. Cerrar el proceso y eliminar solo datos sintéticos temporales. Verificar el parche inverso sobre una copia y repetir la regresión del PR #11. Si se integra, revertir por commit en una rama independiente. Sin migraciones productivas.

## Cómo probarlo

Desde la raíz del repositorio, en una terminal privada con Node 22.24.0 o 24.24.0, ejecutar `node scripts/central/users.mjs`. No requiere instalar paquetes. El proceso muestra la dirección de loopback y seis credenciales aleatorias de ensayo. Abrir la dirección en un navegador local, sin guardar la clave. Para otra identidad usar un perfil independiente. Ctrl+C termina la sesión y descarta la muestra. El inicio interactivo evita enviar claves a una salida redirigida. Nunca compartir la terminal ni sus capturas.

| Cuenta de ensayo | Práctica sugerida |
| --- | --- |
| `admin-demo-a` | Elegir Cine A. Dar acceso a `apoyo` con Consulta. Cambiar a Programación, suspender, reactivar y retirar. Ver la actividad local |
| `admin-demo-b` | Revisar que Cineclub B no reciba la cuenta anterior. Dar a la misma identidad un rol distinto |
| `operador` | Ver sus roles de Programación en A y Dulcería en B, sin padrón de usuarios |
| `coordinacion` | Designar a `visitante` como responsable y retirarlo. No puede retirar el último administrador ni consultar la lista por su función central |
| `apoyo` y `visitante` | Sin asignación inicial. Recargar después de cada cambio para comprobar sus accesos |

El alta asigna a una identidad del directorio un permiso en la sede elegida. No registra identidades en un proveedor ni envía invitaciones. Las cuentas de ensayo se crean al arrancar. Sus claves cambian cada vez y se mantienen en memoria. El servidor HTTP local no se debe exponer a otras máquinas. Usa autenticación básica sobre loopback, sin TLS. No admite identidades suministradas por campos o cabeceras del cliente.

## Alcance y decisiones

- Roles existentes de Administración, Programación, Dulcería y Consulta. Cada acción administrativa vuelve a leer el rol activo. La coordinación de red procede de una lista de confianza ajena al formulario. Sin rol local solo puede otorgar una nueva responsabilidad o retirarla por identificador. Si la persona ya tiene otro rol local, su administrador puede cambiarlo. Nadie modifica su propio acceso.
- Cambiar un rol conserva el estado activo o suspendido. Una baja elimina la autorización de la sede y conserva el historial. Requiere confirmación en el formulario. La operación debe dejar al menos un administrador activo en el directorio. Los cambios de otra sede no alteran el acceso local.
- `access_log` se crea en la base temporal de 09. Guarda sede, actor, identidad objetivo, estado y rol anterior y posterior, operación, fecha UTC, revisión y clave de solicitud. Se muestran los 50 cambios más recientes de la sede. No se guardan contraseñas. Rechazar una operación revierte las escrituras. Los intentos denegados no forman parte de esta bitácora de cambios confirmados.
- `BEGIN IMMEDIATE` protege la comprobación y el cambio de permisos. Un formulario obsoleto se rechaza. Un reintento idéntico devuelve la revisión confirmada sin duplicarla, previa autorización. La confirmación en pantalla depende de un recibo efímero asociado al actor, la sede y la revisión. No se muestra por escribir un parámetro genérico en la URL.
- El acceso se actualiza en la tabla de membresías de 09. El repositorio de programación consulta esa misma tabla. La recuperación selectiva del catálogo conserva la bitácora y los permisos. La revisión del catálogo no cambia al editar cuentas. Se probó la proyección de roles y el acceso a programación, no se añadieron gestores de dulcería, cineclubes o pantallas públicas.

## Límites y reversión

Esta interfaz solo funciona en un ensayo temporal y aislado. Se requiere vincular el directorio a identidades estables del proveedor, validar la política institucional para coordinación, retención y sucesión, probar la migración de las cuentas existentes y validar accesibilidad, sesiones y permisos en el staging del proveedor. No se han creado accesos en la operación. La etapa 02 sigue abierta.

El cierre del servidor descarta todos los cambios de la muestra. Se ensayó la reversión del código y pruebas sobre copia limpia. Para descartar esta propuesta, cerrar el borrador sin fusionar. Si llega a integrarse, aplicar `git revert` al commit en una nueva rama y repetir las pruebas. No hay migraciones de producción.
