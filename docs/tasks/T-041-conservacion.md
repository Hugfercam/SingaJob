# T-041 — Conservación y borrado de comprobaciones en obra

- **Estado** · Preparada en local. Activación pendiente.
- **Prioridad** · Alta
- **Responsable** · Equipo de SignaJob

## Objetivo y alcance

Retirar de consulta los resultados al vencer y preparar su eliminación programada.
Solo afecta a site_checks y site_privacy_access. Quedan fuera Jornada, partes,
coordenadas históricas, referencias de obra, políticas, documentos, colas locales
y copias de seguridad. Las tablas e índices proceden de 11.5 y 11.6.

Cada resultado mantiene su expiresAt, calculado desde el momento del evento y el
plazo de la política aplicable en días de 24 horas. Las trazas de administración
caducan en 30 días. Las de resultados vencen antes si vence su comprobación.
La tarea limita también las trazas a 30 días desde su creación. Es un criterio
técnico del producto que debe revisarse por empresa.

## Operación en Vercel

1. Comprobar las migraciones previas y configurar en el servidor CRON_SECRET
   aleatorio de al menos 32 caracteres sin espacios, separado de otros secretos.
   Mantener SITE_RETENTION_MODE=simulate. No incluir credenciales en URLs.
2. En simulación, SITE_RETENTION_COMPANY_IDS vacío cuenta todas las empresas
   juntas. Para revisar una sola, usar su ID exacto. Se admiten varios separados
   por comas. Verificar los ID y el entorno antes de cada cambio.
3. Tras un despliegue autorizado, [Vercel Cron](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)
   solicita GET /api/cron/conservacion con autenticación Bearer. Horario diario
   previsto a las 03:00 UTC. Comprobar en los registros el modo y el corte UTC.
   deleted y remaining agrupan resultados (checks), trazas (access) y el
   subconjunto de resultados con revisión abierta (pendingReviews). En simulación
   deleted queda a cero y remaining es la previsión de borrado a esa hora.
4. Antes de habilitar una empresa, documentar la revisión de plazos, incidencias,
   posibles bloqueos, copias y restauración. Consultar el [artículo 32 de la LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673#a32)
   y los artículos 5 y 18 del [RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:32016R0679)
   con el responsable de privacidad. **La tarea no implementa bloqueo legal ni
   suspende el borrado por revisiones pendientes.** Excluir toda empresa que
   requiera preservar datos hasta disponer de garantías adecuadas.
5. Solo con autorización específica, configurar SITE_RETENTION_MODE=delete
   y una lista explícita de empresas aprobadas. Desplegar la configuración
   y verificar el siguiente informe. Para pausar, volver a simulate y
   redesplegar. Revisar también despliegues antiguos que sigan accesibles y
   protegerlos. La pausa no revierte borrados ni cancela ejecuciones en curso.

## Implementación y fallos

vercel.json programa la ruta privada. lib/site-retention.ts unifica plazos.
lib/site-cleanup.ts usa SQL parametrizado con los mismos filtros en ambos modos.
Cada ejecución procesa hasta diez lotes atómicos de 500 filas por tabla, omite
filas bloqueadas y comprueba el saldo. Si hay fallos, los lotes ya confirmados
se mantienen. La siguiente ejecución vuelve a evaluar el vencimiento.

Supervisar respuestas 401 (secreto ausente o inválido) y 503 (configuración,
error de ejecución o saldo pendiente en modo borrado). Revisar los registros
y corregir la causa. Si no basta la siguiente ejecución diaria, coordinar una
repetición autorizada. Sin ejecución correcta pueden quedar filas vencidas.
La fecha de caducidad por sí sola no acredita su eliminación física.

## Validación y continuidad

Pruebas en tests/site-cleanup.test.ts con datos ficticios. Pendientes el
despliegue autorizado, la revisión del informe de simulación y la decisión
de cada empresa. No se ha autorizado eliminar datos persistentes.

Validación local correcta con npm test (335 pruebas en 46 archivos), npm run
typecheck, npm run build y npm run lint tras corregir prefer-const.
Se aplicaron las migraciones solo en PGlite en memoria y se probaron el límite
temporal, el aislamiento de empresas, la interrupción entre lotes y el reintento.
No se ha probado la ejecución en Vercel ni la caducidad en un móvil físico.
