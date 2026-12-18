# SignaJob

**El parte de trabajo que el cliente firma en el momento.**

PWA para pequeñas empresas de reforma, instalaciones y mantenimiento. El técnico
hace el parte desde el móvil, el cliente firma en pantalla y el albarán en PDF
sale solo. Con o sin cobertura.

- **En producción:** [singa-job.vercel.app](https://singa-job.vercel.app) · dominio propio `signajob.com` en configuración
- **Estado:** beta abierta, sin precio
- **Especificación:** [SIGNAJOB_PROYECTO.md](SIGNAJOB_PROYECTO.md) · **Decisiones:** [docs/DECISIONS.md](docs/DECISIONS.md) · **Estado real:** [docs/WORK_STATE.md](docs/WORK_STATE.md)

---

## Capturas

![Panel "Hoy" con cifras, avisos y actividad de la semana](docs/screenshots/hoy.webp)

*El panel de la oficina: qué hay abierto, qué requiere atención y cómo va la semana.*

![Parte con materiales, foto del trabajo y firma del cliente](docs/screenshots/parte.webp)

*Un parte en curso: materiales con importe, foto del trabajo y firma del cliente.*

![Tablero de equipo con carga por persona](docs/screenshots/equipo.webp)

*Equipo: quién está trabajando, qué lleva encima y sus especialidades.*

![Landing de SignaJob](docs/screenshots/landing.webp)

*Portada de SignaJob con una ilustración fotográfica y un albarán de ejemplo.*

![Pantalla de acceso](docs/screenshots/acceso.webp)

*Acceso, con recuperación de contraseña por enlace.*

## El problema

Una empresa de ocho personas no necesita un ERP: necesita que el parte se cierre
en la obra.

- Los partes van en papel y se pierden, o se mandan por WhatsApp y nadie los encuentra.
- Sin firma del cliente, cobrar un extra se convierte en una discusión.
- Las horas se discuten a final de mes porque nadie sabe cuánto trabajó cada uno.
- El jefe no sabe cómo va el mes hasta que es tarde.
- Y en un sótano no hay cobertura.

## Lo que hace

### Campo (móvil del técnico)

| Función | Detalle |
|---|---|
| **Partes** | Los suyos, ordenados, con estado visible y botón grande para empezar y completar |
| **Plantillas** | Campos tipados por tipo de trabajo: texto, número, fecha, sí/no, selección y **checklist** |
| **Checklist** | Progreso en vivo («3 de 6»), casillas en el PDF y opción de **no dejar completar** si falta un punto |
| **Fotos** | Desde la cámara, comprimidas en el dispositivo antes de subir |
| **Ubicación** | Se guarda al empezar y al terminar; nunca de forma continua |
| **Firmas** | Cliente y técnico, con nombre y fecha debajo |
| **Albarán PDF** | Cabecera con CIF y dirección, campos, fotos y firmas. Sin coordenadas del técnico |
| **Materiales e importes** | Líneas de material y mano de obra con cantidad y precio, total al instante |
| **Jornada** | Fichaje de entrada y salida con hora y ubicación; resumen del día |
| **Sin conexión** | Los cambios se guardan en el dispositivo y suben solos al recuperar la red |
| **Modo obra** | Agranda tipografía y controles para trabajar con guantes o al sol |

### Oficina (panel)

| Función | Detalle |
|---|---|
| **Hoy** | Cifras del día, avisos accionables (sin asignar, parados, sin firma) y actividad de la semana |
| **Clientes (CRM)** | Estado, tipo, etiquetas, responsable, interlocutor, actividad con historial y avisos de seguimiento |
| **Presupuestos** | Líneas, IVA, validez, estados (borrador → enviado → aceptado/rechazado), PDF y envío al cliente, y **conversión en parte** con las mismas líneas |
| **Equipo** | Carga por persona, quién está fichado, partes abiertos, especialidades, contacto por WhatsApp/llamada/email y asignación en un toque |
| **Clientes y obras** | Alta, búsqueda, estado de cada obra |

### Transversal

- **Multi-empresa**: cada empresa ve solo lo suyo, comprobado en cada consulta.
- **Roles**: administrador, encargado y técnico, con permisos distintos.
- **Invitaciones por email** con enlace de un solo uso, y recuperación de contraseña con caducidad.
- **PWA instalable** con botón dentro de la app.
- **Accesibilidad**: contraste AA verificado con la fórmula WCAG, objetivos de 44 px (56 en modo obra), teclado y `prefers-reduced-motion`.

## Stack

| Pieza | Elección |
|---|---|
| Aplicación | Next.js 16 (App Router) + React 19 + TypeScript |
| Estilos | Tailwind 4 con tokens propios |
| Base de datos | PostgreSQL + Prisma 7 |
| PDF | React PDF, en servidor |
| Correo | Resend (adaptador propio, sin SDK) |
| Sin conexión | Cola en IndexedDB + service worker |
| Despliegue | Vercel + Neon |

Decisiones y alternativas descartadas: [docs/DECISIONS.md](docs/DECISIONS.md) (D-001 a D-015).

## Arrancar en local

```bash
# 1. Dependencias
npm install

# 2. Variables de entorno (copiar y rellenar)
cp .env.example .env

# 3. Base de datos
npx prisma migrate deploy

# 4. Desarrollo
npm run dev
```

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | PostgreSQL |
| `APP_URL` | URL pública; se usa en los enlaces de los correos |
| `RESEND_API_KEY` | Enviar correo (sin ella, la app funciona y las invitaciones dan el enlace copiable) |
| `EMAIL_FROM` | Remitente, del dominio verificado en Resend |
| `EMAIL_REPLY_TO` | Dónde llegan las respuestas |

Detalle en [.env.example](.env.example) y [docs/CORREO.md](docs/CORREO.md).

## Comprobar

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # 175 pruebas (Vitest)
npm run build       # compilación de producción
```

## Estructura

```
app/
  (app)/           área privada: panel, partes, clientes, presupuestos, equipo, jornada
  api/             rutas de API (adjuntos, PDF, envío, fichaje)
  login, registro, recuperar, invitacion
components/        UI por dominio + sistema de diseño (ui/)
lib/               dominio, consultas y acciones por área
prisma/            esquema y migraciones
docs/              decisiones, estado, fichas de tarea, guías
```

## Documentación

- [Presentación del producto](docs/PRESENTACION.md) — pitches, guion de demo y preguntas frecuentes
- [Guía de pruebas manuales](docs/GUIA_PRUEBAS.md)
- [Despliegue](docs/DESPLIEGUE.md) · [Correo](docs/CORREO.md)
- [Roadmap e ideas aprobadas](docs/ROADMAP.md)
- [Fichas de tarea](docs/tasks/) (T-001 a T-015)

## Lo que falta

- **Aviso legal y privacidad** para publicar la landing.
- **Avisos automáticos** por correo (parte cerrado sin firma, resumen diario).
- **Push**, cuando la app esté instalada por los técnicos.
- **Presupuesto → obra** (hoy se convierte directamente en parte).
- Importar clientes desde CSV, vacaciones y ausencias, facturación.

Roadmap completo en [docs/ROADMAP.md](docs/ROADMAP.md).

## Notas

- Proyecto privado, en beta. Sin precio mientras se pule con las primeras empresas.
- Las capturas se añadirán cuando el diseño esté cerrado.
- `README.md` describe el producto; el estado verificado está en
  [docs/WORK_STATE.md](docs/WORK_STATE.md). No se presentan deseos como
  funcionalidades disponibles.
