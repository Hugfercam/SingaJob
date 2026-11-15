# Despliegue en Vercel — guía y coste

- **Estado:** Guía preparada; falta elegir dónde se guardan las fotos y firmas
- **Fecha:** 2026-11-15

## 1. Por qué Vercel y qué hay que cambiar

El proyecto es Next.js 16 con Prisma y PostgreSQL: en Vercel funciona **casi tal
cual**. Hay una excepción que no se puede ignorar:

> **Los adjuntos están en disco (`data/attachments`) y en Vercel el disco es
> efímero.** Cada despliegue o reinicio los borra. Las fotos y las firmas
> desaparecerían.

Hay que cambiar el adaptador de almacenamiento (para eso se aisló en
`lib/attachments/storage.ts`). Tres opciones, con impacto distinto en coste:

| Opción | Cómo | Coste para la beta | Cuándo tiene sentido |
|---|---|---|---|
| **Postgres (bytea)** | Las fotos van a la misma base de datos | 0 € extra | La beta: cero cuentas nuevas, privado por construcción, respaldo junto al resto |
| **Vercel Blob** | Servicio de objetos de Vercel | ~0,02 $/GB/mes + transferencia | Si las fotos crecen y no se quiere tocar la base |
| **Cloudflare R2** | Objetos en Cloudflare (ya tienes la cuenta) | **10 GB gratis**, luego 0,015 $/GB/mes, **sin coste de salida** | Cuando haya volumen: es la más barata a medio plazo |

**Decidido (2026-11-15): Postgres para la beta.** Implementado y probado: los
adjuntos se guardan en la tabla `attachment_files` (`bytea`) y se leen por la
misma ruta con sesión. Verificado con una subida real: 831 bytes en la base y
lectura 200 del mismo archivo.

Cuando las fotos pasen de ~2 GB se cambia a R2 reimplementando tres funciones de
`lib/attachments/storage.ts`, sin tocar la aplicación.

## 2. Coste estimado

> Precios de referencia a fecha de esta guía; conviene confirmarlos en las webs
> oficiales antes de contratar.

| Servicio | Plan | Coste |
|---|---|---|
| **Vercel** | Hobby | 0 € — **no permite uso comercial** |
| | **Pro** | ~20 $/mes por *persona que despliega* (no por usuario de la app) |
| **Postgres** | Neon gratuito (0,5 GB) | 0 € |
| | Neon de pago / Supabase Pro | ~19-25 $/mes |
| **Resend** | Gratis (3.000 correos/mes, 100/día) | 0 € |
| **Dominio** | Ya registrado en Cloudflare | ya pagado |
| **Adjuntos** | Postgres o R2 | 0 € al principio |

**Escenarios:**

| Momento | Mensual |
|---|---|
| Beta con 2-3 personas y un puñado de partes | **~20 $** (solo Vercel Pro) |
| Primeros clientes: 5 empresas, 20 usuarios, 2 GB de fotos | **~25-40 $** (Pro + Postgres de pago o R2 + algún envío) |
| Crecimiento: 50 empresas, 50 GB de fotos | **~60-90 $** (Pro + base mayor + R2) |

**El aviso importante:** el plan Hobby de Vercel es **gratuito pero no admite uso
comercial**. Para un producto que cobra o que usan clientes, hay que ir a Pro.
Si se quiere evitar esa cuota, la alternativa es un VPS pequeño (~5-10 €/mes) con
Docker, pero eso lo mantienes tú.

## 3. Pasos

### 3.1. Antes de desplegar

1. Elegir el almacenamiento de adjuntos (sección 1) e implementarlo.
2. Cambiar `APP_URL` a `https://signajob.com`.
3. Verificar `signajob.com` en Resend y poner `EMAIL_FROM` con ese dominio.
4. Tener la base de datos de producción creada (Neon o Supabase) y su
   `DATABASE_URL` con `?sslmode=require`.

### 3.2. En Vercel

1. Crear cuenta y conectar GitHub (el repositorio es privado: Vercel pide
   permiso solo para ese repo).
2. **Add New → Project → Import** `Hugfercam/SingaJob`.
3. Framework: **Next.js** (se detecta solo). Build: `next build` (el
   `postinstall` ya ejecuta `prisma generate`).
4. **Environment Variables** (Production):
   - `DATABASE_URL`
   - `APP_URL=https://signajob.com`
   - `RESEND_API_KEY`
   - `EMAIL_FROM=SignaJob <noreply@signajob.com>`
   - `EMAIL_REPLY_TO=signajobapp@gmail.com`
   - Las del almacenamiento que se elija
5. **Deploy**. El primer despliegue fallará si faltan migraciones: hay que
   aplicarlas (3.3).

### 3.3. Migraciones

Una sola vez, desde local apuntando a la base de producción:

```powershell
$env:DATABASE_URL="postgresql://...@...neon.tech/neondb?sslmode=require"
npx prisma migrate deploy
```

No conviene meterlas en el build: si dos despliegues coinciden, se pisan.

### 3.4. Dominio

1. Vercel → Project → **Settings → Domains** → añadir `signajob.com`.
2. Vercel indica los registros; se copian en **Cloudflare → DNS**.
3. En Cloudflare, el registro de Vercel debe quedar en **DNS only** (nube gris)
   al principio, para que el certificado se emita sin interferencias.
4. Añadir también `www` si se quiere, redirigiendo al dominio principal.
5. **Redirección de `signajob.app`** (Cloudflare → Rules → Redirect Rules) a
   `https://signajob.com`, 301.

### 3.5. Comprobaciones después del despliegue

- [ ] `https://signajob.com/api/health` responde.
- [ ] La landing carga y el botón lleva a `/registro`.
- [ ] Registro, login y logout.
- [ ] Crear cliente, obra, plantilla y parte.
- [ ] Subir una foto y firmar; comprobar que **sobreviven a un redeploy** (esto
      valida el almacenamiento).
- [ ] Descargar el albarán en PDF.
- [ ] Invitar por email y que el enlace apunte a `signajob.com`.
- [ ] Modo sin conexión: guardar un parte sin red y recuperarlo.
- [ ] Lighthouse sobre la URL real.

## 4. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Adjuntos en disco efímero | **Pérdida de fotos y firmas** | Implementar el almacenamiento antes de abrir |
| Migraciones olvidadas | La app arranca y falla | Aplicarlas antes del primer uso y documentarlo |
| `cacheComponents` poco probado en Vercel | Errores raros de renderizado | Probar el recorrido completo; si falla, desactivar esa opción |
| PDF con React PDF (memoria y CPU) | Timeout en partes con muchas fotos | Límite de fotos por albarán (ya se comprimen) |
| Plan Hobby para uso comercial | Incumplimiento de licencia | Pasar a Pro antes de abrirlo a clientes |
| Base gratuita que se queda pequeña | La app deja de escribir | Vigilar el uso; plan de pago o R2 para las fotos |

## 5. Lo que falta para poder desplegar

1. **Implementar el almacenamiento elegido** (bloqueante).
2. **Textos legales** (aviso legal y privacidad) con razón social y NIF.
3. Crear la base de datos de producción.
4. Verificar el dominio en Resend.
