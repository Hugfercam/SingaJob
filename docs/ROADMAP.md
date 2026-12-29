# Roadmap y ideas aprobadas

Registro de lo que está decidido para más adelante, para no perderlo entre
sesiones. No es una promesa de fechas: es una lista de intenciones aprobadas.

## Orden inmediato

1. ~~**Logo y paleta.**~~ Hecho: paleta del logo aplicada (D-011), logotipo con
   versiones transparente y clara, e integrado en la landing, el acceso, el
   registro, la cabecera de la app y los iconos de la PWA.
2. **T-008 — Landing pública.** Ficha creada en `docs/tasks/T-008-landing.md`.
   Referencia: la landing de otro proyecto del usuario ("e Tierra"). Debe ser
   igual o mejor, con la identidad del producto.
3. **Despliegue en Vercel** con guía y coste en [DESPLIEGUE.md](DESPLIEGUE.md).
   Bloqueante antes de abrirlo: sacar los adjuntos del disco.
4. **Lighthouse** sobre la compilación de producción, con el diseño cerrado.

## Aprobado para después (2026-11-15)

Referencia visual aportada por el usuario (panel de Clove). La intención es
**adoptar la densidad y la variedad de bloques manteniendo nuestra identidad**
—papel cálido, tinta y verde profundo—, no copiar el estilo ajeno.

### Calendario de trabajos
- Vista de mes y de semana con los partes colocados por día.
- Lo que interesa de verdad: ver de un vistazo la carga de cada día y quién va a
  qué, no un calendario decorativo.
- Debe funcionar con teclado y lector de pantalla, y en modo obra.
- Candidato a pantalla propia dentro de la navegación.

### Métricas del negocio
- Evolución de partes por semana y mes, tiempo medio de cierre, obras activas
  por cliente y carga por técnico.
- Comparación con el periodo anterior, como ya hace la gráfica semanal.
- Cifras grandes y gráficas sencillas: el usuario es un gerente de una empresa
  de 3 a 20 personas, no un analista.

### Accesibilidad como requisito, no como extra
- Todo bloque nuevo entra con contraste AA verificado, objetivos de 44 px
  (56 en modo obra), navegación por teclado y texto alternativo con los datos.

### Cuenta y sesión
- Cerrar sesión ya existe, en la pantalla **Más**.
- Pendiente de valorar: ajustes de empresa (datos fiscales y logo), cambio de
  contraseña sin depender del script y preferencias por usuario.

## Ideas sin fecha

- Recordatorios generales. Los avisos de partes pasan a las fases 11.2–11.4.
- Envío del albarán por email (requiere proveedor tipo Resend).
- Plantillas de ejemplo listas al crear la empresa, para acortar el primer uso.
- Firma del cliente en el móvil del cliente (enlace público temporal).
## Añadido el 2026-11-15 (tras probar el MVP)

Cosas que el usuario quiere para después, en el orden en que las mencionó:

- **Ubicación en obra.** La propuesta inicial de ubicación en vivo queda
  sustituida por la verificación puntual de las fases 11.5–11.7.
- **Notificaciones.** Priorizadas en la fase 11, con inicio y cierre de parte
  como primera entrega. Se mantienen los avisos de asignación y falta de firma.
- **Plantillas de trabajo.** Ya existen las plantillas de campos; el paso
  siguiente es partir de ejemplos ya hechos al crear la empresa.
- **Presupuestos.** Apartado nuevo: presupuesto por obra, aprobación del cliente
  y conversión en parte. Es la funcionalidad más grande de esta lista.
- ~~**Fichaje.**~~ **Hecho en T-010**: entrada y salida con GPS, una jornada
  abierta por persona y resumen del día para la oficina.
- **Animaciones.** Con el diseño ya cerrado, añadir movimiento con propósito
  (transiciones entre pantallas, el parte que se completa) siempre respetando
  `prefers-reduced-motion`.

Nada de esto está implementado: es una lista de intenciones aprobadas.
## Repositorio y presentación (2026-11-15)

