/* ══════════════════════════════════════════════════════════════════
   MORULA — admin-common.js
   Utilidades compartidas entre index.html (dashboard/lista) y
   form.html (formulario de proyecto): modal de confirmación,
   widget de tags/taxonomía, y exportar/importar JSON.
   ══════════════════════════════════════════════════════════════════ */

var MorulaAdmin = (function () {
  'use strict';

  // ── Confirmación (reemplaza confirm() nativo con el mismo lenguaje visual) ──
  function confirmModal(opts) {
    return new Promise(function (resolve) {
      var overlay = document.getElementById('confirm-overlay');
      document.getElementById('confirm-title').textContent = opts.title || '¿Seguro?';
      document.getElementById('confirm-text').textContent = opts.text || 'Esta acción no se puede deshacer.';
      var okBtn = document.getElementById('confirm-ok');
      okBtn.textContent = opts.okLabel || 'Eliminar';
      overlay.classList.add('open');
      function cleanup(result) {
        overlay.classList.remove('open');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        resolve(result);
      }
      function onOk() { cleanup(true); }
      function onCancel() { cleanup(false); }
      var cancelBtn = document.getElementById('confirm-cancel');
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
    });
  }

  // ── Widget de tags reutilizable (categorías, servicios, keywords, enlaces "otros") ──
  function tagInput(container, opts) {
    opts = opts || {};
    var input = container.querySelector('input');
    var values = (opts.initial || []).slice();

    function render() {
      container.querySelectorAll('.mor-tagpill').forEach(function (el) { el.remove(); });
      values.forEach(function (v) {
        var pill = document.createElement('span');
        pill.className = 'mor-tagpill';
        pill.innerHTML = '<span></span><button type="button" aria-label="Quitar ' + MorulaUI.escapeHTML(v) + '">✕</button>';
        pill.querySelector('span').textContent = v;
        pill.querySelector('button').addEventListener('click', function () {
          values = values.filter(function (x) { return x !== v; });
          render();
          if (opts.onChange) opts.onChange(values);
        });
        container.insertBefore(pill, input);
      });
    }

    function add(v) {
      v = (v || '').trim();
      if (!v || values.indexOf(v) !== -1) return;
      values.push(v);
      render();
      if (opts.onChange) opts.onChange(values);
    }

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        add(input.value);
        input.value = '';
      } else if (e.key === 'Backspace' && !input.value && values.length) {
        values.pop(); render();
        if (opts.onChange) opts.onChange(values);
      }
    });
    if (opts.datalist) {
      input.setAttribute('list', opts.datalist);
    }

    render();
    return { getValues: function () { return values.slice(); }, add: add, setValues: function (v) { values = v.slice(); render(); } };
  }

  // ── Exportar / Importar ──
  function exportToFile() {
    return MorulaDB.exportAll().then(function (payload) {
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'morula-projects-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return payload;
    });
  }

  function importFromFile(file) {
    return file.text().then(function (text) {
      var payload = JSON.parse(text);
      return MorulaDB.importAll(payload, { replace: false });
    });
  }

  return { confirmModal: confirmModal, tagInput: tagInput, exportToFile: exportToFile, importFromFile: importFromFile };
})();
