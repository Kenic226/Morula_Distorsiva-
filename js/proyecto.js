/* ══════════════════════════════════════════════════════════════════
   MORULA — proyecto.js
   Página individual de proyecto ("case study"). Lee ?slug=xxx de
   la URL, busca el proyecto en MorulaDB y renderiza cada bloque
   solo si tiene contenido (no fuerza secciones vacías). También
   soporta modo vista previa (?preview=1&id=xxx) usado por el
   panel de administración para ver un borrador sin publicarlo.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var BLOCKS = [
    ['context', 'El contexto'],
    ['challenge', 'El reto'],
    ['objective', 'Objetivo'],
    ['strategy', 'Estrategia'],
    ['process', 'Proceso'],
    ['solution', 'Solución'],
    ['results', 'Resultados'],
    ['impact', 'Impacto']
  ];

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function setSEO(p) {
    var title = (p.seo && p.seo.title) || (p.title + ' — Morula Distorsiva');
    var desc = (p.seo && p.seo.description) || p.shortDescription || '';
    var img = (p.seo && p.seo.ogImage) || (p.cover && p.cover.src) || '';
    document.getElementById('doc-title').textContent = title;
    document.getElementById('meta-desc').setAttribute('content', desc);
    document.getElementById('og-title').setAttribute('content', title);
    document.getElementById('og-desc').setAttribute('content', desc);
    document.getElementById('twitter-title').setAttribute('content', title);
    document.getElementById('twitter-desc').setAttribute('content', desc);
    if (img) {
      document.getElementById('og-image').setAttribute('content', img);
      document.getElementById('twitter-image').setAttribute('content', img);
    }
    if (p.seo && p.seo.keywords) {
      var m = document.createElement('meta');
      m.name = 'keywords'; m.content = p.seo.keywords;
      document.head.appendChild(m);
    }

    // canonical: la URL real del proyecto (slug, sin parámetros de vista previa)
    var canonical = document.getElementById('canonical-link');
    if (canonical) canonical.href = location.origin + location.pathname + '?slug=' + encodeURIComponent(p.slug);

    // JSON-LD (datos estructurados) para que buscadores entiendan que es un caso de estudio/portafolio
    var ld = document.getElementById('ld-json');
    if (ld) {
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: p.title,
        description: desc,
        image: img || undefined,
        url: canonical ? canonical.href : undefined,
        creator: { '@type': 'Organization', name: 'Morula Distorsiva' },
        keywords: (p.tags || []).join(', ') || undefined,
        dateCreated: p.date || undefined,
        about: p.category || undefined
      });
    }
  }

  function renderMeta(p) {
    var items = [];
    if (p.client) items.push(['Cliente', p.client]);
    if (p.category) items.push(['Categoría', p.category]);
    if (p.date) items.push(['Fecha', MorulaUI.formatDate(p.date)]);
    if (p.role) items.push(['Rol', p.role]);
    document.getElementById('pj-meta-row').innerHTML = items.map(function (it) {
      return '<div class="pj-meta-item"><div class="pj-meta-lbl">' + MorulaUI.escapeHTML(it[0]) + '</div><div class="pj-meta-val">' + MorulaUI.escapeHTML(it[1]) + '</div></div>';
    }).join('');
    document.getElementById('pj-crumb-cat').textContent = p.category || 'Proyecto';
  }

  function renderHero(p) {
    var media = document.getElementById('pj-hero-media');
    var src = p.cover && p.cover.src;
    var alt = (p.cover && p.cover.alt) || p.title;
    media.innerHTML = src ? '<img src="' + src + '" alt="' + MorulaUI.escapeHTML(alt) + '">' : '';
    document.getElementById('pj-title').textContent = p.title || 'Sin título';
  }

  function renderBlocks(p) {
    var html = BLOCKS.map(function (b) {
      var key = b[0], label = b[1];
      var val = (p[key] || '').trim();
      if (!val) return '';
      return (
        '<section class="pj-block rev">' +
          '<div class="pj-block-eye">' + label + '</div>' +
          (BLOCKS.indexOf(b) === 0 ? '' : '<h2 class="pj-block-title">' + label + '</h2>') +
          '<p class="pj-block-text">' + MorulaUI.escapeHTML(val) + '</p>' +
        '</section>'
      );
    }).join('');
    document.getElementById('pj-blocks').innerHTML = html;
    document.getElementById('pj-lead').textContent = p.shortDescription || '';
  }

  var galleryItems = [];
  function renderGallery(p) {
    var items = p.gallery || [];
    galleryItems = items;
    var wrap = document.getElementById('pj-gallery-wrap');
    if (!items.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    document.getElementById('pj-gallery').innerHTML = items.map(function (g, i) {
      var media = g.type === 'video'
        ? '<video src="' + g.src + '" muted playsinline></video>'
        : '<img src="' + g.src + '" alt="' + MorulaUI.escapeHTML(g.alt || p.title) + '" loading="lazy">';
      return '<figure class="rev" data-idx="' + i + '" tabindex="0" role="button" aria-label="Ampliar imagen ' + (i + 1) + '">' + media + '</figure>';
    }).join('');
  }

  function renderServices(p) {
    var wrap = document.getElementById('pj-services-wrap');
    if (!(p.services || []).length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    document.getElementById('pj-services').innerHTML = p.services.map(function (s) {
      return '<span class="mor-tag">' + MorulaUI.escapeHTML(s) + '</span>';
    }).join('');
  }

  function renderTech(p) {
    var wrap = document.getElementById('pj-tech-wrap');
    var items = [];
    if ((p.tools || []).length) items.push(['Herramientas', p.tools.join(', ')]);
    if ((p.technologies || []).length) items.push(['Tecnologías', p.technologies.join(', ')]);
    if (p.team) items.push(['Equipo', p.team]);
    if (p.duration) items.push(['Duración', p.duration]);
    if (!items.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    document.getElementById('pj-techgrid').innerHTML = items.map(function (it) {
      return '<div><div class="pj-tech-lbl">' + MorulaUI.escapeHTML(it[0]) + '</div><div class="pj-tech-val">' + MorulaUI.escapeHTML(it[1]) + '</div></div>';
    }).join('');
  }

  function renderLinks(p) {
    var wrap = document.getElementById('pj-links-wrap');
    var L = p.links || {};
    var pairs = [['website', 'Sitio web'], ['behance', 'Behance'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['vimeo', 'Vimeo'], ['linkedin', 'LinkedIn']];
    var out = pairs.filter(function (pr) { return L[pr[0]]; }).map(function (pr) {
      return '<a class="mor-btn mor-btn-ghost mor-btn-sm" href="' + MorulaUI.escapeHTML(L[pr[0]]) + '" target="_blank" rel="noopener noreferrer">' + pr[1] + ' ↗</a>';
    });
    (L.other || []).forEach(function (o) {
      if (o && o.url) out.push('<a class="mor-btn mor-btn-ghost mor-btn-sm" href="' + MorulaUI.escapeHTML(o.url) + '" target="_blank" rel="noopener noreferrer">' + MorulaUI.escapeHTML(o.label || 'Enlace') + ' ↗</a>');
    });
    if (!out.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    document.getElementById('pj-links').innerHTML = out.join('');
  }

  function pnCardHTML(p, dir) {
    if (!p) return '<span></span>';
    var eye = dir === 'prev' ? '← Proyecto anterior' : 'Proyecto siguiente →';
    return '<a class="pj-pn-link ' + dir + '" href="proyecto.html?slug=' + encodeURIComponent(p.slug) + '">' +
      '<div class="pj-pn-eye">' + eye + '</div><div class="pj-pn-title">' + MorulaUI.escapeHTML(p.title) + '</div></a>';
  }

  function renderPrevNext(p) {
    MorulaDB.nextPrev(p.id, { loop: true }).then(function (r) {
      document.getElementById('pj-prevnext').innerHTML = pnCardHTML(r.prev, 'prev') + pnCardHTML(r.next, 'next');
    });
  }

  // ── Lightbox ──
  var lb = {};
  function openLightbox(idx) {
    lb.idx = idx;
    renderLB();
    document.getElementById('pj-lightbox').classList.add('open');
    document.body.style.overflow = 'hidden';
    document.getElementById('pj-lb-close').focus();
  }
  function closeLightbox() {
    document.getElementById('pj-lightbox').classList.remove('open');
    document.body.style.overflow = '';
  }
  function renderLB() {
    var item = galleryItems[lb.idx];
    if (!item) return;
    var mediaEl = document.getElementById('pj-lb-media');
    mediaEl.innerHTML = item.type === 'video'
      ? '<video src="' + item.src + '" controls autoplay></video>'
      : '<img src="' + item.src + '" alt="' + MorulaUI.escapeHTML(item.alt || '') + '">';
    document.getElementById('pj-lb-cap').textContent = item.caption || item.alt || '';
  }
  function stepLB(delta) {
    lb.idx = (lb.idx + delta + galleryItems.length) % galleryItems.length;
    renderLB();
  }

  function initLightboxEvents() {
    document.getElementById('pj-gallery').addEventListener('click', function (e) {
      var fig = e.target.closest('figure[data-idx]');
      if (fig) openLightbox(Number(fig.dataset.idx));
    });
    document.getElementById('pj-gallery').addEventListener('keydown', function (e) {
      var fig = e.target.closest('figure[data-idx]');
      if (fig && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLightbox(Number(fig.dataset.idx)); }
    });
    document.getElementById('pj-lb-close').addEventListener('click', closeLightbox);
    document.getElementById('pj-lb-prev').addEventListener('click', function () { stepLB(-1); });
    document.getElementById('pj-lb-next').addEventListener('click', function () { stepLB(1); });
    document.getElementById('pj-lightbox').addEventListener('click', function (e) { if (e.target.id === 'pj-lightbox') closeLightbox(); });
    document.addEventListener('keydown', function (e) {
      if (!document.getElementById('pj-lightbox').classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLB(-1);
      if (e.key === 'ArrowRight') stepLB(1);
    });
  }

  function showNotFound() {
    document.getElementById('pj-loading').hidden = true;
    document.getElementById('pj-notfound').style.display = 'block';
  }

  function render(p) {
    setSEO(p);
    renderHero(p);
    renderMeta(p);
    renderBlocks(p);
    renderGallery(p);
    renderServices(p);
    renderTech(p);
    renderLinks(p);
    renderPrevNext(p);
    document.getElementById('pj-loading').hidden = true;
    document.getElementById('pj-content').hidden = false;
    if (p.status !== 'published') document.getElementById('pj-draft-banner').style.display = 'block';
    if (window.MorulaReveal) window.MorulaReveal();
    initLightboxEvents();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var slug = qs('slug');
    var previewId = qs('preview') === '1' ? qs('id') : null;

    MorulaDB.bootstrap('data/projects.json', window.MORULA_SEED_PROJECTS || []).then(function () {
      if (previewId) return MorulaDB.getProject(previewId);
      if (!slug) return null;
      return MorulaDB.getProjectBySlug(slug);
    }).then(function (p) {
      if (!p) return showNotFound();
      if (!previewId && p.status !== 'published') return showNotFound();
      render(p);
    }).catch(function (err) {
      console.error(err);
      showNotFound();
    });
  });
})();
