# T-015 — Tablero de equipo: carga y asignación

- **Estado:** Terminada
- **Prioridad:** Media-alta
- **Fecha de creación:** 2026-11-22
- **Última actualización:** 2026-11-22

## 1. Problema y objetivo

`/equipo` era una lista de personas e invitaciones: no decía **quién está
trabajando ahora**, **cuánto lleva esta semana** ni **qué trabajo está sin
dueño**. Repartir el trabajo se hacía de cabeza, y los partes sin asignar solo se
descubrían entrando en el panel.

**Objetivo:** una pantalla que responda de un vistazo a esas tres preguntas y
permita asignar sin salir de ella.

## 2. Alcance

**Incluye:**

- Cuatro cifras: personas activas, partes abiertos, partes **sin asignar** y
  horas fichadas esta semana.
- Bloque **«Sin asignar»** con selector de técnico y asignación en un toque.
- **Tarjeta por persona**: si está fichada y desde cuándo, partes abiertos (con
  estado), completados esta semana, horas fichadas y especialidades.
- **Especialidades** editables por persona (etiquetas), para repartir mejor.
- Asignación también desde **la ficha del parte**, que es donde se echa en falta
  cuando cambias de técnico a mitad de trabajo.

**No incluye:**

- Vacaciones y ausencias, ni calendario de disponibilidad.
- Planificación por días («el martes Nuria va aquí»).
- Productividad por persona: no se mide trabajo por hora.

## 3. Decisiones

- **No es un CRM ni un dashboard de gráficas**: es un tablero de acción. Con 3-10
  personas, un gráfico de horas no dice a quién asignar; una tarjeta con sus
  partes abiertos, sí.
- **Se calcula al pintar** en vez de mantener contadores: una semana de fichajes
  y decenas de partes se agregan en memoria y nunca se desincroniza.
- **Las horas son las fichadas** (T-010), no una estimación. Si no se ficha, la
  cifra lo refleja.
- **Asignar es de oficina**: repartir trabajo es una decisión de gestión.

## 4. Validación (evidencia real)

| Prueba | Resultado |
|---|---|
| `lint`, `typecheck`, **170 pruebas**, `build` | Correcto |
| Tablero con datos reales | «Carga por persona», «Sin asignar», «Fichado desde», horas de la semana y especialidades en el HTML |
| Asignación desde el parte | Un parte abierto muestra «Técnico asignado»; uno completado **no** lo muestra |
| Selección de técnico | El desplegable del bloque «sin asignar» aparece con el hueco «Elegir técnico» |

**No verificado:** pulsar «Asignar» y guardar especialidades desde la interfaz
(Server Actions que no se pueden lanzar desde la línea de comandos). La lógica es
una actualización simple filtrada por empresa.

## 5. Cierre o continuidad

- Siguiente paso natural: disponibilidad (vacaciones) y planificación por días.
- Riesgo: las especialidades son texto libre, igual que las etiquetas de
  cliente; si se usan mucho, conviene un catálogo.

## 6. Contacto directo con el empleado (2026-11-22)

**Añadido:** el usuario gana `phone` (migración `20261122130000`) y la tarjeta
del equipo lleva botones para **WhatsApp**, **llamar** y **email**, más el
teléfono a la vista. El mismo formulario que guarda las especialidades guarda el
teléfono.

**Detalle técnico:** el enlace de WhatsApp se construye con `lib/domain/phone.ts`
(antes vivía en el dominio de clientes), que normaliza espacios, guiones y añade
el prefijo 34 cuando el número tiene nueve cifras.

**Validado:**

| Prueba | Resultado |
|---|---|
| `lint`, `typecheck`, **175 pruebas**, `build` | Correcto |
| Tarjeta con teléfono real | En el HTML: «WhatsApp», `wa.me/34612345678`, «Llamar», `tel:612345678`, «Email» y el teléfono |
| Pruebas nuevas | 5: enlaces `tel:` y de WhatsApp, con prefijo y sin inventar |

**No verificado:** abrir WhatsApp desde el móvil (requiere un dispositivo real).

**Pendiente:** la comunicación inversa (que el técnico vea el teléfono de su jefe
desde **Más**) y avisos automáticos al asignar un parte.
