/* ══════════════════════════════════════════════════════════════════
   MORULA — auth-guard.js
   Se incluye en admin/index.html, admin/form.html y
   admin/manual-marca.html (después de js/db.js).

   • Modo Supabase: exige sesión iniciada — si no la hay, redirige a
     login.html.
   • Modo local (sin Supabase): exige la clave de acceso definida en
     js/config.js (window.MORULA_ADMIN_PASSCODE). Se introduce en
     login.html y queda validada para la sesión del navegador
     (sessionStorage). Es una barrera básica del lado del cliente,
     NO seguridad real (ver README-PORTAFOLIO.md y DEPLOY.md).
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PASSCODE = window.MORULA_ADMIN_PASSCODE || '';
  var SESSION_KEY = 'morula_admin_ok';

  function passcodeOK() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }

  // ── Puerta de acceso en MODO LOCAL ──
  // Se evalúa de inmediato (el script va al final del <body>, el DOM ya
  // está), para no dejar ver el panel antes de redirigir.
  if (window.MORULA_MODE !== 'supabase' && PASSCODE && !passcodeOK()) {
    location.replace('login.html');
    return;
  }

  function injectModeBadge() {
    var right = document.querySelector('.adm-topbar-right');
    if (!right) return;
    var badge = document.createElement('span');
    badge.className = 'mor-badge';
    badge.style.marginRight = '4px';

    var out = document.createElement('button');
    out.type = 'button';
    out.className = 'mor-btn mor-btn-ghost mor-btn-sm';

    if (window.MORULA_MODE === 'supabase') {
      badge.textContent = '● Base de datos en la nube';
      badge.style.color = 'var(--green)';
      badge.style.background = 'rgba(134,250,1,.1)';
      out.textContent = 'Cerrar sesión';
      out.addEventListener('click', function () {
        MorulaDB.auth.signOut().then(function () { location.href = 'login.html'; });
      });
      right.insertBefore(out, right.firstChild);
    } else {
      badge.textContent = '● Modo local · acceso con clave';
      badge.style.color = 'var(--mor-warning)';
      badge.style.background = 'rgba(245,185,66,.1)';
      out.textContent = 'Salir';
      out.addEventListener('click', function () {
        try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
        location.href = 'login.html';
      });
      right.insertBefore(out, right.firstChild);
    }
    right.insertBefore(badge, right.firstChild);
  }

  document.addEventListener('DOMContentLoaded', function () {
    injectModeBadge();

    if (window.MORULA_MODE !== 'supabase') return; // en local ya se validó la clave arriba

    MorulaDB.auth.getSession().then(function (session) {
      if (!session) location.href = 'login.html';
    });
    MorulaDB.auth.onChange(function (session) {
      if (!session) location.href = 'login.html';
    });
  });
})();
