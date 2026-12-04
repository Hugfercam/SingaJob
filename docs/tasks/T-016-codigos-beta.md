# T-016 — Códigos de acceso para la beta cerrada

- **Estado:** Terminada
- **Prioridad:** Alta (bloquea abrir la beta)
- **Fecha:** 2026-12-04

## 1. Problema y objetivo

Abrir la beta sin control significa que cualquiera que encuentre la URL puede
crear una empresa. Se quiere una **beta cerrada**: cinco empresas, cinco códigos,
y nadie más dentro.

**Objetivo:** exigir un código de acceso al registrarse y al entrar, gestionable y
revocable sin desplegar.

## 2. Alcance

**Incluye:**

- Tabla `beta_access_codes` con hash del código, etiqueta, tope de usos, estado y
  caducidad opcional.
- Códigos con formato `SIGNA-XXXX-XXXX`, sin letras que se confunden al dictarlos.
- Casilla **«Código de acceso»** en `/login` y en `/registro`, solo cuando la
  puerta está activa.
- Interruptor `BETA_CODES=on`: apagado, la app funciona como una beta abierta.
- Límite de intentos propio para el código, separado del de la contraseña.
- Script `npm run beta:codes` para crear, listar, revocar y activar/desactivar.

**No incluye:**

- Panel de gestión de códigos dentro de la app (se hace por consola).
- Códigos por persona.
- Lista de espera ni invitaciones automáticas al terminar la beta.

## 3. Decisiones

- **El código es de empresa, no de persona**: el dueño lo comparte con su equipo.
  Así cinco códigos significan cinco empresas, y el alta de empleados sigue
  pasando por la invitación, que ya estaba resuelta.
- **Se guarda el hash, no el código.** Si se filtra la base no se pueden usar.
  El código se muestra una sola vez al crearlo.
- **El tope de usos cuenta altas, no accesos.** Un código con tope 1 permite
  registrar una empresa y que su equipo entre las veces que haga falta.
- **El código se comprueba antes que la contraseña**, para que sin código no se
  pueda ni tantear contraseñas.
- **Interruptor por variable de entorno** en lugar de una pantalla de
  administración: encenderlo o apagarlo no requiere desplegar código, solo
  cambiar la variable y redesplegar.

## 4. Validación

| Prueba | Resultado |
|---|---|
| `typecheck`, `lint` | Correcto |
| **187 pruebas** | Pasan (12 nuevas del módulo de códigos) |
| Generación de 5 códigos con el script | Creados y listados en la base |
| Listado sin exponer códigos | Muestra id, etiqueta, usos y estado, nunca el código |
| `/login` con `BETA_CODES=on` | Contiene «Código de acceso», el ejemplo de formato y la nota de beta |
| `/registro` con `BETA_CODES=on` | Igual |
| `/login` con la puerta apagada | No se muestra la casilla (misma condición que el resto de la puerta) |

**No verificado:** el recorrido completo desde la interfaz (enviar el formulario
con un código válido y con uno inválido), porque el navegador de pruebas no
escribe en campos de contraseña. La comprobación de la base
(`checkBetaCode`/`redeemBetaCode`) no tiene prueba automática: se apoya en la
lógica pura, que sí está probada.

## 5. Puesta en marcha

1. **Migrar producción**: `npx prisma migrate deploy` contra Neon.
2. **Crear los cinco códigos** apuntando a producción y **apuntarlos**:
   ```powershell
   $env:DATABASE_URL="<cadena de Neon>"
   npm run beta:codes -- --count 5 --labels "Empresa 1;Empresa 2;..."
   ```
3. **Activar la puerta**: `BETA_CODES=on` en Vercel → redeploy.
4. Comprobar que `/registro` pide el código y que sin él no deja crear empresa.

Para revocar: `npm run beta:codes -- --revoke <id>`.

## 6. Ampliación: empresa admitida, equipo sin código

**Pedido:** que el equipo no tenga que escribir el código en cada acceso.

**Cambio:** `companies.betaAdmittedAt` se rellena al crear la empresa con un
código. En el acceso, `needsBetaCodeOnLogin` decide: se pide código solo si la
puerta está activa y la empresa no está admitida. El campo aparece en el
formulario **después** de que el servidor lo indique, así que quien ya está
dentro no lo ve nunca.

**Migración:** `20261204094500_company_beta_admitted`, que además marca como
admitidas las empresas existentes.

**Validado:** `typecheck`, `lint`, **190 pruebas** (3 nuevas de
`needsBetaCodeOnLogin`) y `build`. `/login` y `/registro` siguen dinámicas.
