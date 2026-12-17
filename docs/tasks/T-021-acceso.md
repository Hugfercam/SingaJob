# T-021 — Acceso, registro y bienvenida

Fase 5 implementada en local el 17/12/2026. Prioridad alta.

## Objetivo y alcance

Extender la identidad de la portada al acceso, alta de empresa, invitación y recuperación. Se conservan las acciones de servidor, los permisos, los campos, las reglas de beta y las redirecciones.

## Implementación

AccessPage agrupa marca y formulario. La imagen generada acceso-obra.webp se descarga a partir de 64 rem. AccessNotice y BetaField unifican los avisos y la presentación del código. Se actualiza la captura de acceso del README.

El panel usa las consultas existentes para guiar al personal de oficina sin partes. Ofrece añadir un cliente o crear un parte según haya clientes. No registra la primera visita ni modifica el flujo de los técnicos.

## Validación

- 198 pruebas correctas. Las ocho nuevas cubren presentación de beta, roles y primeros pasos, invitación y recuperación mediante datos simulados.
- ESLint y compilación con TypeScript correctos.
- Chrome local a 1280, 390 y 320 px con beta privada simulada. Acceso, aviso de contraseña cambiada, enlaces, registro y solicitud de recuperación sin desbordamiento horizontal. La foto no se descargó en móvil.
- No se enviaron formularios ni correos. Pendiente recorrido completo con cuenta de prueba, enlaces reales y móvil físico. Sin despliegue de esta fase.

## Continuidad

Fase 6: navegación general y adaptación de la estructura a escritorio y móvil.
