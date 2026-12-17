# T-034 — Centro de avisos de oficina · Fase 11.2

2026-12-17 · Prioridad alta · Implementación local. Migración pendiente de aplicar.

## Objetivo y alcance autorizado

Avisos internos de inicio y cierre con historial y lectura por destinatario. Preparar Prisma y SQL sin modificar la base del usuario ni desplegar. Push y preferencias corresponden a 11.3 y 11.4.

## Funcionamiento

- `lib/work-orders/service.ts` confirma la transición condicionando la escritura al estado observado. `lib/work-orders/notices.ts` avisa a encargados y administradores activos de la empresa salvo el autor. El cierre incluye la falta de firma de cliente en el mismo aviso. No se generan avisos retroactivos.
- `lib/offline/sync.ts` y la ruta de estado comunican el momento de encolado al reproducir una operación. Es una referencia del dispositivo, no una hora laboral verificada.
- `app/api/avisos/route.ts` limita listado y lectura a la empresa y cuenta activas. Páginas de 20 y contador de toda la bandeja. La lectura masiva respeta el último identificador recibido.
- Cabecera en `components/shell/` con campana, acceso al parte, lectura y actualización del panel al recibir un aviso. Consulta cada 30 segundos si la pestaña está visible y en línea, al volver a ella y al recuperar conexión.

## Verificación

278 pruebas en 39 archivos, lint, compilación y validación Prisma correctos. Pruebas nuevas en `tests/notices.test.ts` y `tests/offline-sync.test.ts`. Esquema completo en PGlite temporal en memoria con dos encargados, inserción duplicada y lectura separada. Chrome con API simulada a 320, 390 y 1280 px, modo obra, tres roles, navegación entre páginas, lectura, cambio de sesión y actualización de Hoy.

## Activación y límites

Previa autorización, aplicar `prisma/migrations/20261217234000_work_order_notices/migration.sql` con Prisma en pruebas antes de desplegar. Probar dos sesiones de oficina, un técnico, reconexión desde móvil físico y entrega sin firma. La fase 11.1 mantiene pendiente la comprobación en dispositivo. El fallo de inserción deja un aviso en el registro del servidor sin revertir el parte y sin reintento de entrega. Revertir aplicación conservando la tabla si ya se ha aplicado. No borrar historiales.
