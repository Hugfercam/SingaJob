# Registro de decisiones técnicas

> Registrar **solo** decisiones importantes que condicionan el futuro del proyecto. No es un registro de cada cambio de código. Las decisiones anteriores se conservan y pueden marcarse como sustituidas.

## Plantilla para cada decisión

### D-XXX — Título breve
- **Fecha:** AAAA-MM-DD
- **Estado:** Propuesta | Aprobada | Sustituida
- **Contexto:** Problema y restricciones que motivan la decisión.
- **Opciones estudiadas:** Alternativas razonables y sus ventajas/inconvenientes.
- **Decisión:** Opción elegida y motivo.
- **Consecuencias:** Beneficios, costes, riesgos y condiciones futuras.
- **Referencia:** Tarea, issue, PR o documentación relacionada (si existe).

---

### D-001 — El producto es una PWA instalable, no una app nativa

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La especificación (§10.3 y §21) dejaba abierta la decisión entre app nativa con Expo y PWA para el técnico. El producto lo usan tanto el gerente (oficina) como el técnico (campo), el equipo de desarrollo es mínimo y hay que entrar al mercado sin coste de tiendas ni compilaciones.
- **Opciones estudiadas:**
  - *App nativa (Expo):* mejor comportamiento sin cobertura, push fiable y procesos en segundo plano. A cambio: compilaciones, dos bases de código, Google Play (25 €) y Apple Developer (99 €/año), actualizaciones lentas.
  - *PWA instalable:* un solo código para gerente y técnico, instalación desde el navegador, actualizaciones instantáneas, sin tiendas. A cambio: offline y push en iOS son más frágiles y no hay trabajo en segundo plano.
  - *Híbrido (PWA ahora, nativa después):* válido, pero solo si el uso real lo justifica.
- **Decisión:** PWA instalable única, responsive, que cubre los dos roles. Se descarta Expo.
- **Consecuencias:**
  - Se eliminan las tiendas, las compilaciones y el doble frontend; el mantenimiento baja de forma notable.
  - **El modo sin conexión hay que construirlo explícitamente** (borrador local, cola de sincronización). Es el riesgo técnico principal y condiciona el modelo de datos desde el primer día; retrofitearlo después es caro.
  - **Push en iOS solo con la PWA instalada** en la pantalla de inicio (iOS 16.4+); el onboarding debe guiar la instalación y el email queda como respaldo.
  - **Safari puede desalojar el almacenamiento** de una web no instalada: hay que pedir persistencia y tratar el servidor como fuente de verdad, no el dispositivo.
  - No hay GPS continuo ni tareas en segundo plano; quedan fuera de alcance.
  - Si más adelante se necesita app nativa, la API HTTP ya existe y el backend no se rehace.
- **Referencia:** `SIGNAJOB_PROYECTO.md` §10.3 y §21; `README.md` §7 y §9.

### D-002 — Stack: Next.js full-stack con PostgreSQL y Prisma (sin monorepo NestJS/Expo)

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La especificación (§10.4) proponía un monorepo Turborepo con `apps/api` (NestJS), `apps/web` (Next.js) y `apps/mobile` (Expo). Al adoptar la PWA (D-001), `apps/mobile` desaparece y quedan dos despliegues, dos sistemas de autenticación y CORS entre ellos, para un producto y un desarrollador.
- **Opciones estudiadas:**
  - *Next.js full-stack:* panel, PWA y API en un solo despliegue, con tipos compartidos y sin CORS. Riesgo de acoplar lógica de negocio a la capa HTTP.
  - *NestJS + Next.js:* separación clara y API reutilizable, pero duplica infraestructura y esfuerzo antes de validar el producto.
  - *BaaS (Supabase u otro):* rápido al inicio, pero ata el modelo de datos y las reglas de negocio a un proveedor.
- **Decisión:** Una sola aplicación Next.js (App Router) con Route Handlers y Server Actions como API, PostgreSQL y Prisma como capa de datos. La lógica de dominio se aísla en `lib/` sin dependencias de Next para que se pueda extraer a un servicio aparte si alguna vez hace falta.
- **Consecuencias:**
  - Un único despliegue y un único login; menos piezas que mantener.
  - El aislamiento multi-tenant por `companyId` se aplica en la capa de dominio, no en la UI; cualquier consulta nueva debe filtrarlo.
  - La autenticación y los permisos pasan a ser código propio del proyecto: es superficie de riesgo y requiere cuidado explícito.
  - Migrar a API separada más adelante no obliga a cambiar datos ni esquema.
  - **Queda pendiente** el proveedor de hosting y de PostgreSQL. Candidato a evaluar: Vercel + Neon, sin aprobar. Nota: la especificación citaba "Antigravity" como hosting, que no es un proveedor de hosting; hay que corregirlo al decidir.
  - **Queda pendiente** el entorno local: Docker no está instalado en la máquina de desarrollo.
