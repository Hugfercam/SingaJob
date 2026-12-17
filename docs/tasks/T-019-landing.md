# T-019 — Landing pública, fase 3

Implementada el 17/12/2026. Prioridad alta.

## Objetivo y alcance

Explicar el recorrido de un trabajo desde la visita hasta el PDF, sin cambiar el registro ni las pantallas privadas. Se mantienen los mensajes de acceso según la beta.

## Implementación

En app/page.tsx se reorganizan los pasos, el ejemplo de campo y oficina, las capturas del producto, los tres oficios, las preguntas, el registro final y el pie. La vista resumida del albarán queda integrada en la página y el enlace de portada abre el PDF.

Recursos públicos: instalacion-cocina.webp (imagen generada), detalle-hoy.webp y detalle-parte.webp (extractos de capturas de documentación). El archivo albaran-ejemplo.pdf se ha generado con AlbaranDocument y datos ficticios. Es estático y debe revisarse si cambia la plantilla en la fase 10.

## Validación

- 190 pruebas, ESLint y compilación con TypeScript correctos.
- Chrome local a 1190 y 390 px. Inspección de las secciones y del pie.
- PDF de una página A4 revisado con Poppler. El archivo servido coincide por SHA-256 con el original. Total de 145 euros.
- Pendientes la revisión en móvil físico y los textos legales. Sin despliegue.

## Continuidad

Fase 4: animar la firma y el sello respetando las preferencias de movimiento reducido.
