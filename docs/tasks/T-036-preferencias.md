# T-036 — Fase 11.4 · Preferencias y asignaciones

Prioridad alta. Implementación local de Codex iniciada el 17 y validada el 18 de diciembre de 2026. Pendiente de activación.

## Objetivo y alcance

En Más, cada encargado y administrador puede elegir avisos de inicio y cierre.
Cada técnico recibe sus nuevas asignaciones. La campana y el móvil se eligen
por separado. Ambos canales se ofrecen por defecto y el móvil requiere alta
explícita por dispositivo. No se generan avisos retroactivos.

## Implementación y permisos

- Prisma y migración 20261217235700_notice_preferences. Preferencias JSON
  validadas por la API de preferencias y por lib/work-orders/notice-preferences.ts.
- UI en Más, cabecera y campana. Zona inicial del dispositivo, con alternativas
  para Península y Baleares y Canarias. Franja diaria opcional, sin reenvíos.
- Acciones de partes y equipo, avisos internos, push y public/sw.js. Ver D-020.
  La pantalla bloqueada no incluye datos del parte. Si un proveedor ya aceptó
  un envío puede llegar tras la reasignación. La apertura vuelve a verificar acceso.
- Autorizado el desarrollo local. Sin modificar bases persistentes, enviar avisos
  reales ni desplegar. La versión anterior desconoce los avisos con estado nulo.
  Si se revierte tras activar, mantener filtros de visibilidad y excluir asignaciones
  en las consultas de oficina. Conservar los datos hasta aprobar su tratamiento.

## Validación

- [x] 294 pruebas en 41 archivos, lint y compilación correctos. Prisma validado
  y generado. Migraciones en PGlite en memoria con duplicados y reasignación.
- [x] Chrome simulado a 320, 360 y 390 px con tres roles, guardado, recarga,
  validación de horas y control de desbordamiento. Pruebas de franjas diurnas,
  nocturnas y zonas, aislamiento, asignación inicial y cambios concurrentes.
- [ ] Con autorización, comprobar migraciones previas y copia de seguridad,
  aplicar la migración antes de servir el nuevo código en pruebas y comprobar
  VAPID. Validar en Android y iPhone con sesión real, dos técnicos y oficina.
  Probar canales por separado, silencio, alta del dispositivo y apertura del
  aviso antiguo tras reasignar. Desplegar solo tras esa comprobación.
