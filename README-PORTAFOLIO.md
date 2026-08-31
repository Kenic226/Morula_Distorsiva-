# Sistema de Portafolio — Morula Distorsiva

Este documento resume **qué se construyó, cómo funciona y qué falta** si en algún momento quieren llevarlo a un backend real. Está escrito para que cualquiera del equipo (o la próxima persona que toque el código) entienda el sistema sin tener que leerlo entero de una sentada.

> **¿Buscas cómo conectar una base de datos real gratis y publicar el sitio en internet?** Eso está en **[`DEPLOY.md`](./DEPLOY.md)**, con pasos numerados pensados para alguien sin experiencia técnica. Este archivo (`README-PORTAFOLIO.md`) es la documentación técnica de cómo está armado el sistema por dentro.

**Estado actual del proyecto (resumen):** lo que empezó como un CMS 100% local (sección "Cómo crecer a un backend real" más abajo) ya tiene una segunda capa de datos real y opcional — Supabase (Postgres + autenticación + almacenamiento de archivos), gratis, documentada en `DEPLOY.md`. El sitio sigue funcionando exactamente igual que antes si no se conecta nada (modo local); conectar Supabase es una elección, no un requisito. Además se agregaron: compresión de imágenes antes de guardarlas, SEO (sitemap, robots.txt, JSON-LD, Open Graph/Twitter), una pasada de accesibilidad (0 violaciones de axe-core en las páginas públicas y el admin) y una suite de pruebas automatizadas con Playwright (`tests/smoke.spec.js`).

---

## FASE 1 — Auditoría (qué encontramos en `moruladistorsiva_2.html`)

- **Stack:** HTML + CSS + JS puro, un solo archivo, sin build system ni dependencias (excepto Google Fonts). No hay backend, no hay framework, no hay rutas de servidor.
- **Identidad visual:** paleta `--green #86FA01`, `--purple #7B2FBE` / `--purple-mid #9d4fe0`, `--dark-blue #1c2541`, `--gray #dce4d5`, negro/blanco. Tipografías: **Canobis** (embebida en base64, con *fallback* a Fraunces) para títulos grandes, **Fraunces** para hero/acentos itálicos, **Poppins** para todo lo demás. Escala tipográfica y pesos ya definidos como variables CSS (`--text-*`, `--fw-*`, `--lh-*`).
- **Componentes reutilizables identificados:** nav fija con degradado, cursor personalizado (`#cur` / `#cur-ring`), fondo de blobs animados en `<canvas>`, tarjetas con hover-lift (`mv-card`, `pcard`, `acard`, `logo-card`, `c-card`), badges/pills, footer de 2-3 columnas, animación `fup` de entrada y sistema de *reveal on scroll* (`.rev` / `.vis` vía `IntersectionObserver`), separadores orgánicos.
- **Sin backend ni base de datos:** todo el contenido está *hardcodeado* en el HTML. No existe sistema de rutas, ni gestión de datos, ni dependencias de terceros aparte de Google Fonts.
- **Sin taxonomía de servicios propia:** el manual no define una lista oficial de "servicios de Morula", así que la lista usada en el portafolio (Branding, Identidad visual, Estrategia, Diseño…) es un **punto de partida editable**, no un dato oficial — se puede cambiar libremente desde `/admin`.

No se modificó el manual de marca original, salvo **dos enlaces nuevos** (uno en el nav, uno en el footer) que apuntan a `index.html`. Todo lo demás del archivo quedó intacto.

---

## FASE 2 — Arquitectura del sistema de portafolio

Como la página base es 100% estática y sin servidor, el sistema de portafolio se construyó **con la misma filosofía**: HTML + CSS + JS puro, sin frameworks ni build step, para que se pueda seguir editando abriendo los archivos directamente.

