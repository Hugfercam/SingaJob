# T-039 — Fase 11.7 · Mapa de obras activas y avisos

Prioridad alta. Codex, 18 de diciembre de 2026. Preparada en local.

## Alcance y decisión

Desde Hoy, administración y encargados consultan las obras activas de su empresa.
La apertura obtiene una instantánea privada del servidor. Actualizar vuelve a
consultar. Al ocultar la pestaña se cierra el mapa. Las obras sin referencia
quedan en la lista. El mapa no representa personas ni solicita GPS.

- app/(app)/panel, components/dashboard/site-map.tsx y lib/dashboard/map-geometry.ts
  incluyen búsqueda, selección, escala, orientación, zoom y desplazamiento.
- app/api/obras/mapa y lib/dashboard/site-map.ts filtran por empresa, rol,
  proyecto activo, cuenta y vigencia. Se cuentan partes en curso. El mapa de
  referencias fijas funciona sin activar las comprobaciones.
- lib/work-orders/site-summary.ts y notices.ts, app/api/avisos, la campana y
  CheckSummary muestran el resultado vigente en el aviso original por parte y
  momento. La pantalla bloqueada no cambia. Con política desactivada no se
  consultan comprobaciones. Se registran las lecturas con la auditoría existente.
  Si falla el registro, la bandeja conserva los avisos sin esos resultados y la
  consulta del mapa se rechaza.
- En la vista local, la cuadrícula se dibuja en el dispositivo. Para abrir el
  mapa se necesita conexión a SignaJob. Las calles requieren una acción expresa
  tras informar sobre la IP y la zona consultada. Las teselas visibles se
  solicitan desde el navegador con atribución y caché HTTP normal. No se envían
  nombres de obras, resultados o identificadores en las URL. Sin precarga.
  Revisar la [política del servicio de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)
  y la disponibilidad para el volumen previsto antes de ampliar el uso.

## Validación local

- 321 pruebas en 44 archivos, lint, tipos y compilación correctos. Cobertura
  de aislamiento, resultados descartados, caducidad, acceso auditado, vista
  sin política activa, avisos por momento y proyección.
- Chrome con datos simulados a 320, 390 y 1280 px. Selección, centrado, zoom,
  búsqueda, obra sin referencia y acceso rechazado. Sin solicitudes de calles
  antes de pulsar. Se probaron teselas simuladas, error de carga y vuelta al
  mapa local. Se comprobó que la campana oculta resultados al caducar.
- Sin GPS real, llamadas de mapas a ubicaciones reales, migraciones persistentes,
  cambios de infraestructura ni despliegue. Pendiente prueba del proveedor
  real y de sesiones en Android y iPhone.

## Despliegue conjunto y reversión

11.7 no modifica el esquema ni requiere dependencias adicionales. Con autorización,
probar previamente las migraciones de 11.4 a 11.6 en el orden de T-038 y desplegar
manteniendo la verificación desactivada. Validar roles, bajas, visibilidad,
reconexión, revisión y actualización de la PWA. Antes del uso real del panel de
privacidad resolver la conservación y el borrado efectivo de trazas de T-037.
La activación de comprobaciones requiere las garantías de T-037, incluida la
revisión de la empresa y las pruebas físicas de la hoja de ruta. Se puede
revertir la integración del mapa y de los avisos por archivos sin cambiar datos.
