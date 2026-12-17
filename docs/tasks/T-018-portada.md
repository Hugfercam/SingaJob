# T-018 — Portada de SignaJob, fase 2

Implementada el 16/12/2026. Prioridad alta.

## Objetivo y alcance

Unificar el mensaje y adelantar el registro en móvil. Conservar la marca, el acceso existente y las secciones posteriores de T-008.

## Implementación

En app/page.tsx se añaden navegación por anclas, portada adaptable, beneficios y vista de un albarán ficticio con popover nativo. La imagen generada public/firma-en-obra.webp ilustra la firma. Se actualiza la captura del README.

La ruta pasa de estática a prerenderizado parcial. El servidor consulta isBetaGateEnabled para los textos del registro en cada petición. No cambia el control de acceso.

## Comprobaciones y límites

- Compilación con TypeScript, ESLint y 190 pruebas correctas.
- Chrome local a 1280 y 390 px. Registro visible antes de la foto en móvil.
- Beta abierta en navegador y textos de beta privada en respuesta HTML con variable temporal.
- Apertura del albarán verificada en copia estática sin scripts de Next. Pendiente comprobar la interacción completa en dispositivo real y navegadores sin soporte de popover.

## Continuidad

Fase 3: revisar las secciones inferiores y preparar un PDF de ejemplo. La vista actual es HTML.
