# Identidad de las sedes · 28 de diciembre de 2026

## Plan previo

Partir del PR #33, `ffa11e6`. La compilación inicial y el Worker del laboratorio v7 (`091f054`) coinciden byte por byte, SHA-256 `13faf0b155114acb410e96101bc65df8a77265133851ac52d38ea585882d9076`. La rama independiente es `feat/18-3-identidad-sedes`.

Objetivo. Ampliar la personalización de 18.2 con portada fotográfica, presentación, nombre corto, datos para la visita, vista previa y continuidad gráfica en la red. Conservar el sello de Expansión Cinematográfica BUAP, la agenda, QR, enlaces, identidad de instalación, permisos y límites de ID-01. Mantener la edición en Coordinación. El ensayo entre cuentas de 18.1 espera el regreso del equipo.

Dependencias y coste. Usar el formulario existente, Canvas, el Worker y el control de revisión de D1. Sin servicios ni paquetes adicionales. Una portada opcional por sede en una tabla independiente, con límite de 180 kB y una lectura al solicitar la imagen. Evitar descargar portadas en el listado de la red. Permitir volver a la presentación anterior al quitar la foto.

Riesgos. Escapar textos, restringir archivos y formatos, evitar enlaces nuevos en la portada, impedir cruces entre sedes, comprobar las rutas suspendidas y las escrituras concurrentes. Usar datos ficticios. Mantener compatibles los registros sin nuevos campos. Probar las vistas estrechas, navegación, aislamiento y reproducción de la compilación.

Reversión. Antes de desplegar, descartar el borrador o revertir con un commit nuevo. Para retroceder en el laboratorio detener escrituras, resguardar y verificar datos y medios incluidos lab_icon y lab_cover si existen, reconciliar revisiones y volver al artefacto de v7 solo con autorización. Conservar campos y tablas. No iniciar la etapa 19.

## Uso de la candidata

Desde Coordinación, abrir Sedes → Editar → Aplicación de la sede. Elegir el color, escribir el nombre bajo el icono (máximo 16 caracteres) y resumir la propuesta del cineclub en hasta 160 caracteres. En «Cómo llegar a la sala» y «Accesibilidad y servicios» caben 200 caracteres por apartado. Si ambos quedan en blanco se omite «Prepara tu visita». El nombre completo sigue siendo el de la sede.

Seleccionar una imagen propia o autorizada en JPEG, PNG o WebP, hasta 5 MB. El ajuste del navegador admite hasta 36 megapíxeles. El formato final es 1440 × 480 px (3:1), con recorte proporcional desde el centro o uno de los extremos. Revisar foto, nombre, presentación, color y ubicación antes de guardar. Escribir una descripción si la foto transmite información. Para reencuadrar una foto guardada volver a seleccionar el original. Al sustituirla revisar también su descripción. Marcar «Quitar portada» y guardar para eliminarla.

En la red se ven el color, la presentación y el logotipo o el icono personalizado. La foto completa solo se solicita en la aplicación de la sede. Mantener el directorio de vínculos, el código QR y los nombres de las sedes de prueba. Un nombre corto nuevo puede tardar en reflejarse en instalaciones previas.

## Datos y validación

La portada se convierte localmente a JPEG. Solo su versión procesada viaja en el formulario. Al guardar se verifican el tamaño, la cabecera de imagen, dimensiones y la presencia del inicio del barrido. No se decodifican todos los píxeles en el servidor. El archivo se almacena como BLOB en lab_cover por espacio y alias. No se agrega Base64 al catálogo. Incluir lab_cover en la recuperación junto con lab_icon antes del piloto.

La escritura de la sede y el cambio de imagen usan la misma transacción con control de revisión. El cuerpo máximo con portada se amplía a 720 000 bytes para admitir además los dos iconos codificados. Sin portada se mantienen los límites anteriores. El navegador solicita la foto con la sesión del laboratorio. La imagen de portada es independiente de los medios del lobby.

La comparación técnica de cuentas de 18.1 queda en pausa durante las vacaciones. Esta rama no configura cuentas ni habilita el piloto.

**Actualización de 18.3**. Publicada en el laboratorio privado v8 el 28 de diciembre de 2026. Ver [pruebas y pendientes](TESTS.md). Se conserva la pausa de 18.1.
