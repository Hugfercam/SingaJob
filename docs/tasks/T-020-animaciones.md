# T-020 — Animaciones de la landing

Implementada el 17/12/2026. Prioridad alta.

## Alcance

La portada y el ejemplo de la fase 3 muestran la secuencia del papel, la firma y el sello. La demostración del parte 024 sigue el desplazamiento hasta que se elige un paso. Los controles permiten avanzar y repetir sin registrar datos.

## Implementación

app/page.tsx integra app/work-demo.tsx y app/landing.css. IntersectionObserver activa las entradas una vez y limita la escucha del desplazamiento a la vista previa. Se retiró de app/globals.css el trazo anterior sin usos. El CSS se identifica con el prefijo sj- porque la configuración del proyecto procesa también los módulos con el cargador de Tailwind.

## Comprobaciones

- 190 pruebas, ESLint y compilación con TypeScript correctos.
- Chrome local a 1280 y 390 px: tres pasos con desplazamiento, selección, teclado, repetición y animaciones de firma y sello. A 320 px con movimiento reducido: sin animaciones ni avance automático, controles operativos.
- Sin desplazamiento horizontal en esos tamaños. La demostración interactiva requiere JavaScript. El texto y el PDF siguen accesibles sin él.
- Pendiente revisar en dispositivos físicos y Safari. Sin despliegue.

## Continuidad

Fase 5: presentación de acceso, registro y bienvenida.
