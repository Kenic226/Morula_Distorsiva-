/* ══════════════════════════════════════════════════════════════════
   MORULA — db.js (adaptador)
   Este archivo NO tiene lógica de datos propia: elige cuál motor
   exponer como `MorulaDB` — el local (IndexedDB, sin configurar
   nada) o el de Supabase (base de datos gratuita en la nube) — según
   si js/config.js trae credenciales. Todas las páginas del sitio
   (index.html, proyecto.html, /admin) llaman a `MorulaDB.*` sin
   saber ni importarles cuál de los dos está detrás.

   Orden de carga requerido en el <head>/<body> de cada página:
     js/config.js
     (CDN de supabase-js — opcional, solo se usa si hay config)
     js/db-local.js
     js/db-supabase.js
     js/db.js   ← este archivo, siempre el último de los cuatro
   ══════════════════════════════════════════════════════════════════ */

var MorulaDB = (function () {
  'use strict';
  var cfg = window.MORULA_CONFIG || {};
  var useSupabase = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);

  if (useSupabase && typeof window.supabase === 'undefined') {
    console.warn('[Morula] js/config.js tiene credenciales de Supabase pero no se cargó el script de supabase-js — usando modo local mientras tanto.');
    useSupabase = false;
  }

  window.MORULA_MODE = useSupabase ? 'supabase' : 'local';
  return useSupabase ? window.MorulaDBSupabase : window.MorulaDBLocal;
})();
