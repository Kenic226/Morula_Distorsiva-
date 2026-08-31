#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════
   MORULA — generate-sitemap.js
   Genera sitemap.xml a partir de data/projects.json (modo local).

   Uso:
     node scripts/generate-sitemap.js https://tu-sitio.netlify.app

   Corre este script cada vez que publiques o quites proyectos, y
   vuelve a desplegar el sitio (o sube el sitemap.xml actualizado)
   para que los buscadores vean la lista al día. Si más adelante
   conectas Supabase (ver DEPLOY.md), pasa también las variables
   SUPABASE_URL y SUPABASE_ANON_KEY como entorno y el script leerá
   los proyectos publicados desde ahí en vez de data/projects.json.
   ══════════════════════════════════════════════════════════════════ */

const fs = require('fs');
const path = require('path');

const SITE_URL = (process.argv[2] || 'https://tu-sitio.netlify.app').replace(/\/$/, '');
const ROOT = path.join(__dirname, '..');

function escapeXml(s) {
  return String(s || '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}

async function getPublishedProjects() {
  const supaUrl = process.env.SUPABASE_URL;
  const supaKey = process.env.SUPABASE_ANON_KEY;
  if (supaUrl && supaKey) {
    const res = await fetch(`${supaUrl}/rest/v1/projects?select=slug,updated_at&status=eq.published&deleted_at=is.null`, {
      headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` }
    });
    if (!res.ok) throw new Error(`Supabase respondió ${res.status}`);
    const rows = await res.json();
    return rows.map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
  }
  const jsonPath = path.join(ROOT, 'data', 'projects.json');
  const payload = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  return (payload.projects || [])
    .filter((p) => p.status === 'published' && !p.deletedAt)
    .map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
}

async function main() {
  const projects = await getPublishedProjects();
  const today = new Date().toISOString().slice(0, 10);

  const staticUrls = [
    { loc: '/index.html', lastmod: today, priority: '1.0' },
    { loc: '/moruladistorsiva_2.html', lastmod: today, priority: '0.6' }
  ];
  const projectUrls = projects.map((p) => ({
    loc: `/proyecto.html?slug=${encodeURIComponent(p.slug)}`,
    lastmod: (p.updatedAt || today).slice(0, 10),
    priority: '0.8'
  }));

  const all = staticUrls.concat(projectUrls);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all
    .map((u) => `  <url>\n    <loc>${escapeXml(SITE_URL + u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n')}\n</urlset>\n`;

  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
  console.log(`sitemap.xml generado con ${all.length} URLs (${projectUrls.length} proyectos publicados).`);
}

main().catch((err) => {
  console.error('No se pudo generar el sitemap:', err.message);
  process.exit(1);
});