- **Repositorio subido** a `github.com/Hugfercam/SingaJob` (privado), rama `main`.
- **README con capturas** actualizado durante la beta hasta la fase 14.4.
  [T-057](tasks/T-057-readme.md) reúne la referencia de las capturas locales
  de escritorio y móvil y del albarán de muestra. Renovarlas cuando cambie el
  flujo, con datos ficticios, texto alternativo y ancho máximo de 960 px.
- **Integración continua** (propuesta, sin decidir): flujo de GitHub Actions
  que ejecute `lint`, `typecheck`, pruebas y `build` en cada push.

## Asistente de IA sobre presupuestos (idea futura, 2026-11-17)

Pedido por el usuario: un asistente que aprenda de sus presupuestos y ayude a
crear los nuevos. Valorado como **idea de futuro**, no para ahora.

**Conclusión: sí aporta, pero en tres capas con riesgos muy distintos.**

| Capa | Qué es | Valor | Riesgo |
|---|---|---|---|
| Sugerir partidas del histórico | Recomendación sobre tus propios datos, sin IA generativa | Alto | Bajo |
| Dictado por voz en las notas | Reconocimiento del navegador, sin enviar datos | Alto | Bajo |
| Asistente que redacta o estima precios | LLM con tus presupuestos como contexto | Medio | **Alto**: un precio inventado cuesta dinero |

**Por qué no ahora:**

1. **Arranque en frío:** sin 30-50 presupuestos previos, las sugerencias no
   valen nada. La beta empieza sin histórico.
2. **Privacidad:** enviar presupuestos con datos de clientes a un proveedor de
   IA exige contrato de encargado de tratamiento y elegir dónde se procesa.
3. **Un precio mal sugerido es peor que no sugerir.** La sugerencia debe salir
   de datos propios y enseñar de qué presupuestos sale.

**Orden propuesto cuando toque:**

1. Presupuestos con partidas estructuradas (requisito de todo lo demás).
2. Duplicar un presupuesto anterior con precios actuales.
3. Autocompletar el precio de una partida con el último usado.
4. Dictado por voz en las notas.
5. Solo entonces, valorar el asistente con datos reales.

## Marca blanca en documentos comerciales · 2026-12-17

Mejora futura solicitada tras la fase 8.7. Permitir que cada empresa personalice
presupuestos y albaranes con su logotipo, colores corporativos, pie de página
y condiciones comerciales. Ampliar la vista previa de Empresa para comprobar
el resultado antes de guardar. Pendiente de diseño e implementación, sin fecha.

### Fase 12.1 · Centro de identidad corporativa

[T-043](tasks/T-043-identidad-corporativa.md) preparada en local. Resumen de
datos, acceso al primer campo pendiente y alternancia entre edición y ejemplos
en móvil. La personalización continúa en la fase siguiente.

### Fase 12.2 · Marca de empresa

[T-044](tasks/T-044-marca.md) preparada en local. Logotipo y dos colores con
paletas y vista previa. Pendiente aplicar la migración antes del despliegue.
La aplicación de la marca a los PDF continúa en la fase siguiente.

### Fase 12.3 · PDF con identidad corporativa

[T-045](tasks/T-045-pdf-marca.md) implementada en local. Descargas y adjuntos
usan la identidad guardada cuando se genera cada documento. Requiere la
tabla de la 12.2. Sin nueva migración.

### Fase 12.4 · Condiciones comerciales

[T-046](tasks/T-046-condiciones.md) preparada en local. Pago, garantías y
validez editables en el alta del presupuesto. Agradecimiento y pie en ambos
PDF. Pendiente aplicar la migración de 12.4 después de la de 12.2.

### Fase 12.5 · Correos comerciales

[T-047](tasks/T-047-correo-marca.md) preparada en local. Marca y firma de
empresa en presupuestos y albaranes, con nota opcional por envío. Sin nueva
migración. Pendiente comprobar entrega en buzones de prueba.

### Fase 12.6 · Vista previa integral

[T-048](tasks/T-048-vista-previa.md) preparada en local. Vista adaptada de
presupuesto, albarán y sus correos, ampliación móvil y escritorio y PDF de
muestra con la edición actual. No requiere migraciones nuevas.

