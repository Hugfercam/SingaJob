# Guía: activar el correo de SignaJob

Resumen en una frase: **Cloudflare no va en el `.env`**. Cloudflare solo sirve
para pegar unos registros DNS en su panel. Las claves que van en `.env` son de
Resend, no de Cloudflare.

## Qué va en `.env`

| Variable | Valor | De dónde sale |
|---|---|---|
| `APP_URL` | `http://localhost:3000` en local · `https://signajob.com` en producción | Se escribe a mano |
| `RESEND_API_KEY` | `re_...` | Resend → API Keys |
| `EMAIL_FROM` | `SignaJob <noreply@signajob.com>` | Se escribe a mano |
| `EMAIL_REPLY_TO` | `signajobapp@gmail.com` | Se escribe a mano |

Nada más. El token de Cloudflare **no hace falta** para el correo: si algún día
se usa, será para tareas de administración (DNS o despliegue), no para enviar.

## Paso a paso

1. **Resend** → crear cuenta → *Domains* → **Add Domain** → `signajob.com`.
2. Resend muestra tres registros: uno **MX** y dos **TXT** (SPF y DKIM). Se
   copian tal cual.
3. **Cloudflare** → zona `signajob.com` → **DNS** → **Add record** para cada uno.
   - En el registro MX, si Cloudflare pide prioridad, se usa la que indique Resend.
   - Los TXT llevan un nombre tipo `resend._domainkey` y un valor largo: se pega
     entero, sin cortar.
4. Volver a Resend y pulsar **Verify**. Suele tardar entre unos minutos y unas
   horas; el DNS no es instantáneo.
5. Cuando Resend diga **Verified**, avisar. A partir de ahí el envío funciona.

## Cómo saber que está bien

- Resend marca el dominio en verde.
- Si el envío falla con «domain is not verified», faltan registros o aún no han
  propagado.

## Qué falta además del dominio

El código de envío (`lib/email/`) todavía no existe: está pendiente de escribir.
Mientras no esté, las invitaciones siguen funcionando con el enlace copiable y
no se envía ningún correo.

## Redirección de `signajob.app` (no es correo)

Cuando se despliegue: **Rules → Redirect Rules** en `signajob.app`, todo a
`https://signajob.com` con 301. Eso es independiente del correo y tampoco
necesita ninguna clave.

## Ojo: dos cosas que se confunden

| | Cloudflare Email Routing | Verificación en Resend |
|---|---|---|
| Sirve para | **Recibir**: `hola@signajob.com` llega a tu Gmail | **Enviar** desde `noreply@signajob.com` |
| Dónde se configura | Panel de Cloudflare → Email Routing | Panel de Resend → Domains → DNS |
| Registros que usa | MX apuntando a Cloudflare | MX + TXT (SPF y DKIM) propios de Resend |
| Efecto sobre el otro | **Ninguno** | **Ninguno** |

Tener el correo entrante montado en Cloudflare **no** verifica el dominio para
enviar. Son sistemas separados.

## Probar sin dominio verificado

Resend permite enviar sin verificar con dos condiciones:

- remitente `onboarding@resend.dev`
- destinatario la propia cuenta de Resend

Es solo para comprobar que el código envía. Vale para una prueba, no para uso
real.

## Errores típicos y qué significan

| Mensaje de Resend | Causa |
|---|---|
| `The X domain is not verified` | El dominio del remitente no está verificado en Resend |
| `Domain is not verified yet` | Los registros están puestos pero no han propagado |
| `API key is restricted` | La clave tiene limitado el dominio de envío |
