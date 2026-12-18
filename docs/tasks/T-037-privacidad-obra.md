# T-037 — Fase 11.5 · Privacidad en obra

Prioridad alta. Codex, 18 de diciembre de 2026. Preparada en local. Verificación desactivada.

## Objetivo y alcance aprobado

Preparar la política por empresa y retirar la captura de posición del móvil al
cambiar el estado del parte. Se mantiene la dirección comercial de la obra.
Sin activar comprobaciones, alterar Jornada, transformar históricos ni operar
sobre producción. Las fases 11.6 y 11.7 quedan fuera de la activación.

## Cambios realizados

- En Más → Datos de la empresa → Geolocalización en partes, administración puede
  preparar el borrador. La ruta y la API comprueban rol. La API deriva empresa
  y usuario de la sesión, exige coincidencia de cuenta y comprueba la revisión.
  No admite recibir un indicador de activación. La página queda fuera de la
  caché de navegación y el contenido del borrador se obtiene por API sin caché.
- Más → Privacidad explica al equipo la situación actual, la diferencia con el
  fichaje y el canal de consulta. No se publica el borrador ni se registra
  aceptación. La guía no acredita que se haya informado a la plantilla.
- Botonera de partes, API de estado, servicio, cola, ficha y generador común de
  PDF y correo omiten la posición. Se renueva la caché del service worker.
  Una versión antigua abierta puede pedirla y enviarla hasta actualizar.
  Los reintentos desde la versión nueva solo transmiten el estado. Las entradas
  antiguas ya almacenadas en IndexedDB no se reescriben en bloque.
- Prisma y SQL en 20261218001000_site_privacy. SitePolicy guarda el borrador.
  SitePrivacyAccess registra empresa, administrador, operación, versión y
  fechas. Se propone una caducidad técnica inicial de 30 días para revisar
  cambios recientes. No es un plazo legal ni el plazo de los resultados.
  No hay una tarea de borrado activa. SiteReference y SiteCheck quedan vacías.
  El resultado futuro se vinculará al parte y al trabajador y admitirá revisión.
  No se implementan todavía consultas, incidencias, comprobaciones o mapas.

## Revisión antes del uso real

1. Acordar con asesoría la finalidad concreta y su base jurídica, justificar
   la necesidad por tarea y evaluar alternativas. Identificar riesgos y realizar
   la evaluación de impacto antes del tratamiento si se prevé alto riesgo.
   Documentar quién puede acceder, la duración justificada y las medidas de seguridad.
2. Confirmar o ajustar la duración de trazas antes de usar el panel. Autorizar,
   implementar y probar el borrado por caducidad de trazas y futuros resultados.
   La fecha de expiración por sí sola no borra filas. Inventariar por separado
   columnas antiguas, copias, colas, PDF y correos anteriores. No modificar esos
   datos sin decisión y autorización específicas.
3. Preparar y acreditar la comunicación previa a plantilla y, cuando proceda,
   representantes. Identificar responsable, contacto, finalidad, base, momentos,
   datos, destinatarios, plazo, alternativas, vías para ejercer derechos y reclamar
   ante la autoridad de control. Ofrecer equipo o proceso sin móvil personal.
   El permiso del navegador no resuelve la licitud de la medida.
4. Antes de activar 11.6, implementar consulta propia y solicitud de corrección,
   acceso por empresa y función, trazabilidad y revisión humana. Una lectura
   puntual no demuestra la presencia de una persona. Sin sanciones automáticas.
   Probar falta de GPS o red, referencia ausente, errores de precisión y borrado.
5. Con autorización, probar en un entorno aislado las migraciones 11.4 y 11.5
   en ese orden. Comprobar la actualización de la PWA en móviles físicos.
   Para revertir, conservar las tablas y la exclusión de coordenadas. Volver a
   una versión anterior completa reintroduciría la captura. No revertir datos.

## Referencias oficiales consultadas

- [LOPDGDD, artículo 90](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673).
- [RGPD, artículos 5, 6, 13, 25 y 35](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:32016R0679).
- [Guía de la AEPD sobre relaciones laborales, apartado de geolocalización](https://www.aepd.es/guias/la-proteccion-de-datos-en-las-relaciones-laborales.pdf#page=53).

## Validación local

- 303 pruebas en 42 archivos, lint, tipos y compilación correctos. Incluye aislamiento,
  acceso denegado, fallo de auditoría, concurrencia, campos inesperados, entradas
  de clientes anteriores, reintento sin posición y albarán con datos históricos ficticios.
- Prisma validado y generado. Cadena SQL en PGlite en memoria con política
  desactivada por defecto, inserción de traza y revisión de columnas de resultados.
- Chrome con API simulada a 320, 390 y 1050 px. Guardado, recarga, conflicto de
  revisión, error de red y ausencia de desbordamiento horizontal.
- Pendiente revisión de cada empresa, prueba con sesiones y dispositivos físicos,
  control de caducidad efectivo y despliegue. Sin correos, datos ni envíos reales.
