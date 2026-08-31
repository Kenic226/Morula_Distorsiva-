/* ══════════════════════════════════════════════════════════════════
   MORULA — form.js
   CMS de proyectos: un único objeto `project` en memoria es la
   fuente de verdad. Los inputs con [data-field="a.b"] se leen y
   escriben con helpers de path; los widgets más complejos (portada,
   galería, servicios, tags, enlaces) mutan `project` directamente.
   Autoguardado con debounce + guardado inmediato en acciones
   explícitas (Guardar borrador / Publicar / Vista previa).
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var project = null;
  var taxonomy = { categories: [], services: [] };
  var slugTouched = false;
  var dirty = false;
  var saveTimer = null;
  var widgets = {};

  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o ? o[k] : undefined; }, obj); }
  function setPath(obj, path, value) {
    var parts = path.split('.'); var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) { cur[parts[i]] = cur[parts[i]] || {}; cur = cur[parts[i]]; }
    cur[parts[parts.length - 1]] = value;
  }
  function fileToDataURL(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  function uid() { return 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }

  // ── autosave ──────────────────────────────────────────────
  function markDirty() {
    dirty = true;
    setSaveStatus('Cambios sin guardar…', 'saving');
  }
  function setSaveStatus(text, cls) {
    ['save-status', 'side-save-status'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.className = el.id === 'save-status' ? 'adm-save-status ' + (cls || '') : 'adm-save-status ' + (cls || '');
    });
  }
  function scheduleAutosave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveNow(); }, 900);
  }
  function saveNow(opts) {
    opts = opts || {};
    return MorulaDB.updateProject(project.id, project).then(function (saved) {
      project = saved;
      dirty = false;
      if (!opts.silent) setSaveStatus('Guardado ' + new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }), 'saved');
      document.getElementById('slug-preview').textContent = project.slug || '…';
      return saved;
    }).catch(function (err) {
      console.error(err);
      setSaveStatus('No se pudo guardar', 'err');
      MorulaUI.toast('No se pudo guardar el proyecto', 'err');
    });
  }

  window.addEventListener('beforeunload', function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // ── binding genérico de [data-field] ──────────────────────
  function bindGenericFields() {
    document.querySelectorAll('[data-field]').forEach(function (el) {
      el.addEventListener('input', onFieldInput);
      el.addEventListener('change', onFieldInput);
    });
  }
  function onFieldInput(e) {
    var el = e.target;
    var field = el.dataset.field;
    var value = el.type === 'checkbox' ? el.checked : el.value;
    setPath(project, field, value);
    if (field === 'title') onTitleChange(value);
    if (field === 'slug') { slugTouched = true; document.getElementById('slug-preview').textContent = value || '…'; }
    markDirty();
    scheduleAutosave();
  }
  function onTitleChange(title) {
    document.getElementById('form-title-display').textContent = title || 'Nuevo proyecto';
    document.getElementById('form-doc-title').textContent = (title || 'Nuevo proyecto') + ' — Admin Morula';
    if (!slugTouched) {
      var s = MorulaDB.slugify(title);
      project.slug = s;
      document.getElementById('f-slug').value = s;
      document.getElementById('slug-preview').textContent = s || '…';
    }
  }

  function populateForm() {
    document.querySelectorAll('[data-field]').forEach(function (el) {
      var v = getPath(project, el.dataset.field);
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v == null ? '' : v;
    });
    document.getElementById('form-title-display').textContent = project.title || 'Nuevo proyecto';
    document.getElementById('form-doc-title').textContent = (project.title || 'Nuevo proyecto') + ' — Admin Morula';
    document.getElementById('slug-preview').textContent = project.slug || '…';
    slugTouched = !!project.slug;
    document.getElementById('danger-card').hidden = false;
    renderCoverPreview();
  }

  // ── Tabs ─────────────────────────────────────────────────
  function bindTabs() {
    document.querySelectorAll('#form-tabs .mor-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { activateTab(btn.dataset.tab); });
    });
  }
  function activateTab(name) {
    document.querySelectorAll('#form-tabs .mor-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    document.querySelectorAll('.mor-tabpanel').forEach(function (p) { p.classList.toggle('on', p.id === 'tab-' + name); });
  }

  // ── Portada ─────────────────────────────────────────────
  function renderCoverPreview() {
    var wrap = document.getElementById('cover-preview-wrap');
    var img = document.getElementById('cover-preview-img');
    if (project.cover && project.cover.src) {
      wrap.hidden = false; img.src = project.cover.src; img.alt = project.cover.alt || '';
    } else {
      wrap.hidden = true;
    }
  }
  function setCoverFromFile(file) {
    if (!file || file.type.indexOf('image/') !== 0) { MorulaUI.toast('El archivo debe ser una imagen', 'err'); return; }
    var dz = document.getElementById('cover-dropzone');
    dz.classList.add('drag'); // reutilizamos el estado visual como indicador de "procesando"
    MorulaImage.compressImageFile(file).then(function (res) {
      dz.classList.remove('drag');
      project.cover = project.cover || {};
      project.cover.src = res.dataUrl;
      document.getElementById('f-cover-url').value = '';
      renderCoverPreview(); markDirty(); scheduleAutosave();
      if (!res.skipped && res.originalSize) {
        var savedPct = Math.round((1 - res.compressedSize / res.originalSize) * 100);
        if (savedPct > 5) MorulaUI.toast('Imagen optimizada (' + savedPct + '% más liviana)');
      }
    }).catch(function () {
      dz.classList.remove('drag');
      MorulaUI.toast('No se pudo procesar la imagen', 'err');
    });
  }
  function bindCover() {
    var dz = document.getElementById('cover-dropzone');
    var input = document.getElementById('cover-file');
    dz.addEventListener('click', function () { input.click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { if (input.files[0]) setCoverFromFile(input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (evt) { dz.addEventListener(evt, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (evt) { dz.addEventListener(evt, function (e) { e.preventDefault(); dz.classList.remove('drag'); }); });
    dz.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) setCoverFromFile(f); });

    document.getElementById('f-cover-url').addEventListener('change', function (e) {
      var v = e.target.value.trim();
      if (!v) return;
      project.cover = project.cover || {}; project.cover.src = v;
      renderCoverPreview(); markDirty(); scheduleAutosave();
    });
    document.getElementById('cover-replace').addEventListener('click', function () { input.click(); });
    document.getElementById('cover-remove').addEventListener('click', function () {
      project.cover = { src: '', alt: '' };
      renderCoverPreview(); markDirty(); scheduleAutosave();
    });
  }

  // ── Galería ─────────────────────────────────────────────
  function galleryRowHTML(g) {
    var media = g.type === 'video' ? '<video class="thumb" src="' + g.src + '" muted></video>' : '<img class="thumb" src="' + g.src + '" alt="">';
    return (
      '<div class="mor-gallery-row" draggable="true" data-id="' + g.id + '">' +
        '<span class="handle" aria-hidden="true">⋮⋮</span>' +
        media +
        '<div class="fields">' +
          '<input type="text" placeholder="Texto alternativo" value="' + MorulaUI.escapeHTML(g.alt || '') + '" data-gfield="alt" aria-label="Texto alternativo">' +
          '<input type="text" placeholder="Descripción / caption" value="' + MorulaUI.escapeHTML(g.caption || '') + '" data-gfield="caption" aria-label="Descripción">' +
        '</div>' +
        '<span class="type-badge">' + g.type + '</span>' +
        '<button type="button" class="rm" aria-label="Quitar del set">✕</button>' +
      '</div>'
    );
  }
  function renderGalleryList() {
    document.getElementById('gallery-list').innerHTML = (project.gallery || []).map(galleryRowHTML).join('');
  }
  function getDragAfterElement(container, y) {
    var els = Array.prototype.slice.call(container.querySelectorAll('.mor-gallery-row:not(.dragging)'));
    return els.reduce(function (closest, child) {
      var box = child.getBoundingClientRect();
      var offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) return { offset: offset, element: child };
      return closest;
    }, { offset: -Infinity, element: null }).element;
  }
  function syncGalleryOrderFromDOM() {
    var ids = Array.prototype.slice.call(document.querySelectorAll('#gallery-list .mor-gallery-row')).map(function (r) { return r.dataset.id; });
    project.gallery = ids.map(function (id) { return project.gallery.find(function (g) { return g.id === id; }); }).filter(Boolean);
    markDirty(); scheduleAutosave();
  }
  function addGalleryFiles(fileList) {
    var files = Array.prototype.slice.call(fileList);
    Promise.all(files.map(function (file) {
      var isVideo = file.type.indexOf('video/') === 0;
      var isImage = file.type.indexOf('image/') === 0;
      if (!isVideo && !isImage) return null;
      if (isVideo) {
        if (file.size > 15 * 1024 * 1024) MorulaUI.toast('Ese video es pesado (>15MB): mejor enlázalo desde "Otros enlaces" en vez de subirlo', 'err');
        return fileToDataURL(file).then(function (dataUrl) {
          return { id: uid(), type: 'video', src: dataUrl, alt: '', caption: '' };
        });
      }
      return MorulaImage.compressImageFile(file).then(function (res) {
        return { id: uid(), type: 'image', src: res.dataUrl, alt: '', caption: '' };
      });
    })).then(function (items) {
      items.filter(Boolean).forEach(function (it) { project.gallery = project.gallery || []; project.gallery.push(it); });
      renderGalleryList(); markDirty(); scheduleAutosave();
      MorulaUI.toast(items.filter(Boolean).length + ' archivo(s) agregados a la galería');
    });
  }
  function bindGallery() {
    var dz = document.getElementById('gallery-dropzone');
    var input = document.getElementById('gallery-file');
    dz.addEventListener('click', function () { input.click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { if (input.files.length) addGalleryFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (evt) { dz.addEventListener(evt, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (evt) { dz.addEventListener(evt, function (e) { e.preventDefault(); dz.classList.remove('drag'); }); });
    dz.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) addGalleryFiles(e.dataTransfer.files); });

    var list = document.getElementById('gallery-list');
    var dragEl = null;
    list.addEventListener('dragstart', function (e) {
      var row = e.target.closest('.mor-gallery-row'); if (!row) return;
      dragEl = row; row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    list.addEventListener('dragend', function () { if (dragEl) dragEl.classList.remove('dragging'); dragEl = null; syncGalleryOrderFromDOM(); });
    list.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (!dragEl) return;
      var after = getDragAfterElement(list, e.clientY);
      if (after == null) list.appendChild(dragEl); else list.insertBefore(dragEl, after);
    });
    list.addEventListener('input', function (e) {
      var row = e.target.closest('.mor-gallery-row'); if (!row) return;
      var g = (project.gallery || []).find(function (x) { return x.id === row.dataset.id; });
      if (!g) return;
      var f = e.target.dataset.gfield;
      if (f) g[f] = e.target.value;
      markDirty(); scheduleAutosave();
    });
    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.rm'); if (!btn) return;
      var row = btn.closest('.mor-gallery-row');
      project.gallery = (project.gallery || []).filter(function (g) { return g.id !== row.dataset.id; });
      renderGalleryList(); markDirty(); scheduleAutosave();
    });
  }

  // ── Servicios ───────────────────────────────────────────
  function renderServicesCheckgrid() {
    var grid = document.getElementById('services-checkgrid');
    grid.innerHTML = taxonomy.services.map(function (s) {
      var checked = (project.services || []).indexOf(s) !== -1;
      return '<label class="mor-check"><input type="checkbox" value="' + MorulaUI.escapeHTML(s) + '" ' + (checked ? 'checked' : '') + '><span>' + MorulaUI.escapeHTML(s) + '</span></label>';
    }).join('');
  }
  function bindServices() {
    document.getElementById('services-checkgrid').addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var v = e.target.value;
      project.services = project.services || [];
      if (e.target.checked) { if (project.services.indexOf(v) === -1) project.services.push(v); }
      else { project.services = project.services.filter(function (x) { return x !== v; }); }
      markDirty(); scheduleAutosave();
    });
    document.getElementById('f-new-service').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var v = e.target.value.trim(); if (!v) return;
      MorulaDB.addTaxonomyValue('services', v).then(function (tax) {
        taxonomy = tax;
        project.services = project.services || [];
        if (project.services.indexOf(v) === -1) project.services.push(v);
        renderServicesCheckgrid();
        markDirty(); scheduleAutosave();
      });
      e.target.value = '';
    });
  }

  // ── Otros enlaces ───────────────────────────────────────
  function renderOtherLinks() {
    var wrap = document.getElementById('other-links-list');
    var other = (project.links && project.links.other) || [];
    wrap.innerHTML = other.map(function (o, i) {
      return '<div class="adm-link-row" data-i="' + i + '">' +
        '<input class="mor-input" type="text" placeholder="Etiqueta (Ej. Brochure PDF)" value="' + MorulaUI.escapeHTML(o.label || '') + '" data-olfield="label">' +
        '<input class="mor-input" type="url" placeholder="https://…" value="' + MorulaUI.escapeHTML(o.url || '') + '" data-olfield="url">' +
        '<button type="button" class="mor-btn mor-btn-ghost mor-btn-sm" aria-label="Quitar enlace">✕</button>' +
      '</div>';
    }).join('');
  }
  function bindOtherLinks() {
    document.getElementById('add-other-link').addEventListener('click', function () {
      project.links = project.links || {}; project.links.other = project.links.other || [];
      project.links.other.push({ label: '', url: '' });
      renderOtherLinks(); markDirty(); scheduleAutosave();
    });
    document.getElementById('other-links-list').addEventListener('input', function (e) {
      var row = e.target.closest('.adm-link-row'); if (!row) return;
      var i = Number(row.dataset.i);
      var f = e.target.dataset.olfield;
      if (f) project.links.other[i][f] = e.target.value;
      markDirty(); scheduleAutosave();
    });
    document.getElementById('other-links-list').addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      var row = btn.closest('.adm-link-row');
      var i = Number(row.dataset.i);
      project.links.other.splice(i, 1);
      renderOtherLinks(); markDirty(); scheduleAutosave();
    });
  }

  // ── Tags simples (tools, technologies, tags) ────────────
  function bindSimpleTagInputs() {
    widgets.tools = MorulaAdmin.tagInput(document.getElementById('tag-tools'), {
      initial: project.tools || [],
      onChange: function (v) { project.tools = v; markDirty(); scheduleAutosave(); }
    });
    widgets.technologies = MorulaAdmin.tagInput(document.getElementById('tag-technologies'), {
      initial: project.technologies || [],
      onChange: function (v) { project.technologies = v; markDirty(); scheduleAutosave(); }
    });
    widgets.tags = MorulaAdmin.tagInput(document.getElementById('tag-tags'), {
      initial: project.tags || [],
      onChange: function (v) { project.tags = v; markDirty(); scheduleAutosave(); }
    });
  }

  // ── SEO autofill ────────────────────────────────────────
  function bindSEO() {
    document.getElementById('btn-autofill-seo').addEventListener('click', function () {
      project.seo = project.seo || {};
      project.seo.title = (project.title || 'Proyecto') + ' — Morula Distorsiva';
      project.seo.description = project.shortDescription || '';
      project.seo.keywords = (project.tags || []).join(', ');
      project.seo.ogImage = (project.cover && project.cover.src) || '';
      document.getElementById('f-seo-title').value = project.seo.title;
      document.getElementById('f-seo-desc').value = project.seo.description;
      document.getElementById('f-seo-keywords').value = project.seo.keywords;
      document.getElementById('f-seo-ogimage').value = project.seo.ogImage;
      markDirty(); scheduleAutosave();
      MorulaUI.toast('SEO generado a partir del proyecto');
    });
  }

  // ── Validación para publicar ────────────────────────────
  function clearErrors() {
    document.querySelectorAll('.mor-error.show').forEach(function (el) { el.classList.remove('show'); });
    document.querySelectorAll('.mor-input.err, .mor-textarea.err').forEach(function (el) { el.classList.remove('err'); });
  }
  function showError(field, tab) {
    var errEl = document.querySelector('[data-error-for="' + field + '"]');
    if (errEl) errEl.classList.add('show');
    var inputEl = document.querySelector('[data-field="' + field + '"]');
    if (inputEl) inputEl.classList.add('err');
    return tab;
  }
  function validateForPublish() {
    clearErrors();
    var firstTab = null;
    if (!project.title || !project.title.trim()) firstTab = firstTab || showError('title', 'general');
    if (!project.category || !project.category.trim()) firstTab = firstTab || showError('category', 'general');
    if (!project.shortDescription || !project.shortDescription.trim()) firstTab = firstTab || showError('shortDescription', 'general');
    if (!project.cover || !project.cover.src) firstTab = firstTab || showError('cover.src', 'portada');
    return firstTab; // null si es válido
  }

  // ── Acciones principales ────────────────────────────────
  function bindActions() {
    document.getElementById('btn-save-draft').addEventListener('click', function () {
      project.status = 'draft';
      document.getElementById('f-status').value = 'draft';
      saveNow().then(function () { MorulaUI.toast('Guardado como borrador'); });
    });
    document.getElementById('btn-publish').addEventListener('click', function () {
      var invalidTab = validateForPublish();
      if (invalidTab) {
        activateTab(invalidTab);
        MorulaUI.toast('Completa los campos obligatorios antes de publicar', 'err');
        return;
      }
      project.status = 'published';
      document.getElementById('f-status').value = 'published';
      saveNow().then(function () { MorulaUI.toast('Proyecto publicado ✓'); });
    });
    document.getElementById('btn-preview').addEventListener('click', function () {
      saveNow({ silent: true }).then(function () {
        window.open('../proyecto.html?preview=1&id=' + project.id, '_blank', 'noopener');
      });
    });
    document.getElementById('btn-delete-project').addEventListener('click', function () {
      MorulaAdmin.confirmModal({
        title: '¿Eliminar este proyecto?',
        text: 'Se moverá a la papelera del panel de administración. Podrás restaurarlo desde ahí.',
        okLabel: 'Eliminar'
      }).then(function (ok) {
        if (!ok) return;
        dirty = false;
        MorulaDB.softDeleteProject(project.id).then(function () {
          MorulaUI.toast('Proyecto eliminado');
          location.href = 'index.html';
        });
      });
    });
  }

  // ── Init ─────────────────────────────────────────────────
  function init() {
    var id = qs('id');
    var loadPromise = id
      ? MorulaDB.getProject(id).then(function (p) { if (!p) throw new Error('not-found'); return p; })
      : MorulaDB.createProject({}).then(function (p) { history.replaceState(null, '', 'form.html?id=' + p.id); return p; });

    Promise.all([loadPromise, MorulaDB.getTaxonomy()]).then(function (r) {
      project = r[0]; taxonomy = r[1];
      document.getElementById('dl-categories').innerHTML = taxonomy.categories.map(function (c) { return '<option value="' + MorulaUI.escapeHTML(c) + '">'; }).join('');

      populateForm();
      renderGalleryList();
      renderServicesCheckgrid();
      renderOtherLinks();
      bindSimpleTagInputs();

      bindGenericFields();
      bindTabs();
      bindCover();
      bindGallery();
      bindServices();
      bindOtherLinks();
      bindSEO();
      bindActions();

      setSaveStatus(project.updatedAt ? 'Guardado' : '—', 'saved');
    }).catch(function (err) {
      console.error(err);
      MorulaUI.toast('No se encontró el proyecto', 'err');
      setTimeout(function () { location.href = 'index.html'; }, 1200);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
