# T-035 — Fase 11.3 · Avisos push de partes

- Estado de la implementación local a 2026-12-17 — terminada, pendiente de validación real.
- Prioridad alta. Responsable de implementación — Codex.

## Objetivo y alcance

Administración y encargados pueden activar en Más los inicios y cierres de
partes de su equipo, incluso con la PWA cerrada. La campana sigue disponible
sin permiso. Las preferencias por horario, evento y canal quedan para 11.4.

## Implementación y riesgos

- Prisma y SQL añaden push_subscriptions. La API /api/avisos/push verifica sesión,
  usuario y rol. Los destinos y las claves de suscripción son confidenciales.
- lib/work-orders/notices.ts y push.ts usan las filas nuevas, Next after y web-push.
  Se descartan destinos 404/410. Otros fallos no eliminan la suscripción.
- components/pwa/push-settings.tsx, Más, public/sw.js y notice-bell.tsx cubren
  permisos y apertura. Solo se muestra la transición fuera de la aplicación.
- El proveedor puede retener el mensaje hasta 15 minutos. No se garantiza
  orden de entrega push. Consultar el historial para ver el orden confirmado.
  Una sesión caducada deja de recibir envíos y su registro se elimina al
  borrar la sesión. Al iniciar otra sesión hay que volver a activar los avisos.
- Autorizado únicamente el desarrollo local. Se puede desactivar el envío
  retirando la configuración de servidor. Si se revierte el código tras
  migrar, conservar la tabla hasta aprobar una retirada de datos.

## Validación local

- [x] Prisma validate, generate y migraciones en PGlite en memoria. Al eliminar
  una sesión se eliminó su suscripción y se conservaron los avisos.
- [x] 285 pruebas en 40 archivos, lint, typecheck y compilación correctos.
  Pruebas de roles, cuenta, duplicados, trabajador de servicio y fallos.
- [x] Chrome a 390 y 320 px con permisos y API simulados. Alta, baja, rechazo,
  instrucción para iOS y navegación al parte. Cifrado aes128gcm y autorización
  VAPID generados en memoria con claves efímeras sin enviar peticiones.
- [ ] Entrega real en Android y iPhone. Sin migraciones en bases persistentes,
  secretos instalados, envíos reales ni despliegue en esta fase.

## Activación en pruebas con autorización

1. Revisar las migraciones pendientes y la copia de seguridad. Aplicar primero
   20261217234000_work_order_notices y después 20261217235500_push_subscriptions
   si siguen pendientes.
2. Generar una pareja VAPID estable por entorno con `npx web-push generate-vapid-keys`
   en una consola privada. Guardar WEB_PUSH_PUBLIC_KEY y WEB_PUSH_PRIVATE_KEY
   en el entorno del servidor. Definir WEB_PUSH_SUBJECT con un contacto real
   en formato mailto o URL HTTPS. No publicar la clave privada ni rotarla
   en cada despliegue. Si se rota, desactivar y volver a activar los dispositivos.
3. Publicar la compilación de producción en HTTPS. En desarrollo el registro
   de /sw.js está desactivado. En iPhone o iPad usar la aplicación desde
   la pantalla de inicio ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)).
4. Probar con dos encargados y un técnico. Activar en Más en un dispositivo
   y denegar en otro. Iniciar y cerrar con la app de oficina abierta y cerrada,
   repetir sin conexión y sincronizar. Comprobar la campana de ambos,
   la apertura del parte correcto, la lectura independiente y la falta de firma.
5. Desactivar, cerrar sesión y cambiar de empresa. Confirmar que no llegan
   nuevos envíos y que un aviso antiguo no da acceso al parte de otra cuenta.
