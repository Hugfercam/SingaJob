# Despliegue en Vercel — guía rápida

- **Estado:** lista para desplegar; faltan dos cosas de configuración (base de datos y dominio de correo)
- **Última actualización:** 2026-11-22

## Lo que ya está resuelto y no hay que tocar

| Pieza | Estado |
|---|---|
| Adjuntos (fotos y firmas) | **En Postgres** (T-012). No hace falta R2 ni Blob: es la razón por la que el despliegue es tan simple |
| Envío de correo | **Funcionando** con Resend (probado: invitación entregada) |
| Migraciones | 15, versionadas en `prisma/migrations` |
| Build | `next build` en verde; `postinstall` ya ejecuta `prisma generate` |
| PWA | Manifest, iconos del logo y botón de instalar en **Más** |
| Cron de conservación | [T-041](tasks/T-041-conservacion.md) en vercel.json a las 03:00 UTC. Requiere CRON_SECRET y las tablas de 11.5 y 11.6. Simulación por defecto. |

## 1. Base de datos de producción (10 minutos)

1. Crea un proyecto en **neon.tech** (gratis, 0,5 GB) o **supabase.com**.
2. Copia la cadena de conexión y **añade `sslmode=require`** si no viene.
   Ejemplo: `postgresql://usuario:clave@ep-xxx.neon.tech/neondb?sslmode=require`
3. Aplícale las migraciones **desde tu equipo**, apuntando a esa base:

```powershell
$env:DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require"
npx prisma migrate deploy
```

> No metas las migraciones en el build: si dos despliegues coinciden, se pisan.

## 2. Proyecto en Vercel (10 minutos)

1. **vercel.com** → cuenta → *Add New → Project* → importar `Hugfercam/SingaJob`.
2. Framework: **Next.js** (se detecta solo). Build: `next build`.
3. Plan: **Hobby** vale para probar. **No permiten uso comercial**: en cuanto entre un cliente real o se cobre, hay que pasar a Pro (~20 $/mes). Ver coste abajo.

## 3. Variables de entorno (5 minutos)

En Vercel → *Settings → Environment Variables*, para **Production** (y Preview si quieres):

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La de Neon/Supabase, con `sslmode=require` |
| `APP_URL` | `https://signajob.com` |
| `RESEND_API_KEY` | La que ya tienes |
| `EMAIL_FROM` | **`SignaJob <noreply@signajob.com>`** (ver paso 4) |
| `EMAIL_REPLY_TO` | `signajobapp@gmail.com` |

> **Ojo:** hoy en local `EMAIL_FROM` es `onboarding@resend.dev`, el remitente de
> pruebas. En producción no puede quedarse así: el correo saldría como «onboarding»
> y muchos clientes lo mandarían a spam.

## 4. Dominio de correo en Resend (lo que falta)

Hoy los correos salen con el remitente de pruebas porque `signajob.com` **no está
verificado**. Son 3 registros DNS:

1. **Resend → Domains → Add Domain** → `signajob.com`.
2. Copia los 3 registros (1 MX + 2 TXT) en **Cloudflare → DNS → signajob.com**.
3. Resend → **Verify** → espera a verde (minutos u horas).
4. Cambia `EMAIL_FROM` a `SignaJob <noreply@signajob.com>` en Vercel y redespliega.

## 5. Dominio web (5 minutos)

1. Vercel → *Settings → Domains* → añadir `signajob.com`.
2. Copia los registros que indique en **Cloudflare → DNS**.
3. Deja el registro de Vercel en **DNS only** (nube gris) hasta que el certificado
   esté emitido; después puedes activar el proxy naranja si quieres.
4. **`signajob.app`** → Cloudflare → *Rules → Redirect Rules* → todo a
   `https://signajob.com` con **301**.

## 6. Comprobar después del despliegue

