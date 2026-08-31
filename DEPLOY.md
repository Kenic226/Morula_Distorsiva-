# Guía de despliegue gratuito

Esta guía te lleva paso a paso desde "el sitio corre solo en mi navegador" hasta
"el sitio tiene una base de datos real en la nube y una URL pública en
internet" — **sin pagar nada**. Está escrita para alguien sin experiencia
técnica: cada paso dice exactamente dónde hacer clic.

No es obligatorio hacer las dos partes. Puedes:

- Quedarte como estás (modo local, sin conectar nada) y saltar directo a la
  **Parte B** para publicar el sitio en internet.
- O hacer la **Parte A** primero para tener una base de datos real y
  compartida, y luego la **Parte B** para publicarlo.

Se recomienda hacer ambas, en ese orden, si vas a compartir el panel de
administración con alguien más o quieres editar proyectos desde varios
dispositivos.

> Toda la información de precios y límites de esta guía se verificó en las
> páginas oficiales de Supabase y Netlify en agosto de 2026. Como ambas
> empresas pueden cambiar sus planes gratuitos con el tiempo, si algo no
> coincide con lo que ves en pantalla, confía en lo que muestra el sitio del
> proveedor en ese momento.

---

## Parte A — Base de datos gratuita con Supabase

Ahora mismo el sitio guarda los proyectos en el navegador (IndexedDB): solo
tú los ves, y si cambias de computador o borras el caché del navegador, se
pierden. Supabase te da una base de datos Postgres real, gratis, en la nube,
para que los proyectos vivan en un solo lugar y cualquiera que abra el sitio
público los vea.

**Qué incluye el plan gratuito de Supabase** (verificado en supabase.com/pricing):

| Recurso | Límite gratis |
|---|---|
| Tamaño de base de datos | 500 MB |
| Almacenamiento de archivos (imágenes) | 1 GB |
| Transferencia de datos (egress) | 5 GB al mes |
| Usuarios de autenticación | 50.000 al mes |
| Proyectos activos simultáneos | 2 |
| Tarjeta de crédito para registrarte | No hace falta |

El único "pero" real: si un proyecto gratis no recibe actividad durante una
semana, Supabase lo pausa automáticamente para ahorrar recursos. No borra
nada — solo hay que entrar al panel de Supabase y reactivarlo con un clic
cuando vuelvas a usarlo. Para un portafolio que se actualiza de vez en
cuando, esto rara vez es un problema; si te preocupa, entrar al panel de
Supabase una vez por semana evita que se pause.

### A.1 — Crear la cuenta y el proyecto

