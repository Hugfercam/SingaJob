# SignaJob

**El parte de trabajo que el cliente firma en la obra.**

SignaJob es una aplicación web instalable para pequeñas empresas de reformas, instalaciones y mantenimiento. El técnico documenta el trabajo y recoge la firma en el móvil. Desde la oficina, el equipo sigue cada presupuesto, organiza las visitas y compara el coste de la obra con lo previsto.

**Beta sin coste · Fase 14.4** · [Abrir SignaJob](https://signajob.com) · [Instalación local](#instalacion) · [Guía de pruebas](docs/GUIA_PRUEBAS.md) · [Hoja de ruta](docs/ROADMAP.md)

![Panel Hoy de Taller Olivo con dos partes en curso, tres pendientes, tres completados y avisos para oficina](docs/screenshots/hoy.webp)

*Hoy reúne los partes por estado, la actividad de la semana y los trabajos que requieren atención. Las capturas muestran la aplicación en local con datos ficticios. Las funciones disponibles en cada despliegue dependen de sus migraciones y configuración.*

## Del presupuesto al cierre de obra

### 1. Preparar la visita y hacer seguimiento

En **Clientes → Panel comercial**, administración y encargados pueden ver qué presupuestos esperan respuesta, qué contactos tienen pendientes y quién se ocupa de cada cliente. La ficha reúne interlocutores, notas, oportunidades, obras, partes y documentos.

![Panel comercial con presupuestos próximos a vencer, seguimientos del día y contactos atrasados](docs/screenshots/crm.webp)

- **Embudo de ventas.** Agrupa oportunidades por etapa y muestra el importe en juego.
- **Agenda comercial.** Ofrece vistas diaria y semanal, seguimientos atrasados, filtro por responsable y un resumen push opcional.
- **Presupuestos.** Permite definir líneas, IVA y validez, generar el PDF, enviarlo y convertirlo en parte conservando sus líneas.
- **Seguimiento.** Señala presupuestos sin respuesta desde el séptimo día, próximos a vencer o recién caducados. La oficina puede editar el texto de WhatsApp o correo y confirmar el contacto en el historial.

<details>
<summary>Ver la ficha de cliente, el embudo y la agenda</summary>

![Ficha de Residencial Olivo con presupuestos, próxima visita e historial](docs/screenshots/cliente.webp)

![Embudo comercial con oportunidades ordenadas por etapa e importe](docs/screenshots/embudo.webp)

![Agenda semanal con filtro por responsable y presupuestos para revisar](docs/screenshots/agenda.webp)

</details>

### 2. Trabajar desde el móvil

El técnico abre **Mis partes**, retoma el trabajo en curso y añade materiales, mano de obra y fotos. Las plantillas admiten campos personalizados y listas de comprobación obligatorias. El cliente y el técnico pueden firmar en pantalla antes de completar el parte.

| Trabajo asignado | Parte en curso | Fotos y firmas |
| --- | --- | --- |
| ![Mis partes destaca el montaje de encimera en curso](docs/screenshots/partes.webp) | ![Detalle del montaje con materiales, foto y acceso a la ubicación](docs/screenshots/parte.webp) | ![Foto de la cocina y controles para firmar y completar el parte](docs/screenshots/cierre.webp) |

- **Sin cobertura.** En un parte ya abierto, los cambios compatibles, fotos y firmas quedan en el dispositivo y se reintentan al recuperar la conexión. Conviene revisar la sincronización antes de dar el trabajo por enviado. Generar el PDF y enviar el correo requiere conexión.
- **Jornada.** Permite fichar la entrada y la salida, asociar el turno a un parte y consultar las horas de la semana.
- **Modo obra.** Amplía el texto y los controles táctiles. En **Más → Aplicación** se puede instalar la PWA o consultar los pasos para el dispositivo.

<details>
<summary>Ver el fichaje y la ubicación desde el móvil</summary>

| Jornada | Punto de acceso |
| --- | --- |
| ![Entrada de jornada con selector de parte y horas semanales](docs/screenshots/jornada.webp) | ![Referencia de obra con radio de 100 metros y opción de usar el GPS una vez](docs/screenshots/ubicacion.webp) |

</details>

### 3. Coordinar al equipo y localizar los trabajos

**Hoy → Mapa de obras y partes sueltos** muestra las obras activas y los partes sin obra pendientes o en curso. El contador superior cuenta partes. Una obra puede reunir varios y tener un solo marcador.

![Mapa local con tres puntos validados y una lista de obras y partes todavía sin referencia](docs/screenshots/mapa.webp)

El técnico asignado puede proponer un acceso desde un parte abierto. Puede marcarlo en el mapa o usar el GPS una vez, ajustar el punto y revisar el radio. Administración o un encargado valida o descarta la propuesta. Cada parte vinculado comparte el punto de su obra. Un parte suelto tiene su propia referencia.

**El mapa muestra lugares de trabajo, no la posición en directo del equipo.** Las calles de OpenStreetMap se cargan al solicitarlas y la búsqueda postal necesita un proveedor configurado. La verificación puntual de presencia es independiente y permite continuar sin GPS. Jornada tiene su propio flujo de ubicación.

<details>
<summary>Ver el equipo y los avisos disponibles</summary>

![Tablero de equipo con jornada, carga de trabajo y partes sin asignar](docs/screenshots/equipo.webp)

La oficina recibe avisos de inicio y cierre de partes. Los técnicos reciben sus asignaciones. En **Más → Mis notificaciones**, cada persona elige eventos, campana y avisos push, con horario de silencio para el móvil. El push requiere permiso y activación en cada dispositivo.

</details>

### 4. Entregar documentos con la marca de la empresa

En **Más → Identidad corporativa**, administración configura logotipo, colores, datos fiscales, pago, garantías, validez, agradecimiento y pie. Puede revisar presupuestos, albaranes y correos antes de enviarlos y elegir la apariencia de la zona privada para el equipo.

<details>
<summary>Ver el editor de marca y un albarán de muestra</summary>

![Editor de marca con selector de apariencia y vista previa del presupuesto](docs/screenshots/marca.webp)

![Albarán de muestra de Olivo Reformas con materiales, mano de obra y dos firmas simuladas](docs/screenshots/albaran.webp)

*Ejemplo del generador de PDF con otra identidad de demostración. Los costes internos y las coordenadas de las comprobaciones quedan fuera de los nuevos albaranes.*

</details>

### 5. Saber cuánto margen deja la obra

En **Más → Rentabilidad de obras**, administración y encargados comparan la venta aceptada sin IVA con los costes registrados. La ficha desglosa las desviaciones de mano de obra, materiales, subcontratas y otros gastos.

![Reforma de cocina con 10.000 euros de venta, 8.500 de costes y un 15 % de margen provisional](docs/screenshots/rentabilidad.webp)

En esta cocina se habían previsto **7.500 €** de coste sobre una venta de **10.000 €**. Los 350 € adicionales de mano de obra, 450 € de materiales y 200 € de otros gastos reducen el margen del **25 % previsto al 15 % provisional**.

El cálculo usa la tarifa interna vigente al inicio de cada fichaje cerrado asociado a la obra mediante un parte. Las horas sin obra quedan fuera. Cuando faltan datos esenciales, como una tarifa, la aplicación deja el margen pendiente. El resultado depende de los gastos registrados y no acredita facturación ni cobro.

<details>
<summary>Ver la portada y el acceso a SignaJob</summary>

![Portada de SignaJob con la firma en el móvil y acceso a un albarán](docs/screenshots/landing.webp)

![Acceso al panel con correo, contraseña y recuperación de cuenta](docs/screenshots/acceso.webp)

</details>

## Arquitectura

| Área | Implementación |
| --- | --- |
| Interfaz | Next.js 16 con App Router, React 19, TypeScript y Tailwind CSS 4 |
| Datos | PostgreSQL, Prisma 7 y separación por empresa |
| Acceso | Sesiones, invitaciones, recuperación de contraseña y roles de administrador, encargado y técnico |
| Trabajo sin conexión | Service worker y cola de operaciones en IndexedDB |
| Documentos y avisos | React PDF en servidor, Resend y Web Push |
| Despliegue de referencia | Vercel, Neon y tareas programadas de agenda y conservación |

<a id="instalacion"></a>

## Arrancar en local

Se recomienda **Node.js 24**, npm y una base PostgreSQL de desarrollo independiente. El repositorio incluye `package-lock.json`.

1. Copia [`.env.example`](.env.example) a `.env` si todavía no existe. En PowerShell puedes usar `Copy-Item .env.example .env` y en macOS o Linux, `cp .env.example .env`.
2. Ajusta `DATABASE_URL` a la base de desarrollo y `APP_URL` a `http://localhost:3000`. Mantén las credenciales fuera del repositorio.
3. Instala las dependencias y verifica el destino que muestra Prisma.

```bash
npm ci
npx prisma migrate status
```

4. Si el destino es correcto, aplica las migraciones pendientes y arranca la aplicación.

```bash
npx prisma migrate deploy
npm run dev
```

Abre [localhost:3000](http://localhost:3000). Para probar el flujo completo, crea una empresa de prueba, un cliente, una obra y un parte. Asocia un fichaje al parte y ciérralo para comprobar el coste de las horas.

### Integraciones opcionales

| Función | Configuración |
| --- | --- |
| Acceso a la beta | `BETA_CODES=on` exige código. Consulta [la herramienta de administración](scripts/beta-codes.mts). |
| Correo | `RESEND_API_KEY`, `EMAIL_FROM` y `EMAIL_REPLY_TO`. Consulta la [guía de correo](docs/CORREO.md). |
| Avisos móviles | `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY` y `WEB_PUSH_SUBJECT`. La campana funciona sin push. |
| Agenda y conservación | `CRON_SECRET` protege las [tareas programadas](vercel.json). El borrado se simula por defecto. Revisa [el alcance y la activación por empresa](docs/tasks/T-041-conservacion.md) antes de cambiar `SITE_RETENTION_MODE` o `SITE_RETENTION_COMPANY_IDS`. |
| Búsqueda postal | `NEXT_PUBLIC_SITE_SEARCH_URL` se incorpora al compilar. Usa un proveedor HTTPS autorizado, compatible con Nominatim y CORS. La URL es pública y no admite secretos. [Configuración y privacidad](docs/tasks/T-056-ubicaciones.md). |

## Comprobaciones

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

La [guía de pruebas manuales](docs/GUIA_PRUEBAS.md) complementa las pruebas automatizadas. Antes de publicar, comprueba los permisos por perfil, la reconexión, las notificaciones y el GPS en un móvil físico.

## Orientarse en el repositorio

- [`app/`](app/) contiene las páginas y rutas de API. [`components/`](components/) reúne la interfaz por área y [`lib/`](lib/) las consultas, reglas y acciones.
- [`prisma/`](prisma/) contiene el esquema y las migraciones. Verifica siempre la base de destino antes del [despliegue](docs/DESPLIEGUE.md).
- [Especificación del producto](SIGNAJOB_PROYECTO.md) · [Presentación y guion de demo](docs/PRESENTACION.md) · [Decisiones técnicas](docs/DECISIONS.md)
- [Estado de trabajo](docs/WORK_STATE.md) · [Fichas de tareas](docs/tasks/) · [Plan de mejoras](docs/ROADMAP.md)