### Fase 12.7 · Apariencia del equipo

Preparada en local [T-049](tasks/T-049-apariencia.md). Administración puede
activar la marca de su empresa en la zona privada o recuperar SignaJob.
Requiere la migración de apariencia antes del despliegue.

## Fase 13 · CRM profesional

- **13.1 · Panel comercial.** [T-050](tasks/T-050-panel-comercial.md) en local.
  Sin migración propia. El usuario prefiere agruparla con las siguientes
  entregas del CRM antes de publicar.
- **13.2 · Embudo de ventas.** [T-051](tasks/T-051-embudo.md) en local.
  Reservar la migración `20261220001000_opportunities` para la publicación
  conjunta propuesta tras la 13.3. Revisar entonces todas las pendientes.
- **13.3 · Ficha 360°.** [T-052](tasks/T-052-ficha-360.md) en local.
  Sin migración adicional. Recomendado publicar 13.1–13.3 juntas tras
  comprobar y aplicar la migración de 13.2 en la base de destino.
- **13.4 · Agenda comercial.** [T-053](tasks/T-053-agenda.md) en local.
  Publicar tras revisar las migraciones de 13.2 y 13.4, la configuración
  de push y la tarea diaria. Verificar con una cuenta de ensayo.
- **13.5 · Seguimiento de presupuestos.** [T-054](tasks/T-054-seguimiento-presupuestos.md)
  en local. Publicar tras verificar las pendientes y aplicar la migración
  20261220003000_quote_followups. Reutiliza el resumen diario.
- **Mejoras futuras sin fecha ni prioridad inmediata.** Por decisión del usuario,
  el bloque actual del CRM termina en la 13.5. Se conservan como opciones la
  13.6 (motivos de rechazo y recuperación de oportunidades), la 13.7
  (estadísticas comerciales y conversión) y la 13.8 (fidelización y posventa).
- Indicar al cerrar cada fase si conviene desplegar o agrupar cambios y si
  hay que aplicar migraciones antes de publicar.

## Fase 14 · Rentabilidad por obra

[T-055](tasks/T-055-rentabilidad.md) preparada en local para administración y encargados.

- **14.1** Tarifas internas por fecha y horas cerradas vinculadas mediante partes.
- **14.2** Gastos de materiales, subcontratas y otros conceptos con anulación.
- **14.3** Previsión, desviaciones y margen provisional sin IVA por obra y en conjunto.

Las tres primeras entregas comparten `20261221001000_project_costs`.

- **14.4** [Ubicación de obras y partes sueltos](tasks/T-056-ubicaciones.md).
  GPS puntual, mapa ajustable, búsqueda opcional y revisión por oficina.
  Requiere además `20261221002000_site_locations` antes de publicar.

## Fase 15 · Seguridad y preparación para publicación

- **15.1** [Inventario defensivo y evidencias locales](tasks/T-058-contacto-seguridad.md).
- **15.2** [Acceso, sesiones y suspensión de usuarios](tasks/T-059-acceso.md).
  Preparada en local. Requiere `20261229001000_shared_access` antes de publicar.
- **15.3** [Aislamiento por empresa y permisos por perfil](tasks/T-060-aislamiento.md).
- **15.4** Archivos, firmas, documentos e importes.
- **15.5** PWA, datos sin conexión y avisos en dispositivos compartidos.
- **15.6** Ubicaciones, privacidad y conservación.
- **15.7** Configuración de producción, integraciones, secretos y dependencias.
- **15.8** Recuperación de copias e incidentes.
- **15.9** Informe de controles verificados, pendientes y responsables.

## Bloque 3 del rediseño · Experiencia de campo y acabado profesional

- **Fase 9.** Experiencia móvil del técnico. Listado y ejecución de partes,
  progreso, materiales, comprobaciones, fotos, firma a pantalla completa,
  acciones inferiores, modo obra, avisos sin conexión y confirmación de cierre.
