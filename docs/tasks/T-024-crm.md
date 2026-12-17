# T-024 — Cartera y ficha CRM (fase 8.1)

Fecha de creación y revisión 2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Identificar a quién contactar y recuperar el contexto de la relación desde Clientes. Reunir contacto, responsable, próxima acción, actividad, obras, partes y presupuestos en la ficha. Mantener los permisos de administración y gestión.

## Contexto comprobado

La cartera ya admite búsqueda y estado. La ficha admite notas y seguimientos. En `lib/clients/queries.ts` el límite de 15 partes afecta también al cálculo del importe y se recuperan 30 anotaciones. En `lib/quotes/queries.ts` el listado calcula el IVA al 21 % aunque el presupuesto guarda su tipo.

## Plan, riesgos y criterios de aceptación

- Conservar búsqueda y estado al filtrar en `app/(app)/clientes`. Separar las acciones de llamada de los enlaces a fichas.
- Reutilizar los formularios de `components/clients`. Mostrar actividad fechada y distinguir presupuestos enviados de borradores.
- Consultar por empresa y cliente. Separar totales de límites de presentación y aplicar el IVA guardado. Identificar el importe de partes completados sin atribuir facturación ni cobro.
- Comprobar roles, filtros, carteras vacías, historiales largos, IVA distinto del 21 %, móvil, escritorio y modo obra. Ejecutar pruebas, lint y compilación.
- Sin migraciones, cambios de permisos ni despliegue. Reversión por archivos.

## Registro y continuidad

El usuario aprobó la fase 8 por entregas. En 8.1 se modificaron las páginas de clientes, la creación de presupuestos, los formularios y las consultas de ambos módulos. Se añadieron avatar, cronología y pruebas en `tests/client-profile.test.ts`. La ficha muestra cinco eventos y permite desplegar los anteriores. La consulta recupera todo el historial del cliente y conviene medir el rendimiento si crece su volumen. La edición consulta solo la ficha.

- Correctos en local `npm test` (215 pruebas), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Cartera, búsqueda sin resultados, ficha y edición sin desbordamiento horizontal tras ajustar el buscador. Se comprobó el filtro combinado y la declaración de roles ADMIN y MANAGER.
- Pendiente probar sesiones reales y persistencia de actividad, seguimiento y presupuesto en un entorno de prueba. Sin despliegue. Siguiente entrega 8.2, expediente de obra.
