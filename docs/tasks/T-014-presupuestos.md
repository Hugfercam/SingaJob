# T-014 — Presupuestos

- **Estado:** En curso — datos, pantallas y conversión hechos; faltan PDF y envío
- **Prioridad:** Alta
- **Fecha de creación:** 2026-11-22
- **Última actualización:** 2026-11-22

## 1. Problema y objetivo

El ciclo comercial terminaba en el parte: no había forma de **presupuestar antes**
de empezar. El presupuesto se hace en Word o Excel, se manda por correo y luego
se copia a mano al parte, con lo que los importes dejan de cuadrar.

**Objetivo:** presupuestar con las mismas líneas que usa el parte, guardar el
estado de la negociación y convertir el presupuesto aceptado en parte **sin
copiar nada a mano**.

## 2. Alcance

**Incluido en esta entrega:**

- Tabla `quotes` con número correlativo por empresa y año (`2026-001`), estado,
  validez, IVA por presupuesto y notas.
- Tabla `quote_lines` con el mismo formato que las líneas del parte.
- Lista con filtros por estado, importe total y aviso de caducado.
- Alta con cliente, obra opcional, título, validez e IVA.
- Ficha con líneas, subtotal, IVA y total; alta y borrado de líneas mientras el
  presupuesto siga abierto.
- Estados: borrador → enviado → aceptado o rechazado, con fecha de envío y de
  decisión.
- **Conversión en parte**: crea el parte con las mismas líneas y enlaza ambos
  documentos. Si ya se convirtió, abre el parte en vez de duplicarlo.
- Un presupuesto aceptado o rechazado **deja de ser editable**.
- Un presupuesto aceptado **no caduca** aunque pase la fecha: la fecha era para
  decidir, no para perder el acuerdo.

**Pendiente (siguiente entrega):**

- **PDF del presupuesto** y envío al cliente por correo (el módulo de correo ya
  existe y acepta adjuntos).
- Editar los datos del presupuesto (título, validez, IVA) después de crearlo.
- Duplicar un presupuesto («como el del baño, con precios de hoy»).
- Plantillas de partidas frecuentes y autocompletar precios (ver ROADMAP).

## 3. Decisiones

- **Los importes no se guardan**: se calculan desde las líneas y el IVA. Un
  subtotal almacenado se desincroniza en cuanto alguien borra una línea.
- **El número es correlativo por empresa y año**, calculado al crear con
  reintento si dos personas coinciden.
- **Solo se puede convertir un presupuesto aceptado.** Convertir un borrador
  crearía trabajo que el cliente no ha aprobado.
- **El parte hereda las líneas** para que el albarán y el presupuesto cuadren.

## 4. Validación (evidencia real)

| Prueba | Resultado |
|---|---|
| `lint`, `typecheck`, **165 pruebas**, `build` | Correcto |
| Lista con presupuesto real | Número `2026-001`, título y total **335,65 €** |
| Ficha | Líneas, subtotal **277,40**, IVA **58,25**, total **335,65** |
| Estado aceptado | Aparece «Convertir en parte» y **las líneas dejan de ser editables** |
| Alta | `/presupuestos/nuevo` responde 200 |

**No verificado:** crear un presupuesto y convertirlo desde la interfaz (son
Server Actions que no se pueden lanzar desde la línea de comandos). La lógica de
totales y caducidad está cubierta por 9 pruebas; la conversión está escrita pero
falta usarla una vez a mano.

## 5. Cierre o continuidad

- Siguiente paso: PDF del presupuesto y envío al cliente, reutilizando
  `lib/pdf/` y `lib/email/`.
- Después: duplicar presupuesto y convertir presupuesto en obra (hoy crea el
  parte directamente).
