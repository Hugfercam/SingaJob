# T-017 — Identidad visual, fase 1

Implementada el 16/12/2026. Prioridad alta.

## Objetivo y alcance

Mejorar legibilidad y coherencia respetando D-010 y D-011. La portada conserva su estructura hasta la fase 2. Sin cambios de lógica, datos ni dependencias.

## Implementación

En app/globals.css se prioriza Georgia local y se conservan las fuentes de sistema para los controles. Radios compartidos, sombras, espacios y transiciones de 160 ms. En components/ui se unifican botones, campos, estados, indicadores e iconos. En app/page.tsx se adapta el color de énfasis al fondo.

## Validación y riesgos

- ESLint, 190 pruebas y compilación con TypeScript correctos. Turbopack necesitó permisos para crear enlaces en Windows.
- Contraste calculado sobre colores sólidos. Énfasis sobre papel 6,08:1, sobre marino 9,39:1 y borde de campo sobre blanco 3,62:1.
- Chrome local. Portada a 1280 y 390 px, acceso a 390 px. El registro queda bajo el primer pliegue móvil.
- Pendiente revisar pantallas privadas, modo obra, navegación por teclado y movimiento reducido en dispositivo. El ancho de las etiquetas puede variar según la fuente disponible.

## Siguiente paso

En fase 2, priorizar el mensaje y el registro en móvil y revisar la comunicación de la beta.
