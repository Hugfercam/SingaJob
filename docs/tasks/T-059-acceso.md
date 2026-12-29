# T-059 — Fase 15.2 · Acceso y suspensión de cuentas

29 de diciembre de 2026 · Prioridad alta · Terminada en local

## Objetivo y alcance autorizado

Compartir los límites de acceso, recuperación y beta. Evitar sesiones emitidas
con una versión anterior de la cuenta y permitir la suspensión sin borrar
historial. El usuario aprobó la migración local, la gestión por administración
y la corrección de la firma TypeScript de saveCost, sin alterar sus cálculos.

## Implementación

- Prisma y SQL añaden auth_attempts y users.accessVersion. D-034 documenta
  el contador por operación y correo y la coordinación por fila de usuario.
- lib/auth y lib/invitations controlan la apertura de sesión, la emisión de
  enlaces y la recuperación. Se conservan las ventanas de 15 minutos, los
  30 días de sesión y los 7 días de inactividad. Al recuperar la contraseña
  se libera el límite de inicio de sesión.
- Equipo, components/team/access-control.tsx y lib/team/access.ts permiten
  revocar sesiones sin suspender, suspender o reactivar. Solo administración
  puede actuar sobre otras cuentas de su empresa y debe confirmar el cambio.
  Los fichajes abiertos y los partes asignados se señalan para su revisión.
  La baja no borra el contenido local de un dispositivo desconectado.
- Se mantuvieron los cambios previos de contacto y de la 15.1.

## Evidencias

- Prisma validate y generate correctos. Migraciones probadas sobre PGlite
  en memoria, con Prisma y cuentas ficticias. Sin correos reales.
- 441 pruebas correctas en 64 archivos. tests/rate-limit.test.ts conserva los
  casos anteriores sobre SQL e incluye 12 solicitudes concurrentes. En
  tests/account-access.test.ts se ejercitan rechazo de la propia cuenta,
  otra empresa, permisos, sesión vencida, inactividad, reactivación, push,
  conservación de fichajes y consumo único del enlace ante dos solicitudes.
- El primer typecheck señaló el tipo de retorno de saveCost. Tras declarar
  el tipo aprobado, npm run typecheck, npm run build y npm run lint correctos.
- Chrome sobre la compilación local con PGlite. Encargado sin controles y
  administración con suspensión, reactivación y revocación verificadas.
  Sin desbordamiento a 320, 390, 768 y 1280 px.

## Publicación y límites

Verificar el destino y las migraciones previas con npx prisma migrate status.
Aplicar 20261229001000_shared_access antes del nuevo código. La versión anterior
puede ejecutarse conservando la tabla y la columna, pero usa límites en memoria.
Retirar el código no recupera sesiones revocadas. Si se suspende una cuenta,
revisar antes sus fichajes y el trabajo pendiente de sincronización.

La prueba en memoria serializa consultas y no reproduce la concurrencia de
varias instancias de Vercel. Pendiente comprobar dos instancias con una base
de ensayo compartida, recuperación por correo y avisos en móvil. No se
accedió a Neon ni a producción. Siguiente entrega propuesta, aislamiento
entre empresas y por perfil en la fase 15.3.