- **Fase 10.** Documentos y acabado final. Presupuestos, albaranes, firmas,
  correos, carga, errores, confirmaciones, estados vacíos, accesibilidad,
  adaptación a pantallas y pruebas de rendimiento y regresión.

## Fase 11.0 · Acceso directo en el móvil

[11.0](tasks/T-040-instalacion.md) implementada en local el 18 de diciembre de 2026. Validada con Chrome local y eventos simulados. Pendiente comprobar la instalación en móviles físicos.

1. **Más → Aplicación → Añadir a pantalla de inicio.** Mostrar el botón a todos
   los perfiles desde el navegador móvil. Aprovechar el instalador cuando esté
   disponible y, en los demás casos, mostrar pasos breves para ese dispositivo.
   Al abrir la PWA instalada, mostrar su estado en lugar de volver a ofrecer el alta.
2. **Icono de SignaJob.** Verificar que el acceso creado muestra el logotipo
   reconocible y el nombre SignaJob, sin recortes ni iconos genéricos. Mantener
   esta identidad independiente de la marca de los documentos de cada empresa.

Validar en Android y iPhone desde una instalación nueva. Probar también el acceso
a «Más» después de navegar por otras pantallas, cancelar y volver a intentarlo,
y abrir la aplicación desde el icono. Partir del botón y los iconos existentes.

## Fase 11.1 · Sincronización fiable — prioridad crítica

Conservar los cambios pendientes ante una sesión caducada o un conflicto.
Mostrar cuáles se han confirmado y cuáles requieren intervención. Validar que
los reintentos respetan el orden y no duplican operaciones. Esta fase precede
a las notificaciones para que el encargado reciba información confirmada.

## Fases 11.2–11.4 · Notificaciones de partes — prioridad alta

El usuario confirma el despliegue de [11.3](tasks/T-035-push.md). [11.4](tasks/T-036-preferencias.md) implementada en local el 18 de diciembre de 2026. Pendientes migración de preferencias, despliegue y validación en móviles físicos.
El encargado debe saber cuándo empieza y termina cada trabajo
sin tener que consultar el panel ni llamar al técnico.

| Fase | Entrega | Resultado esperado |
|---|---|---|
| 11.2 | Centro de notificaciones | Avisar al encargado al iniciar y completar un parte. Campana con contador, historial, lectura, enlace al parte y actualización de «Hoy» sin recarga manual. |
| 11.3 | Avisos push | Recibir esos avisos en móviles compatibles con permiso, incluso con la aplicación cerrada. Mantener el historial interno si se deniega el permiso. |
| 11.4 | Preferencias en «Más» | Elegir eventos, canales y horarios por usuario. Permitir que administración se suscriba y que cada técnico reciba sus asignaciones. |

**Criterios de aceptación**

- Confirmar cada transición en el servidor antes de avisar. Si no había red,
  entregar los eventos en orden al sincronizar, distinguir la sincronización
  tardía de la hora de trabajo y evitar duplicados al reintentar.
- Identificar técnico y parte dentro de la aplicación. Destacar en el mismo
  aviso de cierre si falta la firma del cliente. Abrir el parte directamente.
- Respetar empresa y permisos al entregar y abrir el aviso. Evitar exponer
  nombres de clientes, direcciones o importes en la pantalla bloqueada.
- Probar en Android y iPhone con la aplicación abierta y cerrada, permisos
  concedidos y denegados, dos encargados, cambio de cuenta y reconexión.
  Un fallo de entrega no debe impedir el inicio o cierre del parte.

## Fases 11.5–11.7 · Verificación puntual en obra — prioridad alta

[11.5](tasks/T-037-privacidad-obra.md) preparada en local el 18 de diciembre de 2026 con verificación desactivada. Pendientes migración y revisión de privacidad y conservación. [11.6](tasks/T-038-verificacion-obra.md) preparada en local con pruebas simuladas y sin activación. [11.7](tasks/T-039-mapa-obras.md) preparada en local sin migración adicional. Pendientes despliegue, prueba física y garantías previas a la activación.