- **Referencia:** `SIGNAJOB_PROYECTO.md` §10.1, §10.2, §10.4, §10.5.

### D-003 — Alcance del MVP recortado a partes, firma y fichaje

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La lista de funcionalidades MVP de la especificación (§6) incluía también presupuestos, ausencias, facturación e IA. Construir todo eso antes de que una empresa real use el producto retrasa la validación varios meses y asume como ciertas hipótesis no comprobadas.
- **Opciones estudiadas:**
  - *MVP completo del documento:* más producto al lanzar, pero mucho más tiempo y riesgo de construir lo que nadie usa.
  - *MVP mínimo (parte + firma + fichaje):* valida la propuesta de valor central en semanas.
  - *Solo el parte con firma:* aún más rápido, pero deja fuera el fichaje, que es obligación legal y palanca de adopción diaria.
- **Decisión:** El MVP incluye empresa y roles, empleados e invitación, clientes y proyectos, plantillas con 3 ejemplos, partes con estados y campos dinámicos, checklist editable, fotos, firma de cliente y técnico, PDF con envío por email y compartir, fichaje con registro de jornada, dashboard mínimo y PWA instalable con push. Quedan fuera presupuestos, ausencias, informes, Stripe, IA, firma remota, mapa y login con Google.
- **Consecuencias:**
  - El checklist del MVP es **manual y editable**: la generación automática por IA es el diferenciador futuro, no un requisito para validar.
  - La arquitectura debe dejar hueco a presupuestos y ausencias sin migraciones dolorosas.
  - El criterio de éxito del MVP es de uso, no de funcionalidades: técnicos que lo usan a diario y partes firmados.
- **Referencia:** `README.md` §5 y §6; `SIGNAJOB_PROYECTO.md` §6 y §16.

### D-004 — PostgreSQL 17 instalado en local para desarrollo

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** Hacía falta una base de datos para aplicar la migración inicial y verificar el acceso a datos. Docker no está instalado en la máquina de desarrollo y la especificación dejaba abierto el proveedor.
- **Opciones estudiadas:**
  - *PostgreSQL 17 local (winget):* real, gratis y sin depender de la red; exige permisos de administrador y ocupar disco.
  - *Neon (nube):* sin instalar nada, pero añade un proveedor y dependencia de la conexión ya en desarrollo.
  - *Docker Desktop:* reproducible, pero ~1 GB, WSL2 y administrador; sobredimensionado para un desarrollador.
  - *Binarios portables:* sin administrador, pero arranque manual y más frágil.
- **Decisión:** PostgreSQL 17 instalado en local, con una base `signajob_dev` y un rol de desarrollo propio.
- **Consecuencias:**
  - El desarrollo funciona sin conexión y sin coste; la base solo escucha en `localhost`.
  - Las credenciales locales (`signajob`/`signajob`) son de desarrollo y no sirven para producción; el `.env` queda fuera de Git.
  - La instalación la hace el usuario: el agente no puede escribir fuera del workspace ni usar `winget` en este entorno.
  - `psql` **no queda en el `PATH`** tras instalarlo con `winget`: hay que invocarlo por su ruta completa (`C:\Program Files\PostgreSQL\17\bin\psql.exe`) o abrir una terminal nueva.
  - El rol de desarrollo necesita **`CREATEDB`**, porque `prisma migrate dev` crea una base *shadow* para calcular la migración. En producción se usa `prisma migrate deploy`, que no la necesita.
  - **Sigue pendiente** el PostgreSQL de producción, que probablemente sea un servicio gestionado (candidato: Neon) y necesitará su propia `DATABASE_URL` y estrategia de copias.
- **Referencia:** `docs/tasks/T-001-arranque-proyecto.md` §5.1; `SIGNAJOB_PROYECTO.md` §10.2.

### D-005 — Autenticación con sesiones propias, sin librería

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** El MVP exige email y contraseña con sesión persistente (la PWA se instala en el móvil). No hay OAuth ni SSO en el alcance. Los modelos `Company` y `User` ya estaban migrados con el enum de roles.
- **Opciones estudiadas:**
  - *Sesiones propias:* sin dependencias (`node:crypto`), control total de caducidad y revocación, encaje exacto con los modelos existentes. Riesgo: implementar criptografía a mano.
  - *Better Auth:* trae sesiones, organizaciones e invitaciones, pero con tablas propias (`user`, `session`, `organization`, `member`) que se solapan con el modelo ya migrado.
  - *Auth.js (NextAuth v5):* el más extendido, pero en beta y su adaptador asume el cliente clásico de Prisma, no el generador nuevo de Prisma 7.
