#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════
   MORULA — tests/smoke.spec.js
   Suite de pruebas de humo (smoke tests) con Playwright. Verifica que
   las páginas públicas, el manual de marca y el panel de admin (en
   modo local) siguen funcionando después de cualquier cambio, y
   ejercita el flujo completo de "crear → publicar → ver → eliminar"
   un proyecto — el mismo camino que sigue una persona real al usar
   el CMS.

   No requiere instalar el paquete de test runner @playwright/test:
   solo necesita el paquete "playwright" (que ya usa scripts/a11y-audit.js)
   y un navegador Chromium disponible.

   Uso:
     npm install playwright        # si no lo tienes ya
     npx playwright install chromium   # descarga el navegador (una vez)
     python3 -m http.server 8123 &     # sirve el sitio en una terminal
     node tests/smoke.spec.js          # corre la suite en otra

   También puedes pasar una URL base distinta:
     node tests/smoke.spec.js http://localhost:5500
   ══════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');

const BASE = (process.argv[2] || 'http://localhost:8123').replace(/\/$/, '');

let pass = 0;
let fail = 0;
const failures = [];

function ok(cond, label) {
  if (cond) {
    pass++;
    console.log('  ✓ ' + label);
  } else {
    fail++;
    failures.push(label);
    console.log('  ✗ ' + label);
  }
}

async function withPage(browser, fn) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  try {
    await fn(page, consoleErrors);
  } finally {
    await ctx.close();
  }
  return consoleErrors;
}

async function clearAppData(page) {
  // Cada test parte de una base de datos local limpia (IndexedDB nueva).
  await page.evaluate(() => new Promise((resolve) => {
    if (!window.indexedDB || !window.indexedDB.databases) { resolve(); return; }
    indexedDB.databases().then((dbs) => {
      Promise.all(dbs.map((d) => new Promise((res) => {
        const req = indexedDB.deleteDatabase(d.name);
        req.onsuccess = req.onerror = req.onblocked = () => res();
      }))).then(resolve);
    }).catch(resolve);
  }));
}

async function testPublicPortfolio(browser) {
  console.log('\n=== Portafolio público (index.html) ===');
  const errors = await withPage(browser, async (page) => {
    await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    ok((await page.title()).includes('Morula'), 'El título de la pestaña menciona Morula');
    ok(await page.locator('.pf-hero-title').isVisible(), 'El titular del hero es visible');
    // La primera carga en un navegador "limpio" siembra IndexedDB con los
    // proyectos demo antes de poder listarlos — puede tardar un poco más.
    await page.waitForSelector('#pf-list .mor-card', { timeout: 8000 }).catch(() => {});
    const cardCount = await page.locator('#pf-list .mor-card').count();
    ok(cardCount > 0, `Se renderizaron tarjetas de proyecto (${cardCount})`);
    // Buscador: escribir algo que no existe debe vaciar la lista y mostrar el estado vacío
    await page.fill('#pf-q', 'zzz-texto-que-no-existe-zzz');
    await page.waitForTimeout(400);
    ok(await page.locator('#pf-empty').isVisible(), 'El buscador filtra y muestra el estado vacío');
    await page.fill('#pf-q', '');
    await page.waitForTimeout(400);
    // Navegar a un proyecto haciendo click en la primera tarjeta
    const firstCardHref = await page.locator('#pf-list .mor-card').first().getAttribute('href');
    ok(!!firstCardHref && firstCardHref.indexOf('proyecto.html') === 0, 'Las tarjetas enlazan a proyecto.html?slug=…');
  });
  ok(errors.length === 0, `Sin errores de JavaScript en consola (${errors.length})`);
}

async function testProjectPage(browser) {
  console.log('\n=== Página de proyecto (proyecto.html) ===');
  const errors = await withPage(browser, async (page) => {
    await page.goto(`${BASE}/proyecto.html?slug=identidad-organica-demo`, { waitUntil: 'load' });
    await page.waitForSelector('#pj-content:not([hidden])', { timeout: 10000 }).catch(() => {});
    ok(await page.locator('#pj-content').isVisible(), 'El contenido del proyecto se muestra');
    const h1 = await page.locator('#pj-title').textContent();
    ok(!!h1 && h1.trim().length > 0, `El título del proyecto se rellenó ("${h1}")`);
    const canonical = await page.locator('#canonical-link').getAttribute('href');
    ok(!!canonical && canonical.includes('slug='), 'El link canonical se generó con el slug');
    const ld = await page.locator('#ld-json').textContent();
    ok(!!ld && ld.includes('CreativeWork'), 'El JSON-LD de datos estructurados se generó');
  });
  ok(errors.length === 0, `Sin errores de JavaScript en consola (${errors.length})`);
}

