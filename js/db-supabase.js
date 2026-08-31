/* ══════════════════════════════════════════════════════════════════
   MORULA — db-supabase.js
   Motor de datos en la nube (Supabase: Postgres + Auth + Storage),
   con EXACTAMENTE la misma interfaz que js/db-local.js. js/db.js
   (el adaptador) decide cuál de los dos exponer como `MorulaDB`
   según si js/config.js tiene credenciales — así ninguna página
   (index.html, proyecto.html, /admin) necesita saber cuál está
   activo.

   Requiere que la página haya cargado antes:
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
     <script src="js/config.js"></script>
   Ver DEPLOY.md para crear el proyecto de Supabase gratis y
   completar js/config.js con sus credenciales.
   ══════════════════════════════════════════════════════════════════ */

var MorulaDBSupabase = (function () {
  'use strict';

  var BUCKET = 'project-images';
  var client = null;

  function getClient() {
    if (client) return client;
    if (!window.supabase || !window.MORULA_CONFIG || !window.MORULA_CONFIG.supabaseUrl) {
      throw new Error('Supabase no está configurado (revisa js/config.js)');
    }
    client = window.supabase.createClient(window.MORULA_CONFIG.supabaseUrl, window.MORULA_CONFIG.supabaseAnonKey);
    return client;
  }

  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  // ── slug ──────────────────────────────────────────────────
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
      id: null, title: '', slug: '', client: '', category: '', subcategory: '',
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

  // ── mapeo fila <-> proyecto ──────────────────────────────
  function rowToProject(row) {
    return {
      id: row.id, slug: row.slug, title: row.title || '', client: row.client || '',
      category: row.category || '', subcategory: row.subcategory || '',
      date: row.date, status: row.status, featured: !!row.featured, order: row.order_index || 0,
      shortDescription: row.short_description || '',
      cover: row.cover || { src: '', alt: '' },
      context: row.context || '', challenge: row.challenge || '', objective: row.objective || '',
      strategy: row.strategy || '', process: row.process || '', solution: row.solution || '',
      results: row.results || '', impact: row.impact || '',
      role: row.role || '', services: row.services || [], tools: row.tools || [], technologies: row.technologies || [],
      team: row.team || '', duration: row.duration || '',
      gallery: row.gallery || [], links: row.links || {}, tags: row.tags || [],
      seo: row.seo || {}, createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at
    };
  }
  function projectToRow(p) {
    return {
      slug: p.slug, title: p.title || '', client: p.client || '', category: p.category || '',
      subcategory: p.subcategory || '', date: p.date || null, status: p.status || 'draft',
      featured: !!p.featured, order_index: p.order || 0, short_description: p.shortDescription || '',
      cover: p.cover || { src: '', alt: '' },
      context: p.context || '', challenge: p.challenge || '', objective: p.objective || '',
      strategy: p.strategy || '', process: p.process || '', solution: p.solution || '',
      results: p.results || '', impact: p.impact || '',
      role: p.role || '', services: p.services || [], tools: p.tools || [], technologies: p.technologies || [],
      team: p.team || '', duration: p.duration || '',
      gallery: p.gallery || [], links: p.links || {}, tags: p.tags || [],
      seo: p.seo || {}, deleted_at: p.deletedAt || null
    };
  }

  // ── Storage: subir data: URLs reales, dejar URLs normales tal cual ──
  function dataUrlToBlob(dataUrl) {
    return fetch(dataUrl).then(function (r) { return r.blob(); });
  }
  function extFromMime(mime) {
    var map = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif' };
    return map[mime] || 'bin';
  }
  function uploadDataUrl(dataUrl, folder) {
    return dataUrlToBlob(dataUrl).then(function (blob) {
      var path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + extFromMime(blob.type);
      return getClient().storage.from(BUCKET).upload(path, blob, { contentType: blob.type, upsert: false }).then(function (res) {
        if (res.error) throw res.error;
        var pub = getClient().storage.from(BUCKET).getPublicUrl(path);
        return pub.data.publicUrl;
      });
    });
  }
  function isDataUrl(s) { return typeof s === 'string' && s.indexOf('data:') === 0; }

  function processMedia(project) {
    var folder = 'projects/' + (project.slug || 'proyecto') + '-' + Date.now().toString(36);
    var tasks = [];
    var out = JSON.parse(JSON.stringify(project));

    if (out.cover && isDataUrl(out.cover.src)) {
      tasks.push(uploadDataUrl(out.cover.src, folder).then(function (url) { out.cover.src = url; }));
    }
    (out.gallery || []).forEach(function (g) {
      if (isDataUrl(g.src)) {
        tasks.push(uploadDataUrl(g.src, folder).then(function (url) { g.src = url; }));
      }
    });
    return Promise.all(tasks).then(function () { return out; });
  }

  function storagePathFromPublicUrl(url) {
    var marker = '/object/public/' + BUCKET + '/';
    var i = typeof url === 'string' ? url.indexOf(marker) : -1;
    return i === -1 ? null : url.slice(i + marker.length);
  }
  function cleanupMedia(project) {
    var paths = [];
    if (project.cover) { var p1 = storagePathFromPublicUrl(project.cover.src); if (p1) paths.push(p1); }
    (project.gallery || []).forEach(function (g) { var p2 = storagePathFromPublicUrl(g.src); if (p2) paths.push(p2); });
    if (!paths.length) return Promise.resolve();
    return getClient().storage.from(BUCKET).remove(paths).catch(function () { /* best-effort */ });
  }

  // ── CRUD ─────────────────────────────────────────────────
  function listProjects(opts) {
    opts = opts || {};
    var q = getClient().from('projects').select('*');
    if (!opts.includeDeleted) q = q.is('deleted_at', null);
    if (opts.status) q = q.eq('status', opts.status);
    if (opts.category) q = q.eq('category', opts.category);
    if (opts.service) q = q.contains('services', [opts.service]);
    if (opts.tag) q = q.contains('tags', [opts.tag]);
    if (opts.featured != null) q = q.eq('featured', opts.featured);
    if (opts.year) q = q.gte('date', opts.year + '-01-01').lte('date', opts.year + '-12-31');
    if (opts.q) {
      var term = '%' + opts.q.replace(/[%,]/g, '') + '%';
      q = q.or('title.ilike.' + term + ',client.ilike.' + term + ',short_description.ilike.' + term + ',category.ilike.' + term);
    }
    var sort = opts.sort || 'order';
    if (sort === 'date-desc') q = q.order('date', { ascending: false });
    else if (sort === 'date-asc') q = q.order('date', { ascending: true });
    else if (sort === 'title') q = q.order('title', { ascending: true });
    else if (sort === 'updated') q = q.order('updated_at', { ascending: false });
    else q = q.order('order_index', { ascending: true });

    return q.then(function (res) {
      if (res.error) throw res.error;
      return res.data.map(rowToProject);
    });
  }

  function getProject(id) {
    return getClient().from('projects').select('*').eq('id', id).maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      return res.data ? rowToProject(res.data) : null;
    });
  }
  function getProjectBySlug(slug) {
    return getClient().from('projects').select('*').eq('slug', slug).maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      return res.data ? rowToProject(res.data) : null;
    });
  }

  function createProject(data) {
    var base = Object.assign(emptyProject(), data);
    return uniqueSlug(base.slug || base.title, null).then(function (slug) {
      base.slug = slug;
      return processMedia(base);
    }).then(function (withMedia) {
      return getClient().from('projects').insert(projectToRow(withMedia)).select().single();
    }).then(function (res) {
      if (res.error) throw res.error;
      return rowToProject(res.data);
    });
  }

  function updateProject(id, patch) {
    return getProject(id).then(function (existing) {
      if (!existing) throw new Error('Proyecto no encontrado');
      var merged = Object.assign({}, existing, patch, { id: existing.id });
      var slugSource = patch.slug !== undefined ? patch.slug : existing.slug;
      return uniqueSlug(slugSource || merged.title, id).then(function (slug) {
        merged.slug = slug;
        return processMedia(merged);
      });
    }).then(function (withMedia) {
      return getClient().from('projects').update(projectToRow(withMedia)).eq('id', id).select().single();
    }).then(function (res) {
      if (res.error) throw res.error;
      return rowToProject(res.data);
    });
  }

  function duplicateProject(id) {
    return getProject(id).then(function (existing) {
      if (!existing) throw new Error('Proyecto no encontrado');
      var copy = JSON.parse(JSON.stringify(existing));
      delete copy.id;
      copy.title = existing.title + ' (copia)';
      copy.status = 'draft';
      copy.featured = false;
      copy.order = Date.now();
      copy.deletedAt = null;
      return uniqueSlug(copy.title, null).then(function (slug) {
        copy.slug = slug;
        return getClient().from('projects').insert(projectToRow(copy)).select().single();
      });
    }).then(function (res) {
      if (res.error) throw res.error;
      return rowToProject(res.data);
    });
  }

  function softDeleteProject(id) {
    return updateProject(id, { deletedAt: new Date().toISOString(), status: 'archived' });
  }
  function restoreProject(id) {
    return updateProject(id, { deletedAt: null, status: 'draft' });
  }
  function hardDeleteProject(id) {
    return getProject(id).then(function (existing) {
      var cleanup = existing ? cleanupMedia(existing) : Promise.resolve();
      return cleanup.then(function () {
        return getClient().from('projects').delete().eq('id', id);
      });
    }).then(function (res) {
      if (res && res.error) throw res.error;
    });
  }
  function reorderProjects(idsInOrder) {
    return Promise.all(idsInOrder.map(function (id, i) {
      return getClient().from('projects').update({ order_index: i }).eq('id', id);
    }));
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

  // ── taxonomía (tabla app_settings, fila key='taxonomy') ──
  var DEFAULT_TAXONOMY = {
    categories: ['Branding', 'Identidad Visual', 'Desarrollo Web', 'Audiovisual', 'Social Media', 'Campañas', 'Editorial'],
    services: ['Branding', 'Identidad visual', 'Estrategia', 'Diseño', 'Comunicación', 'Marketing', 'Producción audiovisual', 'Desarrollo web', 'Contenido', 'Social media']
  };
  function getTaxonomy() {
    return getClient().from('app_settings').select('value').eq('key', 'taxonomy').maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      if (res.data && res.data.value) return res.data.value;
      return setTaxonomy(DEFAULT_TAXONOMY).then(function () { return DEFAULT_TAXONOMY; });
    });
  }
  function setTaxonomy(value) {
    return getClient().from('app_settings').upsert({ key: 'taxonomy', value: value }).then(function (res) {
      if (res.error) throw res.error;
      return value;
    });
  }
  function addTaxonomyValue(kind, value) {
    return getTaxonomy().then(function (t) {
      value = (value || '').trim();
      if (!value) return t;
      if (t[kind].indexOf(value) === -1) t[kind] = t[kind].concat([value]);
      return setTaxonomy(t);
    });
  }
  function removeTaxonomyValue(kind, value) {
    return getTaxonomy().then(function (t) {
      t[kind] = t[kind].filter(function (v) { return v !== value; });
      return setTaxonomy(t);
    });
  }

  // ── export / import (también sirve para migrar desde el modo local) ──
  function exportAll() {
    return Promise.all([listProjects({ includeDeleted: true }), getTaxonomy()]).then(function (r) {
      return { version: 1, exportedAt: new Date().toISOString(), projects: r[0], taxonomy: r[1] };
    });
  }
  function importAll(payload) {
    var projects = payload.projects || [];
    var chain = Promise.resolve();
    projects.forEach(function (p) {
      chain = chain.then(function () {
        return getProjectBySlug(p.slug).then(function (existing) {
          var data = Object.assign({}, p);
          delete data.id;
          if (existing) return updateProject(existing.id, data);
          return createProject(data);
        });
      });
    });
    return chain.then(function () {
      if (payload.taxonomy) return setTaxonomy(payload.taxonomy);
    });
  }
  function seedIfEmpty(seedProjects) {
    return listProjects({ includeDeleted: true }).then(function (all) {
      if (all.length > 0) return false;
      var chain = Promise.resolve();
      seedProjects.forEach(function (p) {
        var data = Object.assign({}, p); delete data.id;
        chain = chain.then(function () { return createProject(data); });
      });
      return chain.then(function () { return true; });
    });
  }
  function bootstrap(_jsonUrl, fallbackSeed) {
    // En modo Supabase la base de datos YA es la fuente compartida —
    // no hace falta data/projects.json (eso es solo para el modo local).
    return listProjects({ includeDeleted: true }).then(function (all) {
      if (all.length > 0) return { source: 'existing', count: all.length };
      return seedIfEmpty(fallbackSeed || []).then(function () { return { source: 'seed' }; });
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

  // ── Auth (Supabase Auth — un solo tipo de usuario: administrador) ──
  var auth = {
    isConfigured: true,
    signIn: function (email, password) {
      return getClient().auth.signInWithPassword({ email: email, password: password }).then(function (res) {
        if (res.error) throw res.error;
        return res.data.session;
      });
    },
    signOut: function () { return getClient().auth.signOut(); },
    getSession: function () {
      return getClient().auth.getSession().then(function (res) { return res.data.session; });
    },
    onChange: function (cb) {
      getClient().auth.onAuthStateChange(function (_event, session) { cb(session); });
    }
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