- **Decisión:** Sesiones propias. Token aleatorio de 32 bytes en cookie `httpOnly`; en la base se guarda solo su hash SHA-256. Contraseñas con `scrypt` de Node, sal por usuario y comparación en tiempo constante. Sesión con caducidad absoluta (30 días) y por inactividad (7 días).
- **Consecuencias:**
  - Cero dependencias nuevas en la ruta crítica de seguridad y ninguna atadura a un proveedor.
  - Las propiedades críticas quedan cubiertas por pruebas (formato, sal, Unicode, manipulación, parámetros fuera de rango).
  - **El coste se paga al añadir OAuth** ("entrar con Google", previsto en V2): habrá que implementarlo sobre este sistema o migrar a una librería. Si OAuth se adelanta, la alternativa correcta pasa a ser Better Auth.
  - El límite de intentos de login es en memoria del proceso: **no protege en un despliegue multi-instancia**. Deberá moverse a un almacén compartido antes de producción.
- **Referencia:** `docs/tasks/T-002-autenticacion.md`; `lib/auth/*`.

### D-006 — El email de usuario es único global, no por empresa

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** El modelo inicial (D-003 y T-001) definía el único como `(companyId, email)`, heredado de un esquema multi-tenant clásico. Pero el login es solo con email y contraseña, sin pedir la empresa: con unicidad por empresa, un mismo email en dos empresas haría el login ambiguo o habría que añadir un selector de empresa.
- **Opciones estudiadas:**
  - *Único por empresa:* permite que una persona pertenezca a varias empresas con el mismo email, pero complica el login y exige resolver la ambigüedad en cada intento.
  - *Único global:* login inequívoco y una sola cuenta por persona. Impide que el mismo email esté en dos empresas.
- **Decisión:** `users.email` pasa a ser único global (índice único, migración `20261115142500_add_auth`). Se sustituye el único `(companyId, email)`.
- **Consecuencias:**
  - El login es inequívoco y la comprobación de duplicados en el registro es simple.
  - **Afecta a las invitaciones (T-003):** invitar a alguien que ya tiene cuenta en otra empresa no puede crear un usuario nuevo. Habrá que decidir si se le añade a la nueva empresa (varias empresas por usuario) o si se le pide otra cuenta. Esa decisión llega con T-003.
  - Cambiar esto después, con datos reales, implicaría migrar usuarios: hacerlo ahora ha costado una línea.
- **Referencia:** `prisma/schema.prisma`; `docs/tasks/T-002-autenticacion.md`.

### D-007 — La sesión se lee de las cabeceras, no con `cookies()`, dentro de Server Actions

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** Al implementar las invitaciones, la acción `inviteEmployee` autorizaba con `requireRole()`, que leía la sesión con `cookies()`. Next 16, con `cacheComponents` activo, re-renderiza la ruta después de cada Server Action en la misma petición y lanzaba `InvariantError: Received an underlying cookies object that does not match either cookies or mutableCookies`. El resultado era un `500` en `POST /equipo` y la página en blanco.
- **Opciones estudiadas:**
  - *Leer el token de la cabecera `Cookie` con `headers()`:* funciona igual en render y en acción.
  - *Dejar de autorizar desde la acción:* inviable, la comprobación tiene que ser en servidor.
  - *Desactivar `cacheComponents`:* renunciar a una decisión de arquitectura por un fallo concreto.
- **Decisión:** `readSession()` obtiene el token parseando la cabecera `Cookie` mediante `headers()`. `cookies()` se reserva para **escribir y borrar** la cookie en login, logout y aceptación de invitación.
- **Consecuencias:**
  - Autorizar desde una Server Action es seguro y el re-render posterior no rompe.
  - **Regla para el futuro:** cualquier código que necesite la sesión usa `readSession()`; nadie debe leer la cookie con `cookies()`. Escribirla sigue siendo con `cookies()` y solo en acciones o route handlers.
  - Se parsea la cabecera a mano (formato `nombre=valor; …` de RFC 6265). Es código propio que hay que mantener, pero es estable y está cubierto por la verificación en navegador.
  - Si Next corrige el fallo, se puede volver a `cookies()`; no urge.
  - **Añadido en T-005:** `readSession()` llama a `connection()` antes de leer la hora. Sin eso, Next 16 marcaba `Date.now()` como valor inestable durante el prerender parcial y llenaba la consola de errores en una ruta que funcionaba. Comprobado que las Server Actions siguen funcionando con esa llamada.