async function testBrandManual(browser) {
  console.log('\n=== Manual de marca (moruladistorsiva_2.html) ===');
  const errors = await withPage(browser, async (page) => {
    await page.goto(`${BASE}/moruladistorsiva_2.html`, { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    ok(await page.locator('#hero').isVisible(), 'La sección hero del manual es visible');
    await page.click('a[href="index.html"]');
    await page.waitForURL('**/index.html');
    ok(page.url().includes('index.html'), 'El link "Portafolio" navega de vuelta al portafolio');
  });
  ok(errors.length === 0, `Sin errores de JavaScript en consola (${errors.length})`);
}

async function testSeoFiles(browser) {
  console.log('\n=== Archivos SEO (robots.txt, sitemap.xml) ===');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const robotsRes = await page.goto(`${BASE}/robots.txt`);
  ok(robotsRes.ok(), 'robots.txt responde 200');
  const robotsBody = await robotsRes.text();
  ok(robotsBody.includes('Disallow: /admin/'), 'robots.txt bloquea /admin/');
  const sitemapRes = await page.goto(`${BASE}/sitemap.xml`);
  ok(sitemapRes.ok(), 'sitemap.xml responde 200');
  const sitemapBody = await sitemapRes.text();
  ok(sitemapBody.includes('<urlset'), 'sitemap.xml tiene forma de XML válido');
  await ctx.close();
}

async function testAdminCrudFlow(browser) {
  console.log('\n=== Flujo CRUD del panel de admin (modo local) ===');
  const ctx = await browser.newContext();
  // En modo local el panel exige la clave de acceso (auth-guard.js): la
  // sembramos como ya validada para ejercitar el CRUD directamente.
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem('morula_admin_ok', '1'); } catch (e) {}
  });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  // Partimos de una base local limpia para que el test sea repetible.
  await page.goto(`${BASE}/admin/index.html`, { waitUntil: 'load' });
  await clearAppData(page);
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#storage-mode-note:not(:empty)', { timeout: 10000 }).catch(() => {});

  ok(await page.locator('#storage-mode-note').isVisible(), 'El dashboard muestra el aviso de modo de almacenamiento');

  // 1) Crear un proyecto nuevo
  await page.click('a[href="form.html"]');
  await page.waitForURL('**/form.html');
  await page.waitForSelector('[data-field="title"]', { state: 'visible', timeout: 10000 });
  const testTitle = 'Proyecto de prueba QA ' + Math.floor(Math.random() * 100000);
  await page.fill('[data-field="title"]', testTitle);
  await page.fill('[data-field="category"]', 'QA');
  await page.fill('[data-field="shortDescription"]', 'Proyecto creado por la suite de pruebas de humo.');
  await page.click('#btn-save-draft');
  await page.waitForTimeout(1000);
  const savedStatus = await page.locator('#side-save-status').textContent();
  ok(!!savedStatus && /guardad/i.test(savedStatus), 'El borrador se guardó (estado "Guardado")');

  // La portada es obligatoria para publicar — la app la exige a propósito
  // (ver validateForPublish en admin/form.js), así que la completamos
  // igual que lo haría alguien usando la opción "URL de imagen".
  await page.click('button[data-tab="portada"]');
  await page.fill('#f-cover-url', 'https://picsum.photos/seed/qa-smoke/800/600');
  await page.dispatchEvent('#f-cover-url', 'change');
  await page.fill('#f-cover-alt', 'Imagen de portada de prueba');
  await page.click('button[data-tab="general"]');

  // 2) Publicarlo
  await page.click('#btn-publish');
  await page.waitForSelector('.mor-toast', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(300); // deja que termine de escribirse en IndexedDB antes de navegar
  const statusAfterPublish = await page.locator('#f-status').inputValue();
  ok(statusAfterPublish === 'published', 'El proyecto quedó en estado "published"');

  // 3) Verificar que aparece en el listado del admin
  await page.goto(`${BASE}/admin/index.html`, { waitUntil: 'load' });
  await page.waitForSelector('#tbl-active tr', { timeout: 10000 }).catch(() => {});
  await page.fill('#ad-q', testTitle);
  await page.waitForTimeout(500);
  const rowCount = await page.locator('#tbl-active tr').count();
  ok(rowCount === 1, 'El proyecto nuevo aparece al buscarlo en el listado');

  // 4) Verificar que aparece en el sitio público
  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
  await page.waitForSelector('#pf-list .mor-card', { timeout: 10000 }).catch(() => {});
  await page.fill('#pf-q', testTitle);
  await page.waitForTimeout(500);
  const publicCount = await page.locator('#pf-list .mor-card').count();
  ok(publicCount === 1, 'El proyecto publicado aparece en el portafolio público');

  // 5) Eliminarlo (papelera) para dejar la base de datos como estaba
  await page.goto(`${BASE}/admin/index.html`, { waitUntil: 'load' });
  await page.waitForSelector('#tbl-active tr', { timeout: 10000 }).catch(() => {});
  await page.fill('#ad-q', testTitle);
  await page.waitForTimeout(500);
  page.once('dialog', (d) => d.accept());
  await page.click('#tbl-active button:has-text("Eliminar")');
  await page.waitForTimeout(800);
  // el modal de confirmación propio del sitio (no un confirm() nativo) — confirmamos si aparece
  const modalVisible = await page.locator('#confirm-overlay.open, #confirm-overlay:visible').isVisible().catch(() => false);
  if (modalVisible) {
    await page.click('#confirm-overlay button:has-text("Eliminar"), #confirm-overlay .mor-btn-danger');
    await page.waitForTimeout(800);
  }
  await page.click('button[data-tab="trash"]');
  await page.waitForTimeout(500);
  const trashRows = await page.locator('#tbl-trash tr').count();
  ok(trashRows >= 1, 'El proyecto eliminado aparece en la papelera');

  await ctx.close();
  ok(consoleErrors.length === 0, `Sin errores de JavaScript en consola durante el flujo CRUD (${consoleErrors.length})`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
  try {
    await testPublicPortfolio(browser);
    await testProjectPage(browser);
    await testBrandManual(browser);
    await testSeoFiles(browser);
    await testAdminCrudFlow(browser);
  } catch (err) {
    fail++;
    failures.push('Excepción no controlada: ' + err.message);
    console.log('\n✗ Excepción no controlada:', err);
  } finally {
    await browser.close();
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`Resultado: ${pass} OK, ${fail} fallidas`);
  if (fail) {
    console.log('Fallidas:');
    failures.forEach((f) => console.log('  - ' + f));
    process.exitCode = 1;
  }
})();
