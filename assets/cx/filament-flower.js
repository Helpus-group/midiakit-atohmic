/* Filament Flower
   Uso (dentro de uma seção com position relative): <div data-cx="filament-flower"></div>
   Flor de filamentos: centenas de curvas luminosas do centro até um anel, formando pétalas que giram devagar,
   com ondas de luz correndo por elas; o mouse "dobra" as curvas próximas e etiquetas técnicas piscam em volta.
   Opções: data-fundo (#1A46C4; "site" = --fundo), data-cor (#fff), data-cor-rotulo (#DBE7FF), data-nos (130), data-petalas (5),
           data-curva (0.9), data-deriva (0.4), data-giro (0.014), data-opacidade (0.16), data-empurrar (90), data-raio-mouse (280),
           data-rotulos ("ATTENTION,ENCODING,…"; "nao" esconde). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function preparar(el) {
    var area = el.parentElement; if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-filament-flower"); el.setAttribute("aria-hidden", "true");
    var o = el.dataset, n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var N = n("nos", 130), PET = n("petalas", 5), CUR = n("curva", .9), DER = n("deriva", .4), GIRO = n("giro", .014), OP = n("opacidade", .16);
    var PUSH = n("empurrar", 90), HR = n("raioMouse", 280), WS = n("velocidadeOnda", 2.2), WD = n("densidadeOnda", 3);
    var rotulos = o.rotulos === "nao" ? [] : (o.rotulos || "ATTENTION,ENCODING,EMBEDDING,SYNTHESIS,INFERENCE,SIGNAL MAP,SAMPLING,ROUTING").split(",");
    var tela = document.createElement("canvas"), ctx = tela.getContext("2d"); el.appendChild(tela);
    var dpr = Math.min(2, devicePixelRatio || 1), w = 0, h = 0, R = 0, nos = [], rot = 0, curT = 0, energia = 0, mouse = null, vivos = [], ultimoRotulo = 0, ultimo = 0, visivel = false, rodando = false;
    var fundo, cor, corR;
    function lerCores() { var cs = getComputedStyle(el); fundo = o.fundo === "site" ? cs.getPropertyValue("--fundo").trim() : (o.fundo || "#1A46C4"); cor = o.cor || "#ffffff"; corR = o.corRotulo || "#DBE7FF"; }
    for (var i = 0; i < N; i++) nos.push({ a0: i / N * 6.2832, j: (Math.random() - .5) * .18, b: .6 + .4 * Math.random() });
    function medir() { w = el.clientWidth; h = el.clientHeight; tela.width = w * dpr; tela.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = Math.min(w, h) * .44; quadro(performance.now()); }
    function quadro(agora) {
      var dt = ultimo ? Math.min(50, agora - ultimo) : 16; ultimo = agora;
      if (!poucoMovimento) { rot += GIRO * .016 * dt / 16; curT += dt / 1000 * DER; }
      energia += mouse ? (1 - energia) * Math.min(1, dt / 1800) : -energia * Math.min(1, dt / 900);
      var cx = w / 2, cy = h / 2, t = agora / 1000;
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = cor; ctx.lineWidth = 1.1; ctx.lineCap = "round";
      var S = 24, pts = new Array(S + 1);
      for (var k = 0; k < nos.length; k++) {
        var nd = nos[k], a = nd.a0 + rot, tang = CUR * Math.sin(PET * nd.a0 + curT) + nd.j, ca = a + tang;
        var ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R, qx = cx + Math.cos(ca) * R * .5, qy = cy + Math.sin(ca) * R * .5;
        for (var s = 0; s <= S; s++) { var u = s / S, iu = 1 - u; pts[s] = [iu * iu * cx + 2 * iu * u * qx + u * u * ex, iu * iu * cy + 2 * iu * u * qy + u * u * ey]; }
        // dobra perto do mouse (pontas presas)
        if (mouse && energia > .01) {
          var md = 1e9; for (var s2 = 0; s2 <= S; s2 += 3) { var dd = Math.hypot(pts[s2][0] - mouse.x, pts[s2][1] - mouse.y); if (dd < md) md = dd; }
          if (md < HR) {
            var amp = .5 * (1 + Math.cos(Math.PI * md / HR)) * PUSH * energia, mid = pts[S >> 1];
            var nx = -(ey - cy), ny = ex - cx, nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
            var lado = ((mid[0] - mouse.x) * nx + (mid[1] - mouse.y) * ny) >= 0 ? 1 : -1;
            for (var s3 = 0; s3 <= S; s3++) { var f = amp * Math.sin(Math.PI * s3 / S) * lado; pts[s3][0] += nx * f; pts[s3][1] += ny * f; }
          }
        }
        for (var s4 = 0; s4 < S; s4++) {
          var uu = s4 / S, onda = Math.max(0, .45 + .55 * Math.sin(uu * WD * Math.PI - t * WS + nd.j * 30));
          ctx.globalAlpha = OP * nd.b * (1 - .62 * uu) * onda;
          ctx.beginPath(); ctx.moveTo(pts[s4][0], pts[s4][1]); ctx.lineTo(pts[s4 + 1][0], pts[s4 + 1][1]); ctx.stroke();
        }
        ctx.globalAlpha = .55 + .45 * nd.b; ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.2, R * .006), 0, 6.2832); ctx.fill();
      }
      // etiquetas
      ctx.globalCompositeOperation = "source-over";
      if (rotulos.length) {
        if (!poucoMovimento && vivos.length < 4 && agora - ultimoRotulo > 700) {
          for (var tent = 0; tent < 14; tent++) { var ang = Math.random() * 6.2832; if (vivos.every(function (v) { return Math.abs(Math.atan2(Math.sin(v.ang - ang), Math.cos(v.ang - ang))) > .62; })) { vivos.push({ ang: ang, txt: rotulos[Math.random() * rotulos.length | 0], ini: agora, vida: 1900 + Math.random() * 1500 }); ultimoRotulo = agora; break; } }
        }
        if (poucoMovimento && !vivos.length) for (var q = 0; q < 3; q++) vivos.push({ ang: q * 2.1, txt: rotulos[q % rotulos.length], ini: 0, vida: 1e12 });
        ctx.font = Math.max(8, Math.min(11, R * .045)) + "px ui-monospace, Menlo, monospace"; ctx.fillStyle = corR; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        vivos = vivos.filter(function (v) { var p = (agora - v.ini) / v.vida; if (p >= 1) return false; ctx.globalAlpha = poucoMovimento ? .6 : .7 * Math.sin(p * Math.PI); ctx.fillText(v.txt, cx + Math.cos(v.ang + rot) * R * 1.07, cy + Math.sin(v.ang + rot) * R * 1.07); return true; });
      }
      ctx.globalAlpha = 1;
    }
    function laco(t) { if (!visivel || document.hidden) { rodando = false; ultimo = 0; return; } quadro(t); requestAnimationFrame(laco); }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; requestAnimationFrame(laco); } }
    if (!poucoMovimento) {
      area.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
      area.addEventListener("pointerleave", function () { mouse = null; });
    }
    lerCores(); medir(); new ResizeObserver(medir).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }
  function iniciar() { document.querySelectorAll('[data-cx="filament-flower"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
