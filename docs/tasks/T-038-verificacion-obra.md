# T-038 — Fase 11.6 · Comprobación puntual de proximidad

Prioridad alta. Codex, 18 de diciembre de 2026. Preparada en local y desactivada.

## Alcance e implementación

- En la ficha de obra, administración indica la referencia fija y confirma un
  radio de 1 a 10 000 metros. La validación es manual, sin geocodificación
  externa. La API comprueba empresa, rol y versión anterior.
- La política debe estar habilitada, completa y contemplar el momento concreto.
  La aplicación no ofrece un mecanismo para activarla. El borrador no basta.
- SitePrompt solicita la referencia vigente al pulsar «Comprobar una vez».
  El servidor exige sesión de técnico, empresa, asignación y estado compatible.
  Sin referencia ni cobertura se puede trabajar sin GPS.
- El cálculo usa distancia esférica y el margen de precisión comunicado por el
  dispositivo. Si el intervalo toca el perímetro, la lectura es inválida o tiene
  más de 30 segundos, el resultado es no concluyente. Si se demora la confirmación
  más de 30 segundos se ofrece continuar sin verificación. Límites técnicos de
  esta versión sujetos a validación en obra. Ver [posición puntual](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition)
  y [precisión de la lectura](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/accuracy).
- El cuerpo de estado y la cola solo admiten el estado y, si procede, el resultado,
  la hora de confirmación local, la revisión de política y la fecha de validación
  de la referencia. El reintento no vuelve a pedir GPS. La hora declarada por el
  móvil se limita a la de confirmación del servidor. Una referencia distinta
  produce «Sin verificar». Una política revocada, distinta o un resultado ya
  caducado impiden guardar la comprobación. El parte sigue su curso.
- En la ficha, el técnico asignado consulta sus propios resultados vigentes y puede
  solicitar revisión por motivo predefinido. Oficina puede mantener o descartar la
  lectura. Se auditan consultas y decisiones. La revisión no modifica el parte.
  Tras reasignación, el acceso del técnico anterior se canaliza a través de la
  administración de la empresa. Sin avisos nuevos ni mapas en esta fase.

## Validación local

- 314 pruebas en 43 archivos, lint, tipos y compilación correctos. Prisma validado
  y generado. Migraciones en PGlite en memoria con duplicados, incidencia y descarte.
- Chrome con API y posición simuladas a 390 y 320 px. Flujo de inicio, permiso
  denegado, obra sin referencia, opción sin GPS, desconexión y reconexión,
  caducidad en cierre, política desactivada, revisión de técnico y encargado,
  y configuración de la obra. Los cuerpos de estado no contenían posición.
- Pendientes dispositivos físicos, revisión de privacidad y borrado efectivo
  indicados en T-037. El resultado depende del móvil y se puede manipular.
  No es prueba de presencia, ni fundamento para decisiones automáticas.
  Sin activar empresas, obtener posiciones reales, aplicar migraciones persistentes,
  borrar datos ni desplegar. Jornada queda separada.

## Siguiente paso y reversión

Preparar el mapa y la integración en avisos de 11.7 sin exponer posición en
la pantalla bloqueada. Antes del despliegue autorizado, validar copias y
migraciones en pruebas, en este orden si siguen pendientes.

1. 20261217235700_notice_preferences
2. 20261218001000_site_privacy
3. 20261218001800_site_review

La última añade motivos, resolución y vínculo de la traza con el resultado.
No activa ninguna política. Para revertir el código, conservar las columnas y
los filtros de privacidad de 11.5. No eliminar datos ni migraciones aplicadas.