- **Referencia:** `lib/auth/session.ts`; `docs/tasks/T-003-invitaciones.md` §8.

### D-008 — Campos de plantilla y valores de parte en JSON, validados en código

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** Una plantilla de parte define campos de distinto tipo (texto, número, fecha, selección, casilla, checklist) y cada parte guarda valores para esos campos. Había que elegir entre normalizar todo en tablas o guardarlo como documento.
- **Opciones estudiadas:**
  - *JSON con validación en código:* `Template.fields`, `WorkOrder.fieldsSnapshot` y `WorkOrder.values` como `Json`. Una plantilla y un parte son una fila. La validación se escribe una vez, tipada y con pruebas.
  - *Tablas normalizadas (`TemplateField`, `WorkOrderValue`):* integridad en la base y SQL directo para agregar, a cambio de dos tablas más, más joins, más transacciones y migraciones para cada cambio de campo.
- **Decisión:** JSON. La definición de la plantilla y los valores del parte viven en columnas `Json`; `lib/work-orders/fields.ts` valida tipos y normaliza antes de escribir. Nada que llegue del cliente se guarda sin pasar por ahí.
- **Consecuencias:**
  - Editar una plantilla es una sola escritura y leer un parte es una sola fila.
  - **El parte copia la definición al crearse** (`fieldsSnapshot`): editar la plantilla después no altera partes ya hechos ni firmados.
  - Un JSON mal formado solo puede entrar si alguien se salta la validación; por eso toda escritura pasa por `parseFieldDefinitions` y `validateValues`.
  - Si un informe necesita sumar o filtrar por un campo concreto, se añade una columna generada o se extrae en la consulta. No hace falta normalizar para eso; si algún día hiciera falta, los datos ya están y se pueden migrar.
- **Referencia:** `lib/work-orders/fields.ts`; `docs/tasks/T-005-plantillas-y-partes.md` §4.

### D-009 — El parte se edita por API con cola offline, y los adjuntos van por un adaptador

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** Para trabajar sin conexión hay que poder encolar cambios. Una Server Action no se puede guardar y reproducir después: su identificador y su cuerpo viven en el bundle y en el protocolo de Next. Además, las fotos y firmas necesitan un sitio donde guardarse.
- **Opciones estudiadas:**
  - *Server Actions para todo:* cómodo con conexión, imposible de encolar sin conexión.
  - *Rutas de API para los cambios del parte:* el cliente guarda la operación y la reproduce cuando vuelve la red. Requiere sacar la lógica a un servicio compartido.
  - *Adjuntos en la base (bytea) o en R2:* la base se hincha; R2 exige credenciales que no existen aún.
- **Decisión:**
  1. Los cambios del parte (valores, estado, fotos, firmas) van por **rutas de API** con la lógica en `lib/work-orders/service.ts` y `lib/attachments/service.ts`. La creación del parte sigue siendo Server Action: es trabajo de oficina y siempre con conexión.
  2. Las operaciones se **encolan en IndexedDB antes de intentar la red**, se reproducen en orden y se descartan solo si el servidor responde 4xx (reintentar no arreglaría nada).
  3. Los adjuntos se guardan en **disco local** detrás de `lib/attachments/storage.ts`, con clave estable por operación (lo que da idempotencia).
- **Consecuencias:**
  - Sin conexión se puede seguir trabajando; el servidor recibe todo al volver, sin duplicar fotos.
  - Hay **dos caminos de escritura** (acciones para lo de oficina, API para el parte). La regla para no equivocarse: si el técnico lo puede hacer en obra, va por API y con cola.
  - El almacenamiento en disco no sirve para producción tal cual: hace falta un volumen persistente o cambiar el adaptador a R2.
  - El service worker solo se registra en producción para no pelear con el recargado en caliente.
- **Referencia:** `lib/offline/`, `lib/work-orders/service.ts`, `docs/tasks/T-006-cierre-y-offline.md` §4.

### D-010 — Identidad visual: "sello y papel" con modo obra y un solo tema claro

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La aplicación funcionaba pero no se sentía un producto: sin tokens, sin navegación, sin jerarquía y con un "panel" de cinco contadores. Había que decidir una dirección visual que la diferenciara y que sirviera tanto en oficina como con guantes al sol.
- **Opciones estudiadas:**
  - *Sello y papel (A):* identidad editorial apoyada en el trazo de la firma, que es justo lo que vende el producto.
  - *Obra en directo (B):* dashboard oscuro con cifras grandes; es el lenguaje de cualquier SaaS y no diferencia.
  - *Alta visibilidad (C):* tipografía muy grande y contraste máximo, pensada para el campo.
