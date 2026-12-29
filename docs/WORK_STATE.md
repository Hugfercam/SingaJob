# Estado de trabajo — WORK_STATE

> Resumen operativo para reanudar una sesión. **No sustituye** la comprobación del repositorio y `git status`.
> Actualizar cuando se pause o termine una tarea relevante. Mantener breve (idealmente una pantalla).

## Última actualización
- Fecha: 2026-12-29
- Rama actual: `main`
- Fase: 15.3 en local. Sin comprobación directa de producción.
- Estado: base, autenticación, invitaciones, clientes/obras, partes, cierre con fotos/firma/PDF y modo sin conexión, todo verificado

## Objetivo actual
Construir SignaJob como **SaaS en forma de PWA instalable**: una sola aplicación Next.js full-stack (panel + campo), con PostgreSQL y Prisma.

## Tarea activa
- [T-060](tasks/T-060-aislamiento.md) — Permisos por empresa y asignación. 447 pruebas, tipos, compilación y lint correctos. Sin nueva migración. Probar reasignación con dos sesiones en ensayo. Sigue 15.4.
- [T-059](tasks/T-059-acceso.md) — Límites compartidos y gestión de acceso. 441 pruebas, tipos, compilación y lint correctos. Aplicar 20261229001000_shared_access antes de publicar y probar con dos instancias en un entorno de ensayo.
- [T-058](tasks/T-058-contacto-seguridad.md) — Contacto de beta e inventario defensivo. 432 pruebas, compilación y lint correctos.
- [T-057](tasks/T-057-readme.md) — README actualizado hasta la 14.4 con 16 capturas locales y un albarán de muestra. 432 pruebas correctas. Sin cambios en la aplicación.
- [T-056](tasks/T-056-ubicaciones.md) — Ubicaciones de obras y partes sueltos. 432 pruebas, lint y compilación correctos. Verificar migraciones anteriores y aplicar 20261221002000_site_locations antes de publicar. Buscador opcional sin configurar. Pendiente móvil físico.
- [T-055](tasks/T-055-rentabilidad.md) — Rentabilidad por obra para administración y encargados. 422 pruebas correctas. Comprobar migraciones del CRM y de costes en Neon antes de publicar juntas las tres entregas de la fase 14. Pendiente prueba con sesión real.
- [T-054](tasks/T-054-seguimiento-presupuestos.md) — Seguimiento por presupuesto. 414 pruebas, lint y compilación correctos. Revisar 85153d4 y aplicar las migraciones previstas en destino antes de publicar. Pendiente PWA real.
- [T-053](tasks/T-053-agenda.md) — Agenda y resumen opcional. 408 pruebas, lint y compilación correctos. Antes de publicar verificar migraciones de 13.2 y 13.4 en Neon y configuración de Vercel. Pendiente prueba en móvil real.
- [T-052](tasks/T-052-ficha-360.md) — Ficha 360°. 397 pruebas, lint y compilación correctos. Publicación conjunta recomendada para 13.1–13.3 tras verificar las migraciones de Neon.
- [T-051](tasks/T-051-embudo.md) — Embudo de ventas. Pendiente aplicar `20261220001000_opportunities` en la base de destino antes del despliegue.
- [T-050](tasks/T-050-panel-comercial.md) — Panel comercial. 384 pruebas, lint y build correctos. Sin migración propia. Pendiente de publicación conjunta con las siguientes entregas del CRM.
- [T-049](tasks/T-049-apariencia.md) — Apariencia del equipo. Despliegue confirmado por el usuario.
- [T-048](tasks/T-048-vista-previa.md) — estudio de documentos y correo. 367 pruebas, compilación y lint correctos. Sin nueva migración. Pendiente comprobar la descarga con sesión real.
- [T-047](tasks/T-047-correo-marca.md) — 12.5 en local. 361 pruebas, lint y compilación correctos. Envío simulado. Verificar migraciones de 12.2 y 12.4 antes de publicar y probar la recepción real.
- [T-046](tasks/T-046-condiciones.md) — 12.4 preparada en local. 355 pruebas, lint y compilación correctos. Verificar en Neon las migraciones 12.2 y 12.4 antes de publicar y probar con cuenta de ensayo.
- [T-045](tasks/T-045-pdf-marca.md) — PDF con marca en local. 348 pruebas, lint y compilación correctos. Verificar la migración de 12.2 en Neon antes de desplegar. Pendiente prueba integrada.
- [T-044](tasks/T-044-marca.md) — marca por empresa en local. 346 pruebas y compilación correctas. Migración 20261219001000_company_brand probada en memoria y pendiente en Neon. PDF reales para la 12.3.
- [T-043](tasks/T-043-identidad-corporativa.md) — fase 12.1 implementada en local. 340 pruebas, lint y compilación correctos. Pendiente validación con cuenta de prueba. Siguiente propuesta, logotipo y colores por empresa.
- [T-042](tasks/T-042-avisos-movil.md) — fallo al cargar las dos tarjetas de Más. Diagnóstico y reintentos preparados en local. Pendiente identificar la respuesta del despliegue y comprobar el alta en Android.
- [T-041](tasks/T-041-conservacion.md) — conservación en simulación por defecto. 335 pruebas, tipos, lint y compilación correctos. Sin nueva migración. Pendiente configurar el secreto y verificar el informe antes de valorar el borrado por empresa.
- [T-040](tasks/T-040-instalacion.md) — acceso directo en Más. 330 pruebas, tipos, lint y compilación correctos. Chrome local sin errores de instalabilidad. Pendiente instalación física en Android y iPhone.
- [T-039](tasks/T-039-mapa-obras.md) — mapa y avisos. 321 pruebas, tipos, lint y compilación correctos. Sin nueva migración. Pendiente entorno de pruebas, móviles y garantías de T-037.
- [T-038](tasks/T-038-verificacion-obra.md) — comprobación puntual y revisión. 314 pruebas, lint, tipos, compilación y Prisma correctos. Simulación en Chrome y SQL en memoria. Pendiente validación previa a la activación.
- [T-037](tasks/T-037-privacidad-obra.md) — política en borrador, sin activación. 303 pruebas, tipos, compilación y Prisma correctos. Revisar conservación y borrado de trazas antes del uso real y garantías laborales antes de activar la verificación.
- [T-036](tasks/T-036-preferencias.md) — preferencias y asignaciones. 294 pruebas, lint, compilación y Prisma correctos. Pendiente validar sesión y entrega en móviles físicos tras migración autorizada.
- [T-035](tasks/T-035-push.md) — avisos push. 285 pruebas, tipos, lint, build y Prisma correctos. Pendiente entrega real en Android y iPhone en pruebas.
- [T-034](tasks/T-034-avisos.md) — avisos internos. 278 pruebas, lint, build y Prisma correctos. SQL probado en memoria. Pendiente aplicar en pruebas con autorización y validar con sesiones reales.
- [T-033](tasks/T-033-sincronizacion.md) — sincronización. 267 pruebas, lint y build correctos. Validada la cola con Chrome y API simulada. Pendiente PWA instalada con sesión y servidor de prueba.
- [T-032](tasks/T-032-documentos.md) — PDF y entrega al cliente. 249 pruebas, lint y compilación correctos. Pendiente verificar correo real de prueba y compartir desde móvil físico.
- [T-031](tasks/T-031-campo.md) — experiencia móvil del técnico. 242 pruebas, lint y compilación correctos. Pendiente móvil físico con sesión de prueba, GPS, cámara, firma, sincronización real y albarán.
- [T-023](tasks/T-023-panel.md) — indicadores, avisos, actividad comparada, últimos partes y equipo. 211 pruebas, lint y build correctos. Pendiente comprobar con sesión real.
- [T-022](tasks/T-022-navegacion.md) — navegación de oficina y campo, cabecera y modo obra. 208 pruebas, lint y build correctos. Validación visual con datos simulados.
- [T-021](tasks/T-021-acceso.md) — acceso, registro, invitaciones, recuperación y primeros pasos. 198 pruebas, lint y build correctos. Pendiente recorrido con cuenta de prueba y móvil físico.
- [T-020](tasks/T-020-animaciones.md) — demostración del parte nº 024, firma y sello verificados en Chrome. Lint, 190 pruebas y build correctos.
- [T-019](tasks/T-019-landing.md) — secciones y PDF de ejemplo revisados en local. Pendiente comprobar en dispositivo físico y completar los textos legales antes de publicar.
- [T-018](tasks/T-018-portada.md) — portada revisada a 1280 y 390 px, mensajes de beta comprobados en local. 190 pruebas, lint y build correctos.
- [T-017](tasks/T-017-identidad-visual.md) — estilos compartidos, 190 pruebas, lint y build correctos. Pendiente revisar pantallas privadas en modo obra.
- Referencia anterior: [T-007 — Dashboard e identidad visual](tasks/T-007-dashboard-y-diseno.md)
- Estado: **T-007 y T-010 a T-015 terminadas**, **T-008 en curso** (landing, faltan textos legales) y **T-009 en curso** (correo: envío real verificado, falta dominio propio).
- Revisión de calidad previa a la beta (2026-11-22): lint, tipos, 175 pruebas y build en verde; sin `console.log`, `TODO` ni `any` en el código propio; `.env` fuera de Git; retirada la ruta de desarrollo usada para capturas.
- **Beta cerrada lista**: códigos de acceso por empresa (T-016) con interruptor `BETA_CODES`. La empresa queda admitida al canjear el código, así que su equipo entra sin código; el campo solo aparece en el alta y en accesos de empresas no admitidas. Falta aplicar la migración en Neon, generar los cinco códigos en producción y activar la variable.
- Próximo paso concreto: desplegar en Vercel. La base de producción **ya existe**: Neon `eu-central-1`, base `neondb`, con las 15 migraciones aplicadas (2026-11-22). Falta importar el proyecto, variables y dominio. Ver [DESPLIEGUE.md](DESPLIEGUE.md)
- Guía para probar a mano: [GUIA_PRUEBAS.md](GUIA_PRUEBAS.md)

