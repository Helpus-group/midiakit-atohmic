/* Flow Field
   Uso (dentro de uma seção com position relative): <div data-cx="flow-field"></div>
   Milhares de partículas correndo por um campo de ruído vivo, deixando rastro fino; o cursor cria um redemoinho.
   Opções: data-particulas (2500), data-cores ("#a8b4ff,#ffffff,#8b5cf6"; "site" = tokens), data-velocidade (1),
           data-rastro (0.92: 0–0.99), data-escala (0.0022: zoom do ruído), data-raio (160: redemoinho do mouse). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ruído de valor 3D simples (x, y, tempo)
  function h3(x, y, z) { var s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  function ruido(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    function L(a, b, t) { return a + (b - a) * t; }
    return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
             L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
  }
  function preparar(el) {
    var area = el.parentElement; if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-flow-field"); el.setAttribute("aria-hidden", "true");
    var o = el.dataset, n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var N = n("particulas", 2500), VEL = n("velocidade", 1), RAS = Math.min(.99, n("rastro", .92)), ESC = n("escala", .0022), R = n("raio", 160);
    var cores = o.cores === "site" ? ["var(--acento)", "var(--texto)", "var(--texto-suave)"] : (o.cores || "#a8b4ff,#ffffff,#8b5cf6").split(",").map(function (s) { return s.trim(); });
    var tela = document.createElement("canvas"), ctx = tela.getContext("2d"); el.appendChild(tela);
    var w = 0, h = 0, ps = [], mouse = null, fundo = "#05050f", visivel = false, rodando = false, z = 0, coresRes = [];
    function resolver() {
      var cs = getComputedStyle(el); fundo = o.fundo || cs.getPropertyValue("--fundo").trim() || fundo;
      coresRes = cores.map(function (c) { var m = /^var\((--[\w-]+)\)$/.exec(c); return m ? cs.getPropertyValue(m[1]).trim() : c; });
    }
    function medir() { w = tela.width = el.clientWidth; h = tela.height = el.clientHeight; ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h);
      ps = []; for (var i = 0; i < N; i++) ps.push({ x: Math.random() * w, y: Math.random() * h, c: i % coresRes.length, v: .6 + Math.random() * .8 }); }
    function quadro() {
      z += .003 * VEL;
      ctx.globalAlpha = 1 - RAS; ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = .55; ctx.lineWidth = 1;
      for (var k = 0; k < coresRes.length; k++) {
        ctx.strokeStyle = coresRes[k]; ctx.beginPath();
        for (var i = k; i < ps.length; i += coresRes.length) {
          var p = ps[i], a = ruido(p.x * ESC, p.y * ESC, z) * 12.566;
          var vx = Math.cos(a) * p.v * VEL * 1.4, vy = Math.sin(a) * p.v * VEL * 1.4;
          if (mouse) { var dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy); if (d < R) { var f = (1 - d / R) * 3.2; vx += -dy / (d + 1) * f; vy += dx / (d + 1) * f; } }
          ctx.moveTo(p.x, p.y); p.x += vx; p.y += vy; ctx.lineTo(p.x, p.y);
          if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { p.x = Math.random() * w; p.y = Math.random() * h; }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function laco() { if (!visivel || document.hidden) { rodando = false; return; } quadro(); requestAnimationFrame(laco); }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; requestAnimationFrame(laco); } }
    area.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    area.addEventListener("pointerleave", function () { mouse = null; });
    resolver(); medir();
    if (poucoMovimento) { for (var i = 0; i < 60; i++) quadro(); }
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(function () { resolver(); medir(); }, 150); }).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }
  function iniciar() { document.querySelectorAll('[data-cx="flow-field"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
