# T-040 — Fase 11.0 · Acceso directo de SignaJob

Prioridad alta. Codex, 18 de diciembre de 2026. Implementación local terminada.

## Objetivo y alcance

En Más → Aplicación todos los perfiles disponen de la instalación antes de
las preferencias de notificaciones. La tarjeta usa el icono de SignaJob. Las
instrucciones se adaptan a Android, iPhone, iPad y ordenador. Al abrir la app
instalada aparece su estado. Sin dependencias, migraciones ni cambios de acceso.

## Implementación

- instrumentation-client.ts inicia la escucha antes de la hidratación. El
  módulo lib/pwa-install.ts conserva la oferta en memoria al navegar, consume
  cada evento una vez y distingue aceptación de instalación confirmada.
- components/pwa/install-button.tsx muestra la guía si el navegador no ofrece
  instalación, se cancela o se produce un error. push-settings.tsx comparte
  la detección de dispositivo y modo de presentación.
- app/manifest.ts mantiene la identidad anterior con id / y abre /panel.
  La aplicación instalada conserva el nombre SignaJob. Se mantienen los
  PNG existentes y el icono de Apple definido en app/layout.tsx.
- Referencias consultadas sobre [inicio del cliente en Next.js](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client),
  [instalación en Safari](https://support.apple.com/es-es/guide/iphone/iphea86e5236/ios),
  [instalación en Chrome](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=es),
  [uso único de la oferta](https://developer.mozilla.org/en-US/docs/Web/API/BeforeInstallPromptEvent/prompt)
  e [identidad del manifiesto](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id).

## Evidencia y pendientes

- 330 pruebas en 45 archivos. Compilación, tipos y lint correctos.
- Comprobadas dimensiones y opacidad de los cuatro PNG. El contenido de color
  del icono adaptable queda dentro del círculo seguro.
- Chrome con perfil temporal sobre Next.js de producción en localhost. Sin
  errores de manifiesto ni de instalabilidad. Evento simulado detectado en
  portada y acceso. Abrir /panel sin sesión redirige a /login. La prueba
  directa con el HTML parcial de portada no arrancó la escucha y se repitió
  sirviendo la página desde Next.js.
- Chrome con interfaz y eventos simulados a 320 y 390 px, incluido modo obra.
  Guías de iOS, Android y escritorio, evento anterior a Más, cancelación,
  error, reintento, confirmación y apertura en modo instalado.
- Pendiente validar instalación nueva y actualización en Android y iPhone
  físicos por HTTPS. Revisar recorte, nombre e inicio desde el icono con y
  sin sesión, después de navegar y al cancelar. No se instaló ni desplegó la
  aplicación. Reversión por archivos, conservando el identificador de la PWA.
