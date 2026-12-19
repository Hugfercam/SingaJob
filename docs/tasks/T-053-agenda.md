# T-053 — Agenda comercial · Fase 13.4

## Objetivo y alcance
Implementación local. Clientes → Panel comercial → Agenda comercial para
administración y encargados. Semana de lunes a domingo, vista diaria, atrasados,
filtro por responsable y llamadas. Un próximo seguimiento por cliente, por
fecha de Madrid y sin hora de cita. Al reprogramar se indica la fecha previa.
La agenda valida updatedAt para evitar pisar una ficha modificada.

## Implementación
- Página de agenda, components/clients/agenda-form.tsx y lib/clients/agenda.ts
  y schedule.ts. La ficha y el formulario de cliente comparten el tipo.
- lib/clients/actions.ts conserva citas futuras y las de otra clase al registrar
  contacto. Se puede quitar una cita vaciando la fecha en Editar cliente.
- Preferencias, service worker y lib/clients/agenda-push.ts aplican D-030.
  La tarea de agenda y la de conservación usan la misma comprobación privada.
- La migración 20261220002000_commercial_agenda añade dos columnas opcionales
  y un índice. Se puede revertir el código conservando la migración.

## Validación
408 pruebas en 58 archivos, lint y compilación correctos. Prisma validado y
generado. PGlite conservó una fecha anterior a la migración y rechazó un tipo
no válido. Chrome con datos simulados a 320, 390, 768, 1024 y 1280 px en
oficina y obra. Reprogramación simulada, sin envíos reales ni acceso a Neon.

## Publicación y prueba pendiente
1. Verificar la rama de Neon y las pendientes con prisma migrate status.
   Si se parte de 12.7 incluir también 20261220001000_opportunities. Aplicar
   solo las migraciones previstas antes de publicar la aplicación.
2. Verificar CRON_SECRET compartido con conservación (mínimo 32 caracteres,
   sin espacios) y WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY y WEB_PUSH_SUBJECT.
   Confirmar en Vercel la tarea /api/cron/agenda, diaria a las 08:00 UTC.
3. En una cuenta de ensayo de oficina activar los avisos del dispositivo y
   el resumen en Más. Programar y recargar una cita asignada a esa cuenta.
   Verificar con una PWA actualizada que llega un solo aviso, que abre
   Mis seguimientos y que el horario de silencio se respeta.