- **Decisión:** A como identidad y C en el modo obra: papel cálido, tinta verde, pila serif en titulares, trazo de firma como recurso (subrayado, progreso y sello al cerrar un parte) y un modo de campo que aumenta tipografía y controles. **Un solo tema claro**; se descarta el oscuro por ahora.
- **Consecuencias:**
  - Una sola fuente de tokens en `@theme`; ningún color fuera de ella.
  - Dos densidades sobre los mismos componentes: los componentes leen el modo, no se duplican pantallas.
  - El movimiento se limita a explicar cambios y respeta `prefers-reduced-motion`.
  - Sin tema oscuro: si algún día hay uso nocturno real, se añade después y habrá que revisar contrastes de todas las pantallas.
  - Todo requisito de accesibilidad (contraste AA, 44 px, teclado, 200 % de zoom) es criterio de aceptación, no recomendación.
- **Referencia:** `docs/tasks/T-007-dashboard-y-diseno.md` §4 y §5.

### D-011 — La paleta pasa a ser la del logotipo (marino y turquesa)

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La identidad visual (D-010) se definió con un verde profundo porque no existía logo. Con el logotipo —azul marino con degradado a turquesa— la aplicación y la marca habrían mostrado dos identidades distintas en la misma pantalla.
- **Opciones estudiadas:**
  - *Mantener el verde en la app y el logo en color solo en la landing:* más barato, pero el producto y la marca no comparten color.
  - *Adoptar la paleta del logo:* una sola identidad; hay que revisar contrastes y aceptar que el turquesa no sirve para texto.
  - *Dejar ambos:* descartada, dos verdes y un azul compitiendo.
- **Decisión:** el **marino `#002C69`** sustituye al verde como tinta de marca (botones, enlaces, foco, navegación activa) y el **turquesa `#029F91`** entra como acento para lo que se mueve (trazos, barras, progreso). El papel cálido se mantiene.
- **Consecuencias:**
  - Contrastes recalculados: todo el texto sigue en AA (marino sobre papel, 12,22:1).
  - **El turquesa no se usa para texto pequeño**: 3,00:1 sobre papel. Solo gráficos y rellenos, con texto marino encima.
  - `theme_color` del manifest y del navegador pasa a marino.
  - Esta decisión sustituye únicamente la **paleta** de D-010; el resto (dos densidades, un tema claro, tipografía y accesibilidad como criterio) sigue vigente.
- **Referencia:** `app/globals.css` (`@theme`), `docs/tasks/T-007-dashboard-y-diseno.md` §15.

### D-012 — `signajob.com` es el dominio del producto; `signajob.app` redirige

- **Fecha:** 2026-11-15
- **Estado:** Aprobada
- **Contexto:** La empresa tiene registrados los dos dominios. El código (metadatos, canónica, Open Graph y pie) ya usaba `signajob.com`, pero el enrutamiento de correo estaba montado sobre `signajob.app`, lo que dejaba dos candidatos sin criterio escrito.
- **Decisión:** `signajob.com` es el dominio canónico del producto: web, metadatos, correo saliente y verificación de Resend. `signajob.app` pasa a ser una redirección 301 hacia el `.com`.
- **Consecuencias:**
  - El código **no cambia**: ya apuntaba al `.com`.
  - Al desplegar, los registros del sitio van en `signajob.com`.
  - Las tres reglas de Email Routing (`hugo@`, `noreply@`, `hola@` → Gmail) se replican en `.com` para que remitente y buzón estén en el mismo dominio.
  - Cloudflare tiene un servicio de envío de correo en beta, pero funciona desde Workers; con Next.js sobre Node no aplica, así que se usa Resend.
- **Referencia:** `docs/ROADMAP.md`, `.env.example`.
## D-016 — Beta cerrada con códigos de acceso por empresa

**Fecha:** 2026-12-04 · **Estado:** aceptada

**Contexto.** Abrir la beta significa que cualquiera con la URL puede crear una
empresa. Se quieren cinco empresas invitadas y nadie más, pero sin montar un
sistema de solicitudes ni un panel de administración.

**Decisión.** Un código por empresa (`SIGNA-XXXX-XXXX`), guardado como SHA-256,
que se exige en el alta y en el acceso. Se gestiona con un script de consola y se
enciende con `BETA_CODES=on`.

**Motivos.**
- Es una llave de oficina: cinco códigos, cinco empresas, y el equipo entra con
  el código de su empresa. No hace falta una lista de personas.
- Sin panel: para cinco códigos, un script es menos superficie de ataque que una
  pantalla nueva con permisos propios.