```
morula-portfolio/
├── index.html                 ← PORTAFOLIO — página de inicio del sitio
├── moruladistorsiva_2.html    ← manual de marca (con 2 enlaces nuevos hacia el portafolio)
├── proyecto.html               ← página individual de proyecto ("case study")
├── robots.txt, sitemap.xml     ← SEO (ver sección correspondiente)
├── DEPLOY.md                    ← guía paso a paso: Supabase + Netlify, gratis
├── css/
│   └── tokens.css              ← tokens heredados del manual + componentes nuevos (mor-*)
├── js/
│   ├── db.js                    ← adaptador: elige motor local o Supabase según config.js
│   ├── db-local.js               ← motor de datos en IndexedDB (modo local, sin backend)
│   ├── db-supabase.js             ← motor de datos sobre Supabase (Postgres + Auth + Storage)
│   ├── config.js                   ← credenciales de Supabase (vacío por defecto = modo local)
│   ├── image-utils.js               ← compresión de imágenes (canvas) antes de guardarlas
│   ├── shared.js                     ← cursor, blobs, scroll-reveal (heredado del manual)
│   ├── ui-utils.js                    ← toasts, tarjeta de proyecto, formato de fecha
│   ├── seed-data.js                    ← proyectos de ejemplo (placeholders, no reales)
│   ├── portafolio.js                    ← lógica de index.html (listado público)
│   └── proyecto.js                       ← lógica de la página individual + lightbox
├── data/
│   └── projects.json                      ← "última versión publicada" en modo local (ver más abajo)
├── admin/
│   ├── index.html                          ← dashboard + listado + papelera + taxonomía
│   ├── form.html                            ← CMS de proyecto (formulario por secciones)
│   ├── login.html                            ← inicio de sesión (real en modo Supabase; pantalla informativa en modo local)
│   ├── auth-guard.js                          ← protege /admin cuando hay Supabase conectado
│   ├── admin.css, admin-common.js, list.js, form.js
├── supabase/
│   └── schema.sql                              ← script SQL: tablas, seguridad (RLS) y bucket de imágenes
├── assets/                                      ← favicons e ícono de la app
├── scripts/
│   └── generate-sitemap.js                      ← genera sitemap.xml (desde JSON local o Supabase)
├── tests/
│   └── smoke.spec.js                             ← pruebas automatizadas con Playwright
└── README-PORTAFOLIO.md                           ← este archivo
```

**`index.html` es ahora la página de inicio del sitio** (el portafolio) — el manual de marca pasó a ser una página secundaria, enlazada desde el menú como "Manual de marca".

**Componentes reutilizados tal cual:** paleta de colores, tipografías, escala tipográfica, animación `fup`, sistema `.rev/.vis`, cursor personalizado y blobs de fondo (en portafolio/proyecto — no en `/admin`, ver más abajo), footer de columnas, nav fija.

**Componentes nuevos** (porque el manual no los tenía): tarjetas de proyecto, barra de filtros/búsqueda, tabs, formularios, tabla de administración, modal de confirmación, toasts, dropzone de subida, galería reordenable, lightbox. Todos usan el prefijo `mor-` y las mismas variables de color/tipografía/radio/animación del manual, para que se sientan parte del mismo sistema y no una plantilla genérica pegada encima.

**Por qué `/admin` no tiene cursor personalizado ni blobs animados:** un formulario donde se escribe, se sube archivos y se arrastra para reordenar necesita el cursor real del sistema operativo. Mantener el cursor a medida ahí habría sido fiel a la estética pero malo para la usabilidad — se priorizó lo segundo, conservando el resto del lenguaje visual (color, tipografía, radios, botones).

---

## Cómo se guardan los datos (importante)

El sitio tiene **dos motores de datos intercambiables**, elegidos automáticamente por `js/db.js` según si `js/config.js` tiene credenciales de Supabase o no. Ninguna otra parte del código (`index.html`, `proyecto.html`, `/admin`) sabe ni le importa cuál está activo — ambos motores (`js/db-local.js` y `js/db-supabase.js`) exponen exactamente las mismas funciones (`listProjects`, `createProject`, `updateProject`, `duplicateProject`, `softDeleteProject`, `auth.signIn`…).

