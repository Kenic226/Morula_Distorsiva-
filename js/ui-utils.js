/* ══════════════════════════════════════════════════════════════════
   MORULA — ui-utils.js
   Utilidades pequeñas y reutilizables: toasts, formato de fecha,
   escape de HTML y la tarjeta de proyecto (misma tarjeta se usa en
   el portafolio público y en el buscador de "proyecto siguiente").
   ══════════════════════════════════════════════════════════════════ */

var MorulaUI = (function () {
  'use strict';

  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + (iso.length <= 10 ? 'T00:00:00' : ''));
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('es-CO', { year: 'numeric', month: 'long' });
  }

  function toast(msg, type) {
    var wrap = document.getElementById('toast-wrap');
    if (!wrap) { console.log('[toast]', msg); return; }
    var el = document.createElement('div');
    el.className = 'mor-toast ' + (type === 'err' ? 'err' : 'ok');
    el.innerHTML = '<span class="dot"></span><span></span>';
    el.querySelector('span:last-child').textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .3s'; el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 300);
    }, 3200);
  }

  function projectCardHTML(p) {
    var cover = (p.cover && p.cover.src) || '';
    var alt = (p.cover && p.cover.alt) || p.title;
    return (
      '<div role="listitem" style="display:contents;">' +
      '<a class="mor-card rev" href="proyecto.html?slug=' + encodeURIComponent(p.slug) + '" aria-label="Ver proyecto ' + escapeHTML(p.title) + '">' +
        '<div class="mor-card-media">' +
          (cover ? '<img src="' + cover + '" alt="' + escapeHTML(alt) + '" loading="lazy" decoding="async">' : '') +
          (p.featured ? '<span class="mor-badge mor-badge-featured">★ Destacado</span>' : '') +
        '</div>' +
        '<div class="mor-card-body">' +
          '<div class="mor-card-eye">' + escapeHTML(p.category || 'Proyecto') + (p.client ? ' · ' + escapeHTML(p.client) : '') + '</div>' +
          '<div class="mor-card-title">' + escapeHTML(p.title || 'Sin título') + '</div>' +
          '<p class="mor-card-desc">' + escapeHTML(p.shortDescription || '') + '</p>' +
          '<div class="mor-card-meta">' +
            (p.services || []).slice(0, 3).map(function (s) { return '<span class="mor-tag">' + escapeHTML(s) + '</span>'; }).join('') +
          '</div>' +
        '</div>' +
      '</a>' +
      '</div>'
    );
  }

  return { escapeHTML: escapeHTML, formatDate: formatDate, toast: toast, projectCardHTML: projectCardHTML };
})();
