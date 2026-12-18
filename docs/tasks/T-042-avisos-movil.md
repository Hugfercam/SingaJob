# T-042 — Activación de avisos en Android

Prioridad alta. Incidencia en análisis. Responsable de la revisión local, Codex.

## Objetivo y alcance
Recuperar la carga de las dos tarjetas de Más y distinguir los fallos de
conexión, sesión, servidor y disponibilidad del servicio en el móvil.
La captura no permite determinar el estado HTTP ni demuestra un permiso denegado.

## Cambios locales
notice-preferences.tsx y push-settings.tsx usan lib/notice-request.ts.
Se amplían los tiempos de consulta y se reintenta una vez al fallar la red
o recibir 502, 503 o 504 en lecturas. El alta, la baja y el guardado no se
repiten automáticamente. Sin cambios de sesión, esquema ni infraestructura.

## Comprobaciones y siguiente paso
338 pruebas correctas con npm test, incluidas tres en tests/notice-request.test.ts.
npm run build y npm run lint correctos. Pendiente comparar la PWA con Chrome,
identificar códigos de /api/avisos/preferencias y /api/avisos/push y comprobar
el estado de las migraciones y de la configuración push si procede.
Cerrar cuando sea posible guardar preferencias y activar avisos en el dispositivo.
