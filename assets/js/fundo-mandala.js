/* Fundo dos blocos claros: o padrão da mandala (ladrilhamento hiperbólico {4,5}), bem grande e sutil
   No lugar das linhas verticais da grade. Traço fino em preto bem apagado, vermelho só nos eixos e em alguns nós.
   É desenhado em vetor (fica nítido com o zoom), uma vez por tamanho de tela, num canvas fixo atrás de tudo:
   os blocos pretos, a hero e o bloco da mandala grande têm fundo próprio e cobrem o padrão. */
(function () {
  var cv = document.getElementById("fundoMandala"); if (!cv) return;
  var P = 4, Q = 5, TAU = Math.PI * 2;
  function n2(a) { return a[0] * a[0] + a[1] * a[1]; }
  function geodesica(a, b) {
    var cr = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(cr) < 1e-9) return { reta: true, d: n2(a) > n2(b) ? a : b };
    var p = n2(a) > 1e-12 ? a : b, q = p === a ? b : a, pi = [p[0] / n2(p), p[1] / n2(p)];
    var ax = p[0], ay = p[1], bx = q[0], by = q[1], cx = pi[0], cy = pi[1];
    var d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    var ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    var uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return { reta: false, c: [ux, uy], r: Math.sqrt((p[0] - ux) * (p[0] - ux) + (p[1] - uy) * (p[1] - uy)) };
  }
  function refletir(z, g) {
    if (g.reta) { var d = g.d, l = Math.sqrt(n2(d)), ux = d[0] / l, uy = d[1] / l, k = z[0] * ux + z[1] * uy; return [2 * k * ux - z[0], 2 * k * uy - z[1]]; }
    var vx = z[0] - g.c[0], vy = z[1] - g.c[1], m = vx * vx + vy * vy, f = g.r * g.r / m; return [g.c[0] + vx * f, g.c[1] + vy * f];
  }
  function chave(z) { return Math.round(z[0] * 4000) + "," + Math.round(z[1] * 4000); }
  function ladrilhar(minimo, limite) {
    var d = Math.sqrt(Math.cos(Math.PI / P + Math.PI / Q) / Math.cos(Math.PI / P - Math.PI / Q)), v0 = [];
    for (var i = 0; i < P; i++) { var a = i / P * TAU - Math.PI / 2; v0.push([Math.cos(a) * d, Math.sin(a) * d]); }
    var fila = [{ v: v0, c: [0, 0], nivel: 0 }], vistos = {}, polis = [], arestas = {};
    vistos[chave([0, 0])] = 1;
    while (fila.length && polis.length < limite) {
      var pl = fila.shift(); polis.push(pl);
      for (var e = 0; e < P; e++) {
        var a1 = pl.v[e], b1 = pl.v[(e + 1) % P], ka = chave(a1), kb = chave(b1), ke = ka < kb ? ka + "|" + kb : kb + "|" + ka;
        if (!arestas[ke]) arestas[ke] = { a: a1, b: b1 };
        var g = geodesica(a1, b1), nc = refletir(pl.c, g), k = chave(nc);
        if (vistos[k]) continue;
        var nv = pl.v.map(function (z) { return refletir(z, g); }), tam = 0;
        for (var j = 0; j < P; j++) tam = Math.max(tam, Math.sqrt(n2([nv[j][0] - nv[(j + 2) % P][0], nv[j][1] - nv[(j + 2) % P][1]])));
        if (tam < minimo) continue;
        vistos[k] = 1; fila.push({ v: nv, c: nc, nivel: pl.nivel + 1 });
      }
    }
    return { polis: polis, arestas: Object.keys(arestas).map(function (k) { return arestas[k]; }) };
  }
  function tracar(ctx, a, b, R) {
    var g = geodesica(a, b); ctx.beginPath();
    if (g.reta) { ctx.moveTo(a[0] * R, a[1] * R); ctx.lineTo(b[0] * R, b[1] * R); }
    else {
      var t1 = Math.atan2(a[1] - g.c[1], a[0] - g.c[0]), t2 = Math.atan2(b[1] - g.c[1], b[0] - g.c[0]), dd = t2 - t1;
      while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
      ctx.arc(g.c[0] * R, g.c[1] * R, g.r * R, t1, t1 + dd, dd < 0);
    }
    ctx.stroke();
  }
  var tiling = null;
  function desenhar() {
    var dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    if (!tiling) tiling = ladrilhar(.05, 900); // só o miolo: com o zoom, a borda nem aparece
    var ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    // centro fora da tela e raio enorme: aparecem só alguns arcos, sem cara de mandala
    var R = Math.max(w, h) * 2.3; ctx.translate(w * .78, h * .42); ctx.rotate(.18); ctx.lineCap = "round";
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(13,13,13,.075)";
    tiling.arestas.forEach(function (ar) { tracar(ctx, ar.a, ar.b, R); });
    ctx.strokeStyle = "rgba(13,13,13,.04)"; ctx.setLineDash([2, 7]);
    tiling.polis.forEach(function (pl) { if (pl.nivel > 0 && pl.nivel < 4) for (var i = 0; i < P; i++) tracar(ctx, pl.c, pl.v[i], R); });
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(226,25,11,.16)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke();
    tiling.polis.forEach(function (pl, i) {
      if (pl.nivel === 0) return;
      var x = pl.c[0] * R, y = pl.c[1] * R, eixo = Math.abs(pl.c[0]) < .004 || Math.abs(pl.c[1]) < .004;
      ctx.fillStyle = eixo ? "rgba(226,25,11,.35)" : "rgba(13,13,13,.12)";
      ctx.beginPath(); ctx.arc(x, y, eixo ? 3 : 2, 0, TAU); ctx.fill();
    });
    ctx.beginPath(); ctx.arc(0, 0, R * .225, 0, TAU); ctx.strokeStyle = "rgba(226,25,11,.12)"; ctx.stroke();
  }
  var t; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(desenhar, 200); });
  desenhar();
})();
