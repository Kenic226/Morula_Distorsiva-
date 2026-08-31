/* ══════════════════════════════════════════════════════════════════
   MORULA — seed-data.js
   Datos de EJEMPLO para que el sistema de portafolio se vea y
   funcione completo desde el primer momento. Ningún cliente,
   proyecto, métrica o resultado aquí es real — todo está marcado
   como placeholder y se reemplaza o borra desde /admin.

   Las imágenes son SVG generados en el momento (gradientes con la
   paleta de Morula), no fotografías inventadas de clientes o
   productos que no existen.
   ══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  function placeholderImg(label, from, to) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + from + '"/><stop offset="1" stop-color="' + to + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="1200" height="900" fill="' + to + '"/>' +
      '<rect width="1200" height="900" fill="url(#g)" opacity="0.9"/>' +
      '<circle cx="920" cy="180" r="260" fill="#000" opacity="0.12"/>' +
      '<circle cx="180" cy="760" r="220" fill="#fff" opacity="0.08"/>' +
      '<text x="60" y="820" font-family="Poppins, sans-serif" font-size="34" font-weight="700" fill="#ffffff" opacity="0.92">' + label + '</text>' +
      '<text x="60" y="855" font-family="Poppins, sans-serif" font-size="16" letter-spacing="3" fill="#ffffff" opacity="0.55">PLACEHOLDER · MORULA</text>' +
      '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  var PLACEHOLDER_NOTE = '[Contenido de ejemplo — edítalo o bórralo desde el panel de administración. No representa un proyecto real de Morula.]';

  function proj(o) {
    var now = new Date().toISOString();
    return Object.assign({
      id: 'seed_' + o.slug,
      order: o.order || 0,
      createdAt: now, updatedAt: now, deletedAt: null,
      cover: { src: placeholderImg(o.title, o.c1, o.c2), alt: o.title + ' — imagen de portada (placeholder)' },
      gallery: [
        { id: 'g1', type: 'image', src: placeholderImg(o.title + ' · 01', o.c1, o.c2), alt: o.title + ' pieza 1', caption: '' },
        { id: 'g2', type: 'image', src: placeholderImg(o.title + ' · 02', o.c2, o.c1), alt: o.title + ' pieza 2', caption: '' },
        { id: 'g3', type: 'image', src: placeholderImg(o.title + ' · 03', o.c1, o.c2), alt: o.title + ' pieza 3', caption: '' }
      ],
      links: { website: '', behance: '', instagram: '', youtube: '', vimeo: '', linkedin: '', other: [] },
      seo: { title: o.title + ' — Morula Distorsiva', description: o.shortDescription, keywords: o.tags.join(', '), ogImage: '' }
    }, o);
  }

  window.MORULA_SEED_PROJECTS = [
    proj({
      slug: 'identidad-organica-demo', order: 0,
      title: 'Identidad Orgánica (demo)', client: 'Cliente de ejemplo', category: 'Branding', subcategory: 'Identidad visual',
      date: '2025-11-10', status: 'published', featured: true,
      shortDescription: 'Sistema de marca inspirado en estructuras celulares para una identidad que se siente viva.',
      context: PLACEHOLDER_NOTE, challenge: PLACEHOLDER_NOTE, objective: PLACEHOLDER_NOTE,
      strategy: PLACEHOLDER_NOTE, process: PLACEHOLDER_NOTE, solution: PLACEHOLDER_NOTE,
      results: PLACEHOLDER_NOTE, impact: PLACEHOLDER_NOTE,
      role: 'Dirección creativa y diseño de marca', services: ['Branding', 'Identidad visual', 'Estrategia'],
      tools: ['Figma', 'Illustrator'], technologies: [], team: 'Equipo Morula', duration: '6 semanas',
      tags: ['branding', 'identidad', 'demo'], c1: '#86fa01', c2: '#1c2541'
    }),
    proj({
      slug: 'campana-distorsiva-demo', order: 1,
      title: 'Campaña Distorsiva (demo)', client: 'Cliente de ejemplo', category: 'Campañas', subcategory: 'Social Media',
      date: '2025-08-02', status: 'published', featured: true,
      shortDescription: 'Pieza de campaña con lenguaje de collage orgánico para redes sociales.',
      context: PLACEHOLDER_NOTE, challenge: PLACEHOLDER_NOTE, objective: PLACEHOLDER_NOTE,
      strategy: PLACEHOLDER_NOTE, process: PLACEHOLDER_NOTE, solution: PLACEHOLDER_NOTE,
      results: PLACEHOLDER_NOTE, impact: PLACEHOLDER_NOTE,
      role: 'Producción de contenido y social media', services: ['Comunicación', 'Social media', 'Contenido'],
      tools: ['Photoshop', 'After Effects'], technologies: [], team: 'Equipo Morula', duration: '4 semanas',
      tags: ['social', 'campaña', 'demo'], c1: '#7B2FBE', c2: '#000000'
    }),
    proj({
      slug: 'sitio-web-morphic-demo', order: 2,
      title: 'Sitio Web Morphic (demo)', client: 'Cliente de ejemplo', category: 'Desarrollo Web', subcategory: 'Web',
      date: '2025-04-18', status: 'published', featured: false,
      shortDescription: 'Experiencia web con animaciones orgánicas y navegación fluida.',
      context: PLACEHOLDER_NOTE, challenge: PLACEHOLDER_NOTE, objective: PLACEHOLDER_NOTE,
      strategy: PLACEHOLDER_NOTE, process: PLACEHOLDER_NOTE, solution: PLACEHOLDER_NOTE,
      results: PLACEHOLDER_NOTE, impact: PLACEHOLDER_NOTE,
      role: 'Diseño y desarrollo front-end', services: ['Desarrollo web', 'Diseño'],
      tools: ['Figma', 'VS Code'], technologies: ['HTML/CSS', 'JavaScript'], team: 'Equipo Morula', duration: '8 semanas',
      tags: ['web', 'ui', 'demo'], c1: '#1c2541', c2: '#9d4fe0'
    }),
    proj({
      slug: 'reel-lanzamiento-demo', order: 3,
      title: 'Reel de Lanzamiento (demo)', client: 'Cliente de ejemplo', category: 'Audiovisual', subcategory: 'Video',
      date: '2026-01-22', status: 'draft', featured: false,
      shortDescription: 'Pieza audiovisual para el lanzamiento de un producto — en borrador.',
      context: PLACEHOLDER_NOTE, challenge: PLACEHOLDER_NOTE, objective: PLACEHOLDER_NOTE,
      strategy: PLACEHOLDER_NOTE, process: PLACEHOLDER_NOTE, solution: PLACEHOLDER_NOTE,
      results: '', impact: '',
      role: 'Producción audiovisual', services: ['Producción audiovisual', 'Contenido'],
      tools: ['Premiere', 'After Effects'], technologies: [], team: 'Equipo Morula', duration: '3 semanas',
      tags: ['video', 'demo'], c1: '#86fa01', c2: '#7B2FBE'
    })
  ];
})();
