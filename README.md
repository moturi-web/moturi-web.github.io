# Moturi — sitio web (GitHub Pages)

Sitio estático: sin build en el servidor, sin Node, sin base de datos. Se publica con GitHub Pages desde la rama `main` (tarda 1 a 2 minutos por cambio).

## Estructura

```
index.html            Portada: "¿para tu equipo o para vos?". Dos paneles con foto. Recuerda la elección (para volver a verla: /?elegir).
empresas/index.html   Web para empresas (RR. HH., gerentes, dueños). Autocontenida.
personas/index.html   Web para personas. Autocontenida.
privacidad.html       Política de privacidad (Ley 25.326), cubre los dos formularios.
assets/               Logo, favicon, fotos (y versiones grandes en fotos/bg/ para los fondos), imágenes para redes, guía en PDF.
leads-apps-script.gs  Script de Google que guarda leads y eventos en la planilla (empresas y personas en la misma).
LEADS-SETUP.md        Cómo se conecta la planilla y cómo funciona el CRM.
FOTOS.md              Qué foto va en cada lugar y cuáles conviene sumar (gimnasio, oficina).
```

## Cómo está armado el recorrido (las dos webs siguen la misma lógica)

1. **Hero con foto de fondo**: el problema en una frase y la promesa en otra. En empresas, una estimación en vivo de la plata que pierde la empresa por año; en personas, un "¿te suena?" para tocar.
2. **El problema y cuánto cuesta**: cuatro dolores concretos, los tres datos con fuente, y en empresas la calculadora completa del costo del ausentismo más la tabla "por qué lo que tenés hoy no alcanza".
3. **La solución**: un programa, cuatro ejes, con foto por eje.
4. **Qué ganás**: cuatro beneficios, cada uno con "lo medimos con…" (sin prometer porcentajes).
5. **Cómo lo hacemos**: cuatro pasos y la maqueta del informe (marcada "ejemplo ilustrativo").
6. Autodiagnóstico de seis preguntas, formatos, quién está detrás, preguntas frecuentes, y el formulario con foto de fondo.

Una sola llamada a la acción por web: **Pedir el diagnóstico gratuito** (empresas) y **Pedir la primera consulta gratuita** (personas). En empresas hay además un gancho secundario: la guía en PDF.

## Qué tocar antes de publicar (checklist)

1. **Planilla**: seguir `LEADS-SETUP.md` y pegar la URL en `CONFIG.leadsUrl` de `empresas/index.html` y de `personas/index.html` (bloque `CONFIG` al principio del `<script>`).
2. **Email de contacto**: `CONFIG.email` en las dos páginas y el texto de `privacidad.html`. Mientras esté vacío se ve "[email de contacto por definir]".
3. **Dominio**: reemplazar `https://TU-DOMINIO/` en `empresas/index.html`, `personas/index.html` e `index.html` (canonical, og:url, og:image, JSON-LD).
4. **Oferta para personas**: los textos asumen *primera consulta gratuita de 30 minutos* y *ciclos de 8 semanas*, con el valor conversado en la primera consulta. Si la oferta real es otra, ajustar en `personas/index.html` (buscar "8 semanas" y "30 minutos").
5. **Fotos**: las que hay ya están colocadas. Para sumar las de gimnasio y oficina, ver `FOTOS.md`.
6. **Video**: cuando exista, se agrega una sección debajo del hero de empresas (hoy no hay sección de video).
7. **Clientes y testimonios**: cuando haya casos reales, completar la sección `#clientes` de empresas y quitarle el atributo `hidden`.

## Cómo editar

Las páginas se pueden editar directamente (`empresas/index.html`, `personas/index.html`): cada una tiene todo adentro. El texto está en el HTML; las preguntas del autodiagnóstico y la lógica del resultado están en el bloque `QUIZ` al principio del `<script>`.

Si vas a hacer cambios grandes en las dos a la vez, en la carpeta `build/` (fuera del repo, en el chat donde se armó) están las piezas compartidas (`shared.css`, `shared.js`) y un `build.py` que arma cada página.

## Técnica

- Paleta: crema de fondo, verde profundo para las bandas con foto, salvia como estructura, coral solo para los botones de acción. Outfit. Modo claro y oscuro.
- Todo el texto está en el HTML (buscadores y vistas previas de WhatsApp y LinkedIn lo ven sin JavaScript). Datos estructurados (organización, servicio, preguntas frecuentes) en cada página.
- Sin librerías: cada página pesa unos 120 KB; con fotos, 1,5 MB en total. Las fotos de fondo cargan en diferido.
- Movimiento sutil (revelado por scroll, paralaje de los fondos, conteos, barras) y todo respeta "reducir movimiento".
- Probado en navegador real, escritorio y celular, claro y oscuro: sin errores de JavaScript ni scroll horizontal; el popup atrapa el foco y se cierra con Escape.

## Subirlo a GitHub Pages

1. Creá un repositorio (por ejemplo `moturi-web`, o `TUUSUARIO.github.io` para que quede en la raíz del dominio).
2. Subí el contenido de esta carpeta tal cual (con `.nojekyll`).
3. Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)` → Save. En 1 a 2 minutos queda publicado.
4. Si tenés dominio propio: Settings → Pages → Custom domain, y en el DNS un CNAME a `TUUSUARIO.github.io`.