- [ ] `https://signajob.com/api/health` responde.
- [ ] La landing carga y "Crear cuenta gratis" lleva a `/registro`.
- [ ] Registro → entra al panel.
- [ ] Crear cliente → presupuesto → convertirlo en parte.
- [ ] Subir una foto, firmar y descargar el albarán **en el móvil**.
- [ ] **La foto sigue ahí tras un redespliegue** (valida el almacenamiento en Postgres).
- [ ] Invitar a alguien: el correo llega **desde tu dominio** y el enlace es `https://signajob.com/...`.
- [ ] Modo obra y PWA: instalar desde **Más**.
- [ ] Lighthouse sobre la URL real.

## 7. Coste estimado

| Escenario | Al mes |
|---|---|
| Beta (2-3 personas, una empresa) | **~20 $** (solo Vercel Pro; con Hobby, 0 $) |
| Primeros clientes (5 empresas, 2 GB de fotos) | **~25-40 $** |
| Crecimiento (50 empresas, 50 GB) | **~60-90 $** (base mayor; los adjuntos en Postgres piden más disco) |

Neon gratis (0,5 GB) da para bastantes meses de beta. Las fotos se comprimen en el
móvil antes de subir (~200-400 KB cada una), así que 0,5 GB son unas 1.500 fotos.

## 8. Riesgos conocidos

| Riesgo | Mitigación |
|---|---|
| `EMAIL_FROM` de pruebas en producción | Verificar dominio antes de invitar a nadie |
| Migraciones olvidadas | Aplicarlas antes del primer uso (paso 1) |
| `cacheComponents` poco probado en Vercel | Probar el recorrido completo; si falla, desactivar esa opción |
| PDF con muchas fotos (memoria y CPU) | Ya se comprimen; si molesta, límite de fotos por albarán |
| Base gratuita que se llena de fotos | Vigilar uso; pasar a plan de pago o mover adjuntos a R2 |

## 9. Avisos internos y push (T-034 y T-035)

Los **avisos internos** (campana de la cabecera) no necesitan configuración: se
activan con la migración `20261217234000_work_order_notices`.

Los **avisos push** necesitan tres variables más en Vercel:

| Variable | Valor |
|---|---|
| `WEB_PUSH_PUBLIC_KEY` | Clave pública de la pareja VAPID |
| `WEB_PUSH_PRIVATE_KEY` | Clave privada de la pareja VAPID |
| `WEB_PUSH_SUBJECT` | Contacto real: `mailto:signajobapp@gmail.com` |

Genera la pareja una sola vez, en una consola privada:

```powershell
npx web-push generate-vapid-keys
```

- La clave privada **no se rota** en cada despliegue; guárdala como secreto.
- Si algún día la cambias, cada dispositivo tendrá que volver a activar los
  avisos desde **Más**.
- Sin estas variables la app funciona igual: la campana de avisos internos
  sigue, y el interruptor de push aparece como «Configuración no disponible».
- El push necesita HTTPS y que la PWA esté instalada en iPhone.

## 10. Cron de conservación de comprobaciones (T-041)

`vercel.json` programa `GET /api/cron/conservacion` a las 03:00 UTC. Necesita
tres variables en Vercel:

| Variable | Valor |
|---|---|
| `CRON_SECRET` | Aleatorio de **32 caracteres o más**, sin espacios. Vercel lo envía como `Authorization: Bearer` |
| `SITE_RETENTION_MODE` | **`simulate`** (no borra nada; solo informa) |
| `SITE_RETENTION_COMPANY_IDS` | Vacío en simulación (todas las empresas). Para revisar una, su ID exacto; varias separadas por comas |

Genera el secreto así y guárdalo solo en Vercel:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- Sin `CRON_SECRET` el cron responde **401**.
- En modo `delete` la lista de empresas **no puede estar vacía**: si lo está, el
  cron responde 503 y no borra nada.
- El modo `delete` es irreversible. Mantén `simulate` hasta revisar el informe
  diario de los registros de Vercel y decidir, empresa por empresa, el plazo de
  conservación.
- Solo borra `site_checks` y `site_privacy_access`. La política de cada empresa
  (`site_policies.enabled`) sigue desactivada y no hay mecanismo para activarla.
- Detalle completo en [T-041](tasks/T-041-conservacion.md).