- Guardar solo el hash evita que una filtración de la base abra la beta.
- El interruptor permite abrir la beta el día del lanzamiento sin tocar código.

**Consecuencias.**
- Al desactivar la puerta, la aplicación queda abierta: hay que hacerlo a
  propósito y avisando.
- Si un código se filtra, se revoca y se reparte otro; la empresa ya registrada
  sigue dentro.
- Añadir códigos por persona, o caducidad automática por fecha, sería una
  ampliación pequeña sobre la misma tabla.
- La comprobación en base no tiene prueba automática; la lógica de validez
  (activo, caducado, agotado) sí.

### Ampliación de D-016 (2026-12-04): la empresa queda admitida al canjear el código

Al principio el código se pedía en cada acceso, también al equipo de una empresa
que ya había entrado. Era fricción sin seguridad: el código se comparte con el
equipo, así que no protegía nada nuevo.

Ahora la empresa guarda `betaAdmittedAt` al registrarse con un código, y sus
usuarios entran con email y contraseña. El campo del código **solo aparece** en
el acceso cuando el servidor detecta que la empresa no está admitida, y en el
alta siempre hace falta.

Las empresas que ya existían se marcan como admitidas en la migración: se
crearon antes de que hubiera puerta.

## D-017 — Recuperación de operaciones pendientes (2026-12-17)

Un 4xx durante la sincronización no acredita que el cambio se guardara. Desde
la fase 11.1 se conserva la operación y se pausa el grupo afectado, o la cuenta
si caducó la sesión. Las escrituras posteriores de un parte respetan el orden
local para que el cierre no adelante a firmas o fotos. Los reintentos comparten
un bloqueo entre pestañas cuando el navegador ofrece Web Locks.

Se mantienen el almacén y la versión de IndexedDB con metadatos opcionales de
cuenta, incidencia y archivo. Las operaciones antiguas necesitan revisión
manual. El servidor comprueba la coincidencia del remitente con la sesión para
las solicitudes que lo indican. La cabecera no otorga permisos. Una versión
anterior desconoce estos metadatos, por lo que requiere resolver pendientes y
proteger copias antes de una reversión. Ver T-033.

## D-018 — Avisos internos por destinatario (2026-12-17)

Se guarda una fila de WorkOrderNotice por destinatario, parte y transición.
La restricción única evita duplicados y readAt permite que cada encargado
lea a su ritmo. El estado del parte se confirma antes de publicar para que un
fallo de avisos no impida trabajar ni provoque reenvíos. Si falla la inserción
se registra el fallo y puede faltar el aviso. La consulta periódica desde la
oficina visible evita depender de conexiones permanentes. Ver T-034.

## D-019 — Web Push por sesión (2026-12-17)

Una suscripción opcional por sesión y un único registro por destino. La
eliminación de la sesión borra la suscripción en cascada. El envío filtra
por vigencia, empresa, rol y destinatario. Al pulsar se vuelve a comprobar
el acceso al aviso antes de devolver el identificador del parte.

Solo las filas nuevas de la bandeja generan envíos tras la respuesta HTTP.
El mensaje incluye el identificador del aviso y la transición. Un fallo de
entrega deja el aviso en la campana, sin reintentos propios. Los mensajes
ya aceptados por el proveedor pueden llegar tras cerrar sesión. Ver T-035.

## D-020 — Preferencias por cuenta y asignación vigente (2026-12-18)

Cada cuenta guarda las opciones de campana y push por evento y una franja
diaria con zona horaria. La suscripción sigue siendo por sesión. La hora de
confirmación en servidor determina si se omite el push, sin envío diferido.
Los avisos exclusivos del móvil necesitan una fila oculta en la bandeja para
autorizar la apertura del parte. El historial anterior conserva su visibilidad.

Cada reparto recibe una clave única. El cambio de clave desvincula mediante
ON UPDATE SET NULL el aviso anterior, incluso si el mismo técnico vuelve a
recibir el parte. La consulta del técnico exige empresa, destinatario, vínculo
vigente y asignación propia. Los avisos de asignación tienen estado nulo para
distinguirlos de una transición real. Ver T-036.

## D-021 — Privacidad en partes y política por empresa (2026-12-18)

Se deja de pedir, persistir y representar la posición del móvil en los cambios
de estado del parte. La cola de estados admite solo el estado. Los clientes
antiguos aún pueden transmitir coordenadas, que la API descarta. Se mantienen
los campos históricos sin consultarlos en la ficha ni en nuevos albaranes.
Jornada queda separada. No se modifica la información ya distribuida.