## Hechos verificados
- Stack: Next 16.4.6, React 19.3.0, Prisma 7.10.1 + `@prisma/adapter-pg`, TypeScript 5.9.3, Tailwind 4.3.3, Vitest 5.1.0, ESLint 9.
- `npm run lint`, `npm run typecheck`, `npm test` (33 pruebas) y `npm run build` (9 rutas) terminan correctamente.
- Base `signajob_dev` con migraciones `20261115124210_init` y `20261115142500_add_auth` aplicadas.
- Autenticación con sesiones propias (D-005): contraseñas con `scrypt`, token de sesión guardado solo como hash SHA-256, cookie `httpOnly` con caducidad absoluta de 30 días y por inactividad de 7 días.
- Rutas: `/` y `/registro` y `/login` públicas; `/panel` y `/equipo` privadas; `/equipo` solo `ADMIN` y `MANAGER`.
- Verificado en navegador: registro, login, logout, email duplicado, contraseña incorrecta, guard de rol, aislamiento entre dos empresas, sesión revocada desde la base y cookie inventada (`307` a `/login`).
- Invitaciones (T-003): tabla `invitations` con token hasheado, caducidad de 7 días, uso único y revocación. Verificado en navegador: crear enlace, aceptar, reusar, reinvitar, revocar, caducar, email de otra empresa y reactivación de inactivos.
- **Regla fijada en D-007:** la sesión se lee con `readSession()` desde las cabeceras. **No usar `cookies()` para leer** dentro de Server Actions: rompe con `cacheComponents` en Next 16.
- Clientes y obras (T-004): tablas `clients` y `projects` con enum `ProjectStatus`. Búsqueda por nombre, teléfono, email y dirección; fichas, edición y cambio de estado. Verificado en navegador, incluido el aislamiento con una gestora de otra empresa.
- **Tras cada migración hay que ejecutar `npx prisma generate`**: en esta versión, `migrate dev` no regeneró el cliente y el build falló con modelos inexistentes.
- `npm run hash-password -- "..."` genera el hash de una contraseña nueva para resetearla en local (no hay recuperación por email).
- Plantillas y partes (T-005): tablas `templates` y `work_orders`; campos en JSON validados en código (D-008) y copia de la definición en cada parte. Verificado en navegador: crear plantilla, crear parte asignado, empezar, completar con y sin campos obligatorios, y aislamiento entre técnicos.
- `readSession()` llama a `connection()`: sin eso, Next 16 avisa de `Date.now()` inestable durante el prerender parcial.
- Cierre y modo sin conexión (T-006): adjuntos en `data/attachments` servidos por `GET /api/adjuntos/[id]` (con sesión), albarán en PDF con React PDF, y cola en IndexedDB que se reproduce al volver la red (D-009).
- **Regla de escritura:** lo que el técnico hace en obra va por `/api/partes/…` y se encola; lo de oficina sigue en Server Actions.
- `users.email` es único **global** (D-006): pendiente resolver cómo afecta a las invitaciones.
- **Datos de prueba en la base de desarrollo:** empresas `Reformas Peña S.L.` (un administrador y una técnica) y `Electricidad Soler` (un técnico), dos clientes con una obra, la plantilla "Reforma de baño" y tres partes (uno completado con foto y GPS, otro completado desde la cola sin conexión). Se pueden borrar sin tocar el código.
- **Adjuntos locales:** viven en `data/attachments/` (ignorado por Git). Borrar esa carpeta deja los registros sin archivo.
- `psql` no está en el `PATH`: usar `C:\Program Files\PostgreSQL\17\bin\psql.exe`. Contraseña del superusuario local: `postgres`; rol de la app: `signajob`.

