// Capa de datos: Supabase en vivo, o localStorage en modo demo
(function () {
  var C = window.SJRS;
  var demo = !C.SUPABASE_URL;
  var sb = null;
  if (!demo) {
    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: false }
    });
  }
  var KEY = "sjrs_demo_votos";

  function demoGet() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }

  async function listar() {
    if (demo) return demoGet();
    var r = await sb.from("sjrs_votos").select("nombre,opcion,creado").order("creado");
    if (r.error) throw r.error;
    return r.data || [];
  }

  async function votar(nombre, opcion) {
    if (demo) {
      var v = demoGet();
      if (v.some(function (x) { return x.nombre === nombre; })) return { ok: false, motivo: "ya_voto" };
      v.push({ nombre: nombre, opcion: opcion, creado: new Date().toISOString() });
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
      return { ok: true };
    }
    var r = await sb.from("sjrs_votos").insert({ nombre: nombre, opcion: opcion });
    if (!r.error) return { ok: true };
    if (r.error.code === "23505") return { ok: false, motivo: "ya_voto" };
    return { ok: false, motivo: "error", detalle: r.error.message };
  }

  // cb(votos, conectado)
  function escuchar(cb) {
    var ultimo = "";
    async function tick() {
      try {
        var v = await listar();
        var s = JSON.stringify(v);
        if (s !== ultimo) { ultimo = s; cb(v, true); }
        else cb(null, true);
      } catch (e) { cb(null, false); }
    }
    tick();
    setInterval(tick, demo ? 1000 : 3000);
    if (demo) {
      window.addEventListener("storage", function (e) { if (e.key === KEY) tick(); });
    } else {
      sb.channel("sjrs_votos_live")
        .on("postgres_changes", { event: "*", schema: "public", table: "sjrs_votos" }, tick)
        .subscribe();
    }
  }

  function reiniciarDemo() { try { localStorage.removeItem(KEY); } catch (e) {} }

  window.Votos = { demo: demo, listar: listar, votar: votar, escuchar: escuchar, reiniciarDemo: reiniciarDemo };
})();
