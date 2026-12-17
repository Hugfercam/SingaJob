# T-033 — Sincronización fiable · Fase 11.1

2026-12-17 · Prioridad crítica · Implementada en local

## Objetivo y alcance

Conservar las operaciones pendientes ante sesión caducada y conflictos, respetar el orden de cada parte y distinguir confirmación, espera y revisión. Incluye la cola de jornada, materiales, campos, adjuntos y estado. Sin migraciones, cambios de permisos ni despliegue.

## Cambios y criterios

- `lib/offline` conserva la versión de IndexedDB. Solo se retira de la cola una operación confirmada por HTTP y JSON con `ok: true`. Los errores de validación inmediatos se corrigen en el formulario. Los fallos de red y temporales se reintentan con los mismos datos.
- La cuenta se identifica desde el layout privado y se contrasta con la sesión en las rutas de escritura. Los registros antiguos sin propietario no se reenvían automáticamente. Solo confirmar el reintento de un registro antiguo si se reconoce como propio.
- El indicador de cabecera muestra «Ver detalles». Ante 401, entrar con la misma cuenta y reintentar el cambio. Ante conflicto, revisar el parte y reintentar cuando proceda. «Apartar grupo» requiere confirmación y conserva copias locales de todas las operaciones pendientes de ese parte o jornada, incluido el cierre. No reenvía esas copias. Las descargas de imágenes o JSON pueden contener información privada.
- El inicio local permite continuar hasta el cierre sin cobertura. Se recuperan los campos pendientes al reabrir un parte disponible. La firma pendiente no se solicita de nuevo. El estado registrado en servidor sigue siendo la referencia hasta confirmar.
- Los cambios se coordinan entre pestañas mediante Web Locks donde esté disponible. La alternativa serializa por pestaña. No se garantiza entrega exactamente una vez si se pierde la respuesta del servidor. Una operación dudosa puede necesitar revisión.

## Verificación

- 267 pruebas en 38 archivos, incluidas 18 nuevas en `tests/offline-sync.test.ts`. Lint, TypeScript y compilación correctos.
- Chrome a 390 px con componentes reales, IndexedDB temporal, respuesta de API simulada y sin service worker. Se encolaron inicio, checklist, foto, firma y cierre. Se conservaron ante 401, 409 y 503, se comprobó el cambio de cuenta, la recuperación al volver a abrir y el reintento simultáneo desde dos pestañas. Se confirmaron cinco solicitudes en orden sin duplicados. Verificada la descarga de una copia local apartada.
- Pendiente en entorno de prueba con móvil físico y PWA instalada. Probar reapertura sin red, reautenticación real, permisos de almacenamiento, adjuntos, fichaje y reconexión con servidor. No se han cambiado la caché de páginas, el registro de horas del servidor ni el envío de notificaciones.

## Reversión y continuidad

Antes de volver a una versión anterior, resolver los pendientes y proteger las copias locales. La versión anterior desconoce el propietario, los rechazos y el estado de archivo, y podría reenviarlos o descartarlos. No limpiar IndexedDB. Tras la validación en dispositivo, continuar con la fase 11.2.
