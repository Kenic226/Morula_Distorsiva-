/* ══════════════════════════════════════════════════════════════════
   MORULA — db-local.js
   Motor de datos LOCAL (IndexedDB) — funciona sin ninguna cuenta ni
   configuración, ideal para probar el sitio o para quien no quiera
   montar el backend gratuito todavía.

   Expone exactamente la misma interfaz que js/db-supabase.js. El
   adaptador (js/db.js) decide cuál de los dos exponer como
   `MorulaDB` según si js/config.js tiene credenciales de Supabase
   — así ninguna página necesita saber cuál está activo. Ese es el
   punto 26 (Arquitectura) del encargo original: una base que
   pudiera crecer sin reescribir el resto del sitio.

   Limitación de este motor (no aplica en modo Supabase — ver
   DEPLOY.md): IndexedDB es local a este navegador/dispositivo. Los
   proyectos que crees en /admin en modo local se guardan aquí. Para
   publicarlos a todos los visitantes del sitio real sin backend, usa
   "Exportar datos" en el dashboard y reemplaza data/projects.json
   con ese archivo.
   ══════════════════════════════════════════════════════════════════ */

var MorulaDBLocal = (function () {
  'use strict';

  var DB_NAME = 'morula_portfolio';
  var DB_VERSION = 1;
  var STORE_PROJECTS = 'projects';
  var STORE_META = 'meta';

  var _dbPromise = null;

  function openDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          var store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
          store.createIndex('slug', 'slug', { unique: true });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('featured', 'featured', { unique: false });
          store.createIndex('order', 'order', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error); };
    });
    return _dbPromise;
  }

  function tx(storeName, mode) {
    return openDB().then(function (db) {
      return db.transaction(storeName, mode).objectStore(storeName);
    });
  }

  function reqToPromise(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  // ── utilidades ──────────────────────────────────────────────
  function uid() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function slugify(text) {
    return (text || '')
      .toString().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function uniqueSlug(base, excludeId) {
    return listProjects({ includeDeleted: true }).then(function (all) {
      var s = slugify(base) || 'proyecto';
      var candidate = s, n = 2;
      while (all.some(function (p) { return p.slug === candidate && p.id !== excludeId; })) {
        candidate = s + '-' + n; n++;
      }
      return candidate;
    });
  }

  function emptyProject() {
    var now = new Date().toISOString();
    return {
      id: uid(),
      title: '', slug: '', client: '', category: '', subcategory: '',
      date: now.slice(0, 10), status: 'draft', featured: false, order: Date.now(),
      shortDescription: '',
      cover: { src: '', alt: '' },
      context: '', challenge: '', objective: '', strategy: '', process: '', solution: '', results: '', impact: '',
      role: '', services: [], tools: [], technologies: [], team: '', duration: '',
      gallery: [], links: { website: '', behance: '', instagram: '', youtube: '', vimeo: '', linkedin: '', other: [] },
      tags: [],
      seo: { title: '', description: '', keywords: '', ogImage: '' },
      createdAt: now, updatedAt: now, deletedAt: null
    };
  }

  // ── CRUD proyectos ──────────────────────────────────────────
  function listProjects(opts) {
    opts = opts || {};
    return tx(STORE_PROJECTS, 'readonly').then(function (store) {
      return reqToPromise(store.getAll());
    }).then(function (all) {
      var out = all.filter(function (p) {
        if (!opts.includeDeleted && p.deletedAt) return false;
        if (opts.status && p.status !== opts.status) return false;
        if (opts.category && p.category !== opts.category) return false;
        if (opts.service && (p.services || []).indexOf(opts.service) === -1) return false;
        if (opts.tag && (p.tags || []).indexOf(opts.tag) === -1) return false;
        if (opts.year && String(p.date || '').slice(0, 4) !== String(opts.year)) return false;
        if (opts.featured != null && !!p.featured !== !!opts.featured) return false;
        if (opts.q) {
          var q = opts.q.toLowerCase();
          var hay = [p.title, p.client, p.shortDescription, p.category, (p.tags || []).join(' ')].join(' ').toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
      var sort = opts.sort || 'order';
      out.sort(function (a, b) {
        if (sort === 'date-desc') return (b.date || '').localeCompare(a.date || '');
        if (sort === 'date-asc') return (a.date || '').localeCompare(b.date || '');
        if (sort === 'title') return (a.title || '').localeCompare(b.title || '');
        if (sort === 'updated') return (b.updatedAt || '').localeCompare(a.updatedAt || '');
        return (a.order || 0) - (b.order || 0);
      });
      return out;
    });
  }

  function getProject(id) {
    return tx(STORE_PROJECTS, 'readonly').then(function (store) { return reqToPromise(store.get(id)); });
  }

  function getProjectBySlug(slug) {
    return listProjects({ includeDeleted: true }).then(function (all) {
      return all.find(function (p) { return p.slug === slug; }) || null;
    });
  }

  function saveProject(project) {
    return tx(STORE_PROJECTS, 'readwrite').then(function (store) {
      return reqToPromise(store.put(project));
    }).then(function () { return project; });
  }

  function createProject(data) {
    var base = emptyProject();
    var merged = Object.assign(base, data, { id: base.id, createdAt: base.createdAt, updatedAt: new Date().toISOString() });
    return uniqueSlug(merged.slug || merged.title, merged.id).then(function (slug) {
      merged.slug = slug;
      return saveProject(merged);
    });
  }

  function updateProject(id, patch) {
    return getProject(id).then(function (existing) {
      if (!existing) throw new Error('Proyecto no encontrado');
      var merged = Object.assign({}, existing, patch, { id: existing.id, updatedAt: new Date().toISOString() });
      var slugSource = patch.slug !== undefined ? patch.slug : existing.slug;
      return uniqueSlug(slugSource || merged.title, id).then(function (slug) {
        merged.slug = slug;
        return saveProject(merged);
      });
    });
  }

  function duplicateProject(id) {
    return getProject(id).then(function (existing) {
      if (!existing) throw new Error('Proyecto no encontrado');
      var copy = JSON.parse(JSON.stringify(existing));
      copy.id = uid();
      copy.title = existing.title + ' (copia)';
      copy.status = 'draft';
      copy.featured = false;
      copy.order = Date.now();
      copy.createdAt = new Date().toISOString();
      copy.updatedAt = copy.createdAt;
      copy.deletedAt = null;
      return uniqueSlug(copy.title, copy.id).then(function (slug) {
        copy.slug = slug;
        return saveProject(copy);
      });
    });
  }

  function softDeleteProject(id) {
    return updateProject(id, { deletedAt: new Date().toISOString(), status: 'archived' });
  }

  function restoreProject(id) {
    return updateProject(id, { deletedAt: null, status: 'draft' });
  }

  function hardDeleteProject(id) {
    return tx(STORE_PROJECTS, 'readwrite').then(function (store) { return reqToPromise(store.delete(id)); });
  }

  function reorderProjects(idsInOrder) {
    return Promise.all(idsInOrder.map(function (id, i) { return updateProject(id, { order: i }); }));
  }

  function nextPrev(currentId, opts) {
    opts = opts || {};
    return listProjects({ status: 'published', sort: opts.sort || 'order' }).then(function (all) {
      var i = all.findIndex(function (p) { return p.id === currentId; });
      if (i === -1) return { prev: null, next: null };
      return {
        prev: i > 0 ? all[i - 1] : (opts.loop ? all[all.length - 1] : null),
        next: i < all.length - 1 ? all[i + 1] : (opts.loop ? all[0] : null)
      };
    });
  }

  // ── taxonomía (categorías / servicios) editable ─────────────
  var DEFAULT_TAXONOMY = {
    // No existe una taxonomía de servicios propia en el manual de marca:
    // esta lista es un punto de partida editable desde /admin, no un
    // dato oficial de Morula. Se puede renombrar, borrar o ampliar.
    categories: ['Branding', 'Identidad Visual', 'Desarrollo Web', 'Audiovisual', 'Social Media', 'Campañas', 'Editorial'],
    services: ['Branding', 'Identidad visual', 'Estrategia', 'Diseño', 'Comunicación', 'Marketing', 'Producción audiovisual', 'Desarrollo web', 'Contenido', 'Social media']
  };

  function getTaxonomy() {
    return tx(STORE_META, 'readonly').then(function (store) { return reqToPromise(store.get('taxonomy')); })
      .then(function (row) {
        if (row && row.value) return row.value;
        return setTaxonomy(DEFAULT_TAXONOMY).then(function () { return DEFAULT_TAXONOMY; });
      });
  }

  function setTaxonomy(value) {
    return tx(STORE_META, 'readwrite').then(function (store) { return reqToPromise(store.put({ key: 'taxonomy', value: value })); });
  }

  function addTaxonomyValue(kind, value) {
    return getTaxonomy().then(function (t) {
      value = (value || '').trim();
      if (!value) return t;
      if (t[kind].indexOf(value) === -1) t[kind] = t[kind].concat([value]);
      return setTaxonomy(t).then(function () { return t; });
    });
  }

  function removeTaxonomyValue(kind, value) {
    return getTaxonomy().then(function (t) {
      t[kind] = t[kind].filter(function (v) { return v !== value; });
      return setTaxonomy(t).then(function () { return t; });
    });
  }

  // ── import / export (backup + "publicar" a data/projects.json) ──
  function exportAll() {
    return Promise.all([listProjects({ includeDeleted: true }), getTaxonomy()]).then(function (r) {
      return { version: 1, exportedAt: new Date().toISOString(), projects: r[0], taxonomy: r[1] };
    });
  }

  function importAll(payload, opts) {
    opts = opts || {};
    var projects = payload.projects || [];
    var chain = Promise.resolve();
    if (opts.replace) {
      chain = tx(STORE_PROJECTS, 'readwrite').then(function (store) { return reqToPromise(store.clear()); });
    }
    return chain.then(function () {
      return Promise.all(projects.map(function (p) { return saveProject(p); }));
    }).then(function () {
      if (payload.taxonomy) return setTaxonomy(payload.taxonomy);
    });
  }

  // ── seed inicial (datos de ejemplo, claramente marcados) ────
  function seedIfEmpty(seedProjects) {
    return listProjects({ includeDeleted: true }).then(function (all) {
      if (all.length > 0) return false;
      return Promise.all(seedProjects.map(function (p) { return saveProject(p); })).then(function () { return true; });
    });
  }

  // ── bootstrap: decide qué datos cargar la primera vez ────────
  // Orden de prioridad en el primer arranque de este navegador:
  //  1) Si ya hay proyectos en IndexedDB (visita anterior / admin ya usado) → no hacer nada.
  //  2) Si existe data/projects.json (el "último export publicado" — ver README) → importarlo.
  //     Esto es lo que hace que el sitio muestre lo mismo a todos los visitantes:
  //     el admin exporta ese archivo y se sube junto al resto del sitio.
  //  3) Si nada de lo anterior existe (primera vez, sin servidor, o fetch bloqueado
  //     por abrir el archivo con file://) → usar los proyectos de ejemplo (seed-data.js).
  function bootstrap(jsonUrl, fallbackSeed) {
    return listProjects({ includeDeleted: true }).then(function (all) {
      if (all.length > 0) return { source: 'existing', count: all.length };
      return fetch(jsonUrl).then(function (r) {
        if (!r.ok) throw new Error('sin data/projects.json');
        return r.json();
      }).then(function (payload) {
        return importAll(payload, { replace: false }).then(function () { return { source: 'json' }; });
      }).catch(function () {
        return seedIfEmpty(fallbackSeed || []).then(function () { return { source: 'seed' }; });
      });
    });
  }

  function stats() {
    return listProjects({ includeDeleted: true }).then(function (all) {
      var active = all.filter(function (p) { return !p.deletedAt; });
      return {
        total: active.length,
        published: active.filter(function (p) { return p.status === 'published'; }).length,
        draft: active.filter(function (p) { return p.status === 'draft'; }).length,
        archived: active.filter(function (p) { return p.status === 'archived'; }).length,
        featured: active.filter(function (p) { return p.featured; }).length,
        trashed: all.filter(function (p) { return p.deletedAt; }).length
      };
    });
  }

  // ── Auth: no hay backend real en este modo, así que no hay nada
  // que proteger de verdad — se trata a cualquiera como ya autenticado
  // para que /admin funcione igual que antes. La interfaz existe solo
  // para que admin/login.html y el guard de acceso no tengan que
  // preguntar "¿qué motor está activo?" en ningún momento.
  var auth = {
    isConfigured: false,
    signIn: function () { return Promise.resolve({ user: { email: 'modo-local' } }); },
    signOut: function () { return Promise.resolve(); },
    getSession: function () { return Promise.resolve({ user: { email: 'modo-local' } }); },
    onChange: function () { /* no aplica en modo local */ }
  };

  return {
    slugify: slugify, uniqueSlug: uniqueSlug, emptyProject: emptyProject,
    listProjects: listProjects, getProject: getProject, getProjectBySlug: getProjectBySlug,
    createProject: createProject, updateProject: updateProject, duplicateProject: duplicateProject,
    softDeleteProject: softDeleteProject, restoreProject: restoreProject, hardDeleteProject: hardDeleteProject,
    reorderProjects: reorderProjects, nextPrev: nextPrev,
    getTaxonomy: getTaxonomy, setTaxonomy: setTaxonomy, addTaxonomyValue: addTaxonomyValue, removeTaxonomyValue: removeTaxonomyValue,
    exportAll: exportAll, importAll: importAll, seedIfEmpty: seedIfEmpty, bootstrap: bootstrap, stats: stats,
    auth: auth
  };
})();