1. Entra a **[supabase.com](https://supabase.com)** y crea una cuenta gratis
   (con GitHub o con correo). No pide tarjeta.
2. Haz clic en **New Project**.
3. Elige una organización (o crea una), ponle un nombre al proyecto (por
   ejemplo `morula-portafolio`), genera y **guarda en un lugar seguro** la
   contraseña de la base de datos, y elige una región cercana a donde vive
   la mayoría de tu audiencia (por ejemplo, una región de Sudamérica si tu
   público es de Colombia).
4. Espera 1-2 minutos mientras Supabase prepara el proyecto.

### A.2 — Crear las tablas con el script incluido

El proyecto ya trae un archivo, `supabase/schema.sql`, que crea todo lo que
la base de datos necesita: la tabla de proyectos, los permisos de seguridad
(para que el público solo pueda **leer** proyectos publicados, y solo tú,
con sesión iniciada, puedas crear/editar/borrar), y el espacio de
almacenamiento para las imágenes.

1. En el panel de Supabase, ve a **SQL Editor** (ícono de una terminal en el
   menú lateral) → **New query**.
2. Abre el archivo `supabase/schema.sql` de este proyecto en cualquier
   editor de texto, copia **todo** su contenido, y pégalo en el editor SQL
   de Supabase.
3. Haz clic en **Run**. Deberías ver "Success. No rows returned".
   - El script está escrito para poder ejecutarse más de una vez sin
     romper nada (usa `if not exists` en todas partes), así que si algo
     falla a mitad de camino puedes corregirlo y volver a correrlo entero.
4. Verifica que se creó el espacio de imágenes: ve a **Storage** en el menú
   lateral y confirma que existe un bucket llamado **project-images**
   marcado como público.

### A.3 — Crear tu usuario de administrador

El sitio no tiene registro público — a propósito, para que nadie más pueda
crear una cuenta y editar tus proyectos. Tú mismo creas el único usuario
administrador, directamente desde el panel de Supabase:

1. Ve a **Authentication** → **Users** → **Add user** → **Create new user**.
2. Escribe tu correo y una contraseña segura.
3. **Muy importante:** marca la casilla **Auto Confirm User**. Si no la
   marcas, Supabase espera a que confirmes el correo con un enlace, y como
   este proyecto no tiene configurado el envío de esos correos, quedarías
   sin poder entrar.
4. Guarda. Ese correo y contraseña son con los que vas a iniciar sesión en
   `admin/login.html`.

### A.4 — Conectar el sitio a tu proyecto de Supabase

1. En Supabase, ve a **Settings** (ícono de engranaje) → **API**.
2. Copia dos valores:
   - **Project URL** (algo como `https://abcdefghijk.supabase.co`)
   - **anon public** key (una clave larga que empieza con `eyJ...`) — esta
     clave es segura para usar en el navegador, está diseñada para eso; la
     seguridad real la dan los permisos que ya configuró el script SQL, no
     esta clave. **Nunca** copies la clave `service_role` (esa sí es
     secreta y no debe salir de Supabase).
3. Abre el archivo `js/config.js` de este proyecto y reemplaza los dos
   valores vacíos:

   ```js
   window.MORULA_CONFIG = {
     supabaseUrl: 'https://abcdefghijk.supabase.co',
     supabaseAnonKey: 'eyJ...'
   };
   ```

4. Guarda el archivo. Abre `admin/login.html` en tu navegador (puedes
   simplemente abrir el archivo, o servirlo localmente) — ahora debería
   aparecer un formulario real de correo y contraseña en vez del aviso de
   "modo local". Inicia sesión con el usuario que creaste en el paso A.3.
5. Si algo falla: abre las herramientas de desarrollador del navegador
   (F12) → pestaña **Console**, y revisa el mensaje de error. Los errores
   más comunes son un typo en la URL o la clave, o haber pegado la clave
   `service_role` en vez de `anon public`.

### A.5 — Pasar tus proyectos actuales a la base de datos nueva (opcional)

Si ya creaste proyectos en modo local y no quieres perderlos:

1. **Antes** de llenar `js/config.js`, mientras el sitio sigue en modo
   local: entra a `admin/index.html` y haz clic en **Exportar datos**. Se
   descarga un archivo `.json` con todos tus proyectos.
2. Completa los pasos A.1 a A.4 (crea el proyecto de Supabase, corre el
   script, crea tu usuario, llena `config.js`).
3. Entra de nuevo a `admin/index.html` (ahora en modo Supabase, con tu
   sesión iniciada) y haz clic en **Importar datos** → selecciona el
   archivo `.json` que exportaste. El importador compara por *slug* (la
   parte de la URL de cada proyecto) para no duplicar nada si lo corres
   más de una vez.
4. Revisa el listado para confirmar que todos los proyectos llegaron bien,
   sobre todo las imágenes (si alguna imagen no aparece, vuelve a subirla
   desde el formulario de edición — al re-subirla el sitio la sube al
   almacenamiento de Supabase en vez de dejarla como texto embebido).

---

## Parte B — Publicar el sitio gratis con Netlify

Netlify te da hosting gratuito con una URL pública real (`tu-sitio.netlify.app`),
sin tarjeta de crédito. Puedes hacer esta parte con o sin haber hecho la
Parte A — si no conectaste Supabase, el sitio publicado sigue funcionando en
modo local (cada visitante vería solo lo que trae el archivo
`data/projects.json`, ya que el modo local guarda los datos en el navegador
de cada persona por separado, no en un servidor compartido — por eso la
Parte A es la que de verdad vuelve el sitio "multiusuario").

**Qué incluye el plan gratuito de Netlify** (verificado en netlify.com/pricing
y en la documentación oficial de Netlify): $0 para siempre, sin tarjeta de
crédito. Funciona con un sistema de **300 créditos al mes**, que se gastan
así:

| Acción | Costo |
|---|---|
| Cada vez que publicas/actualizas el sitio | 15 créditos |
| Cada GB de tráfico (visitas) | 20 créditos |
| Cada 10.000 solicitudes | 2 créditos |

Para un portafolio pequeño esto sobra por mucho: publicar el sitio una vez
y recibir un mes entero de visitas normales de un portafolio personal
consume, en la práctica, una fracción del límite mensual (Netlify pone como
ejemplo típico ~55 créditos de 300 para un sitio estático pequeño con
tráfico ligero). Si alguna vez te quedas sin créditos, el sitio se pausa
hasta el mes siguiente — no te cobra nada automáticamente.

### B.1 — Preparar la carpeta que vas a subir

Sube la carpeta del proyecto tal cual, **menos** estas carpetas que son solo
herramientas de desarrollo y no hacen falta para que el sitio funcione:
`node_modules/`, `tests/`, `scripts/`, y el archivo `a11y-report.json` si
existe. Si las subes por accidente no rompen nada, simplemente pesan de más
sin necesidad (el proyecto completo sin esas carpetas pesa poco más de 1 MB,
muy por debajo de cualquier límite de Netlify).

### B.2 — Desplegar con Netlify Drop (arrastrar y soltar)

Esta es la forma más simple: no necesitas cuenta, ni instalar nada, ni usar
la terminal.

1. Entra a **[app.netlify.com/drop](https://app.netlify.com/drop)**.
2. Arrastra la carpeta completa del proyecto (con `index.html` en la raíz)
   a la zona de "arrastra y suelta" de la página.
3. En segundos, el sitio queda publicado en una URL como
   `https://nombre-al-azar-123abc.netlify.app`.
4. **Importante — reclama el sitio:** si lo subiste sin haber iniciado
   sesión, la URL queda protegida temporalmente y solo tú (con el enlace)
   puedes verla hasta que la reclames. Crea una cuenta gratis en Netlify (o
   inicia sesión si ya tenías una) y sigue el aviso en pantalla para
   asociar el sitio a tu cuenta. Una vez reclamado, puedes ponerle un
   nombre más memorable a la URL desde **Site settings** → **Change site
   name**, y volver a entrar cuando quieras para actualizarlo.

### B.3 — Actualizar el sitio publicado más adelante

Cuando agregues o edites proyectos y quieras que el cambio se vea en el
sitio público:

- **Si usaste la Parte A (Supabase):** no tienes que volver a subir nada a
  Netlify. Los proyectos publicados se leen en vivo desde Supabase, así que
  en cuanto publiques un proyecto desde `admin/index.html`, aparece
  automáticamente en el sitio público.
- **Si te quedaste en modo local:** cada visitante ve los datos guardados
  en SU propio navegador, no los tuyos. Para que los cambios lleguen a
  todos, la forma más rápida es el botón **Descargar sitio** del panel de
  administración: genera un `.zip` con todo el sitio y el `data/projects.json`
  ya actualizado con tus proyectos actuales. Luego:
  - **Netlify:** arrastra ese `.zip` (o su contenido descomprimido) a
    [app.netlify.com/drop](https://app.netlify.com/drop) con tu sesión
    iniciada, y se actualiza el mismo sitio.
  - **GitHub Pages:** descomprime el `.zip` sobre la carpeta del proyecto
    (sobrescribe `data/projects.json`), haz `git add -A && git commit && git push`.
  - Alternativa manual: botón **Exportar datos** → reemplazar
    `data/projects.json` a mano → volver a desplegar.

### B.4 — Después de publicar: ajustar el sitemap

El archivo `sitemap.xml` (usado por buscadores como Google) trae de fábrica
una URL de ejemplo. Una vez tengas tu URL final de Netlify (o tu dominio
propio si más adelante conectas uno), regenéralo así desde una terminal, en
la carpeta del proyecto:

```
node scripts/generate-sitemap.js https://tu-sitio.netlify.app
```

Esto reescribe `sitemap.xml` con tu URL real. Vuelve a subir la carpeta a
Netlify después de correr el comando (o, si conectaste Supabase, el script
también puede leer los proyectos publicados directo de ahí — mira los
comentarios dentro del archivo `scripts/generate-sitemap.js` para las
variables de entorno que necesita).

### B.5 — Un dominio propio (opcional, no incluido en esta guía)

Netlify permite conectar un dominio propio (por ejemplo `morula.co`) de
forma gratuita en cuanto ya tengas ese dominio registrado (el dominio en sí
tiene un costo aparte, con el proveedor donde lo compres — eso no es
gratis). Por ahora, la URL `.netlify.app` es gratuita, funciona con HTTPS
desde el primer minuto, y es perfectamente válida para compartir el
portafolio. Si más adelante quieres el dominio propio, Netlify tiene una
guía en **Site settings** → **Domain management** → **Add a domain**.

---

## Resumen rápido

1. Crea un proyecto en Supabase → corre `supabase/schema.sql` en el SQL
   Editor → crea tu usuario en Authentication (con Auto Confirm) → copia la
   URL y la `anon key` a `js/config.js`.
2. (Opcional) Exporta tus proyectos locales antes de conectar Supabase, e
   impórtalos después desde el panel de administración.
3. Arrastra la carpeta del proyecto (sin `node_modules/`, `tests/`,
   `scripts/`) a [app.netlify.com/drop](https://app.netlify.com/drop) y
   reclama el sitio creando una cuenta gratis.
4. Corre `node scripts/generate-sitemap.js https://tu-sitio.netlify.app`
   y vuelve a subir la carpeta.

Ninguno de estos pasos pide tarjeta de crédito ni tiene costo mientras te
mantengas dentro de los límites gratuitos descritos arriba.
