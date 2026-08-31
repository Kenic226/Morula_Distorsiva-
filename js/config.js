/* ══════════════════════════════════════════════════════════════════
   MORULA — config.js
   Credenciales del backend gratuito (Supabase). Mientras esto esté
   vacío, el sitio funciona en MODO LOCAL (IndexedDB en el navegador,
   sin cuenta ni configuración — así viene por defecto).

   Para activar la base de datos en la nube (gratis):
     1. Sigue los pasos de DEPLOY.md para crear tu proyecto en
        supabase.com (gratis, sin tarjeta) y correr el script SQL.
     2. En el dashboard de Supabase: Project Settings → API.
     3. Copia "Project URL" y "anon public" key aquí abajo.
     4. Guarda este archivo y recarga el sitio — a partir de ese
        momento index.html, proyecto.html y /admin usan la base de
        datos en la nube en vez de IndexedDB, automáticamente.

   Este archivo se sube tal cual al sitio publicado. La clave "anon"
   es pública por diseño (así funciona Supabase: la protección real
   la dan las políticas de RLS del script SQL, no el secreto de esta
   clave) — nunca pongas aquí la "service_role key", esa sí es
   secreta y no debe usarse en el navegador.
   ══════════════════════════════════════════════════════════════════ */

window.MORULA_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};

/* ──────────────────────────────────────────────────────────────────
   Clave de acceso al panel de administración en MODO LOCAL.
   El panel no tiene enlace visible: se entra por un disparador
   discreto en el pie de página (el punto "·" tras el copyright),
   que lleva a admin/login.html y ahí se pide esta clave.
   admin/auth-guard.js la exige también si se entra por URL directa.
   Es una barrera básica del lado del cliente (la clave viaja en
   este archivo, legible en el código fuente) — NO es seguridad
   real. Cuando se conecte Supabase, este valor se ignora y manda
   el login por correo/contraseña.
   ────────────────────────────────────────────────────────────────── */
window.MORULA_ADMIN_PASSCODE = 'Kmidictadora';
