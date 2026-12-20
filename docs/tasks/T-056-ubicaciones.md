# T-056 — Fase 14.4 · Ubicación de obras y partes sueltos

- **Estado:** Preparada en local el 20 de diciembre de 2026.
- **Prioridad:** Alta.

## Objetivo y alcance

Situar el acceso de trabajo sin conocer latitud ni longitud. La propuesta
del técnico asignado es voluntaria y requiere revisión de administración
o encargados. Se mantiene la comprobación de presencia como flujo separado.
No se cambia Jornada, no se activa la política de verificación y no se
vinculan partes a obras automáticamente.

## Implementación y criterios

- Fichas de obra y parte abierto, Más y Hoy. El panel separa el recuento de
  partes en curso del mapa de obras activas y partes sueltos abiertos.
- Editor en components/clients, geometría y mapa en lib/dashboard. Lectura
  puntual o selección sobre calles opcionales, radio inicial editable de 100 m.
- API de referencias en obras y partes. lib/work-orders/site-location.ts
  verifica cuenta, empresa, asignación, estado y versión. D-033 recoge la
  decisión. Una propuesta pendiente no suplanta al punto aceptado.
- Sin coordenadas de propuestas en el mapa de Hoy. Al validar o descartar se
  retira el borrador. Si se cierra un parte suelto antes de la revisión,
  oficina puede descartar su propuesta desde la ficha. No hay caducidad automática
  de propuestas. Conviene resolverlas al cerrar el trabajo.

## Configuración y publicación

1. Comprobar el destino de Prisma y las migraciones anteriores, en particular
   20261221001000_project_costs si se despliega junto al bloque de costes.
   La migración adicional 20261221002000_site_locations crea dos tablas.
   Aplicar las pendientes previstas antes de publicar. Se puede retirar
   el código conservando las tablas.
2. Opcionalmente definir NEXT_PUBLIC_SITE_SEARCH_URL antes de compilar con
   la URL HTTPS completa de búsqueda de un proveedor autorizado compatible
   con Nominatim y CORS. Es pública, sin credenciales ni parámetros. El
   navegador envía q, format=jsonv2 y limit=4 al pulsar el botón de búsqueda.
   La respuesta debe incluir lat, lon y display_name. No usar secretos ni
   datos de clientes durante las pruebas. Revisar privacidad y condiciones
   del proveedor elegido antes de habilitarlo.
3. Sin proveedor quedan disponibles GPS puntual, calles de OpenStreetMap
   por petición expresa y ajuste manual. Se necesita conexión para revisar
   o guardar. El GPS del navegador requiere un contexto seguro.

## Validación

- Prisma validate y generate correctos. 432 pruebas en 63 archivos, incluidas
  migraciones en PGlite, duplicados, versiones, permisos y GPS simulado.
  Compilación y lint correctos.
- Chrome con componentes aislados, sin desbordamiento entre 320 y 1280 px en
  cinco anchos y dos densidades. GPS denegado y aceptado, ajuste por teclado,
  envío y validación simulados.
- Pendiente sesión en móvil físico, consulta real de calles, proveedor de
  direcciones y prueba integrada tras migrar. Sin cambios en Neon ni despliegue.
