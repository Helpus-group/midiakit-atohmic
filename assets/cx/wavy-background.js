/* Wavy Background
   Ondas largas e desfocadas que se mexem devagar atrás do conteúdo.
   Uso (dentro de uma seção com position relative; conteúdo depois com z-index 1):
   <div data-cx="wavy-background"></div>
   Opções: data-cores ("#hex,#hex,..."; padrão = 5 tons a partir do --acento),
           data-largura-onda (50), data-desfoque (10), data-velocidade (lenta|rapida, padrão rapida),
           data-opacidade (0.5), data-altura (100: amplitude em px). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ruído simplex 3D compacto (domínio público, baseado em Stefan Gustavson)
  var ruido3 = (function () {
    var g = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
    var p = [], perm = new Array(512);
    for (var i = 0; i < 256; i++) p[i] = Math.floor(Math.random() * 256);
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
    var F3 = 1 / 3, G3 = 1 / 6;
    function dot(g, x, y, z) { return g[0] * x + g[1] * y + g[2] * z; }
    return function (xin, yin, zin) {
      var n0, n1, n2, n3, s = (xin + yin + zin) * F3;
      var i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
      var t = (i + j + k) * G3, x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
      var i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) { if (y0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=1;k2=0; } else if (x0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=0;k2=1; } else { i1=0;j1=0;k1=1;i2=1;j2=0;k2=1; } }
      else { if (y0 < z0) { i1=0;j1=0;k1=1;i2=0;j2=1;k2=1; } else if (x0 < z0) { i1=0;j1=1;k1=0;i2=0;j2=1;k2=1; } else { i1=0;j1=1;k1=0;i2=1;j2=1;k2=0; } }
      var x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
      var x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
      var x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
      var ii = i & 255, jj = j & 255, kk = k & 255;
      var t0 = .6 - x0*x0 - y0*y0 - z0*z0; n0 = t0 < 0 ? 0 : (t0 *= t0, t0 * t0 * dot(g[perm[ii+perm[jj+perm[kk]]] % 12], x0, y0, z0));
      var t1 = .6 - x1*x1 - y1*y1 - z1*z1; n1 = t1 < 0 ? 0 : (t1 *= t1, t1 * t1 * dot(g[perm[ii+i1+perm[jj+j1+perm[kk+k1]]] % 12], x1, y1, z1));
      var t2 = .6 - x2*x2 - y2*y2 - z2*z2; n2 = t2 < 0 ? 0 : (t2 *= t2, t2 * t2 * dot(g[perm[ii+i2+perm[jj+j2+perm[kk+k2]]] % 12], x2, y2, z2));
      var t3 = .6 - x3*x3 - y3*y3 - z3*z3; n3 = t3 < 0 ? 0 : (t3 *= t3, t3 * t3 * dot(g[perm[ii+1+perm[jj+1+perm[kk+1]]] % 12], x3, y3, z3));
      return 32 * (n0 + n1 + n2 + n3);
    };
  })();

  // matiz (graus) da cor de acento do site
  function matizDoAcento(el) {
    var ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = getComputedStyle(el).getPropertyValue("--acento").trim() || "#3d6bff";
    var m = ctx.fillStyle.match(/[\da-f]{2}/gi);
    if (!m || ctx.fillStyle[0] !== "#") return 220;
    var r = parseInt(m[0], 16) / 255, g = parseInt(m[1], 16) / 255, b = parseInt(m[2], 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 220;
    var h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return h * 60;
  }

  function preparar(el) {
    var area = el.parentElement;
    if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-wavy-background");
    el.setAttribute("aria-hidden", "true");
    var n = function (k, p) { var v = parseFloat(el.dataset[k]); return isNaN(v) ? p : v; };
    var larg = n("larguraOnda", 50), desf = n("desfoque", 10), opac = n("opacidade", .5), amp = n("altura", 100);
    var passo = el.dataset.velocidade === "lenta" ? .001 : .002;
    var coresFixas = el.dataset.cores ? el.dataset.cores.split(",").map(function (s) { return s.trim(); }) : null;

    var tela = document.createElement("canvas"), ctx = tela.getContext("2d");
    el.appendChild(tela);
    var w = 0, h = 0, nt = 0, tick = 0, cores = [], fundo = "#000", visivel = false, rodando = false;

    function lerCores() {
      fundo = getComputedStyle(el).getPropertyValue("--fundo").trim() || "#000";
      if (coresFixas) { cores = coresFixas; return; }
      var m = matizDoAcento(el);
      cores = [0, 35, -35, 70, -70].map(function (d) { return "hsl(" + (m + d) + ",90%,62%)"; });
    }
    function medir() { w = tela.width = el.clientWidth; h = tela.height = el.clientHeight; }
    function quadro() {
      if (tick++ % 60 === 0) lerCores();
      ctx.filter = "none";
      ctx.globalAlpha = 1;
      ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h);
      ctx.filter = "blur(" + desf + "px)";
      ctx.globalAlpha = opac;
      nt += passo;
      for (var i = 0; i < cores.length; i++) {
        ctx.beginPath();
        ctx.lineWidth = larg;
        ctx.strokeStyle = cores[i];
        for (var x = -10; x < w + 10; x += 5) {
          var y = ruido3(x / 800, .3 * i, nt) * amp;
          if (x === -10) ctx.moveTo(x, y + h * .5); else ctx.lineTo(x, y + h * .5);
        }
        ctx.stroke();
      }
    }
    function laco() { if (!visivel || document.hidden) { rodando = false; return; } quadro(); requestAnimationFrame(laco); }
    function ligar() { if (!rodando && visivel) { rodando = true; requestAnimationFrame(laco); } }

    lerCores(); medir();
    if (poucoMovimento) { quadro(); return; }
    var t; new ResizeObserver(function () { clearTimeout(t); t = setTimeout(medir, 150); }).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="wavy-background"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
