// Conexión de la encuesta con Supabase (mismo proyecto que la votación, ver ../config.js)
(function () {
  var C = window.SJRS;
  var sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  async function rpc(fn, args) {
    var r = await sb.rpc(fn, args || {});
    if (r.error) throw r.error;
    return r.data;
  }

  var TALLAS = ["S", "M", "L", "XL", "XXL", "XXXL"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function img(path) {
    if (!path) return "";
    return /^https?:/.test(path) ? path : "../" + path.replace(/^\.?\//, "");
  }

  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function fecha(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    var h = d.getHours(), m = d.getMinutes();
    return DIAS[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1) + " a las " + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function guardarSesion(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function leerSesion(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function borrarSesion(k) { try { sessionStorage.removeItem(k); } catch (e) {} }

  var tt;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }

  window.Enc = { sb: sb, rpc: rpc, TALLAS: TALLAS, esc: esc, img: img, fecha: fecha,
    guardarSesion: guardarSesion, leerSesion: leerSesion, borrarSesion: borrarSesion, toast: toast };
})();
