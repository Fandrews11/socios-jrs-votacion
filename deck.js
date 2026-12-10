// Presentación en vivo Socios Jrs: el presentador manda, los celulares siguen.
(function () {
  var C = window.SJRS, PRES = window.SJRS_MODO === "presentador";
  var sb = Votos.sb;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  if (PRES) document.body.classList.add("pres");

  // ---------- láminas ----------
  var optsHtml = C.OPCIONES.map(function (o, k) {
    return '<div class="opt-card' + (k % 2 ? " sky" : "") + '"><img src="' + o.img + '" alt=""><b class="A">' + esc(o.nombre) + "</b></div>";
  }).join("");

  var SL = [
    { id: "cover", cls: "navy stripes", html:
      '<div class="in cover"><img src="img/logo.png" alt="Socios Jrs"><h1 class="A">Carnaval 2027</h1><p>Reunión de comparseros</p></div>' },
    { id: "agenda", cls: "paper", html:
      '<div class="in"><h2 class="A">Orden del día</h2><div class="agenda">' +
      '<div class="card"><p class="A n">1</p><h3>Socios invitados</h3></div>' +
      '<div class="card sky"><p class="A n">2</p><h3>Invitados fuera de los 30</h3></div>' +
      '<div class="card"><p class="A n">3</p><h3>Casacas</h3></div>' +
      '<div class="card sky"><p class="A n">4</p><h3>Pagos</h3></div>' +
      '<div class="card"><p class="A n">5</p><h3>Encuesta de casacas con nombre</h3></div>' +
      '<div class="card sky"><p class="A n">6</p><h3>Cena navideña</h3></div></div></div>' },
    { id: "invitados", cls: "paper", html:
      '<div class="in"><h2 class="A">Socios invitados</h2>' +
      '<div class="price"><div class="A amt"><small>Bs</small>5.500</div><div class="inc">Incluye cupo y 4 días de cacha</div>' +
      '<div class="chips"><span class="chip o">Corso</span><span class="chip">1er día</span><span class="chip">2do día</span><span class="chip">3er día</span></div></div>' +
      '<div class="names-list"><div><span>1</span>Aizar Jalil</div><div><span>2</span>Javier Neira</div><div><span>3</span>Sebastián Leaños</div><div><span>4</span>Paul Aguilera</div><div><span>5</span>Branko Chavarría</div></div></div>' },
    { id: "fuera30", cls: "paper", html:
      '<div class="in"><h2 class="A">Invitados fuera de los 30 habilitados</h2>' +
      '<div class="price"><div class="A amt"><small>Bs</small>2.100</div><div class="inc">Solo cacha, 3 días de tradición</div>' +
      '<div class="chips"><span class="chip">1er día</span><span class="chip">2do día</span><span class="chip">3er día</span></div></div>' +
      '<p class="lead">Si alguien quiere traer a un invitado que no está dentro de las 30 personas habilitadas, paga aparte.</p>' +
      '<p class="lead muted">Solo tiene derecho a cacha en los 3 días de tradición.</p></div>' },
    { id: "casacas", cls: "navy stripes", html:
      '<div class="in"><h2 class="A">Casacas: este año tenemos tres</h2>' +
      '<div class="shirt-row"><div class="ph"><img src="img/alterna.jpg" alt=""></div><div class="tx"><b class="A">Alterna</b><p>La blanca. Va sí o sí.</p></div></div>' +
      '<div class="shirt-row"><div class="ph"><div class="mini3"><img src="img/opcion-a.jpg" alt=""><img src="img/opcion-b.jpg" alt=""><img src="img/opcion-c.jpg" alt=""></div></div><div class="tx"><b class="A">Titular</b><p>La elegimos hoy, entre todos.</p></div></div>' +
      '<div class="shirt-row mystery"><div class="ph"><span class="q">?</span></div><div class="tx"><b class="A">Nº 3</b><p>Ya se van a enterar.</p></div></div></div>' },
    { id: "alterna", cls: "paper", html:
      '<div class="in"><h2 class="A">Casaca alterna</h2><div class="bigimg"><img src="img/alterna.jpg" alt="Casaca alterna blanca"></div>' +
      '<p class="A" style="font-size:56px">La blanca</p><p class="lead muted">Esta va sí o sí.</p></div>' },
    { id: "opciones", cls: "paper", html:
      '<div class="in"><h2 class="A">Casaca titular: tres opciones</h2>' + optsHtml + '<p class="lead muted">Ahora votamos. Un voto por comparsero.</p></div>' },
    { id: "vote", cls: "navy stripes", html:
      '<div class="in"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 class="A">Votación</h2><span class="live"><i></i>En vivo</span></div>' +
      '<div id="vFlow"></div><div id="vRes"></div></div>' },
    { id: "winner", cls: "navy stripes", steps: 1, html:
      '<div class="in center"><div class="A ask" data-s="0">¿Cuál ganó?</div>' +
      '<div class="win hide" data-s="1" style="display:flex;flex-direction:column;gap:14px;text-align:center">' +
      '<h3 class="A">Casaca titular 2027</h3><div class="bigimg"><img id="wImg" alt="Casaca ganadora"></div>' +
      '<div class="A opt-name" id="wOpt"></div><p id="wTxt"></p></div></div>' },
    { id: "surprise", cls: "night", steps: 1, html:
      '<div class="rays"></div><div class="in center">' +
      '<div class="ask-box" data-s="0"><div class="A ask">Una cosa más...</div><p>Novedad de este carnaval</p></div>' +
      '<div class="sur hide" data-s="1" style="display:flex;flex-direction:column;gap:12px;text-align:center">' +
      '<div class="A num3">Nº 3</div><div class="bigimg"><img class="img-secreto" alt="Casaca número 3"></div>' +
      '<h3 class="A">Casaca sorpresa</h3><p>Este carnaval tenemos tres casacas.</p></div></div>' },
    { id: "reglas", cls: "paper", html:
      '<div class="in"><h2 class="A">Casaca Nº 3: cómo funciona</h2><div class="bigimg"><img class="img-secreto" alt=""></div>' +
      '<div class="card rule"><b>De regalo</b><p>Todos los comparseros reciben una.</p></div>' +
      '<div class="card sky rule"><b>Solo para cortejas</b><p>Se puede comprar únicamente para cortejas.</p></div>' +
      '<div class="card rule"><b>Invitados</b><p>Pueden comprarla y dársela solo a sus cortejas. Nada de hermanas ni nadie más.</p></div>' +
      '<div class="gift"><span class="lbl">¿Se puede regalar?</span><span class="pill yes">Alterna: sí</span><span class="pill yes">Titular: sí</span><span class="pill nope">Nº 3: no</span></div></div>' },
    { id: "pagos", cls: "paper", html:
      '<div class="in pay"><h2 class="A">Pagos de carnaval</h2>' +
      '<div class="card"><div class="A amt"><small>Bs</small>1.200</div><div class="when">Hasta el 31 de diciembre</div><div class="note">Este mes</div></div>' +
      '<div class="card sky"><div class="A amt"><small>Bs</small>900</div><div class="when">Hasta el 5 de enero</div><div class="note">Lo que queda pendiente</div></div></div>' },
    { id: "encuesta", cls: "navy stripes", html:
      '<div class="in"><h2 class="A">Encuesta de casacas con nombre</h2>' +
      '<p class="lead muted">Apenas cerremos la votación les mandamos la encuesta para las cantidades de casacas con nombre.</p>' +
      '<div class="A deadline">Plazo: viernes</div><div><span class="A nx">No se extiende</span></div></div>' },
    { id: "cena", cls: "paper", html:
      '<div class="in"><h2 class="A">Cena navideña</h2>' +
      '<p class="lead">Lo más probable es que la tengamos que suspender y pasar para otra fecha.</p>' +
      '<p class="lead muted">El domingo de la próxima semana lo más probable es que juguemos, así que el sábado no podemos hacer la cena.</p>' +
      '<div class="alt"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FF6B00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.5-5.4A8.5 8.5 0 1 1 21 12z"/></svg>¿Alguien tiene una alternativa? Avísennos.</div></div>' },
    { id: "end", cls: "navy stripes", html:
      '<div class="in cover"><img src="img/logo-s.png" alt="Socios Jrs" style="width:min(60%,260px)"><h1 class="A">Gracias, jóvenes</h1></div>' }
  ];
  var IDX = {}; SL.forEach(function (s, i) { IDX[s.id] = i; });
  var SURPRISE = IDX.surprise;

  var deck = $("deck"), secs = [];
  SL.forEach(function (s) {
    var el = document.createElement("section");
    el.className = "sl " + s.cls; el.id = "s-" + s.id; el.innerHTML = s.html;
    deck.appendChild(el); secs.push(el);
  });

  // ---------- estado y navegación ----------
  var cur = { slide: -1, step: 0 };
  function applySteps(el, s) {
    el.querySelectorAll("[data-s]").forEach(function (x) {
      var n = parseInt(x.getAttribute("data-s"), 10);
      x.classList.toggle("hide", n === 0 ? s !== 0 : s < n);
    });
  }
  function show(i, s, fx) {
    i = Math.max(0, Math.min(SL.length - 1, i));
    var changed = i !== cur.slide;
    secs.forEach(function (x, k) { x.classList.toggle("on", k === i); });
    if (changed) secs[i].scrollTop = 0;
    cur = { slide: i, step: s };
    var id = SL[i].id;
    if (id === "surprise") {
      if (!fx) { secs[i].classList.remove("rolling"); secs[i].classList.toggle("revealed", s >= 1); applySteps(secs[i], s); }
    } else applySteps(secs[i], s);
    if (id === "winner" && s >= 1) pintarGanadora();
    if (id === "vote") pintarVoto();
    if (fx) {
      if (id === "winner" && s === 1) sfxGanadora();
      if (id === "surprise" && s === 1) sorpresa(secs[i]);
    }
    if (PRES) pintarCtrl();
  }
  function revelado(i, s) { return i > SURPRISE || (i === SURPRISE && s >= 1); }

  // ---------- clave de la sorpresa (solo existe en la base cuando se revela) ----------
  var secretoListo = false;
  async function cargarSecreto() {
    if (secretoListo) return;
    try {
      var r = await sb.from("sjrs_secreto").select("clave").eq("id", 1).maybeSingle();
      if (!r.data || !r.data.clave) return;
      var hex = r.data.clave, key = new Uint8Array(hex.match(/../g).map(function (h) { return parseInt(h, 16); }));
      var buf = new Uint8Array(await (await fetch("img/sorpresa.enc?v=1")).arrayBuffer());
      var k = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"]);
      var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k, buf.slice(12));
      var url = URL.createObjectURL(new Blob([plain], { type: "image/jpeg" }));
      document.querySelectorAll(".img-secreto").forEach(function (im) { im.src = url; });
      secretoListo = true;
    } catch (e) { console.warn("sorpresa", e); }
  }

  // ---------- votos ----------
  var votos = [], conteo = {}, total = 0;
  function calcular() {
    var c = {}; C.OPCIONES.forEach(function (o) { c[o.id] = 0; });
    var nombres = new Set(C.NOMBRES);
    var validos = votos.filter(function (x) { return nombres.has(x.nombre) && c.hasOwnProperty(x.opcion); });
    validos.forEach(function (x) { c[x.opcion]++; });
    conteo = c; total = validos.length;
    return validos;
  }
  Votos.escuchar(function (v, ok) {
    $("net").classList.toggle("on", !ok);
    if (!v) return;
    votos = v; calcular();
    if (SL[cur.slide] && SL[cur.slide].id === "vote") pintarVoto();
    if (SL[cur.slide] && SL[cur.slide].id === "winner" && cur.step >= 1) pintarGanadora();
  });

  // dispositivo
  var KEY_DEV = "sjrs_dispositivo", KEY_MIO = "sjrs_mi_voto", dispositivo = null, miVoto = null;
  try { dispositivo = localStorage.getItem(KEY_DEV); } catch (e) {}
  if (!dispositivo) {
    dispositivo = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2));
    try { localStorage.setItem(KEY_DEV, dispositivo); } catch (e) {}
  }
  try { miVoto = JSON.parse(localStorage.getItem(KEY_MIO) || "null"); } catch (e) {}
  if (!PRES) Votos.miVoto(dispositivo).then(function (m) {
    miVoto = m || null;
    try { if (m) localStorage.setItem(KEY_MIO, JSON.stringify(m)); else localStorage.removeItem(KEY_MIO); } catch (e) {}
    if (SL[cur.slide] && SL[cur.slide].id === "vote") pintarVoto();
  }).catch(function () {});

  var flujo = { paso: "nombre", yo: null, opcion: null, q: "" };
  function opcionDe(id) { return C.OPCIONES.find(function (o) { return o.id === id; }) || { nombre: id }; }

  function pintarResultados() {
    var max = Math.max.apply(null, C.OPCIONES.map(function (o) { return conteo[o.id] || 0; }));
    var set = new Set(votos.map(function (x) { return x.nombre; }));
    var h = '<div class="rows">' + C.OPCIONES.map(function (o) {
      var n = conteo[o.id] || 0, pct = total ? Math.round(n * 100 / total) : 0;
      return '<div class="vrow' + (n > 0 && n === max ? " lead" : "") + '" data-o="' + o.id + '"><div class="th"><img src="' + o.img + '" alt=""></div>' +
        '<div><div class="A nm">' + esc(o.nombre) + '</div><div class="track"><div class="fill" style="background:' + o.color + ';width:' + (max ? n / max * 100 : 0) + '%"></div></div></div>' +
        '<div class="ct"><b>' + n + "</b><span>" + pct + "%</span></div></div>";
    }).join("") + "</div>" +
      '<p class="turnout"><b>' + total + "</b> de " + C.NOMBRES.length + " ya votaron</p>" +
      '<div class="who">' + C.NOMBRES.slice().sort(function (a, b) { return a.localeCompare(b, "es"); }).map(function (n) {
        return '<span class="' + (set.has(n) ? "v" : "") + '">' + esc(n) + "</span>";
      }).join("") + "</div>";
    var box = $("vRes"), prev = {};
    box.querySelectorAll(".vrow").forEach(function (r) { prev[r.getAttribute("data-o")] = r.querySelector(".ct b").textContent; });
    box.innerHTML = h;
    box.querySelectorAll(".vrow").forEach(function (r) {
      var o = r.getAttribute("data-o"), b = r.querySelector(".ct b");
      if (prev[o] !== undefined && prev[o] !== b.textContent) b.classList.add("bump");
    });
  }

  function pintarVoto() {
    calcular();
    var f = $("vFlow");
    var foco = document.activeElement && document.activeElement.id === "vq" ? document.activeElement.selectionStart : null;
    if (PRES) { f.innerHTML = ""; $("vRes").style.display = ""; pintarResultados(); return; }
    if (miVoto) {
      f.innerHTML = '<div class="done"><span class="ok"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
        "<div><b>Voto de " + esc(miVoto.nombre) + ": " + esc(opcionDe(miVoto.opcion).nombre) + "</b><span>Este celular ya votó. Así va la votación:</span></div></div>";
      $("vRes").style.display = ""; pintarResultados(); return;
    }
    $("vRes").style.display = "none";
    var votados = new Set(votos.map(function (x) { return x.nombre; }));
    if (flujo.paso === "nombre") {
      var q = flujo.q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      f.innerHTML = '<p class="lead" style="color:var(--soft)">Elegí tu nombre para votar la casaca titular.</p>' +
        '<input class="search" id="vq" type="search" placeholder="Escribí tu nombre" autocomplete="off" aria-label="Buscar nombre" value="' + esc(flujo.q) + '">' +
        '<div class="names" style="margin-top:12px">' + C.NOMBRES.slice().sort(function (a, b) { return a.localeCompare(b, "es"); }).filter(function (n) {
          return !q || n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").indexOf(q) > -1;
        }).map(function (n) {
          var ya = votados.has(n);
          return '<button class="name" data-n="' + esc(n) + '"' + (ya ? " disabled" : "") + "><span>" + esc(n) + "</span>" + (ya ? '<span class="tag">Ya votó</span>' : "") + "</button>";
        }).join("") + "</div>";
      var inp = $("vq");
      if (foco !== null) { inp.focus(); try { inp.setSelectionRange(foco, foco); } catch (e) {} }
      inp.oninput = function () { flujo.q = inp.value; var pos = inp.selectionStart; pintarVoto(); var ni = $("vq"); ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (e) {} };
      f.querySelectorAll(".name").forEach(function (b) { b.onclick = function () { flujo.yo = b.getAttribute("data-n"); flujo.paso = "opcion"; flujo.opcion = null; pintarVoto(); secs[cur.slide].scrollTop = 0; }; });
    } else {
      f.innerHTML = '<div class="who-bar"><span>Votás como <b>' + esc(flujo.yo) + '</b></span><button id="vcambiar">Cambiar</button></div>' +
        '<p class="lead" style="color:var(--soft);margin:12px 0">Tocá la casaca que querés.</p>' +
        '<div style="display:grid;gap:12px">' + C.OPCIONES.map(function (o) {
          return '<button class="opt' + (flujo.opcion === o.id ? " sel" : "") + '" data-o="' + o.id + '"><img src="' + o.img + '" alt="Casaca ' + esc(o.nombre) + '"><div class="bar"><span class="A lbl">' + esc(o.nombre) + '</span><span class="radio"></span></div></button>';
        }).join("") + "</div>" +
        '<button class="cta" id="vgo" style="margin-top:14px"' + (flujo.opcion ? "" : " disabled") + ">" + (flujo.opcion ? "Votar por " + esc(opcionDe(flujo.opcion).nombre) : "Elegí una opción") + "</button>";
      $("vcambiar").onclick = function () { flujo.paso = "nombre"; pintarVoto(); };
      f.querySelectorAll(".opt").forEach(function (b) { b.onclick = function () { flujo.opcion = b.getAttribute("data-o"); var y = secs[cur.slide].scrollTop; pintarVoto(); secs[cur.slide].scrollTop = y; }; });
      $("vgo").onclick = abrirConfirmar;
    }
  }

  function abrirConfirmar() {
    if (!flujo.opcion) return;
    var o = opcionDe(flujo.opcion);
    $("sImg").src = o.img; $("sWho").textContent = flujo.yo; $("sOpt").textContent = o.nombre; $("sErr").textContent = "";
    $("sheet").classList.add("on");
  }
  $("sBack").onclick = function () { $("sheet").classList.remove("on"); };
  var enviando = false;
  $("sOk").onclick = async function () {
    if (enviando) return; enviando = true;
    var b = $("sOk"); b.disabled = true; b.textContent = "Enviando...";
    try {
      var r = await Votos.votar(flujo.yo, flujo.opcion, dispositivo);
      if (r.ok) {
        miVoto = { nombre: flujo.yo, opcion: flujo.opcion };
        try { localStorage.setItem(KEY_MIO, JSON.stringify(miVoto)); } catch (e) {}
        votos = votos.concat([{ nombre: flujo.yo, opcion: flujo.opcion }]);
        $("sheet").classList.remove("on"); pintarVoto(); secs[cur.slide].scrollTop = 0; vibrar([60, 40, 60]);
      } else if (r.motivo === "dispositivo") {
        miVoto = await Votos.miVoto(dispositivo).catch(function () { return null; });
        $("sheet").classList.remove("on"); pintarVoto();
      } else if (r.motivo === "ya_voto") {
        $("sErr").textContent = "Este nombre ya votó. Si no fuiste vos, avisale a la Directiva.";
      } else $("sErr").textContent = "No se pudo enviar. Revisá tu internet y probá de nuevo.";
    } catch (e) { $("sErr").textContent = "No se pudo enviar. Revisá tu internet y probá de nuevo."; }
    enviando = false; b.disabled = false; b.textContent = "Confirmar";
  };

  // ---------- ganadora ----------
  function pintarGanadora() {
    calcular();
    var max = Math.max.apply(null, C.OPCIONES.map(function (o) { return conteo[o.id] || 0; }));
    var top = C.OPCIONES.filter(function (o) { return (conteo[o.id] || 0) === max; });
    $("wImg").src = top[0].img;
    if (max === 0) { $("wOpt").textContent = "Sin votos"; $("wTxt").textContent = "Todavía nadie votó."; return; }
    if (top.length > 1) {
      $("wOpt").textContent = "Empate";
      $("wTxt").textContent = top.map(function (o) { return o.nombre; }).join(" y ") + ", con " + max + " votos cada una.";
    } else {
      $("wOpt").textContent = top[0].nombre;
      $("wTxt").textContent = max + (max === 1 ? " voto" : " votos") + " de " + total + ".";
    }
  }
  function sfxGanadora() {
    sfx.hit(); vibrar([200, 80, 200]);
    burst(160, ["#FF6B00", "#0A9BFF", "#FFFFFF", "#FFB020"]);
    setTimeout(function () { burst(110, ["#FF6B00", "#0A9BFF", "#FFFFFF"]); }, 700);
  }

  // ---------- sorpresa ----------
  var ocupado = false;
  function sorpresa(sl) {
    if (ocupado) return; ocupado = true;
    var ask = sl.querySelector(".ask-box"), res = sl.querySelector(".sur");
    ask.classList.remove("hide"); res.classList.add("hide");
    sl.classList.remove("revealed"); sl.classList.add("rolling");
    cargarSecreto();
    sfx.roll(2.6); vibrar([40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60]);
    setTimeout(function () {
      cargarSecreto().then(function () {
        sl.classList.remove("rolling"); sl.classList.add("revealed");
        ask.classList.add("hide"); res.classList.remove("hide");
        var f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
        sfx.crash(); vibrar([400]);
        burst(260, ["#FF6B00", "#0A9BFF", "#FFFFFF", "#F6B6C1", "#FFB020"]);
        var k = 0, t = setInterval(function () {
          firework(60 + Math.random() * (innerWidth - 120), 80 + Math.random() * innerHeight * 0.45);
          if (++k > 8) clearInterval(t);
        }, 400);
        ocupado = false;
      });
    }, 2600);
  }

  // ---------- efectos ----------
  function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var cv = $("fx"), cx = cv.getContext("2d"), P = [], running = false;
  function size() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  addEventListener("resize", size); size();
  function burst(n, cols) {
    for (var i = 0; i < n; i++) {
      var L = i % 2 === 0;
      P.push({ x: L ? -10 : innerWidth + 10, y: innerHeight * (0.6 + Math.random() * 0.35), vx: (L ? 1 : -1) * (3 + Math.random() * 7), vy: -(9 + Math.random() * 11),
        g: 0.28, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], life: 240, t: "c" });
    }
    loop();
  }
  function firework(x, y) {
    var cols = ["#FF6B00", "#0A9BFF", "#FFFFFF", "#FFB020", "#F6B6C1"], c = cols[Math.floor(Math.random() * cols.length)];
    for (var i = 0; i < 50; i++) { var a = Math.PI * 2 * i / 50, sp = 2 + Math.random() * 3.5; P.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .05, w: 3, h: 3, r: 0, vr: 0, c: c, life: 60 + Math.random() * 30, t: "s" }); }
    sfx.pop(); loop();
  }
  function loop() {
    if (running) return; running = true;
    (function f() {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      P = P.filter(function (p) { return p.life > 0 && p.y < innerHeight + 40; });
      P.forEach(function (p) {
        p.vx *= .985; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
        cx.save(); cx.globalAlpha = Math.min(1, p.life / 40); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
        if (p.t === "s") { cx.beginPath(); cx.arc(0, 0, 2.2, 0, 7); cx.fill(); } else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        cx.restore();
      });
      if (P.length) requestAnimationFrame(f); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
    })();
  }
  var sfx = (function () {
    var ac = null;
    function A() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === "suspended") ac.resume(); return ac; }
    function noise(d) { var a = A(), b = a.createBuffer(1, Math.max(1, a.sampleRate * d), a.sampleRate), x = b.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; }
    function hit(t, v, fq, dec) {
      var a = A(), s = a.createBufferSource(); s.buffer = noise(dec + .05);
      var f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = fq; f.Q.value = .8;
      var g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dec);
      s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dec + .05);
    }
    return {
      unlock: function () { var a = A(); if (!a) return; var o = a.createOscillator(), g = a.createGain(); g.gain.value = 0; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .05); },
      roll: function (d) { var a = A(); if (!a) return; var t = a.currentTime, gap; while (t < a.currentTime + d) { var p = (t - a.currentTime) / d; hit(t, .25 + p * .55, 1800, .08); gap = Math.max(.028, .09 - p * .07); t += gap; } },
      crash: function () { var a = A(); if (!a) return; var t = a.currentTime; hit(t, 1, 6000, 2.2); hit(t, .9, 150, .5);
        [523.25, 659.25, 783.99, 1046.5].forEach(function (fq, i) { var o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = fq;
          g.gain.setValueAtTime(0, t + i * .06); g.gain.linearRampToValueAtTime(.12, t + i * .06 + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
          o.connect(g); g.connect(a.destination); o.start(t + i * .06); o.stop(t + 1.7); }); },
      hit: function () { var a = A(); if (!a) return; var t = a.currentTime; hit(t, .8, 4000, 1.2); hit(t, .9, 120, .4); },
      pop: function () { var a = A(); if (!a) return; hit(a.currentTime, .3, 900 + Math.random() * 600, .35); }
    };
  })();

  // ---------- pantalla encendida ----------
  var lock = null;
  async function wake() { try { if (navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch (e) {} }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { wake(); if (!PRES) traerEstado(); } });

  // ---------- público: sigue al presentador ----------
  var unido = false;
  function aplicar(e) {
    if (!e) return;
    if (e.revelado) cargarSecreto();
    var fx = unido && e.slide === cur.slide && e.step === cur.step + 1;
    if (e.slide !== cur.slide || e.step !== cur.step) show(e.slide, e.step, fx);
  }
  async function traerEstado() {
    try {
      var r = await sb.from("sjrs_estado").select("slide,step,revelado").eq("id", 1).maybeSingle();
      $("net").classList.remove("on");
      if (r.data) aplicar(r.data);
    } catch (e) { $("net").classList.add("on"); }
  }
  sb.channel("sjrs_estado_live")
    .on("postgres_changes", { event: "*", schema: "public", table: "sjrs_estado" }, function (p) { if (!PRES) aplicar(p.new); })
    .subscribe();

  // presencia (cuántos celulares conectados)
  var conectados = 0;
  var sala = sb.channel("sjrs_sala", { config: { presence: { key: dispositivo } } });
  sala.on("presence", { event: "sync" }, function () {
    var st = sala.presenceState(); conectados = 0;
    Object.keys(st).forEach(function (k) { if (st[k].some(function (m) { return m.rol === "v"; })) conectados++; });
    if (PRES) pintarCtrl();
  }).subscribe(function (s) { if (s === "SUBSCRIBED") sala.track({ rol: PRES ? "p" : "v" }); });

  if (!PRES) {
    traerEstado();
    setInterval(traerEstado, 2500);
    $("joinBtn").onclick = function () { unido = true; sfx.unlock(); wake(); $("join").classList.add("out"); setTimeout(function () { $("join").style.display = "none"; }, 450); };
  }

  // ---------- presentador ----------
  var PIN = null;
  try { PIN = localStorage.getItem("sjrs_pin"); } catch (e) {}
  var titulos = { cover: "Portada", agenda: "Orden del día", invitados: "Socios invitados", fuera30: "Invitados fuera de los 30", casacas: "Casacas", alterna: "Alterna", opciones: "Opciones titular",
    vote: "Votación", winner: "Ganadora", surprise: "Sorpresa", reglas: "Reglas Nº 3", pagos: "Pagos", encuesta: "Encuesta", cena: "Cena navideña", end: "Cierre" };
  function pintarCtrl() {
    var s = SL[cur.slide]; if (!s) return;
    var sig = SL[cur.slide + 1];
    var extra = s.steps && cur.step < s.steps ? "Próximo: revelar" : (sig ? "Próximo: " + titulos[sig.id] : "Fin");
    $("cInfo").innerHTML = "<b>" + (cur.slide + 1) + " / " + SL.length + " · " + esc(titulos[s.id]) + "</b>" + esc(extra) + "<br>" + conectados + " celulares conectados";
  }
  var cola = Promise.resolve();
  function enviar(i, s) {
    var rev = revelado(i, s);
    cola = cola.then(function () {
      return sb.rpc("sjrs_mover", { p_pin: PIN, p_slide: i, p_step: s, p_revelado: rev }).then(function (r) {
        if (r.error || r.data !== true) { $("net").textContent = "No se pudo avanzar en los celulares"; $("net").classList.add("on"); }
        else { $("net").classList.remove("on"); if (rev) cargarSecreto(); }
      });
    });
  }
  function mover(i, s) {
    var fx = i === cur.slide && s === cur.step + 1;
    enviar(i, s);
    if (revelado(i, s) && !secretoListo) setTimeout(cargarSecreto, 400);
    show(i, s, fx);
  }
  function next() {
    var s = SL[cur.slide];
    if (s.steps && cur.step < s.steps) mover(cur.slide, cur.step + 1);
    else if (cur.slide < SL.length - 1) mover(cur.slide + 1, 0);
  }
  function prev() {
    if (cur.step > 0) mover(cur.slide, cur.step - 1);
    else if (cur.slide > 0) mover(cur.slide - 1, 0);
  }
  if (PRES) {
    $("cNext").onclick = next; $("cPrev").onclick = prev;
    addEventListener("keydown", function (e) {
      if ($("pin").classList.contains("on")) return;
      if (["ArrowRight", "PageDown", " ", "Enter", "ArrowDown"].indexOf(e.key) > -1) { e.preventDefault(); next(); }
      else if (["ArrowLeft", "PageUp", "ArrowUp", "Backspace"].indexOf(e.key) > -1) { e.preventDefault(); prev(); }
    });
    async function entrar(p) {
      var r = await sb.rpc("sjrs_pin_ok", { p_pin: p });
      if (r.data === true) {
        PIN = p; try { localStorage.setItem("sjrs_pin", p); } catch (e) {}
        $("pin").classList.remove("on"); sfx.unlock(); wake();
        var e = await sb.from("sjrs_estado").select("slide,step,revelado").eq("id", 1).maybeSingle();
        if (e.data && e.data.revelado) cargarSecreto();
        show(e.data ? e.data.slide : 0, e.data ? e.data.step : 0, false);
        return true;
      }
      return false;
    }
    $("pinBtn").onclick = async function () {
      $("pinErr").textContent = "";
      var ok = await entrar($("pinIn").value.trim()).catch(function () { return false; });
      if (!ok) $("pinErr").textContent = "PIN incorrecto";
    };
    $("pinIn").addEventListener("keydown", function (e) { if (e.key === "Enter") $("pinBtn").click(); });
    show(0, 0, false);
    if (PIN) entrar(PIN).then(function (ok) { if (!ok) $("pin").classList.add("on"); }).catch(function () { $("pin").classList.add("on"); });
    else $("pin").classList.add("on");
  } else {
    show(0, 0, false);
  }
})();
