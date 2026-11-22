# T-013 — Clientes como CRM

- **Estado:** Terminada (v1)
- **Prioridad:** Alta
- **Fecha de creación:** 2026-11-22
- **Última actualización:** 2026-11-22

## 1. Análisis de partida

Un cliente era **nombre, teléfono, email, dirección y una nota libre**. La lista
buscaba por esos campos y el detalle enseñaba el contacto y sus obras. No había:

- estado de la relación (potencial, activo, inactivo, perdido);
- historial de lo hablado (una llamada o una visita se perdían);
- responsable, origen ni etiquetas para segmentar;
- importes ni actividad reciente;
- ningún aviso de «a este cliente hace meses que no le llamas».

En resumen: era una agenda. Un CRM necesita **saber qué ha pasado, qué toca
ahora y cuánto deja ese cliente**.

## 2. Alcance implementado

**Datos de gestión**

- `status`: potencial, activo, inactivo, perdido.
- `type`: particular, empresa, comunidad, administrador de fincas.
- `nif`, `source` (cómo llegó), `tags` (etiquetas), `ownerId` (responsable).
- Interlocutor: nombre, cargo y teléfono (el administrador de la finca, el
  encargado…).
- `lastContactAt` y `nextFollowUpAt`: último contacto y próximo seguimiento.

**Actividad**

- Tabla `client_notes` con tipo: nota, llamada, visita, correo, WhatsApp.
- Al registrar una llamada, visita, correo o WhatsApp se actualiza
  `lastContactAt` y se limpia el seguimiento. Una nota suelta no cuenta como
  contacto.

**Pantallas**

- Lista: filtros por estado con recuento, búsqueda también por interlocutor,
  estado, tipo, etiquetas, número de obras y partes, días sin contacto y aviso
  cuando toca retomar.
- Ficha: cabecera con estado y etiquetas, cifras (obras, partes, **facturado**
  por líneas de partes completados), acciones rápidas (llamar, email, WhatsApp),
  datos de gestión, cambio de estado, actividad con formulario y cronología,
  obras con su estado y partes recientes con importe.
- Alta y edición con todos los campos y responsable de la empresa.

## 3. Decisiones

- **El dinero sale de las líneas del parte** (T-012), no de un campo aparte: una
  sola fuente de verdad.
- **Un contacto real actualiza el seguimiento; una nota no.** Si no, el aviso de
  «sin contacto» mentiría.
- **La cartera se ordena por nombre** y el aviso de seguimiento se calcula al
  pintar: para 200 clientes sobra y evita una consulta más compleja.

## 4. Validación (evidencia real)

| Prueba | Resultado |
|---|---|
| `lint`, `typecheck`, **149 pruebas**, `build` | Correcto |
| Lista con datos reales | Estado, etiquetas y «Sin contacto hace 39 días» en el HTML |
| Filtro por estado | 200 |
| Ficha con cliente real | Actividad, interlocutor, origen, facturado, obras y partes |
| Edición | 200 |
| Pruebas nuevas | 14: etiquetas, enlace de WhatsApp, días sin contacto y avisos |

**No verificado:** registrar actividad desde la interfaz (el formulario usa una
Server Action, que no se puede lanzar desde la línea de comandos). La lógica está
cubierta por tipos y pruebas, pero falta usarla una vez a mano.

## 5. Fuera de esta versión

- **Personas de contacto múltiples** por cliente (hoy un interlocutor).
- **Embudo de ventas** con etapas y valor potencial.
- **Adjuntos en el cliente** (contratos, planos).
- **Importación desde CSV** y detección de duplicados por teléfono o email.
- **Recordatorios automáticos** de seguimiento por correo (T-009 lo permite).

## 6. Riesgo conocido

`tags` es un array de texto libre: sirve para filtrar visualmente, pero no hay
catálogo de etiquetas, así que dos personas pueden escribir «urgente» y
«Urgente» y quedar separadas. Si se usa de verdad, conviene un catálogo con
sugerencias.

## 7. Vista de la cartera (2026-11-22)

**Decisión:** cifras y avisos en la propia lista, **sin dashboard aparte**.

El motivo: quien entra en Clientes viene con una pregunta concreta («¿a quién
llamo hoy?»). Un dashboard separado es un clic más y se deja de mirar; y con
decenas de clientes un gráfico no cambia decisiones, mientras que una lista de
cinco nombres sí.

**Qué se añadió:**

- Franja de cuatro cifras: activos, potenciales, seguimientos vencidos y
  facturado del mes (suma de líneas de partes completados).
- Bloque **«Requiere tu atención»** con hasta cinco clientes, cada uno con su
  motivo y botón de llamar. Reglas: seguimiento vencido manda; después, activo
  sin contacto hace más de 30 días; después, potencial parado más de 15.
- La regla vive en `lib/clients/domain.ts` (`attentionReason`,
  `sortByAttention`) y se prueba sin base de datos: un cliente aparece **una
  sola vez**, con el motivo más urgente.

**Validado con datos reales:**

| Prueba | Resultado |
|---|---|
| `lint`, `typecheck`, 155 pruebas, `build` | Correcto |
| Lista con aviso forzado | «Requiere tu atención · Comunidad Calle Mayor 12 · Sin contacto hace 59 días · Llamar» |
| Cifras | Activos, potenciales, seguimientos y facturado del mes en el HTML |
