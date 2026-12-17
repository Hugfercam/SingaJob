# T-023 — Panel Hoy

Fase 7 implementada en local el 17/12/2026. Prioridad alta.

## Alcance

Indicadores enlazados al listado por estado, acción principal según rol, avisos antes del gráfico en móvil y dos columnas en escritorio. Se mantienen los primeros pasos, los totales de clientes y obras y la navegación de la fase 6.

## Implementación

El panel pide los tres últimos partes por fecha de creación con los filtros de empresa y usuario existentes. El listado general conserva su orden. Para oficina se cuentan usuarios activos y usuarios activos con jornada abierta. El gráfico compara los últimos siete días con los siete previos usando el calendario local del servidor.

## Verificación y límites

- 211 pruebas correctas con TZ Europe/Madrid. ESLint, TypeScript y compilación correctos.
- Chrome con componentes locales y datos simulados de oficina, técnico y empresa nueva a 320, 390, 1024 y 1280 px en ambas densidades. Captura de ejemplo actualizada en docs/screenshots/hoy.webp.
- Los avisos abren el listado por estado, sin filtros adicionales de firma, asignación o antigüedad. Pendiente validar con sesión real y móvil físico. Sin despliegue.

## Siguiente paso

Fase 8.1: revisar el listado y el detalle de clientes.
