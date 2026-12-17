# T-027 — Equipo y ficha profesional (fase 8.4)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Consultar la jornada, la carga de trabajo, el contacto y la actividad reciente de las personas activas sin perder la asignación directa de T-015. Administración y encargados conservan el acceso a Equipo. Solo administración gestiona invitaciones.

## Implementación y criterios

- Tablero en `app/(app)/equipo`, ficha en `/equipo/[id]` y acciones de contacto en `components/team`. La edición del teléfono y las especialidades se realiza desde la ficha.
- `lib/team/queries.ts` filtra por empresa y persona activa. La ficha muestra todos sus abiertos y ocho cierres recientes. El recuento semanal es independiente. Las jornadas iniciadas antes del lunes se recortan para el cómputo semanal y conservan la hora real de entrada. Se mantiene la zona horaria del servidor.
- El tablero cuenta todos los abiertos, incluidos los pendientes y en curso sin responsable. Se elimina el límite de veinte sin asignar. `lib/team/actions.ts` actualiza las vistas tras guardar cambios.
- El alta de parte permite preseleccionar un responsable disponible desde la ficha. Sin migraciones, cambios de permisos ni despliegue. Reversión por archivos preservando el trabajo de 8.2 en el alta.

## Validación y continuidad

- Correctos `npm test` (226 pruebas, incluidas las de `tests/team-profile.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Tablero de administrador y encargado, selección de responsable, invitaciones solo para administración, ficha con y sin actividad y apertura del editor sin desbordamientos.
- Pendiente validar con sesión real la persistencia de los cambios y las asignaciones en entorno de prueba. Siguiente entrega 8.5, Jornada y fichajes.
