/* ══════════════════════════════════════════════════════════════════
   MORULA — list.js
   Dashboard, listado de proyectos, papelera y taxonomía editable.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var state = { q: '', status: '', category: '', sort: 'order', tab: 'active' };
  var taxonomy = { categories: [], services: [] };

  function renderStorageModeNote() {
    var el = document.getElementById('storage-mode-note');
    if (!el) return;
    if (window.MORULA_MODE === 'supabase') {
      el.innerHTML = '<strong>Base de datos en la nube activa (Supabase):</strong> los proyectos se guardan en tu base de datos real y se ven igual para cualquier visitante del sitio, desde cualquier dispositivo — ya no dependen de este navegador. Las imágenes se suben al bucket <code>project-images</code>.';
    } else {
      el.innerHTML = '<strong>Modo local (sin base de datos en la nube):</strong> los proyectos se guardan en este navegador (IndexedDB), no en un servidor. Para publicarlos a todos los visitantes del sitio real, usa <strong>Exportar datos</strong> aquí y reemplaza <code>data/projects.json</code> por ese archivo — o conecta la base de datos gratuita siguiendo <code>DEPLOY.md</code> (recomendado).';
    }
  }

  function refreshStats() {
    MorulaDB.stats().then(function (s) {
      document.getElementById('st-total').textContent = s.total;
      document.getElementById('st-published').textContent = s.published;
      document.getElementById('st-draft').textContent = s.draft;
      document.getElementById('st-featured').textContent = s.featured;
      document.getElementById('st-trashed').textContent = s.trashed;
    });
  }

  function statusBadge(status) {
    var labels = { draft: 'Borrador', published: 'Publicado', archived: 'Archivado' };
    return '<span class="mor-status mor-status-' + status + '">' + (labels[status] || status) + '</span>';
  }

  function rowActionsHTML(p) {
    var publishLabel = p.status === 'published' ? 'Despublicar' : 'Publicar';
    return (
      '<div class="mor-row-actions">' +
        '<a class="mor-btn mor-btn-ghost mor-btn-sm" href="form.html?id=' + p.id + '">Editar</a>' +
        '<a class="mor-btn mor-btn-ghost mor-btn-sm" href="../proyecto.html?preview=1&id=' + p.id + '" target="_blank" rel="noopener">Ver</a>' +
        '<button class="mor-btn mor-btn-ghost mor-btn-sm" data-act="duplicate" data-id="' + p.id + '">Duplicar</button>' +
        '<button class="mor-btn mor-btn-ghost mor-btn-sm" data-act="toggle-publish" data-id="' + p.id + '">' + publishLabel + '</button>' +
        (p.status !== 'archived' ? '<button class="mor-btn mor-btn-ghost mor-btn-sm" data-act="archive" data-id="' + p.id + '">Archivar</button>' : '') +
        '<button class="mor-btn mor-btn-danger mor-btn-sm" data-act="trash" data-id="' + p.id + '">Eliminar</button>' +
      '</div>'
    );
  }

  function renderActiveTable(list) {
    var tbody = document.getElementById('tbl-active');
    document.getElementById('empty-active').hidden = list.length > 0;
    tbody.innerHTML = list.map(function (p) {
      return '<tr>' +
        '<td><img class="mor-table-thumb" src="' + (p.cover && p.cover.src || '') + '" alt=""></td>' +
        '<td><strong>' + MorulaUI.escapeHTML(p.title || 'Sin título') + '</strong></td>' +
        '<td>' + MorulaUI.escapeHTML(p.client || '—') + '</td>' +
        '<td>' + MorulaUI.escapeHTML(p.category || '—') + '</td>' +
        '<td>' + statusBadge(p.status) + '</td>' +
        '<td>' + MorulaUI.escapeHTML(p.date || '—') + '</td>' +
        '<td>' + (p.featured ? '★' : '—') + '</td>' +
        '<td>' + rowActionsHTML(p) + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderTrashTable(list) {
    var tbody = document.getElementById('tbl-trash');
    document.getElementById('empty-trash').hidden = list.length > 0;
    tbody.innerHTML = list.map(function (p) {
      return '<tr>' +
        '<td><img class="mor-table-thumb" src="' + (p.cover && p.cover.src || '') + '" alt=""></td>' +
        '<td><strong>' + MorulaUI.escapeHTML(p.title || 'Sin título') + '</strong></td>' +
        '<td>' + MorulaUI.escapeHTML((p.deletedAt || '').slice(0, 10)) + '</td>' +
        '<td class="mor-row-actions">' +
          '<button class="mor-btn mor-btn-ghost mor-btn-sm" data-act="restore" data-id="' + p.id + '">Restaurar</button>' +
          '<button class="mor-btn mor-btn-danger mor-btn-sm" data-act="hard-delete" data-id="' + p.id + '">Eliminar definitivamente</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function loadActive() {
    return MorulaDB.listProjects({ q: state.q, status: state.status || undefined, category: state.category || undefined, sort: state.sort }).then(renderActiveTable);
  }
  function loadTrash() {
    return MorulaDB.listProjects({ includeDeleted: true }).then(function (all) {
      renderTrashTable(all.filter(function (p) { return p.deletedAt; }));
    });
  }
  function loadAll() { refreshStats(); loadActive(); loadTrash(); }

  function bindFilters() {
    var qEl = document.getElementById('ad-q'), t;
    qEl.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { state.q = qEl.value.trim(); loadActive(); }, 200); });
    document.getElementById('ad-status').addEventListener('change', function (e) { state.status = e.target.value; loadActive(); });
    document.getElementById('ad-category').addEventListener('change', function (e) { state.category = e.target.value; loadActive(); });
    document.getElementById('ad-sort').addEventListener('change', function (e) { state.sort = e.target.value; loadActive(); });
  }

  function bindTabs() {
    document.querySelectorAll('#list-tabs .mor-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#list-tabs .mor-tab').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        var tab = btn.dataset.tab;
        document.getElementById('tabpanel-active').classList.toggle('on', tab === 'active');
        document.getElementById('tabpanel-trash').classList.toggle('on', tab === 'trash');
        document.getElementById('active-filters').style.display = tab === 'active' ? '' : 'none';
      });
    });
  }

  function bindRowActions() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.dataset.id, act = btn.dataset.act;

      if (act === 'duplicate') {
        MorulaDB.duplicateProject(id).then(function () { MorulaUI.toast('Proyecto duplicado'); loadAll(); });
      } else if (act === 'toggle-publish') {
        MorulaDB.getProject(id).then(function (p) {
          var next = p.status === 'published' ? 'draft' : 'published';
          return MorulaDB.updateProject(id, { status: next });
        }).then(function () { MorulaUI.toast('Estado actualizado'); loadAll(); });
      } else if (act === 'archive') {
        MorulaDB.updateProject(id, { status: 'archived' }).then(function () { MorulaUI.toast('Proyecto archivado'); loadAll(); });
      } else if (act === 'trash') {
        MorulaAdmin.confirmModal({
          title: '¿Eliminar este proyecto?',
          text: 'Se moverá a la papelera. Desde ahí puedes restaurarlo o eliminarlo definitivamente.',
          okLabel: 'Eliminar'
        }).then(function (ok) {
          if (!ok) return;
          MorulaDB.softDeleteProject(id).then(function () { MorulaUI.toast('Movido a la papelera'); loadAll(); });
        });
      } else if (act === 'restore') {
        MorulaDB.restoreProject(id).then(function () { MorulaUI.toast('Proyecto restaurado'); loadAll(); });
      } else if (act === 'hard-delete') {
        MorulaAdmin.confirmModal({
          title: '¿Eliminar definitivamente?',
          text: 'Esta acción no se puede deshacer. El proyecto y sus imágenes se perderán para siempre.',
          okLabel: 'Eliminar para siempre'
        }).then(function (ok) {
          if (!ok) return;
          MorulaDB.hardDeleteProject(id).then(function () { MorulaUI.toast('Proyecto eliminado'); loadAll(); });
        });
      }
    });
  }

  function bindTaxonomy() {
    MorulaDB.getTaxonomy().then(function (tax) {
      taxonomy = tax;
      var catSelect = document.getElementById('ad-category');
      catSelect.innerHTML = '<option value="">Categoría</option>' + tax.categories.map(function (c) { return '<option value="' + MorulaUI.escapeHTML(c) + '">' + MorulaUI.escapeHTML(c) + '</option>'; }).join('');

      MorulaAdmin.tagInput(document.getElementById('tax-categories'), {
        initial: tax.categories,
        onChange: function (values) { taxonomy.categories = values; MorulaDB.setTaxonomy(taxonomy); catSelect.innerHTML = '<option value="">Categoría</option>' + values.map(function (c) { return '<option value="' + MorulaUI.escapeHTML(c) + '">' + MorulaUI.escapeHTML(c) + '</option>'; }).join(''); }
      });
      MorulaAdmin.tagInput(document.getElementById('tax-services'), {
        initial: tax.services,
        onChange: function (values) { taxonomy.services = values; MorulaDB.setTaxonomy(taxonomy); }
      });
    });
  }

  function bindExportImport() {
    document.getElementById('btn-export').addEventListener('click', function () {
      MorulaAdmin.exportToFile().then(function () { MorulaUI.toast('Datos exportados'); });
    });
    document.getElementById('file-import').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      MorulaAdmin.importFromFile(file).then(function () { MorulaUI.toast('Datos importados'); loadAll(); bindTaxonomy(); })
        .catch(function () { MorulaUI.toast('El archivo no es un export válido de Morula', 'err'); });
      e.target.value = '';
    });

    var btnSite = document.getElementById('btn-download-site');
    if (btnSite) {
      btnSite.addEventListener('click', function () {
        if (btnSite.getAttribute('aria-disabled') === 'true') return;
        var original = btnSite.textContent;
        btnSite.setAttribute('aria-disabled', 'true');
        btnSite.textContent = 'Empaquetando…';
        MorulaAdmin.downloadSite().then(function (res) {
          if (res && res.missing && res.missing.length) {
            MorulaUI.toast('Sitio descargado (sin ' + res.missing.length + ' archivo(s) que no se encontraron)', 'err');
            console.warn('[Descargar sitio] no se incluyeron:', res.missing);
          } else {
            MorulaUI.toast('Sitio descargado — súbelo a tu hosting o al repositorio');
          }
        }).catch(function (err) {
          MorulaUI.toast('No se pudo generar el sitio: ' + err.message, 'err');
        }).then(function () {
          btnSite.textContent = original;
          btnSite.removeAttribute('aria-disabled');
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderStorageModeNote();
    MorulaDB.bootstrap('../data/projects.json', window.MORULA_SEED_PROJECTS || []).then(function () {
      loadAll();
      bindFilters();
      bindTabs();
      bindRowActions();
      bindTaxonomy();
      bindExportImport();
    });
  });
})();
