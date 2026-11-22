# SignaJob — texto de presentación

Material para presentar el producto: pitches de distinta duración, el guion de la
demo y las respuestas a lo que siempre preguntan.

---

## Pitch de 30 segundos

> SignaJob es la app con la que una empresa de reformas cierra el parte **en la
> obra**. El técnico hace fotos, marca el checklist y el cliente firma en el
> móvil. El albarán en PDF sale solo, con las firmas, las fotos y el GPS. Y
> funciona sin cobertura, que es donde de verdad se trabaja.

## Pitch de 2 minutos

> En una empresa de ocho personas, el parte de trabajo sigue siendo papel o un
> mensaje de WhatsApp. Eso significa fotos que se pierden, trabajos sin firma y
> discusiones al cobrar. Y las herramientas que existen son ERPs de empresa
> grande: caros, complicados, pensados para una oficina.
>
> SignaJob hace lo contrario. El técnico abre el parte en su móvil, rellena lo
> que pide la plantilla, hace fotos, marca el checklist y le pasa el teléfono al
> cliente para que firme. En ese momento se genera un albarán en PDF con todo:
> quién firmó, cuándo, dónde y con qué fotos. Se descarga, se comparte por
> WhatsApp o se envía por correo al cliente.
>
> Y hay dos cosas que no hace nadie más del sector: funciona **sin cobertura**
> —lo que se hace en un sótano se guarda en el móvil y sube al volver la red— y
> el **modo obra** agranda la letra y los botones para trabajar con guantes o al
> sol.
>
> Alrededor de eso, lo que el jefe necesita para llevar el negocio: clientes con
> historial y avisos de seguimiento, presupuestos que se convierten en el parte,
> fichaje de jornada, materiales con importes y un panel que dice a quién hay
> que llamar hoy.
>
> Está en beta, sin precio, y se usa sin instalar nada: se abre el enlace y se
> añade a la pantalla de inicio.

---

## Guion de demo (5 minutos)

**1. La landing (30 s)**
Abrir `signajob.com`. Señalar el albarán de la portada: «esto es un documento
real generado por la app, no una maqueta».

**2. El alta (30 s)**
Registrar una empresa. Un formulario: nombre, email, contraseña. Ya eres
administrador y estás dentro.

**3. El cliente y el presupuesto (1 min)**
Crear un cliente con dos datos. Crear un presupuesto de dos líneas: material y
mano de obra. Mostrar el total con IVA y descargar el PDF.

**4. Convertirlo en trabajo (20 s)**
Botón «Convertir en parte». Se abre el parte **con las mismas líneas** que el
presupuesto. Ese es el momento «ajá»: no se teclea dos veces.

**5. El parte en el móvil (2 min)**
Abrir el parte en el móvil (o en la vista móvil). Empezar el parte → se guarda la
ubicación. Hacer una foto. Marcar el checklist: mostrar el «3 de 5» en vivo.
Intentar completar con un punto sin marcar: **la app no deja**. Marcarlo,
completar.

**6. La firma y el albarán (1 min)**
Firmar con el dedo. Descargar el albarán: fotos, firmas con nombre y fecha, GPS.
Compartir por WhatsApp (hoja del sistema) o enviar por correo al cliente.

**7. Sin cobertura (30 s)**
Modo avión. Guardar un cambio. Enseñar la franja: «guardado en el dispositivo».
Quitar el modo avión: sube solo.

**8. El panel (30 s)**
«Hoy»: cifras, avisos de lo que requiere atención y actividad de la semana.
Clientes: a quién hace un mes que no llamas. Equipo: quién está fichado y quién
va cargado.

---

## El discurso largo, por bloques

### El problema

Las empresas de reforma e instalaciones de 3 a 20 personas no tienen un problema
de software: tienen un problema de **prueba**. Hicieron el trabajo, el cliente
está contento, y aun así el cobro se complica porque no hay nada firmado ni
fechado. El parte en papel se pierde y el de WhatsApp no se puede enseñar.

### La idea

Llevar la firma al momento en que se termina el trabajo. Todo lo demás —fotos,
checklist, GPS, PDF— existe para que esa firma valga como prueba.

### Cómo funciona

1. **En la oficina** se crea el cliente, el presupuesto y el parte.
2. **En la obra** el técnico lo rellena, hace fotos y marca el checklist.
3. **El cliente firma** en el móvil y recibe su albarán en PDF.

### Lo que nos diferencia

| Diferencia | Por qué importa |
|---|---|
| **La firma como centro** | No es una función más: es el motivo del producto y lo que cierra el cobro |
| **Funciona sin cobertura** | Los sótanos, los pueblos y las naves no tienen datos. Las apps de oficina se rinden ahí |
| **Modo obra** | Letra grande, botones grandes, contraste alto. Nadie más lo hace para este gremio |
| **Checklists que se exigen** | El parte no se completa si falta un punto obligatorio: calidad verificable, no decorativa |
| **Precio y complejidad de PWA** | Nada que instalar desde tiendas, nada que formar durante días |

### Para quién es

- Empresas de reforma, instalaciones o mantenimiento con equipo propio.
- Quien ya factura y quiere dejar de perder papeles.
- Quien tiene técnicos en la calle y un jefe que necesita saber qué pasa.

### Para quién no es

- Quien busca un ERP con contabilidad, almacén y flota.
- Quien necesita facturación electrónica verificable: para eso, mejor integrarse
  con su programa.
- Quien quiere una app nativa de tienda: esto se instala desde el navegador.

### Confianza y cumplimiento

- Cada empresa está **aislada**: sus datos no se cruzan con otra.
- La **ubicación** solo se registra al fichar y al abrir o cerrar el parte.
- **Registro de jornada** con hora y lugar, consultable.
- Contraseñas con `scrypt`, sesiones con token hasheado, enlaces de invitación y
  recuperación de un solo uso.
- Accesibilidad medida: contraste AA, objetivos táctiles y teclado.

### Tecnología, en una frase

Next.js en un solo proyecto, PostgreSQL, y una cola en el móvil que permite
trabajar sin red. Los PDF se generan en el servidor y el correo va con Resend.

### Estado

Beta abierta, sin precio, con empresas de prueba. Lo que hay está probado con
175 pruebas automáticas y desplegado en producción. Lo que falta, anotado en el
roadmap: avisos automáticos, notificaciones push y los textos legales.

---

## Preguntas que siempre caen

**¿Y si el cliente no está en la obra?**
El parte se completa sin su firma y aparece en el panel como «completado sin
firma». Se puede firmar después o enviar el albarán por correo.

**¿Cuánto cuesta?**
Ahora nada: beta. Cuando haya precio se avisará antes de cobrar.

**¿Y si no hay cobertura?**
Es el caso normal, no la excepción. Los cambios se guardan en el dispositivo y
suben solos. Ya está probado parando el servidor a mitad de uso.

**¿Vale para mi oficio?**
Si haces trabajos con cliente y quieres su conformidad, sí. Las plantillas se
adaptan: fontanería, electricidad, mantenimiento, obra nueva.

**¿Se puede exportar?**
Hoy cada parte genera un PDF y los datos viven en tu cuenta. La exportación a
Excel está en el roadmap, junto con los informes.

**¿Dónde están mis datos?**
En servidores en Europa (Neon y Vercel), aislados por empresa.

---

## Una frase para cerrar

> El trabajo ya lo haces. SignaJob solo consigue que quede firmado.
