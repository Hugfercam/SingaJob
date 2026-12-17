# T-029 — Biblioteca de plantillas y vista previa (fase 8.6)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Reconocer cada tipo de trabajo y probar el formulario que verá el técnico antes de guardar. Mantener el acceso de administración y encargados, los siete tipos de campo y las copias de campos de los partes existentes (T-005).

## Implementación y criterios

- Páginas de `app/(app)/plantillas`, componentes de `components/templates` y consulta de `lib/templates`. Tarjetas, búsqueda por nombre, descripción o etiqueta y ejemplos disponibles con o sin plantillas propias. El alta de parte admite preselección desde la biblioteca de la empresa.
- Editor con vista previa interactiva fuera del formulario de guardado. Reutiliza los controles de `components/work-orders/work-order-fields.tsx`. Vista lateral en escritorio y alternancia en móvil. Las respuestas de prueba no se envían.
- Corrección de la entrada de opciones con comas, ayuda y comprobación de límites. Marcar todos los puntos como exigibles activa la obligatoriedad. El guardado rechaza campos descartados u opciones inválidas. Sin cambios de esquema ni permisos. Reversión por archivos preservando entregas previas.

## Validación y continuidad

- Correctos `npm test` (234 pruebas, incluidas las de `tests/template-library.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Biblioteca vacía y poblada, búsqueda, alta, opciones, vista previa, progreso de lista y envío simulado. En móvil también reinicio, reordenación, retirada de campos y rechazo de opciones duplicadas.
- Pendiente validar con sesión real la persistencia y creación de un parte en un entorno de prueba. Sin despliegue. Siguiente entrega 8.7, Empresa.
