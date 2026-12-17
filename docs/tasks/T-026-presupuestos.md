# T-026 — Gestión comercial de presupuestos (fase 8.3)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Dar visibilidad al importe presupuestado, las respuestas pendientes y el trabajo aceptado. Mantener los flujos de alta, edición, envío y conversión de T-014. Sin cambios de permisos, datos persistentes o despliegue.

## Contexto y decisiones

El listado limitaba los resultados a 100 y aplicaba el estado almacenado antes de comprobar la validez. El resumen usa el historial completo de la empresa y el IVA de cada documento. El total incluye todos los estados. Se excluyen los caducados de los pendientes de respuesta. El importe convertido es un subconjunto del aceptado y se valora según el presupuesto original.

## Implementación y criterios

- Páginas de listado, alta y ficha en `app/(app)/presupuestos` y formularios en `components/quotes`. Seguimiento por vencimiento y conversión pendiente. Desglose de conceptos, IVA, documento y fechas.
- `lib/quotes/queries.ts` y `lib/quotes/overview.ts` calculan el resumen sobre la búsqueda. El filtro por estado afecta al listado y su subtotal. Paginación de 20 filas en servidor tras cargar todas las líneas necesarias. Medir el rendimiento si crece el volumen de documentos.
- Reversión por archivos conservando los cambios previos del CRM y las obras.

## Validación y continuidad

- Correctos `npm test` (221 pruebas, incluidas las de `tests/quote-overview.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Listado con y sin presupuestos, alta, enviado y aceptado sin desbordamientos. Enlaces internos comprobados a 390 px.
- Pendiente validar con sesión real el guardado, PDF, envío y conversión en entorno de prueba. Siguiente entrega 8.4, Equipo.
