// Signed copy of the Free Week Agreement. Used by /free-week/ (saves it) and /gracias.html (shows it and makes the PDF).
// The copy stays on the parent's own device; the lead sheet gets the name, initials, date and version.
var SignedCopy = (function () {
  var KEY = 'fw_agreement', memory = null;
  var W = {
    en: { title: 'Free Week Agreement', by: 'Signed by', ini: 'Initials', at: 'Signed on', ver: 'Agreement version', ref: 'Reference', how: 'Signed electronically at calculator.mezascholars.com by checking the acceptance box and typing initials.', page: 'Page', file: 'Meza-Scholars-Free-Week-Agreement.pdf' },
    es: { title: 'Acuerdo de la Semana Gratis', by: 'Firmado por', ini: 'Iniciales', at: 'Fecha de firma', ver: 'Versión del acuerdo', ref: 'Referencia', how: 'Firmado electrónicamente en calculator.mezascholars.com al marcar la casilla de aceptación y escribir las iniciales.', page: 'Página', file: 'Meza-Scholars-Acuerdo-Semana-Gratis.pdf' }
  };
  function store(sig) { memory = sig; try { localStorage.setItem(KEY, JSON.stringify(sig)); } catch (e) {} }
  function load() { if (memory) return memory; try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function when(sig) {
    return new Date(sig.at).toLocaleString(sig.lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/New_York' }).replace(/[\u202f\u00a0]/g, ' ') + (sig.lang === 'es' ? ' (hora del este)' : ' (Eastern Time)');
  }
  function facts(sig) { var w = W[sig.lang]; return [[w.by, sig.name], [w.ini, sig.initials], [w.at, when(sig)], [w.ver, sig.version], [w.ref, sig.ref]]; }

  // Agreement HTML -> plain lines. Items are our own text: <ul><li> only.
  function lines(html) {
    return html.replace(/<li>/g, '\n\u2022 ').replace(/<\/?ul>|<\/li>/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function show(sig, box) {                       // on-screen copy, built as text so nothing typed can run as code
    box.textContent = '';
    function add(tag, text, bold) { var e = document.createElement(tag); if (bold) { var b = document.createElement('b'); b.textContent = bold + ': '; e.append(b); } e.append(text); box.append(e); return e; }
    facts(sig).forEach(function (f) { add('p', f[1], f[0]).style.margin = '0 0 4px'; });
    add('p', sig.intro);
    sig.items.forEach(function (i) { add('h3', i[0]); lines(i[1]).forEach(function (l) { add('p', l); }); });
  }

  // ---- small PDF writer (Helvetica, Letter size) ----
  var MAP = { '\u2018': 145, '\u2019': 146, '\u201c': 147, '\u201d': 148, '\u2022': 149, '\u2013': 150, '\u2014': 151, '\u2026': 133 };
  function enc(s) {
    var o = ''; for (var ch of s) { var n = MAP[ch] || ch.codePointAt(0); if (n > 255) n = 63; ch = String.fromCharCode(n); o += /[()\\]/.test(ch) ? '\\' + ch : ch; } return o;
  }
  var cx;
  function width(s, size, bold) { cx = cx || document.createElement('canvas').getContext('2d'); cx.font = (bold ? 'bold ' : '') + '100px Helvetica, Arial, sans-serif'; return cx.measureText(s).width * size / 100 * 1.03; }
  function wrap(s, size, bold, max) {
    var out = [], cur = ''; s.split(/\s+/).forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && width(t, size, bold) > max) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out;
  }
  function pdf(sig) {
    var w = W[sig.lang], L = 60, MAXW = 492, y = 0, pages = [], p;
    function page() { p = ''; pages.push(''); y = 732; }
    function put(s, size, bold, x, color) { p += 'BT /F' + (bold ? 2 : 1) + ' ' + size + ' Tf ' + (color || '0.08 0.15 0.25') + ' rg ' + x + ' ' + y.toFixed(1) + ' Td (' + enc(s) + ') Tj ET\n'; pages[pages.length - 1] = p; }
    function para(s, size, bold, gap, color) {
      var bullet = s.charAt(0) === '\u2022', x = bullet ? L + 12 : L; if (bullet) s = s.slice(1).trim();
      wrap(s, size, bold, MAXW - (x - L)).forEach(function (t, i) { if (y < 70) page(); if (bullet && !i) put('\u2022', size, false, L + 2, color); put(t, size, bold, x, color); y -= size * 1.38; });
      y -= gap;
    }
    page();
    para('Meza Scholars LLC', 11, true, 4, '0.16 0.32 0.6'); para(w.title, 20, true, 8, '0.11 0.24 0.45');
    facts(sig).forEach(function (f) { put(f[0] + ':', 11, true, L); put(f[1], 11, false, L + 130); y -= 17; });
    y -= 4; para(w.how, 9.5, false, 12, '0.3 0.38 0.5');
    para(sig.intro, 11, false, 8);
    sig.items.forEach(function (i) { if (y < 115) page(); para(i[0], 11.5, true, 1, '0.11 0.24 0.45'); lines(i[1]).forEach(function (l) { para(l, 11, false, 1); }); y -= 8; });
    var body = pages.slice();                       // put() writes to the last entry of pages, so number the pages from a copy
    pages = body.map(function (c, i) { y = 40; p = c; put(w.page + ' ' + (i + 1) + ' / ' + body.length + '   \u2022   ' + w.ini + ': ' + sig.initials, 9, false, L, '0.3 0.38 0.5'); return p; });
    var obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map(function (_, i) { return (5 + i * 2) + ' 0 R'; }).join(' ') + ']>>',
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
    pages.forEach(function (c, i) {
      obj.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ' + (6 + i * 2) + ' 0 R>>');
      obj.push('<</Length ' + c.length + '>>\nstream\n' + c + 'endstream');
    });
    var s = '%PDF-1.4\n', at = []; obj.forEach(function (o, i) { at.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var x = s.length; s += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + at.map(function (n) { return String(n).padStart(10, '0') + ' 00000 n \n'; }).join('') + 'trailer\n<</Size ' + (obj.length + 1) + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF';
    var b = new Uint8Array(s.length); for (var k = 0; k < s.length; k++) b[k] = s.charCodeAt(k);
    return new Blob([b], { type: 'application/pdf' });
  }
  function download(sig) {
    var name = W[sig.lang].file, blob = pdf(sig), file;
    try { file = new File([blob], name, { type: 'application/pdf' }); } catch (e) {}
    // Phones: the share sheet can save to Files, email or WhatsApp. Everything else: a normal download.
    if (file && matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') plain(); });
    plain();
    function plain() { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  }
  return { store: store, load: load, show: show, pdf: pdf, download: download };
})();
