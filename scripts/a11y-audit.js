/* ══════════════════════════════════════════════════════════════════
   MORULA — a11y-audit.js
   Auditoría automática de accesibilidad con axe-core, corrida sobre
   una copia local del sitio (http://localhost:PORT). No se
   distribuye con el sitio final: es una herramienta de desarrollo.

   Uso:
     python3 -m http.server 8123 &
     node scripts/a11y-audit.js http://localhost:8123
   ══════════════════════════════════════════════════════════════════ */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');

const BASE = (process.argv[2] || 'http://localhost:8123').replace(/\/$/, '');
const AXE_SRC = fs.readFileSync(require.resolve('axe-core'), 'utf8');

const PAGES = [
  { name: 'index', url: `${BASE}/index.html` },
  { name: 'quienes-somos', url: `${BASE}/moruladistorsiva_2.html` },
  { name: 'proyecto', url: `${BASE}/proyecto.html?slug=identidad-organica-demo` },
  { name: 'admin-login', url: `${BASE}/admin/login.html` },
  { name: 'admin-list', url: `${BASE}/admin/index.html` },
  { name: 'admin-form', url: `${BASE}/admin/form.html` },
  { name: 'admin-manual', url: `${BASE}/admin/manual-marca.html` }
];

async function auditPage(browser, page) {
  const ctx = await browser.newContext();
  // El panel de admin en modo local exige clave (auth-guard.js); la damos
  // por validada para auditar las páginas reales y no el login.
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem('morula_admin_ok', '1'); } catch (e) {}
  });
  const pg = await ctx.newPage();
  const consoleErrors = [];
  pg.on('pageerror', (e) => consoleErrors.push(String(e)));
  await pg.goto(page.url, { waitUntil: 'load', timeout: 30000 });
  await pg.waitForTimeout(3000); // dejar que renderice contenido async (MorulaDB / IndexedDB bootstrap)
  await pg.evaluate(AXE_SRC);
  const results = await pg.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] }
    });
  });
  await ctx.close();
  return { ...results, consoleErrors };
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const report = {};
  let totalViolations = 0;
  for (const page of PAGES) {
    try {
      const r = await auditPage(browser, page);
      report[page.name] = {
        url: page.url,
        violations: r.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          helpUrl: v.helpUrl,
          nodes: v.nodes.map((n) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary }))
        })),
        consoleErrors: r.consoleErrors
      };
      totalViolations += r.violations.length;
      console.log(`\n=== ${page.name} (${page.url}) ===`);
      if (!r.violations.length) console.log('  ✓ Sin violaciones axe-core.');
      r.violations.forEach((v) => {
        console.log(`  ✗ [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodo/s)`);
        v.nodes.slice(0, 3).forEach((n) => console.log(`      - ${n.target.join(' ')}`));
      });
      if (r.consoleErrors.length) {
        console.log(`  ⚠ Errores de consola: ${r.consoleErrors.length}`);
        r.consoleErrors.forEach((e) => console.log(`      - ${e}`));
      }
    } catch (err) {
      console.log(`\n=== ${page.name} (${page.url}) ===`);
      console.log('  ⚠ No se pudo auditar:', err.message);
      report[page.name] = { url: page.url, error: err.message };
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, '..', 'a11y-report.json'), JSON.stringify(report, null, 2));
  console.log(`\nTotal de violaciones: ${totalViolations}`);
  console.log('Reporte completo guardado en a11y-report.json');
})();
