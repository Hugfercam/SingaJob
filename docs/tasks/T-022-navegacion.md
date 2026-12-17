# T-022 — Navegación general

Fase 6 implementada en local el 17/12/2026. Prioridad alta.

## Alcance aprobado

En móviles de oficina se mantienen Hoy, Partes, Jornada, Clientes y Más. Presupuestos pasa a Más. En escritorio se muestran también Equipo y Plantillas. El técnico conserva Mis partes, Jornada y Más. El nombre de empresa enlaza a Hoy.

## Implementación

La estructura compartida en components/shell amplía el contenido de escritorio y reúne el estado de conexión y la cabecera. La selección de modo obra usa un botón de estado. Se adapta el espacio de los indicadores y se retiran los contenedores principales duplicados en plantillas y alta de parte. Más muestra Datos de la empresa solo al administrador, como exige la ruta existente. Sin cambios en permisos, sesiones ni cola de sincronización.

## Validación

- 208 pruebas correctas, incluidas 10 nuevas de navegación y roles. ESLint, TypeScript y compilación correctos.
- Chrome con componentes locales, CSS compilado y datos, rutas y red simulados a 320, 390, 1024 y 1280 px. Dos densidades, aviso sin conexión, retirada tras reconexión, accesos técnicos y espacio bajo el último enlace.
- Pendiente revisar con sesión real, móvil físico y sincronización efectiva. No se ha desplegado.

## Continuidad

Fase 7: aprovechar el ancho disponible para redistribuir indicadores, avisos y actividad en Hoy.
