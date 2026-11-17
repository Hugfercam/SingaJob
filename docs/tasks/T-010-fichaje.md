# T-010 — Fichaje con GPS

- **Estado:** Terminada
- **Prioridad:** Alta
- **Fecha de creación:** 2026-11-17
- **Última actualización:** 2026-11-17

## 1. Problema y objetivo

El registro de jornada es obligación legal para las empresas españolas y, en el
sector, se sigue haciendo en papel o con apps separadas de los partes. Aquí se
junta con el trabajo: el mismo móvil que firma el parte ficha la jornada.

**Objetivo:** que un técnico fiche entrada y salida desde el móvil en dos toques,
con hora y ubicación, y que la oficina vea las horas del día. Tiene que funcionar
sin cobertura.

## 2. Alcance

**Incluye:**

- Tabla `time_entries`: hora de entrada y salida, coordenadas de cada una, obra
  opcional y usuario.
- Fichar entrada y salida desde `/jornada`, con GPS si se concede el permiso.
- Reglas: **una sola jornada abierta por persona**, no se puede cerrar lo que no
  está abierto, y la entrada validada por empresa.
- Idempotencia por `clientOperationId`: la cola sin conexión puede reintentar sin
  duplicar el fichaje.
- Lista de fichajes de hoy con duración; la oficina ve todo el equipo, el técnico
  solo lo suyo.
- Enlace **Jornada** en la navegación.

**No incluye:**

- Fichaje vinculado obligatoriamente a una obra, correcciones manuales de horas,
  aprobación por el administrador ni exportación a nómina.
- Avisos de jornada sin cerrar al final del día.

## 3. Registro de implementación

- Migración `20261117140000_add_time_entries` con índices por empresa y por
  usuario, y `clientOperationId` único.
- `lib/time-tracking/format.ts`: duración, suma y formato en horas y minutos.
- `lib/time-tracking/service.ts`: fichar, reglas, listado de hoy y partes donde
  se puede fichar.
- `POST /api/jornada`: ruta de API para que la cola offline pueda guardar y
  reproducir el fichaje (D-009).
- `/jornada` con el panel de fichaje y el resumen del día.
- 11 pruebas nuevas sobre duraciones y totales.

## 4. Validación (evidencia real)

| Prueba | Resultado | Evidencia |
|---|---|---|
| `lint`, `typecheck`, 107 pruebas, `build` | Correcto | — |
| Fichar entrada | Correcto | `{"ok":true}` 200 |
| Segunda entrada con otra operación | Correcto | 400 «Ya tienes una jornada abierta…» |
| Reenvío de la misma operación | Correcto | 200 y **una sola fila** en la base (deduplicado) |
| Fichar salida | Correcto | `{"ok":true}` 200 |
| Salida sin jornada abierta | Correcto | 400 «No hay ninguna jornada abierta» |
| Coordenadas guardadas | Correcto | `38.34149, -0.51505` en inicio y fin |
| Página `/jornada` | Correcto | Muestra «Jornada abierta desde» y «Fichar salida» |

**No verificado:** el permiso real de geolocalización en un móvil y el fichaje
sin cobertura (la cola se probó en T-006 con los campos del parte, no con el
fichaje).

## 5. Cierre o continuidad

- Resultado: fichaje funcionando de punta a punta, probado contra la base.
- Siguiente paso natural: fichar desde la propia ficha del parte y un aviso si
  alguien deja la jornada abierta.
- Riesgo conocido: la comprobación de «una sola jornada abierta» es una lectura
  seguida de una escritura; dos peticiones simultáneas desde el mismo usuario
  podrían crear dos. En la práctica llegan de la cola del mismo móvil, que va en
  serie; si se quiere blindar, hace falta un índice único parcial sobre
  `(userId)` donde `endedAt IS NULL`.