### Modo local (por defecto, sin configurar nada)

El sistema usa **IndexedDB** (una base de datos dentro del propio navegador). Esto tiene una consecuencia práctica que hay que entender:

- Todo lo que se crea/edita en `/admin` se guarda en el navegador donde se está usando el panel. **No es una base de datos compartida entre visitantes ni entre dispositivos.**
- Para que los cambios se vean en el sitio público real (para todos los visitantes), hay un flujo de "publicación" basado en archivos:
  1. En el Dashboard de `/admin`, click en **"Exportar datos"** → descarga un `.json` con todos los proyectos y la taxonomía.
  2. Ese archivo reemplaza a `data/projects.json` en el sitio.
  3. Al abrir `index.html` o `proyecto.html` en un navegador que **no tiene nada guardado todavía**, el sitio carga automáticamente ese `data/projects.json` — así es como todos los visitantes ven lo mismo, aunque cada uno solo tenga IndexedDB local.
  4. Si un visitante ya tiene datos guardados de una visita anterior (por ejemplo, alguien que también usó `/admin` en ese navegador), esos datos locales tienen prioridad — es una limitación de no tener servidor.
- **"Importar datos"** en el dashboard hace lo inverso: carga un `.json` (por ejemplo, el que descargaron en otra máquina) dentro del IndexedDB de ese navegador.
- En este modo, `/admin` no tiene login real — cualquiera con la URL puede editar lo guardado en ese navegador. `admin/login.html` lo dice explícitamente y da un botón directo al panel, en vez de fingir una seguridad que no existe.

Es una arquitectura honesta para un sitio 100% estático — no finge tener un backend que no existe — pero no es multiusuario en tiempo real.

### Modo Supabase (opcional, base de datos real y gratis)

Cuando `js/config.js` tiene una URL y una clave de un proyecto de Supabase (ver **[`DEPLOY.md`](./DEPLOY.md)** para los pasos), `js/db.js` cambia automáticamente al motor `js/db-supabase.js`:

- Los proyectos viven en una base de datos Postgres real, compartida por todos los visitantes y todos tus dispositivos — ya no hay que exportar/importar archivos para "publicar".
- `/admin` pasa a tener **login real** (Supabase Auth): sin sesión iniciada, `admin/auth-guard.js` redirige a `admin/login.html`. No hay registro público — el único usuario administrador se crea a mano desde el panel de Supabase (paso A.3 de `DEPLOY.md`).
- La seguridad de quién puede leer/escribir qué no depende de esconder la URL de `/admin`: está definida en la base de datos misma, con políticas de *Row Level Security* (en `supabase/schema.sql`) que dicen, en la propia base de datos, "cualquiera puede leer proyectos publicados" y "solo un usuario autenticado puede crear, editar o borrar". Aunque alguien adivine la URL del panel, sin haber iniciado sesión con el usuario admin no puede escribir nada.
- Las imágenes se suben al almacenamiento de archivos de Supabase (bucket público `project-images`) en vez de quedar como texto embebido — ver la sección de imágenes más abajo.

Pasar de un modo al otro no borra nada del código ni requiere reescribir páginas: es exactamente el cambio que se preveía en la versión anterior de este documento (ver "Cómo crecer a un backend real" más abajo) — ya está hecho, y es opcional.

### Imágenes y archivos

Antes de guardar cualquier imagen (portada o galería), `js/image-utils.js` la redimensiona (máximo 1920px) y la recomprime a WebP/JPEG en el propio navegador, con un aviso en el panel de cuánto se redujo el peso. Después:

- **En modo local:** la imagen ya comprimida se guarda como `data:` URL (base64) dentro del proyecto en IndexedDB — sigue sin haber servidor de archivos, pero pesa bastante menos que antes de la compresión.
- **En modo Supabase:** la imagen se sube al bucket `project-images` y el proyecto guarda solo la URL pública — el `.json` de cada proyecto queda liviano.
- En cualquiera de los dos modos también se puede usar la opción **"Usar una URL de imagen"** (junto al drag & drop) para alojar la imagen en otro servicio externo si se prefiere.
- Documentos grandes (PDFs, mockups pesados) siguen sin poder "subirse" directamente — por eso la sección de Enlaces incluye **"Otros enlaces"**, pensada para linkear ese tipo de material alojado en otro lugar (Drive, Behance, etc.).

### Probar el sitio localmente

Abrir los archivos con doble clic (`file://`) funciona para navegar, pero **el `fetch()` de `data/projects.json` puede fallar** por restricciones del navegador con archivos locales — en ese caso el sitio cae automáticamente a los 4 proyectos de ejemplo de `seed-data.js`, así que nunca se rompe, pero no vas a ver `data/projects.json`. Para probarlo exactamente como se comportaría en un servidor real:

```bash
cd morula-portfolio
python3 -m http.server 8000
# abrir http://localhost:8000/index.html
```

---

## Taxonomía (categorías y servicios)

Editable desde `/admin` → sección **"Categorías y servicios"** del dashboard, y también se pueden agregar servicios nuevos directamente desde el formulario de un proyecto (pestaña *Servicios*). Se guarda junto con los proyectos, así que también viaja en el export/import.

---

## Estados de proyecto

- **Borrador:** no aparece en `index.html` ni es accesible por slug en `proyecto.html` (muestra 404). Sí se puede ver con el botón **"Ver"** del admin (modo vista previa, `?preview=1&id=...`), que muestra un aviso de que no está publicado.
- **Publicado:** aparece en el listado público y es accesible por su slug.
- **Archivado:** igual que borrador (no público), pensado para proyectos viejos que no se quieren borrar.
- **Papelera:** un "eliminar" desde la lista no borra al instante — mueve el proyecto a la papelera (borrado lógico). Desde ahí se puede restaurar o eliminar definitivamente (con doble confirmación).

---

## FASE 4 — Qué se probó

- Crear, editar, duplicar, archivar, publicar/despublicar y enviar a papelera un proyecto.
- Restaurar desde la papelera y eliminar definitivamente.
- Subida de portada por drag & drop, por selector de archivo y por URL; reemplazo y eliminación de portada.
- Subida múltiple a la galería, reordenamiento por drag & drop, edición de alt/caption por ítem, eliminación de ítems.
- Filtros combinados (categoría + servicio + año + destacados) y búsqueda por texto en el portafolio público.
- Publicar sin título / sin categoría / sin descripción corta / sin portada → bloquea la publicación y marca los campos en la pestaña correcta.
- Autoguardado (cambios se guardan solos ~1s después de dejar de escribir) y aviso del navegador si se intenta cerrar la pestaña con cambios sin guardar.
- Vista previa de un borrador sin publicarlo.
- Navegación "proyecto anterior / siguiente" en `proyecto.html`, calculada sobre los proyectos publicados.
- Exportar / importar JSON completo (proyectos + taxonomía).
- Responsive en los tres archivos públicos + admin (probado en anchos de escritorio, tablet ~800px y móvil ~380px).
- Teclado: tabs, campos de formulario, dropzones (Enter/Espacio) y lightbox (flechas, Escape) son operables sin mouse; se agregó "saltar al contenido" y estados de foco visibles.

**Actualización — pruebas automatizadas y accesibilidad:** además de las pruebas manuales de arriba, el proyecto ahora incluye:

- `tests/smoke.spec.js` — suite de pruebas automatizadas con Playwright que carga el portafolio, la página de proyecto y el manual de marca, ejercita el buscador/filtros, y corre un flujo completo de CRUD real en el panel de admin (crear proyecto → completar portada → publicar → verificar que aparece en el listado del admin y en el sitio público → enviar a papelera), verificando en cada paso que no hay errores de JavaScript en consola. Instrucciones de uso en los comentarios del propio archivo.
- Auditoría automática de accesibilidad con **axe-core** (`scripts/a11y-audit.js`), corrida sobre las seis páginas principales (portafolio, proyecto, manual de marca, login, listado admin, formulario admin) contra las reglas WCAG 2 A/AA y buenas prácticas. Encontró y corrigió problemas reales: contraste de texto insuficiente en varios componentes compartidos (`css/tokens.css`, `admin/admin.css`), un bug real donde el texto de los botones `<a class="mor-btn">` se veía blanco sobre verde en vez de negro (causado por una regla `.mor-scope a { color:inherit }` con más especificidad de la esperada), landmarks (`<main>`) y encabezados `<h1>` faltantes, selects y un checkbox sin nombre accesible, y un uso incorrecto de `role="listitem"` sobre un enlace. Resultado final: **0 violaciones** en las seis páginas.

---

## Cómo crecer a un backend real (Punto 26 del encargo)

Esta sección se escribió originalmente como una lista de trabajo futuro. Hoy, la mayoría ya está hecha — se deja el historial para que quede claro qué cambió y por qué:

1. ~~**Reemplazar `js/db.js`** por una versión que llame a una API...~~ **Hecho.** `js/db.js` es ahora un adaptador que elige entre `js/db-local.js` (IndexedDB) y `js/db-supabase.js` (Postgres real vía Supabase) según `js/config.js`, sin que `portafolio.js`, `proyecto.js`, `list.js` ni `form.js` sepan cuál está activo — exactamente como se planteaba acá. Ver la sección "Cómo se guardan los datos" y `DEPLOY.md`.
2. ~~**Autenticación de `/admin`**~~ **Hecho** en modo Supabase, vía `admin/login.html` + `admin/auth-guard.js` + Supabase Auth — sesión real, sin registro público, con las reglas de acceso definidas en la base de datos (`supabase/schema.sql`) y no solo "nadie conoce la URL". En modo local (sin Supabase configurado) sigue sin haber login real, y el panel lo dice explícitamente en vez de fingir seguridad.
3. ~~**Subida de archivos:** mover de `data:` URLs a un endpoint de subida real~~ **Hecho** en modo Supabase (bucket `project-images`, con las imágenes ya comprimidas antes de subirse). En modo local se mantiene el comportamiento anterior (`data:` URLs), que sigue siendo razonable para un CMS sin servidor.
4. **Roles y usuarios** — sigue pendiente. El modelo actual asume un único administrador (el usuario que se crea a mano en Supabase); no hay noción de "quién creó/editó" cada proyecto ni de roles distintos (editor vs. admin). Si Morula necesita que varias personas editen con permisos distintos, este es el siguiente paso natural: agregar una tabla de perfiles/roles en Supabase y ajustar las políticas de RLS en `supabase/schema.sql`.
5. **SEO real** — parcialmente hecho: `index.html`, `proyecto.html` y `moruladistorsiva_2.html` ya tienen meta description, Open Graph, Twitter Card, `<link rel="canonical">` y JSON-LD (datos estructurados), más `robots.txt` y `sitemap.xml` (`scripts/generate-sitemap.js`). Sigue siendo cierto que, como el contenido de `proyecto.html` se rellena con JavaScript, un rastreador que no ejecute JS vería la página vacía la primera vez — la mayoría de buscadores modernos sí ejecutan JS, pero para SEO óptimo a futuro (sobre todo si el tráfico de búsqueda importa mucho) lo ideal sigue siendo renderizado en servidor (SSR/SSG).

---

## Datos de ejemplo

Los 4 proyectos que vienen precargados (`js/seed-data.js` y `data/projects.json`) son **ficticios** — clientes, textos y resultados están marcados explícitamente como `[Contenido de ejemplo]` y las imágenes son gradientes generados (no fotografías inventadas). Bórrense o reemplácense desde `/admin` en cuanto haya contenido real.
