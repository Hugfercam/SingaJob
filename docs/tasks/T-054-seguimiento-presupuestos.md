# T-054 — Seguimiento de presupuestos · Fase 13.5

## Objetivo y alcance
Implementación local para administración y encargados. Panel comercial y
agenda con el día actual muestran una fila por presupuesto. El filtro de
responsable se aplica en agenda y el resumen opcional incluye los documentos
de los clientes asignados. No se crean citas ni se modifican estados.

## Criterios
- lib/quotes/follow-up.ts y reminders.ts usan la fecha de envío registrada
  y la validez del documento. Aviso desde el séptimo día sin decisión, con
  prioridad para vencimientos entre hoy y los tres días siguientes. Se propone
  recuperar presupuestos entre uno y treinta días tras el vencimiento.
  Se excluyen borradores, aceptados, rechazados, convertidos y documentos
  sin fecha de envío. Se toma la última nota vinculada para pausar avisos.
- components/quotes prepara textos editables. El usuario elige el canal y
  confirma el contacto en la ficha. lib/quotes/record-contact.ts comprueba
  la última nota y usa una transacción serializable. Ver D-031.
- El resumen de 13.4 mantiene su programación y sus preferencias. No se
  necesita otra tarea de Vercel.

## Validación y publicación
414 pruebas, lint, validación y generación de Prisma y compilación correctos.
PGlite comprobó las relaciones y la compatibilidad con notas sin presupuesto.
En Chrome se probaron componentes aislados con datos ficticios y registro
simulado a 320, 390, 768, 1024 y 1280 px en oficina y obra. Sin envío real.

Durante la validación apareció el commit 85153d4 que agrupó esta fase con
cambios de rendimiento ajenos al seguimiento. Revisar el conjunto antes de
publicar. Confirmar destino y migraciones pendientes en Neon. Desde 13.4
se espera 20261220003000_quote_followups. Si se parte de 12.7, revisar además
20261220001000_opportunities y 20261220002000_commercial_agenda. Migrar
antes de desplegar. La reversión del código puede conservar la columna.

Pendiente verificar con cuenta de ensayo que el registro persiste tras
recargar, aparece en la ficha 360° y que la PWA recibe el resumen.
Siguiente propuesta, motivos de rechazo y recuperación de oportunidades.
