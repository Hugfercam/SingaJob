# T-051 — Embudo de ventas · Fase 13.2

## Objetivo y alcance
Implementado en local. Clientes → Panel comercial → Embudo de ventas.
Administración y encargados pueden crear, editar, filtrar y mover tarjetas
entre seis etapas. En móvil se cambia la etapa desde Editar. El tablero
comienza vacío y no importa automáticamente los presupuestos anteriores.

## Implementación
- Página en app/(app)/clientes/comercial/embudo y componente pipeline-board.
- lib/clients/pipeline.ts agrupa importes según D-029. lib/clients/deals.ts
  valida la empresa, los campos y la versión en el servidor.
- Prisma y SQL añaden oportunidades, relaciones e índices. No se modifican
  estados comerciales ni se envían mensajes.

## Comprobaciones y publicación
- Prisma validado y generado. 392 pruebas, compilación y lint correctos.
  PGlite ejecutó las migraciones en memoria y rechazó referencias cruzadas
  y duplicados. Pruebas de roles, importes y concurrencia con datos simulados.
- Chrome con componente aislado y guardado simulado. Alta, edición, arrastre,
  filtro y anchos de 320 a 1160 px, incluido modo obra.
- Pendiente sesión real y PWA instalada. Comprobar persistencia tras recargar
  y edición desde dos sesiones. Agrupar con 13.1 y 13.3. Antes de publicar,
  verificar la base de destino y aplicar 20261220001000_opportunities junto
  con las demás migraciones pendientes revisadas. Sin cambios en Neon.
  Para revertir, retirar el código manteniendo la tabla y los datos.
