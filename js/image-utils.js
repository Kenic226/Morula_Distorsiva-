/* ══════════════════════════════════════════════════════════════════
   MORULA — image-utils.js
   Compresión/redimensión de imágenes en el navegador antes de
   guardarlas (modo local) o subirlas (modo Supabase). Sin esto,
   una foto de cámara de 8-12MB se guardaba tal cual — esto la deja
   en unos cientos de KB sin que se note la pérdida de calidad,
   tanto si el destino final es un string base64 en IndexedDB como
   un archivo real en Supabase Storage.
   ══════════════════════════════════════════════════════════════════ */

var MorulaImage = (function () {
  'use strict';

  var MAX_DIM = 1920;      // lado más largo, en píxeles
  var QUALITY = 0.82;      // calidad JPEG/WebP
  var SKIP_TYPES = ['image/svg+xml', 'image/gif']; // vectoriales / animadas: no re-codificar

  function supportsWebP() {
    try {
      var c = document.createElement('canvas');
      return c.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) { return false; }
  }
  var WEBP_OK = supportsWebP();

  function blobToDataURL(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function loadBitmap(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file).catch(function () { return loadViaImageElement(file); });
    }
    return loadViaImageElement(file);
  }

  function loadViaImageElement(file) {
    return blobToDataURL(file).then(function (dataUrl) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = reject;
        img.src = dataUrl;
      });
    });
  }

  // ── API pública ──
  // Comprime un File de imagen. Devuelve { blob, dataUrl, width, height, skipped }.
  // "skipped" = true cuando el archivo no se tocó (SVG/GIF) y se devuelve tal cual.
  function compressImageFile(file, opts) {
    opts = opts || {};
    var maxDim = opts.maxDim || MAX_DIM;
    var quality = opts.quality || QUALITY;

    if (SKIP_TYPES.indexOf(file.type) !== -1) {
      return blobToDataURL(file).then(function (dataUrl) {
        return { blob: file, dataUrl: dataUrl, width: null, height: null, skipped: true };
      });
    }

    return loadBitmap(file).then(function (bitmap) {
      var w = bitmap.width, h = bitmap.height;
      var scale = Math.min(1, maxDim / Math.max(w, h));
      var tw = Math.round(w * scale), th = Math.round(h * scale);

      var canvas = document.createElement('canvas');
      canvas.width = tw; canvas.height = th;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, tw, th);
      if (bitmap.close) bitmap.close();

      var outType = WEBP_OK ? 'image/webp' : (file.type === 'image/png' ? 'image/png' : 'image/jpeg');

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            // el navegador no pudo re-codificar: devolver el original sin tocar
            blobToDataURL(file).then(function (dataUrl) {
              resolve({ blob: file, dataUrl: dataUrl, width: w, height: h, skipped: true });
            });
            return;
          }
          blobToDataURL(blob).then(function (dataUrl) {
            resolve({ blob: blob, dataUrl: dataUrl, width: tw, height: th, skipped: false, originalSize: file.size, compressedSize: blob.size });
          });
        }, outType, quality);
      });
    }).catch(function () {
      // cualquier fallo de decodificación: no bloquear al usuario, devolver el original
      return blobToDataURL(file).then(function (dataUrl) {
        return { blob: file, dataUrl: dataUrl, width: null, height: null, skipped: true };
      });
    });
  }

  return { compressImageFile: compressImageFile, blobToDataURL: blobToDataURL };
})();