## Cambios locales o trabajo sin integrar
- Ninguno: el árbol queda limpio tras el commit de cierre de T-002. `.env` no se versiona.

## Validaciones
| Comprobación | Resultado | Fecha / nota |
|---|---|---|
| Tests (`npm test`) | Correcto | 2026-11-15: 6 archivos, 33 pruebas |
| Linter (`npm run lint`) | Correcto | 2026-11-15: sin avisos |
| Tipos (`npm run typecheck`) | Correcto | 2026-11-15 |
| Compilación (`npm run build`) | Correcto | 2026-11-15: 9 rutas |
| Autenticación de extremo a extremo | Correcto | 2026-11-15: navegador real + consultas a la base |
| Invitaciones de extremo a extremo | Correcto | 2026-11-15: navegador real; caducidad comprobada con un token de control |
| Clientes y obras de extremo a extremo | Correcto | 2026-11-15: alta, búsqueda por teléfono, edición y cambio de estado |
| Plantillas y partes de extremo a extremo | Correcto | 2026-11-15: plantilla, parte asignado, estados, obligatorios y copia congelada |
| Cierre y sin conexión | Correcto | 2026-11-15: fotos, GPS, PDF válido y valor guardado con el servidor parado que sincronizó al volver |
| Migraciones | Correcto | 2026-11-15: al día |