La política es un borrador de administración, aislado por sesión y empresa.
El control de revisión evita sobrescrituras y el registro de acceso se escribe
en la misma transacción, sin copiar el texto del borrador. Sin activación
desde la interfaz ni la API. Se separan referencia de obra y resultado
puntual futuro. El esquema reserva un resultado por parte y momento.
La revisión de conservación y borrado es previa al uso real. Ver T-037.

## D-022 — Proximidad en el dispositivo y revisión (2026-12-18)

La referencia de obra se consulta bajo demanda para evitar comprobar una
política revocada con datos en caché. Sin conexión se puede trabajar sin GPS.
La posición puntual del móvil solo se utiliza en memoria para clasificar la
lectura. La sincronización conserva la hora local y comprueba la vigencia de
la política y de la referencia. Se limita la cola a campos conocidos.

El resultado procede del cliente y no prueba presencia. El técnico puede
solicitar una revisión mediante motivos predefinidos, sin texto libre. La
oficina mantiene o descarta la lectura y la decisión se audita por separado.
Una incidencia de verificación no bloquea la transición del parte. Ver T-038.

## D-023 — Vista local de obras y comprobaciones en avisos (2026-12-18)

El mapa utiliza referencias fijas de proyectos activos y cuenta partes en curso.
La proyección local evita consultas cartográficas externas al abrirlo. Solo
al elegir calles, el navegador solicita las teselas de la zona a OpenStreetMap.
La opción se descarta al cerrar el mapa.

La comprobación se resuelve en lectura para el aviso de inicio o cierre
existente y para la última lectura de cada obra. Se consultan resultados
vigentes con política habilitada y auditoría. Así se reflejan revisiones y
caducidad sin copiar el resultado a la tabla de avisos ni al push. Ver T-039.

## D-024 — Identidad e instalación de la PWA (2026-12-18)

El manifiesto declara explícitamente la identidad anterior / para poder
abrir /panel desde el icono sin cambiar de identidad. Las rutas privadas
mantienen la comprobación de sesión. La oferta nativa se captura al inicio
y se conserva en memoria mientras se navega. Solo el usuario la dispara.
La tarjeta ofrece instrucciones cuando falta el evento y distingue la
aceptación de la confirmación. Ver T-040.

## D-025 — Caducidad y eliminación de comprobaciones

Cada resultado conserva su vencimiento original. La consulta termina al
vencer, aunque el proceso diario de eliminación se retrase. Las trazas
caducan como máximo a los 30 días y nunca después del resultado asociado.
La tarea empieza en simulación para poder revisar el impacto antes de
autorizar expresamente empresas. Un borrador de política no puede habilitar
borrados. La separación evita activar una operación irreversible al editar
el formulario. Ver [T-041](tasks/T-041-conservacion.md).

## D-026 — Marca comercial por empresa

Una relación opcional uno a uno separa la imagen de las consultas habituales
de Company. El editor usa iniciales y colores de SignaJob en ausencia de marca.
La acción de administración guarda la identidad y su marca en una escritura
anidada con el ID de sesión. El PNG optimizado permanece en PostgreSQL, sin URL
pública ni almacenamiento adicional. La lectura explícita de la marca se limita
por ahora al editor. Ver [T-044](tasks/T-044-marca.md).

## D-027 — Condiciones propias de cada documento

Las condiciones de empresa son sugerencias para el alta. El presupuesto
conserva el texto y la fecha elegidos, incluso cuando se dejan vacíos.
Presupuestos y partes guardan su propio agradecimiento y pie. Los partes
convertidos usan los textos vigentes al crear el parte. La reimpresión respeta
esos valores, aunque el emisor y su marca visual sigan actualizándose. Así se
evita aplicar condiciones nuevas a documentos anteriores. Ver [T-046](tasks/T-046-condiciones.md).

## D-028 — Apariencia opcional por empresa

La identidad documental y la apariencia del equipo tienen ciclos distintos.
CompanyBrand.useInApp comienza desactivado. El layout privado lee la marca
activa de la sesión y aplica variables CSS locales y una miniatura. Así se
evita guardar preferencias de empresa en dispositivos compartidos. El coste
es una consulta al cargar el layout y procesar el logo si está activo.
El ajuste de contraste se limita a la interfaz. Volver a SignaJob conserva
los originales y mantiene el icono de instalación común.

## D-029 — Una oportunidad por negociación

Un mismo cliente puede negociar varias obras a la vez. Cada oportunidad
mantiene su propia etapa, sin modificar estados de clientes o presupuestos.
Las claves compuestas impiden relaciones entre empresas o clientes distintos.
Un presupuesto solo puede vincularse una vez. Su total actual con IVA prevalece
sobre la estimación manual y puede variar si se editan sus líneas. El valor
del embudo sirve para seguimiento comercial y no representa ingresos.
El identificador del formulario evita duplicar altas al reintentar y la
versión impide sobrescribir cambios de otra persona sin recargar.

