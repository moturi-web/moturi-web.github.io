# Moturi — A dónde llega la gente que entra a la web (el "CRM")

Todo lo que una persona hace o deja en la web va a **una sola planilla de Google** ("Moturi — Leads"), con dos hojas:

| Hoja | Qué guarda | Cuándo se escribe |
|---|---|---|
| **Leads** | Una fila por persona: nombre, email, empresa, teléfono, tamaño del equipo, interés, contexto, resultado del autodiagnóstico, por dónde entró (pedido de diagnóstico / primera consulta / guía / autodiagnóstico), **segmento** (empresa o persona), campaña (UTM), y una columna **Etapa** con desplegable para seguir cada contacto. | Cada vez que alguien deja datos. Si el mismo email vuelve a enviar algo, se actualiza su fila (no se duplica) y se suma el nuevo origen. |
| **Eventos** | Qué hace la gente, sin datos personales: entró a la página, reprodujo el video, terminó el autodiagnóstico, usó la calculadora, abrió o descargó la guía, pasó al paso 2 del formulario, pidió el diagnóstico. | En cada acción. Sirve para ver el embudo: cuántos entran → cuántos hacen el autodiagnóstico → cuántos piden el diagnóstico. |

Además, por cada lead nuevo o actualizado llega **un email de aviso** con todos los datos y "responder" apuntando al email de la persona.

## Etapas (columna "Etapa" de la hoja Leads)

Nuevo → Contactado → Diagnóstico agendado → Diagnóstico hecho → Propuesta enviada → Cliente / Perdido.
Se cambia a mano desde la planilla. Si alguien marcado como "Perdido" vuelve a escribir desde la web, pasa solo a "Nuevo".
La columna "Notas" es libre (qué se habló, próximo paso).

## Instalación (una sola vez, 10 minutos)

1. Creá una Google Sheet nueva: "Moturi — Leads".
2. Extensiones → Apps Script → borrá el contenido → pegá `leads-apps-script.gs` completo.
3. Arriba del archivo, poné el email que recibe los avisos en `NOTIFY_EMAIL` (podés poner varios separados por coma).
4. Guardar → Implementar → Nueva implementación → Tipo **Aplicación web** → Ejecutar como **Yo** → Acceso **Cualquier persona** → Implementar. Autorizá el script (es tu propia cuenta).
5. Copiá la URL que termina en `/exec` y pegala en `CONFIG.leadsUrl` dentro de `empresas/index.html` **y** de `personas/index.html` (la misma URL en los dos; la planilla distingue el segmento).
6. Probá desde la web: completá el formulario. Tiene que aparecer una fila en "Leads", una fila "lead_diagnostico" en "Eventos" y llegarte el email.

## Cambiar el email que recibe los avisos

En el script: editá `NOTIFY_EMAIL` → Guardar → Implementar → Gestionar implementaciones → lápiz → Versión: "Versión nueva" → Implementar. La URL no cambia.

## Si algún día querés otra base (HubSpot, Brevo, Notion, Airtable…)

La web manda un JSON por POST a `CONFIG.leadsUrl`. Cualquier endpoint que reciba JSON sirve: cambiás la URL y listo. El JSON de un lead tiene estos campos:
`type: "lead"`, `source` (diagnostico / consulta / guia / autodiagnostico), `segment` (empresa / persona), `nombre`, `email`, `empresa`, `telefono`, `tamano`, `interes`, `contexto`, `autodiag`, `utm_source`, `utm_medium`, `utm_campaign`, `ref`, `page`, `sid`, `ts`.
Un evento: `type: "event"`, `name`, y los mismos campos de contexto.

## Si la URL queda vacía

La web sigue funcionando: el formulario muestra "recibimos tu pedido" y la guía se descarga, pero el lead **queda guardado en el navegador de la persona** (hasta 30) y se reintenta la próxima vez que entre con la URL ya configurada. No te llega: configurá la URL antes de publicar.

## Protección

- Campo trampa invisible en los formularios: si un bot lo completa, el envío se descarta.
- Validación de email en el script.
- Tope de 60 envíos por hora (`MAX_PER_HOUR`): si alguien intenta llenar la planilla, se corta.
- La planilla es privada: solo la ve la cuenta de Google donde vive el script.

## Analítica

Con la hoja "Eventos" alcanza para ver el embudo sin instalar nada. Si más adelante querés Google Analytics o Plausible, se agrega una etiqueta en el `<head>` y los mismos `track(...)` del código se pueden mandar también ahí.