## Bloqueos, riesgos o decisiones pendientes
- **Sin recuperación de contraseña:** no hay proveedor de email, así que un administrador que la olvide necesita un reseteo manual con `psql`. Se resuelve cuando se integre Resend.
- **Límite de intentos en memoria:** no protege en un despliegue con varias instancias. Debe pasar a un almacén compartido antes de producción.
- Pendiente decidir: estrategia de sincronización offline, generación del PDF y hosting + PostgreSQL de producción.
- Limitación asumida (D-006): invitar a un email que ya tiene cuenta en otra empresa se rechaza. Si algún cliente lo necesita, habrá que añadir `Membership` para multiempresa.
- Sin envío de email: los enlaces de invitación y la recuperación de contraseña se comparten a mano hasta integrar Resend.
- Riesgo principal del producto: el modo sin conexión de la PWA. El modelo ya usa IDs generados en cliente (`cuid()`).
- Incoherencia menor sin resolver: §17 de la especificación cita "Antigravity como IDE y Claude Code como agente"; el repositorio trabaja con `AGENTS.md`.

## Cómo retomar
1. Leer `AGENTS.md` y esta página.
2. Comprobar `git log --oneline` y `git status`; si falta `node_modules`, ejecutar `npm install`.
3. Leer `README.md` (visión y MVP) y `docs/DECISIONS.md` (D-001 a D-007).
4. Arrancar con `npm run dev` y comprobar `/api/health` antes de tocar código.
