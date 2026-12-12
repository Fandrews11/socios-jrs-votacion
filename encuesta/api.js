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
    return /^(https?:|data:)/.test(path) ? path : "../" + path.replace(/^\.?\//, "");
  }

  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function fecha(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    var h = d.getHours(), m = d.getMinutes();
    return DIAS[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1) + " a las " + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function bs(n) {
    n = Math.round((+n || 0) * 100) / 100;
    var ent = Math.floor(n), dec = Math.round((n - ent) * 100);
    var s = String(ent).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return "Bs " + s + (dec ? "," + (dec < 10 ? "0" : "") + dec : "");
  }

  // Cuenta de lo que debe una persona. gratisDe(casaca) = cuántas de HOMBRE le salen gratis de esa casaca.
  // Las de mujer siempre se pagan.
  function cuenta(items, casacas, gratisDe) {
    var lineas = [], total = 0;
    casacas.forEach(function (k) {
      var de = items.filter(function (i) { return i.casaca === k.id; }), n = de.length;
      if (!n) return;
      var nh = de.filter(function (i) { return i.genero === "hombre"; }).length;
      var g = Math.min(nh, Math.max(0, gratisDe(k) || 0));
      var precio = +k.precio || 0, sub = (n - g) * precio;
      total += sub;
      lineas.push({ id: k.id, nombre: k.nombre, n: n, gratis: g, pagan: n - g, precio: precio, subtotal: sub });
    });
    return { lineas: lineas, total: total };
  }

  function guardarSesion(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function leerSesion(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function borrarSesion(k) { try { sessionStorage.removeItem(k); } catch (e) {} }

  var tt;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2400);
  }

  // ---------- menús desplegables con la estética de la página ----------
  // Reemplaza cada <select class="in"> por un botón y una lista propia. El <select> queda escondido
  // y sigue siendo el que guarda el valor (se dispara "change" igual que antes).
  var CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var CHECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var abierto = null, uid = 0;

  function etiqueta(sel) {
    var o = sel.options[sel.selectedIndex];
    return o ? o.text : "";
  }
  function sync(sel) {
    var b = sel._ddBtn; if (!b) return;
    var vacio = !sel.value;
    b.querySelector(".dd-txt").textContent = etiqueta(sel);
    b.classList.toggle("ph", vacio);
    b.disabled = sel.disabled;
  }
  function cerrar(volver) {
    if (!abierto) return;
    var a = abierto; abierto = null;
    a.capa.remove();
    a.btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("keydown", a.tecla, true);
    window.removeEventListener("resize", a.re);
    if (volver) a.btn.focus();
  }
  function abrir(sel) {
    cerrar();
    var btn = sel._ddBtn, opts = Array.prototype.slice.call(sel.options);
    var movil = window.innerWidth < 640;
    var conBusca = opts.length > 8;
    var id = "dd" + (++uid);
    var capa = document.createElement("div");
    capa.className = "dd-capa" + (movil ? " movil" : "");
    var titulo = sel.getAttribute("aria-label") || (sel.id && document.querySelector('label[for="' + sel.id + '"]') ? document.querySelector('label[for="' + sel.id + '"]').textContent : "");
    capa.innerHTML = '<div class="dd-pop" role="dialog" aria-label="' + esc(titulo || "Elegir") + '">' +
      (movil ? '<div class="dd-hd"><b>' + esc(titulo || "Elegir") + '</b><button type="button" class="dd-x" aria-label="Cerrar">✕</button></div>' : "") +
      (conBusca ? '<div class="dd-busca"><input type="search" placeholder="Buscar..." aria-label="Buscar" autocomplete="off"></div>' : "") +
      '<ul class="dd-list" role="listbox" id="' + id + '"></ul></div>';
    document.body.appendChild(capa);
    var pop = capa.querySelector(".dd-pop"), ul = capa.querySelector("ul"), q = capa.querySelector("input");

    function pintar(f) {
      f = (f || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      var h = "";
      opts.forEach(function (o, i) {
        if (o.hidden) return;
        var t = o.text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        if (f && t.indexOf(f) < 0) return;
        var on = o.value === sel.value && o.value !== "";
        h += '<li role="option" tabindex="-1" data-i="' + i + '" aria-selected="' + on + '" class="' + (on ? "on" : "") + (o.value === "" ? " vacio" : "") + (o.disabled ? " dis" : "") + '"><span>' + esc(o.text) + "</span>" + (on ? CHECK : "") + "</li>";
      });
      ul.innerHTML = h || '<li class="dd-nada">Sin resultados</li>';
    }
    pintar("");

    function ubicar() {
      if (movil) return;
      var r = btn.getBoundingClientRect(), alto = Math.min(320, pop.scrollHeight);
      var abajo = window.innerHeight - r.bottom - 12, arriba = r.top - 12;
      pop.style.width = Math.max(r.width, 200) + "px";
      pop.style.left = Math.min(r.left, window.innerWidth - Math.max(r.width, 200) - 8) + "px";
      if (abajo < alto && arriba > abajo) { pop.style.top = ""; pop.style.bottom = (window.innerHeight - r.top + 6) + "px"; pop.style.maxHeight = arriba + "px"; }
      else { pop.style.bottom = ""; pop.style.top = (r.bottom + 6) + "px"; pop.style.maxHeight = Math.max(abajo, 160) + "px"; }
    }
    ubicar();

    function elegir(li) {
      var o = opts[+li.dataset.i]; if (!o || o.disabled) return;
      sel.value = o.value;
      sync(sel);
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      cerrar(true);
    }
    ul.addEventListener("click", function (e) { var li = e.target.closest("li[data-i]"); if (li) elegir(li); });
    capa.addEventListener("mousedown", function (e) { if (e.target === capa) { e.preventDefault(); cerrar(true); } });
    capa.addEventListener("click", function (e) { if (e.target === capa || e.target.closest(".dd-x")) cerrar(true); });
    if (q) q.addEventListener("input", function () { pintar(q.value); });

    function items() { return Array.prototype.slice.call(ul.querySelectorAll("li[data-i]:not(.dis)")); }
    var tecla = function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(true); return; }
      if (e.key === "Tab") { cerrar(false); return; }
      var its = items(), i = its.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); (its[i + 1] || its[0]).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (its[i - 1] || its[its.length - 1]).focus(); }
      else if (e.key === "Enter" && document.activeElement && document.activeElement.matches("li[data-i]")) { e.preventDefault(); elegir(document.activeElement); }
      else if (e.key === "Enter" && document.activeElement === q && its.length) { e.preventDefault(); elegir(its[0]); }
    };
    var re = function () { cerrar(false); };
    document.addEventListener("keydown", tecla, true);
    window.addEventListener("resize", re);
    abierto = { capa: capa, btn: btn, tecla: tecla, re: re };
    btn.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () {
      capa.classList.add("on");
      var on = ul.querySelector("li.on");
      if (q && !movil) q.focus();
      else if (on) { on.scrollIntoView({ block: "nearest" }); on.focus(); }
      else if (items()[0]) items()[0].focus();
    });
  }

  function dd(root) {
    (root || document).querySelectorAll("select.in").forEach(function (sel) {
      if (sel._ddBtn) { sync(sel); return; }
      var b = document.createElement("button");
      b.type = "button";
      b.className = "in dd-btn " + (sel.className.replace(/\bin\b/, "").trim());
      b.setAttribute("aria-haspopup", "listbox");
      b.setAttribute("aria-expanded", "false");
      if (sel.id) { b.id = sel.id + "Btn"; var l = document.querySelector('label[for="' + sel.id + '"]'); if (l) l.setAttribute("for", b.id); }
      if (sel.getAttribute("aria-label")) b.setAttribute("aria-label", sel.getAttribute("aria-label"));
      b.innerHTML = '<span class="dd-txt"></span>' + CHEV;
      sel.classList.add("dd-nat");
      sel.setAttribute("tabindex", "-1");
      sel.setAttribute("aria-hidden", "true");
      sel.parentNode.insertBefore(b, sel.nextSibling);
      sel._ddBtn = b;
      b.addEventListener("click", function () { if (abierto && abierto.btn === b) cerrar(true); else abrir(sel); });
      sel.addEventListener("change", function () { sync(sel); });
      sync(sel);
    });
  }

  window.Enc = { sb: sb, rpc: rpc, TALLAS: TALLAS, esc: esc, img: img, fecha: fecha, bs: bs, cuenta: cuenta,
    guardarSesion: guardarSesion, leerSesion: leerSesion, borrarSesion: borrarSesion, toast: toast, dd: dd, ddSync: sync, ddCerrar: cerrar };
})();
