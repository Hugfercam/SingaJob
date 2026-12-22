# T-057 — README y capturas de la beta

Actualización local terminada el 22 de diciembre de 2026.

## Objetivo y alcance

Explicar el recorrido de oficina y campo hasta la fase 14.4. Se revisaron
README.md, docs/screenshots, la hoja de ruta y el estado de trabajo.
Se mantienen las guías de instalación, configuración opcional y pruebas.

## Material y privacidad

Se ejecutó la compilación local con una empresa ficticia en PGlite en memoria.
Chrome capturó 16 vistas de la aplicación con perfiles de administración y
técnico, incluidas vistas móviles a 412 px. Se reutilizó el albarán de muestra
de la fase 12.6 con firmas simuladas. El mapa utiliza la vista local.
Sin sesiones reales, consultas a Neon, envío de correo ni publicación.

## Comprobaciones y continuidad

- 432 pruebas correctas en 63 archivos con npm test.
- 37 referencias locales del README comprobadas, además del ancla de instalación.
- 17 imágenes WebP con texto alternativo, decodificadas y revisadas, 743 582 bytes en total.
- Durante la captura local se observó un aviso de obsolescencia de pg por
  consultas simultáneas sobre el mismo cliente. No impidió la captura.
- Renovar las vistas cuando cambie el flujo. El cambio documental no requiere migración.