[Conservación y borrado](tasks/T-041-conservacion.md) preparados en local con simulación por defecto y autorización separada por empresa.
El objetivo es comunicar al encargado si el móvil estaba cerca de la obra al
iniciar o finalizar el parte. Se excluyen el seguimiento continuo, la captura
en segundo plano y el historial de desplazamientos.

### 11.5 · Privacidad del trabajador y configuración por empresa

**Requisito previo para activar las fases 11.6 y 11.7.** Revisar con asesoría
laboral y de protección de datos el uso concreto de cada empresa. Mantener la
verificación desactivada por defecto en «Más → Empresa → Geolocalización».

- Documentar finalidad, base jurídica, necesidad, proporcionalidad y alternativas
  menos intrusivas. Evaluar el riesgo y realizar una evaluación de impacto antes
  del tratamiento cuando proceda. Separar esta finalidad del registro de jornada.
- Informar previamente y de forma clara a la plantilla y, cuando corresponda,
  a sus representantes. Explicar cuándo se consulta la ubicación, quién ve el
  resultado, cuánto tiempo se conserva y cómo ejercer los derechos de acceso,
  rectificación, limitación y supresión. El permiso del navegador es técnico y
  no sustituye estas garantías.
- Evitar que el trabajador tenga que aportar su móvil personal. Prever equipo
  de empresa o una alternativa sin GPS que permita continuar el trabajo.
- Revisar la captura actual de coordenadas de inicio y fin y su inclusión en
  albaranes. Por defecto, calcular la proximidad en el dispositivo y guardar
  solo el resultado y la hora del evento. Excluir las coordenadas del técnico
  de PDF, correos, registros técnicos y cola sin conexión. Revisar por separado
  los datos históricos antes de decidir cualquier modificación.
- Definir plazos justificados de conservación y borrado, limitar la consulta
  por empresa y función y registrar los accesos. Permitir al técnico consultar
  el resultado y solicitar la corrección de incidencias.

Referencias para España · [art. 90 de la LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673#a9-2),
[RGPD, arts. 5, 6, 13, 25 y 35](https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807)
y [guía laboral de la AEPD, págs. 53–56](https://www.aepd.es/guias/la-proteccion-de-datos-en-las-relaciones-laborales.pdf#page=53).

### 11.6 · Verificación de presencia al iniciar o finalizar el parte

- Configurar por separado inicio y fin. Avisar al técnico antes de la consulta
  puntual y realizarla solo al pulsar la acción habilitada durante el trabajo.
- Usar la ubicación validada de la obra, con un radio configurable. Tener en
  cuenta la precisión y antigüedad de la lectura. Si falta la referencia de la
  obra, evitar la captura y mostrar «Sin verificar».
- Distinguir «Compatible con la obra», «Fuera del perímetro», «No concluyente»
  y «Sin verificar». Si el margen de error alcanza el perímetro, mostrar «No
  concluyente». Una lectura del móvil no demuestra por sí sola la presencia
  o ausencia de una persona.
- Permitir iniciar y cerrar sin GPS, con permiso denegado o sin cobertura.
  Ofrecer una justificación y revisión humana, sin sanciones automáticas.
  Si se sincroniza más tarde, conservar la hora del evento sin volver a ubicar
  al técnico al recuperar la red.

### 11.7 · Mapa de obras activas y avisos al encargado

- Situar las obras en el mapa y mostrar su estado y la hora de la última
  comprobación. Evitar marcadores de personas y cualquier indicación de
  presencia actual basada en una lectura anterior.
- Integrar el resultado en el aviso de inicio o cierre de las fases 11.2–11.4,
  sin duplicados. Mostrar el detalle solo dentro de la aplicación a personal
  autorizado. Mantener la pantalla bloqueada libre de datos de ubicación.
- Antes de activar, probar con Android y iPhone, GPS impreciso en interiores,
  permiso denegado, obra sin ubicación, reconexión desde otro lugar y cambio de
  empresa. Verificar los permisos, el borrado en plazo y la ausencia de
  coordenadas del trabajador en documentos, avisos y almacenamiento local.