## D-030 — Agenda comercial y recordatorio personal

Se mantiene un próximo seguimiento por cliente y se usa el calendario de Madrid.
La fecha existente sigue siendo válida aunque no tenga tipo. Registrar un
contacto solo cierra un seguimiento general o del mismo tipo, de hoy o anterior.
Las visitas futuras se conservan. El responsable es el de la ficha.

Cada usuario de oficina activa voluntariamente el resumen. El cron de las
08:00 UTC solo envía recuentos de hoy y atrasados a sus sesiones vigentes.
Si el horario está silenciado se omite ese día. Se reserva el día en cada
suscripción antes del envío para controlar ejecuciones simultáneas. Un fallo
temporal libera la reserva para otra ejecución. Una interrupción tras reservar
puede omitir el envío, por lo que la agenda sigue siendo la referencia.

## D-031 — Seguimiento por presupuesto

ClientNote.quoteId es opcional. La clave compuesta exige coincidencia de
empresa, cliente y documento. Así el historial del CRM y el del presupuesto
comparten un solo registro. Abrir una aplicación externa no demuestra que
se haya enviado un mensaje. Solo la confirmación manual registra el contacto
y pausa durante siete días los recordatorios de ese presupuesto. Se conserva
la cita del cliente. El resumen de agenda incluye únicamente recuentos.

## D-032 — Rentabilidad provisional por obra

Administración y encargados comparten la gestión de costes de su empresa.
El cálculo suma las líneas de presupuestos aceptados sin IVA una vez, aunque
se conviertan en partes. Cada turno cerrado se valora en céntimos según el
día de inicio en Madrid. Una corrección de tarifa recalcula el intervalo
hasta la siguiente vigencia. Se preserva Jornada y se excluyen gastos anulados.
Las obras sin margen calculable se separan de los totales para evitar sesgos
por importes ausentes. El margen conjunto se calcula sobre la venta agregada.
El resultado depende de los gastos registrados y de la vinculación a obra.

## D-033 — Punto fijo de acceso para obras y partes sueltos

Las referencias de obra se comparten entre sus partes. Solo los partes sin
obra utilizan una referencia propia. Una propuesta puede pertenecer a un
único destino. El técnico asignado propone desde un parte abierto y la
oficina valida o descarta en una transacción con control de versión. Las
propuestas se retiran al resolverlas. Quedan fuera del mapa de puntos y de
las comprobaciones de presencia mientras estén pendientes.

El GPS es puntual, opcional y editable antes del envío. No se guarda un
historial de lecturas. El punto confirmado y su radio son datos de ubicación
del trabajo. La consulta de calles y la búsqueda de dirección requieren
acciones separadas. El buscador queda deshabilitado sin proveedor configurado.
La política de verificación continúa siendo independiente.

## D-034 — Acceso compartido y suspensión reversible

PostgreSQL mantiene una ventana de cinco intentos por operación y correo
normalizado durante quince minutos. Evita depender de la memoria de cada
instancia y no añade un servicio externo. El contador almacena un resumen
SHA-256 de la clave, que es seudónimo y no debe tratarse como dato anónimo.
Se retiran ventanas vencidas en lotes al llegar solicitudes. Un fallo de la
consulta impide continuar con la operación protegida.

Se bloquea la fila de usuario al crear una sesión, emitir o consumir un enlace
y gestionar el acceso. La versión cambia al revocar, suspender, reactivar o
restablecer contraseña, por lo que un inicio de sesión anterior al cambio no
puede emitir una sesión a posteriori. Los enlaces se invalidan y las sesiones
se retiran junto con sus suscripciones push en la misma transacción.

Solo administración puede gestionar otras cuentas de su empresa. Se conserva
el historial y no se cierran jornadas ni se reasignan partes automáticamente.
La revocación en servidor no borra el contenido local de un móvil sin conexión.

## D-035 — Acceso al parte según la asignación vigente

Las lecturas de partes y registros asociados comparten el filtro de empresa,
relaciones y perfil de `lib/work-orders/access.ts`. Al escribir líneas, adjuntos
o entradas de jornada vinculadas se bloquea la fila del parte en la transacción
para que una reasignación o cierre concurrente no se interponga entre la
comprobación y la escritura. Dos escrituras sobre el mismo parte pueden esperar
una a otra. El cierre de jornada depende del titular del fichaje, de modo que
perder una asignación no impide registrar la salida.
