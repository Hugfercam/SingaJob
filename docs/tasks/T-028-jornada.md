# T-028 — Jornada y fichajes (fase 8.5)

2026-12-17 · Prioridad alta · Implementada en local

## Objetivo y alcance aprobado

Priorizar el fichaje personal para técnicos y la presencia, las horas y la evolución semanal del equipo para oficina. Mantener el acceso por empresa y rol de T-010 y la relación con las fichas profesionales de T-027.

## Implementación y criterios

- `app/(app)/jornada/page.tsx` muestra el resumen y los registros correspondientes al rol. El panel de fichaje siempre corresponde al usuario de sesión. El contador avanza cada segundo y las cifras indican su hora de actualización con recarga manual.
- `components/time-tracking/clock-panel.tsx` conserva la ubicación opcional y el envío existente. Una operación en cola se distingue de una confirmada. No se modifican la API, la cola ni la base de datos.
- `lib/time-tracking/service.ts`, `lib/time-tracking/period.ts` y `lib/team/queries.ts` comparten límites de semana y cálculo de horas. Se incluyen turnos que solapan el periodo y se computa el tramo de cada día según la zona del servidor. Reversión por archivos preservando 8.4.

## Validación y continuidad

- Correctos `npm test` (230 pruebas, incluidas las de `tests/time-period.test.ts`), `npm run lint`, `npm run build` y `git diff --check`.
- Chrome con datos simulados a 320, 390, 1024 y 1280 px en modo normal y obra. Administración, encargado y técnico, estado vacío, contador, selector de parte, entrada y salida con resultados simulados de guardado, cola y rechazo. Sin desbordamiento horizontal.
- Pendiente validar sesión, GPS, persistencia y sincronización tras recuperar cobertura en dispositivo de prueba. Sin despliegue. Siguiente entrega 8.6, Plantillas.
