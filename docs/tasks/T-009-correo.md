# T-009 — Correo transaccional con Resend

- **Estado:** En curso — envío verificado, falta dominio propio y recuperación
- **Prioridad:** Media
- **Fecha de creación:** 2026-11-15
- **Última actualización:** 2026-11-15

## 1. Problema y objetivo

Las invitaciones se compartían copiando un enlace a mano y recuperar la
contraseña dependía de un script en el servidor. Sin correo propio, el producto
no puede crecer: ni se invita con comodidad, ni se recupera una cuenta, ni se
manda el albarán al cliente.

**Objetivo:** enviar correos transaccionales desde el dominio propio, con
plantillas de la identidad del producto y sin bloquear la aplicación cuando el
servicio no esté configurado.

## 2. Alcance

**Incluye:**

- Adaptador de envío (`lib/email/client.ts`) hablando con Resend por `fetch`,
  sin dependencias nuevas.
- Plantillas de invitación y recuperación de contraseña, en HTML y texto, con
  escape de todo lo que viene de fuera.
- Envío de la invitación desde **Equipo**, con el enlace copiable como respaldo.
- Mensajes de error que dicen el motivo real que devuelve Resend.

**No incluye (aún):**

- Flujo completo de recuperación de contraseña (ruta, token y formulario).
- Envío del albarán al cliente desde el parte.
- Correos de aviso (parte asignado, parte completado).

## 3. Configuración

| Variable | Valor |
|---|---|
| `APP_URL` | `http://localhost:3000` en local · `https://signajob.com` en producción |
| `RESEND_API_KEY` | Clave de Resend |
| `EMAIL_FROM` | `SignaJob <noreply@signajob.com>` (dominio verificado) |
| `EMAIL_REPLY_TO` | `signajobapp@gmail.com` |

Guía detallada y errores típicos: [docs/CORREO.md](../CORREO.md).

## 4. Registro de implementación

- `lib/email/html.ts`: escape de HTML.
- `lib/email/templates.ts`: invitación y recuperación, con texto plano
  alternativo.
- `lib/email/client.ts`: envío por `fetch`; sin clave devuelve
  `not_configured` en lugar de fallar.
- `lib/invitations/actions.ts`: envía la invitación y explica en pantalla el
  resultado. Sin `APP_URL` no intenta enviar (no puede construir un enlace
  absoluto) y deja el enlace copiable.
- 8 pruebas nuevas sobre las plantillas y el escape.

## 5. Validación (evidencia real)

| Prueba / comando | Resultado | Evidencia |
|---|---|---|
| `npm test` | Correcto | 89 pruebas |
| `npm run typecheck` / `lint` / `build` | Correcto | — |
| **Envío real** | **Correcto** | Correo recibido en Gmail desde `onboarding@resend.dev` con la plantilla correcta (15/11/2026) |
| Dominio propio | **Pendiente** | Resend rechaza `signajob.com` y `signajob.app`: sin verificar. Se probó con el remitente de pruebas |
| Enlaces del correo | **Aviso** | Apuntan a `http://localhost:3000`: no sirven para terceros hasta el despliegue |

## 6. Cierre o continuidad

- Siguiente paso: verificar `signajob.com` en Resend y cambiar `EMAIL_FROM`.
- Después: flujo de recuperación de contraseña (el que más falta hace) y envío
  del albarán al cliente.
- Bloqueo real: los enlaces útiles dependen del despliegue.
