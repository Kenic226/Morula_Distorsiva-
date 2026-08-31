/* ══════════════════════════════════════════════════════════════════
   MORULA — portafolio.js
   Lógica de la página pública del portafolio: carga proyectos
   publicados desde MorulaDB, pinta destacados + grid, y conecta
   buscador / filtros / orden, todo sin recargar la página.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var state = { q: '', category: '', service: '', year: '', sort: 'order', onlyFeatured: false };
  var els = {};

  function fillSelect(select, values, placeholder) {
    select.innerHTML = '<option value="">' + placeholder + '</option>' +
      values.map(function (v) { return '<option value="' + MorulaUI.escapeHTML(v) + '">' + MorulaUI.escapeHTML(v) + '</option>'; }).join('');
  }

  function renderFeatured(all) {
    var featured = all.filter(function (p) { return p.featured; }).slice(0, 6);
    document.getElementById('pf-featured').hidden = featured.length === 0;
    document.getElementById('pf-featured-count').textContent = featured.length + ' proyecto' + (featured.length === 1 ? '' : 's');
    els.featuredStrip.innerHTML = featured.map(MorulaUI.projectCardHTML).join('');
    if (window.MorulaReveal) window.MorulaReveal();
  }

  function applyFiltersAndRender(all) {
    var filtered = all.filter(function (p) {
      if (state.category && p.category !== state.category) return false;
      if (state.service && (p.services || []).indexOf(state.service) === -1) return false;
      if (state.year && String(p.date || '').slice(0, 4) !== state.year) return false;
      if (state.onlyFeatured && !p.featured) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        var hay = [p.title, p.client, p.shortDescription, p.category, (p.tags || []).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (state.sort === 'date-desc') return (b.date || '').localeCompare(a.date || '');
      if (state.sort === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      if (state.sort === 'title') return (a.title || '').localeCompare(b.title || '');
      return (a.order || 0) - (b.order || 0);
    });

    document.getElementById('pf-total-count').textContent = all.length + ' proyecto' + (all.length === 1 ? '' : 's');
    document.getElementById('pf-results-info').textContent = filtered.length === all.length
      ? 'Mostrando todos los proyectos'
      : 'Mostrando ' + filtered.length + ' de ' + all.length + ' proyectos';

    els.list.innerHTML = filtered.map(MorulaUI.projectCardHTML).join('');
    els.list.removeAttribute('aria-busy');
    document.getElementById('pf-empty').hidden = filtered.length > 0;
    if (window.MorulaReveal) window.MorulaReveal();
  }

  function load() {
    return Promise.all([
      MorulaDB.listProjects({ status: 'published' }),
      MorulaDB.getTaxonomy()
    ]).then(function (r) {
      var all = r[0], tax = r[1];
      fillSelect(els.category, tax.categories, 'Categoría');
      fillSelect(els.service, tax.services, 'Servicio');
      var years = Array.from(new Set(all.map(function (p) { return String(p.date || '').slice(0, 4); }).filter(Boolean))).sort().reverse();
      fillSelect(els.year, years, 'Año');
      renderFeatured(all);
      applyFiltersAndRender(all);
      return all;
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    els.featuredStrip = document.getElementById('pf-featured-strip');
    els.list = document.getElementById('pf-list');
    els.category = document.getElementById('pf-category');
    els.service = document.getElementById('pf-service');
    els.year = document.getElementById('pf-year');
    els.sort = document.getElementById('pf-sort');
    els.q = document.getElementById('pf-q');
    els.featuredToggle = document.getElementById('pf-featured-toggle');

    var allCache = [];

    MorulaDB.bootstrap('data/projects.json', window.MORULA_SEED_PROJECTS || []).then(load).then(function (all) { allCache = all; });

    var debounceTimer;
    els.q.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () { state.q = els.q.value.trim(); applyFiltersAndRender(allCache); }, 200);
    });
    els.category.addEventListener('change', function () { state.category = els.category.value; applyFiltersAndRender(allCache); });
    els.service.addEventListener('change', function () { state.service = els.service.value; applyFiltersAndRender(allCache); });
    els.year.addEventListener('change', function () { state.year = els.year.value; applyFiltersAndRender(allCache); });
    els.sort.addEventListener('change', function () { state.sort = els.sort.value; applyFiltersAndRender(allCache); });
    els.featuredToggle.addEventListener('click', function () {
      state.onlyFeatured = !state.onlyFeatured;
      els.featuredToggle.classList.toggle('on', state.onlyFeatured);
      els.featuredToggle.setAttribute('aria-pressed', String(state.onlyFeatured));
      applyFiltersAndRender(allCache);
    });
    document.getElementById('pf-clear-filters').addEventListener('click', function () {
      state = { q: '', category: '', service: '', year: '', sort: 'order', onlyFeatured: false };
      els.q.value = ''; els.category.value = ''; els.service.value = ''; els.year.value = ''; els.sort.value = 'order';
      els.featuredToggle.classList.remove('on'); els.featuredToggle.setAttribute('aria-pressed', 'false');
      applyFiltersAndRender(allCache);
    });

    // re-cargar por si se navega de vuelta desde /admin tras publicar algo
    window.addEventListener('pageshow', function () {
      MorulaDB.listProjects({ status: 'published' }).then(function (all) { allCache = all; applyFiltersAndRender(all); renderFeatured(all); });
    });
  });
})();
