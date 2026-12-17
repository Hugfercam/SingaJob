# T-025 — Expediente de obra (fase 8.2)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Abrir desde el CRM un expediente por obra con estado, partes, presupuestos, documentación y evolución. La obra ya guarda cliente, empresa, estado y fecha de alta. No guarda un historial de cambios de estado.

## Implementación y criterios

- Ruta `/clientes/[id]/obras/[obraId]` y consulta `lib/clients/project-detail.ts`. Acceso de administración y gestión. Filtros de empresa, cliente y obra. Sin migraciones ni cambios de permisos.
- Avance por partes completados sobre el total sin cancelados. Importes independientes de partes completados y presupuestos aceptados con IVA. Evolución a partir de fechas registradas.
- Enlaces desde cliente, parte y presupuesto. Acceso a los PDF, fotos y firmas por las rutas existentes. Formularios de alta con selección inicial validada y controles de estado adaptados al modo obra.
- Reversión por archivos, conservando el trabajo anterior de la fase 8.1.

## Validación y continuidad

- Correctos `npm test` (218 pruebas, incluidas las de `tests/project-detail.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Expediente con y sin actividad, despliegue de adjuntos y enlace de alta de parte. Sin desbordamiento horizontal.
- Pendiente validar con sesión real la persistencia de cambios y la apertura de documentos. Sin despliegue. Siguiente entrega 8.3, Presupuestos.
