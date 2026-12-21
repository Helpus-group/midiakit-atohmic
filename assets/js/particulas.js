/* Atohmic · partículas que acompanham a navegação
   28 mil pontos finos (14 mil no celular) num canvas WebGL fixo. Cada bloco tem um "alvo" e os pontos se juntam nele:
     hero ........ a sublogo (átomo) pequena ao lado do logo → cresce no centro da hero, em 3D, girando
     release ..... retrato do Atohmic em meio-tom (as cores vêm da própria foto)
     sonoridade .. o átomo 3D de novo, ao lado do manifesto
     marcos ...... poeira descendo a página como um fluxo
     conceito .... o núcleo da mandala
     sets ........ o título "Ao vivo"
     galeria ..... poeira
     redes ....... retrato em meio-tom
     footer ...... a marca ATOHMIC; os pontos fogem do mouse
   Entre um alvo e outro os pontos explodem num redemoinho e escorrem até o próximo.
   Sem WebGL ou com "reduzir movimento": html.sem-particulas e as imagens originais aparecem. */
(function () {
  "use strict";
  var html = document.documentElement, cv = document.getElementById("particulas");
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gl = null;
  try { gl = cv && !reduz && cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) {}
  if (!gl) { html.classList.add("sem-particulas"); if (cv) cv.remove(); return; }
  html.classList.add("com-particulas");

  var cel = innerWidth < 760, N = cel ? 20000 : 56000, TAU = Math.PI * 2;
  var $ = function (s) { return document.querySelector(s); };
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function suave(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

  /* ---------- sorteios fixos de cada ponto ---------- */
  var R1 = new Float32Array(N), R2 = new Float32Array(N), R3 = new Float32Array(N), R4 = new Float32Array(N);
  var G1 = new Float32Array(N), G2 = new Float32Array(N), G3 = new Float32Array(N);
  var ORB = new Uint8Array(N), TH = new Float32Array(N), TV = new Float32Array(N);
  for (var i = 0; i < N; i++) {
    R1[i] = Math.random(); R2[i] = Math.random(); R3[i] = Math.random(); R4[i] = Math.random();
    G1[i] = gauss(); G2[i] = gauss(); G3[i] = gauss();
    var q = Math.random(); ORB[i] = q < .8 ? (i % 3) : q < .9 ? 3 : 4; // 0-2 órbitas, 3 círculo do núcleo, 4 hexágono
    TH[i] = Math.random() * TAU;
    var q2 = Math.random(); TV[i] = q2 < .62 ? .45 + Math.random() * .45 : q2 < .92 ? .9 + Math.random() * .7 : 1.7 + Math.random() * 1.9; // fino · médio · grão
  }

  var OP = new Float32Array(N);
  for (var io = 0; io < N; io++) { var qo = Math.random(); OP[io] = qo < .45 ? 1 : qo < .75 ? .5 : .16; }
  /* ---------- cores ---------- */
  function paleta(base, acento, pAcento, alfa, varia) {
    var c = new Float32Array(N * 4);
    for (var i = 0; i < N; i++) {
      var k = R2[i] < pAcento ? acento : base, v = 1 - (varia || 0) * R3[i];
      c[i * 4] = k[0] * v; c[i * 4 + 1] = k[1] * v; c[i * 4 + 2] = k[2] * v; c[i * 4 + 3] = alfa >= .9 ? OP[i] : Math.min(1, OP[i] * alfa * 2.2);
    }
    return c;
  }
  var CREME = [.97, .95, .92], TINTA = [.05, .05, .05], VERM = [.89, .1, .04], LAR = [1, .45, .1];
  var COR_CLARO = paleta(CREME, LAR, .14, .95), COR_TINTA = paleta(TINTA, VERM, .2, .9, .3);
  var COR_NUC = paleta(VERM, LAR, .45, .75), COR_POEIRA = paleta(TINTA, VERM, .3, .2, .4), COR_MARCA = paleta(CREME, VERM, .09, .95);

  /* ---------- amostras de imagem / texto (u,v em 0..1 + cor) ---------- */
  function amostraUniforme(cor) { var p = new Float32Array(N * 2); for (var i = 0; i < N; i++) { p[i * 2] = R1[i]; p[i * 2 + 1] = R3[i]; } return { uv: p, cor: cor || COR_TINTA }; }
  // pega N pontos de um canvas: peso(r,g,b,a) 0..1; corDaFoto = usa a cor do pixel
  function amostrar(ctx, w, h, peso, corDaFoto, corFixa) {
    var d = ctx.getImageData(0, 0, w, h).data, uv = new Float32Array(N * 2), cor = corDaFoto ? new Float32Array(N * 4) : corFixa;
    var tent = 0, n = 0, max = N * 400;
    while (n < N && tent++ < max) {
      var x = Math.random() * w, y = Math.random() * h, k = ((y | 0) * w + (x | 0)) * 4;
      var pw = peso(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, d[k + 3] / 255);
      if (Math.random() > pw) continue;
      uv[n * 2] = x / w; uv[n * 2 + 1] = y / h;
      if (corDaFoto) { var esc = .9; cor[n * 4] = d[k] / 255 * esc; cor[n * 4 + 1] = d[k + 1] / 255 * esc; cor[n * 4 + 2] = d[k + 2] / 255 * esc; cor[n * 4 + 3] = OP[n]; }
      n++;
    }
    for (; n < N; n++) { uv[n * 2] = Math.random(); uv[n * 2 + 1] = Math.random(); if (corDaFoto) { cor[n * 4 + 3] = 0; } }
    return { uv: uv, cor: cor };
  }
  function carregar(src) { return new Promise(function (ok, erro) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = erro; im.src = src; }); }
  // foto em meio-tom, respeitando o object-fit: cover do <img> na tela
  function amostraFoto(img) {
    var r = img.getBoundingClientRect(); if (!r.width) return Promise.resolve(null);
    return carregar(img.currentSrc || img.src).then(function (im) {
      var w = 150, h = Math.max(20, Math.round(w * r.height / r.width)), c = document.createElement("canvas"); c.width = w; c.height = h;
      var ctx = c.getContext("2d", { willReadFrequently: true }), s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s;
      var pos = (getComputedStyle(img).objectPosition || "50% 50%").split(" "), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      ctx.drawImage(im, (w - dw) * (isNaN(px) ? .5 : px), (h - dh) * (isNaN(py) ? .5 : py), dw, dh);
      var dd = ctx.getImageData(0, 0, w, h).data, hist = new Float32Array(256), tot = w * h;
      for (var k = 0; k < dd.length; k += 4) hist[Math.round((.3 * dd[k] + .59 * dd[k + 1] + .11 * dd[k + 2]))]++;
      for (var b2 = 1; b2 < 256; b2++) hist[b2] += hist[b2 - 1];
      return amostrar(ctx, w, h, function (r, g, b) {
        var eq = hist[Math.round((.3 * r + .59 * g + .11 * b) * 255)] / tot; // 0 = mais escuro da foto, 1 = mais claro
        return .02 + Math.pow(1 - eq, 2.4);
      }, true);
    });
  }
  // texto de um elemento, desenhado com a mesma fonte e posição de cada pedaço
  function amostraTexto(el, corTxt) {
    var r = el.getBoundingClientRect(); if (!r.width) return null;
    var s = Math.min(1, 520 / r.width), w = Math.max(10, Math.round(r.width * s)), h = Math.max(10, Math.round(r.height * s));
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true }); ctx.fillStyle = "#000"; ctx.textBaseline = "middle";
    var it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), no;
    while ((no = it.nextNode())) {
      if (!no.textContent.trim()) continue;
      var cs = getComputedStyle(no.parentElement), rg = document.createRange(); rg.selectNodeContents(no);
      var rr = rg.getClientRects(); if (!rr.length) continue;
      ctx.font = cs.fontStyle + " " + cs.fontWeight + " " + (parseFloat(cs.fontSize) * s) + "px " + cs.fontFamily;
      try { ctx.letterSpacing = (parseFloat(cs.letterSpacing) || 0) * s + "px"; } catch (e) {}
      ctx.fillText(no.textContent.trim(), (rr[0].left - r.left) * s, (rr[0].top + rr[0].height / 2 - r.top) * s);
    }
    return amostrar(ctx, w, h, function (r, g, b, a) { return a > .5 ? 1 : 0; }, false, corTxt || COR_TINTA);
  }
  function amostraLogo(src) {
    return carregar(src).then(function (im) {
      var w = 900, h = Math.round(w * im.height / im.width), c = document.createElement("canvas"); c.width = w; c.height = h;
      var ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(im, 0, 0, w, h);
      return amostrar(ctx, w, h, function (r, g, b, a) { return a > .5 ? 1 : 0; }, false, COR_MARCA);
    });
  }

  /* ---------- átomo: pontos sobre o MESMO modelo do atomo3d.js (nucleo-ventures-atomo da biblioteca) ---------- */
  // cada ponto guarda a peça (0-2 órbita, 3-5 gota, 6 núcleo) e coordenadas locais; a animação segue o modelo
  var PECA = new Uint8Array(N), LA = new Float32Array(N), LB = new Float32Array(N), LC = new Float32Array(N), HALO = new Uint8Array(N);
  (function () {
    for (var i = 0; i < N; i++) {
      var q = Math.random();
      HALO[i] = Math.random() < .1 ? 1 : 0;
      if (q < .58) { PECA[i] = i % 3; LA[i] = Math.random() * TAU; LB[i] = Math.random() * TAU; }
      else if (q < .9) { PECA[i] = 3 + i % 3; LA[i] = Math.random(); LB[i] = Math.random() * TAU; LC[i] = Math.sqrt(Math.random()); }
      else { PECA[i] = 6; }
    }
  })();
  var TILT = Math.acos(.27), CT = Math.cos(TILT), ST = Math.sin(TILT), DIAM = 2.05;
  // giro do átomo (o atomo3d.js usa o mesmo, para a troca partícula → 3D não pular)
  function giroAtomo() { var y = scrollY; return { rx: Math.sin(y / 520) * .38 + .18, ry: y * .0016 + Math.sin(tempo * .3) * .25, rz: y * .0004 }; }

  /* ---------- formas: cada uma escreve x, y (tela, px) e tamanho em P (N*3) ---------- */
  var tempo = 0;
  function formaAtomo(P, ret, tamBase, halo) {
    var cx = ret.x + ret.w / 2, cy = ret.y + ret.h / 2, S = Math.min(ret.w, ret.h) / DIAM, g = giroAtomo(); var kp = S * .5359 / innerHeight; // mesma perspectiva da câmera do atomo3d (FOV 30, distância 10)
    var a = Math.cos(g.rx), b = Math.sin(g.rx), c = Math.cos(g.ry), d = Math.sin(g.ry), e = Math.cos(g.rz), f = Math.sin(g.rz);
    var pz = [], liq = -tempo * .22;
    for (var k = 0; k < 3; k++) pz.push({ piv: k * Math.PI / 3 + tempo * .05, spin: tempo * (.35 + k * .12) });
    for (var i = 0; i < N; i++) {
      var pc = PECA[i], X, Y, Z;
      if (HALO[i] && halo > 0) { // depois de formado, alguns pontos ficam orbitando o átomo
        var o = i % 3, an = TH[i] + tempo * (.35 + .5 * R1[i]), rr = 1.2 + .55 * R3[i];
        var hx = Math.cos(an) * rr, hy = Math.sin(an) * rr * .32, pv = o * Math.PI / 3 + .4;
        var mx2 = hx * Math.cos(pv) - hy * Math.sin(pv), my2 = hx * Math.sin(pv) + hy * Math.cos(pv);
        // posição no modelo (para misturar)
      }
      if (pc < 3) { // toro R=1, r=.03 · giro próprio (z) → inclinação (y) → pivô (z)
        var u = LA[i] + pz[pc].spin, v = LB[i], rr2 = 1 + .03 * Math.cos(v);
        var x0 = Math.cos(u) * rr2, y0 = Math.sin(u) * rr2, z0 = .03 * Math.sin(v);
        var x1 = x0 * CT + z0 * ST, z1 = -x0 * ST + z0 * CT, cp = Math.cos(pz[pc].piv), sp = Math.sin(pz[pc].piv);
        X = x1 * cp - y0 * sp; Y = x1 * sp + y0 * cp; Z = z1;
      } else if (pc < 6) { // gota: tubo em espiral (mesma curva do geometriaGota)
        var t = LA[i], ang = (100 + t * 130) * Math.PI / 180, r = (.64 + (.44 - .64) * t) - .16 * Math.pow(Math.max(0, (t - .72) / .28), 2);
        var w = (.175 + (.1 - .175) * Math.pow(t, 1.2)) + .04 * Math.sin(t * Math.PI), cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 10)));
        var px = Math.cos(ang) * r, py = Math.sin(ang) * r, pzz = Math.sin(t * Math.PI * 1.4) * .07, rad = w * cap * LC[i];
        // seção: normal (para fora no plano) e z
        var nx = Math.cos(ang), ny = Math.sin(ang), cs = Math.cos(LB[i]), sn = Math.sin(LB[i]);
        var gx = px + nx * cs * rad, gy = py + ny * cs * rad, gz = pzz + sn * rad * .78, rot = (pc - 3) * TAU / 3 + liq;
        X = gx * Math.cos(rot) - gy * Math.sin(rot); Y = gx * Math.sin(rot) + gy * Math.cos(rot); Z = gz;
      } else { var l = Math.sqrt(G1[i] * G1[i] + G2[i] * G2[i] + G3[i] * G3[i]) || 1; X = G1[i] / l * .155; Y = G2[i] / l * .155; Z = G3[i] / l * .155; }
      if (HALO[i] && halo > 0) { X += (mx2 - X) * halo; Y += (my2 - Y) * halo; Z += (G3[i] * .1 - Z) * halo; }
      // Euler XYZ do three.js: v' = Rx · Ry · Rz · v
      var x2 = X * e - Y * f, y2 = X * f + Y * e, z2 = Z;
      var x3 = x2 * c + z2 * d, z3 = -x2 * d + z2 * c, y3 = y2;
      var y4 = y3 * a - z3 * b, z4 = y3 * b + z3 * a, pf = 1 / (1 - z4 * kp);
      P[i * 3] = cx + x3 * S * pf; P[i * 3 + 1] = cy - y4 * S * pf; P[i * 3 + 2] = tamBase * pf * TV[i];
    }
  }
  function formaNucleo(P, ret, tamBase) {
    var cx = ret.x + ret.w / 2, cy = ret.y + ret.h / 2, S = ret.w / 2, a = tempo * .5, ca = Math.cos(a), sa = Math.sin(a);
    for (var i = 0; i < N; i++) {
      var l = Math.sqrt(G1[i] * G1[i] + G2[i] * G2[i] + G3[i] * G3[i]) || 1, rr = R1[i] < .82 ? (.75 + .25 * Math.cbrt(R3[i])) : 1.1 + R3[i] * 1.6;
      var X = G1[i] / l * rr, Y = G2[i] / l * rr, Z = G3[i] / l * rr, x1 = X * ca + Z * sa, z1 = -X * sa + Z * ca, pf = 1 / (1 + z1 * .25);
      P[i * 3] = cx + x1 * S * pf; P[i * 3 + 1] = cy - Y * S * pf; P[i * 3 + 2] = tamBase * pf * TV[i] * (rr > 1 ? .7 : 1);
    }
  }
  function formaPoeira(P, tamBase) { // fluxo descendo a tela, como poeira
    var vw = innerWidth, vh = innerHeight, sy = scrollY * .0009;
    for (var i = 0; i < N; i++) {
      var u = (R1[i] + tempo * .012 * (.4 + R2[i]) + sy * (.6 + .4 * R3[i])) % 1;
      var xb = .5 + .36 * Math.sin(u * 5.2 + R3[i] * .9 + tempo * .05) + G1[i] * (.03 + .06 * R4[i]);
      P[i * 3] = xb * vw; P[i * 3 + 1] = (u * 1.3 - .15) * vh + G2[i] * 14; P[i * 3 + 2] = tamBase * TV[i];
    }
  }
  function formaNuvem(P, ret, tamBase) { // poeira branca espalhada pelo bloco (manifesto), subindo devagar
    for (var i = 0; i < N; i++) {
      var u = (R3[i] - tempo * .006 * (.3 + R2[i]) + 10) % 1;
      P[i * 3] = ret.x + (R1[i] + .015 * Math.sin(tempo * .4 + R4[i] * 30)) * ret.w; P[i * 3 + 1] = ret.y + u * ret.h;
      P[i * 3 + 2] = tamBase * TV[i] * (.7 + .3 * Math.sin(tempo * 2 + R2[i] * 50));
    }
  }
  function formaPlana(P, ret, am, tamBase) {
    var uv = am.uv;
    for (var i = 0; i < N; i++) {
      P[i * 3] = ret.x + uv[i * 2] * ret.w + Math.sin(tempo * 1.3 + R1[i] * 40) * .35; P[i * 3 + 1] = ret.y + uv[i * 2 + 1] * ret.h + Math.cos(tempo * 1.1 + R3[i] * 40) * .35;
      P[i * 3 + 2] = tamBase * TV[i];
    }
  }

  /* ---------- etapas ---------- */
  function caixa(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  var heroAtomo = $("#heroAtomo"), hero = $(".hero"), palco = $("#heroPalco") || hero, relImg = $("#pRelease img"), somAlvo = $("#pSom"), mandala = $("#mandala"),
      sets = $("#pSets"), essEl = $("#essencia"), redesImg = $("#pRedes img"), marca = $("#pMarca"), rodAtomo = $("#rodapeAtomo"), marcaImg = $("#pMarca img");
  var tam = cel ? 1.3 : 1.45;
  var E = {
    heroIni:  { atomo: 1, tom: 1, frente: 1, cor: COR_TINTA, ret: function () { var r = caixa(heroAtomo); return { x: r.x + r.w / 2 - r.h / 2, y: r.y, w: r.h, h: r.h }; }, tamP: .75 },
    heroMeio: { atomo: 1, tom: 1, frente: 1, cor: COR_TINTA, ret: function () { var pr = palco.getBoundingClientRect(), m = Math.min(innerWidth * (cel ? .78 : .44), innerHeight * .7); return { x: innerWidth / 2 - m / 2, y: pr.top + pr.height / 2 - m / 2, w: m, h: m }; }, tamP: tam * 1.1 },
    release:  { am: amostraUniforme(), forma: function (P) { formaPlana(P, caixa(relImg), this.am, tam); } },
    som:      { atomo: 1, tom: 1, cor: COR_TINTA, ret: function () { return caixa(somAlvo); }, tamP: tam * .9 },
    poeira:   { fundo: 1, cor: COR_POEIRA, forma: function (P) { formaPoeira(P, tam * .9); } },
    nucleo:   { atomo: 1, tom: 1, brilho: 1, cor: COR_NUC, ret: function () {
      var r = mandala.getBoundingClientRect(), R = mandala.mandala ? mandala.mandala.raio() : Math.min(r.width * .42, r.height * .33), d = R * .62;
      return { x: r.left + r.width / 2 - d / 2, y: r.top + r.height * .44 - d / 2, w: d, h: d }; }, tamP: tam * .8 },
    essencia: { frente: 1, cor: paleta(CREME, VERM, .12, .5, .2), forma: function (P) { var r = caixa(essEl); formaNuvem(P, { x: 0, y: Math.max(r.y, -innerHeight), w: innerWidth, h: Math.min(r.h, innerHeight * 3) }, tam * 1.05); } },
    sets:     { frente: 1, am: amostraUniforme(), forma: function (P) { formaPlana(P, caixa(sets), this.am, tam * .8); } },
    redes:    { am: amostraUniforme(), forma: function (P) { formaPlana(P, caixa(redesImg), this.am, tam); } },
    marca:    { frente: 1, am: amostraUniforme(COR_MARCA), forma: function (P) { formaPlana(P, caixa(marca), this.am, cel ? 1.1 : 1.35); } }
  };
  ["release", "sets", "redes", "marca"].forEach(function (k) { E[k].nome = k; });
  var haloAgora = 0;
  ["heroIni", "heroMeio", "som", "nucleo"].forEach(function (k) { E[k].forma = function (P) { formaAtomo(P, this.ret(), this.tamP, haloAgora); }; });
  E.release.revela = relImg; E.sets.revela = sets; E.redes.revela = redesImg; E.marca.revela = marcaImg;
  var REVELA = [E.release, E.sets, E.redes, E.marca];
  // footer: com o mouse em cima da marca ela volta a ser partículas (e elas fogem); parado, a marca branca volta
  var marcaToque = 0, marcaF = 0;
  function corDe(e) { return e.cor || e.am.cor; }

  function prepararAmostras() {
    if (relImg) amostraFoto(relImg).then(function (a) { if (a) E.release.am = a; });
    if (redesImg) amostraFoto(redesImg).then(function (a) { if (a) E.redes.am = a; });
    if (sets) { var a = amostraTexto(sets, COR_CLARO); if (a) E.sets.am = a; }
    if (marcaImg) amostraLogo(marcaImg.currentSrc || marcaImg.src).then(function (a) { E.marca.am = a; });
  }

  // linha do tempo: cada etapa fica "formada" num trecho da rolagem; entre elas, redemoinho
  var linha = [];
  function topoDoc(el) { return el.getBoundingClientRect().top + scrollY; }
  function medir() {
    var vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh), heroH = hero.offsetHeight;
    function centro(el, folga) { var t = topoDoc(el), h = el.getBoundingClientRect().height, yc = t + h / 2 - vh / 2, f = (folga || .18) * vh; return [Math.max(0, yc - f), Math.min(max, yc + f)]; }
    var conc = mandala.closest("section"), ct = topoDoc(conc), ch = conc.offsetHeight;
    var bruta = [
      { e: E.heroIni, a: 0, b: (heroH - vh) * .08 },
      { e: E.heroMeio, a: (heroH - vh) * .72, b: heroH - vh * .92 },
      { e: E.release, ab: centro(relImg, .14) },
      { e: E.som, ab: centro(somAlvo, .2) },
      { e: E.nucleo, a: ct + vh * .2, b: ct + ch - vh * 1.15 },
      { e: E.sets, ab: centro(sets, .16) },
      { e: E.essencia, a: topoDoc(essEl) - vh * .2, b: topoDoc(essEl) + essEl.offsetHeight - vh * .9 },
      { e: E.redes, ab: centro(redesImg, .16) },
      { e: E.marca, a: Math.min(max - 2, topoDoc(marca) + marca.offsetHeight / 2 - vh * .62), b: max + 1 }
    ];
    linha = [];
    bruta.forEach(function (s) {
      var a = s.ab ? s.ab[0] : s.a, b = s.ab ? s.ab[1] : s.b, ant = linha[linha.length - 1];
      if (ant) {
        a = Math.max(a, ant.b + 40); b = Math.max(a, b);
        var vao = a - ant.b;
        if (vao > vh * 1.7 && ant.e !== E.poeira) linha.push({ e: E.poeira, a: ant.b + vh * .65, b: a - vh * .65 });
      }
      linha.push({ e: s.e, a: a, b: b });
    });
  }

  /* ---------- WebGL: dois canvas. "frente" fica por cima de tudo; "fundo" (z-index -1) passa por baixo de textos e fotos ---------- */
  var VS = "attribute vec3 p;attribute vec4 c;uniform vec2 tela;uniform float dpr;varying vec4 vc;" +
    "void main(){vec2 z=p.xy/tela*2.-1.;gl_Position=vec4(z.x,-z.y,0.,1.);gl_PointSize=max(1.,p.z*dpr);vc=c;}";
  var FS = "precision mediump float;varying vec4 vc;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;float a=vc.a*smoothstep(.25,.16,r);gl_FragColor=vec4(vc.rgb*a,a);}";
  var NF = Math.round(N * .62); // índices [0, NF) na frente, [NF, N) no fundo
  function criarGL(canvas, g, n) {
    function sh(t, src) { var o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o); return o; }
    var pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
    g.useProgram(pr);
    var bp = g.createBuffer(), bc = g.createBuffer(), ap = g.getAttribLocation(pr, "p"), ac = g.getAttribLocation(pr, "c");
    g.bindBuffer(g.ARRAY_BUFFER, bp); g.bufferData(g.ARRAY_BUFFER, n * 12, g.DYNAMIC_DRAW); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 3, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, bc); g.bufferData(g.ARRAY_BUFFER, n * 16, g.DYNAMIC_DRAW); g.enableVertexAttribArray(ac); g.vertexAttribPointer(ac, 4, g.FLOAT, false, 0, 0);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    var ut = g.getUniformLocation(pr, "tela"), ud = g.getUniformLocation(pr, "dpr");
    return {
      tamanho: function (d) { canvas.width = innerWidth * d; canvas.height = innerHeight * d; g.viewport(0, 0, canvas.width, canvas.height); g.uniform2f(ut, innerWidth, innerHeight); g.uniform1f(ud, d); },
      desenhar: function (ini, qtd) {
        g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (!qtd) return;
        g.bindBuffer(g.ARRAY_BUFFER, bp); g.bufferSubData(g.ARRAY_BUFFER, 0, OUT.subarray(ini * 3, (ini + qtd) * 3));
        g.bindBuffer(g.ARRAY_BUFFER, bc); g.bufferSubData(g.ARRAY_BUFFER, 0, COR.subarray(ini * 4, (ini + qtd) * 4));
        g.drawArrays(g.POINTS, 0, qtd);
      }
    };
  }
  var PA = new Float32Array(N * 3), PB = new Float32Array(N * 3), OUT = new Float32Array(N * 3), COR = new Float32Array(N * 4);
  var OX = new Float32Array(N), OY = new Float32Array(N), VX = new Float32Array(N), VY = new Float32Array(N);
  var glF = criarGL(cv, gl, N);
  if (!glF) { html.classList.remove("com-particulas"); html.classList.add("sem-particulas"); cv.remove(); return; }
  var cvB = document.createElement("canvas"); cvB.id = "particulasFundo"; cvB.setAttribute("aria-hidden", "true");
  var fm0 = document.getElementById("fundoMandala"); if (fm0 && fm0.nextSibling) fm0.parentNode.insertBefore(cvB, fm0.nextSibling); else document.body.insertBefore(cvB, document.body.firstChild);
  var glB = null; try { var g2 = cvB.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (g2) glB = criarGL(cvB, g2, N); } catch (e) {}
  var dpr = 1;
  function tamanho() { dpr = Math.min(2, devicePixelRatio || 1); glF.tamanho(dpr); if (glB) glB.tamanho(dpr); }

  /* ---------- mouse: os pontos fogem do cursor e voltam ---------- */
  var mx = -9999, my = -9999;
  addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; } }, { passive: true });
  document.addEventListener("pointerleave", function () { mx = my = -9999; });

  /* ---------- zonas limpas (v4.5): as partículas da frente quase somem em cima de vídeos, fotos e textos, para não atrapalhar a leitura ---------- */
  var LIMPO_MIDIA = ".vid-bt, .vdest-quadro, .essencia-colagem img, .gal-item img, .musica-player, .sets-player, .faixa img, .booking-foto, .ed img, .som-mini, .vid-tela";
  var LIMPO_TEXTO = "main > section:not(.hero) :is(p, h2:not(.p-titulo), h3, .faixa, .botao, .num-card, li.vid), .rodape :is(p, a, h2)";
  var elMidia = [], elTexto = [], ZX0 = new Float32Array(64), ZY0 = new Float32Array(64), ZX1 = new Float32Array(64), ZY1 = new Float32Array(64), ZK = new Float32Array(64), nZ = 0, qZ = 0;
  function listarLimpos() { elMidia = $$(LIMPO_MIDIA); elTexto = $$(LIMPO_TEXTO); }
  function zonas() {
    nZ = 0; var vh = innerHeight, vw = innerWidth;
    function add(list, k, pad) {
      for (var i = 0; i < list.length && nZ < 64; i++) {
        var r = list[i].getBoundingClientRect();
        if (r.bottom < -20 || r.top > vh + 20 || r.width < 2 || r.height < 2 || r.right < 0 || r.left > vw) continue;
        if (getComputedStyle(list[i]).opacity === "0") continue;
        ZX0[nZ] = r.left - pad; ZY0[nZ] = r.top - pad; ZX1[nZ] = r.right + pad; ZY1[nZ] = r.bottom + pad; ZK[nZ] = k; nZ++;
      }
    }
    add(elMidia, .04, 6); add(elTexto, .12, 10);
  }
  function $$(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }

  /* ---------- quadro ---------- */
  var ult = 0;
  function quadro(t) {
    requestAnimationFrame(quadro);
    var dt = ult ? Math.min(.05, (t - ult) / 1000) : .016; ult = t; tempo += dt;
    if (!linha.length) return;
    var y = scrollY, A = linha[0], B = linha[0], m = 0;
    for (var k = 0; k < linha.length; k++) {
      var s = linha[k];
      if (y <= s.b) { if (y >= s.a || k === 0) { A = B = s; m = 0; } else { A = linha[k - 1]; B = s; m = (y - A.b) / Math.max(1, s.a - A.b); } break; }
      A = B = s;
    }
    // quanto do elemento de verdade aparece (foto, título, marca branca) e quanto as partículas somem
    if (marca) { var rm = marca.getBoundingClientRect(), dentro = mx > rm.left && mx < rm.right && my > rm.top && my < rm.bottom; if (dentro) marcaToque = t; }
    marcaF += (((t - marcaToque) < 650 ? 1 : 0) - marcaF) * Math.min(1, dt * 6);
    var revA = 0;
    REVELA.forEach(function (st) {
      var f = 0;
      if (A.e === st && B.e === st) f = 1; else if (B.e === st) f = suave((m - .82) / .18); else if (A.e === st) f = 1 - suave(m / .18);
      if (st === E.marca) f *= 1 - marcaF;
      if (st.revela) st.revela.style.opacity = f.toFixed(3);
      if (st === A.e || st === B.e) revA = Math.max(revA, f);
    });
    // átomo: quando os pontos assentam, o modelo 3D (atomo3d.js) aparece; entre dois átomos ele só anda
    var fAt = 0, rAt = null, eAt = null;
    function fEt(st) { if (A.e === st && B.e === st) return 1; if (B.e === st) return suave((m - .82) / .18); if (A.e === st) return 1 - suave(m / .18); return 0; }
    if (A.e.atomo && B.e.atomo) { var ra = A.e.ret(), rb = B.e.ret(), ss = suave(m); fAt = 1; eAt = ss < .5 ? A.e : B.e; rAt = { x: lerp(ra.x, rb.x, ss), y: lerp(ra.y, rb.y, ss), w: lerp(ra.w, rb.w, ss), h: lerp(ra.h, rb.h, ss) }; }
    else if (A.e.atomo) { fAt = fEt(A.e); rAt = A.e.ret(); eAt = A.e; } else if (B.e.atomo) { fAt = fEt(B.e); rAt = B.e.ret(); eAt = B.e; }
    if (window.Atomo3D) {
      if (rAt && fAt > .001) { var g3 = giroAtomo(), lado = Math.min(rAt.w, rAt.h), cxA = rAt.x + rAt.w / 2, cyA = rAt.y + rAt.h / 2;
        window.Atomo3D.definir({ tom: eAt.tom, ax: cxA, ay: cyA, as: lado, vis: fAt, rx: g3.rx, ry: g3.ry, rz: g3.rz, nx: cxA, ny: cyA, ns: lado * .31 / DIAM * fAt, brilho: eAt.brilho || 0 }); }
      else if (rodAtomo && (A.e === E.marca || B.e === E.marca)) {
        var fm = A.e === E.marca && B.e === E.marca ? 1 : B.e === E.marca ? suave((m - .6) / .4) : 1 - suave(m / .3), rr3 = rodAtomo.getBoundingClientRect(), g4 = giroAtomo(), cx4 = rr3.left + rr3.width / 2, cy4 = rr3.top + rr3.height / 2;
        window.Atomo3D.definir({ tom: 0, ax: cx4, ay: cy4, as: rr3.width, vis: fm, rx: g4.rx, ry: g4.ry, rz: g4.rz, nx: cx4, ny: cy4, ns: rr3.width * .31 / DIAM * fm, brilho: .4 });
      }
      else window.Atomo3D.definir({ vis: 0, ns: 0 });
    }
    haloAgora = fAt; var haloVis = rAt ? clamp((Math.min(rAt.w, rAt.h) - 70) / 320) : 0;
    var some = 1 - Math.max(revA, fAt);
    A.e.forma.call(A.e, PA);
    var mesmo = A === B, cA = corDe(A.e), cB = corDe(B.e);
    if (!mesmo) B.e.forma.call(B.e, PB);
    // centro de cada forma (para o redemoinho)
    var ax = 0, ay = 0, bx = 0, by = 0, passo = 97;
    for (var j = 0; j < N; j += passo) { ax += PA[j * 3]; ay += PA[j * 3 + 1]; if (!mesmo) { bx += PB[j * 3]; by += PB[j * 3 + 1]; } }
    var nn = Math.ceil(N / passo); ax /= nn; ay /= nn; bx /= nn; by /= nn;
    var giro = (A.e === E.heroIni && B.e === E.heroMeio) ? .25 : 1, raioMouse = cel ? 0 : 80;
    // camada: "frente" (hero, sets, manifesto, marca) desenha tudo por cima; "fundo" (poeira) tudo por baixo; no redemoinho vale a etapa que domina
    var dom = (A === B || m < .5) ? A.e : B.e, tudoFrente = !glB || (dom.frente && !dom.fundo), tudoFundo = !!(glB && dom.fundo);
    if (!tudoFrente && !tudoFundo && glB && (A.e.frente || B.e.frente)) tudoFrente = true;
    if ((qZ = (qZ + 1) % 3) === 0 || !nZ) zonas();
    // manifesto: só ~35% da poeira acende (o resto apaga), para não cobrir as fotos
    var wEss = (A.e === E.essencia ? (A === B ? 1 : 1 - suave(m)) : 0) + (B.e === E.essencia && A !== B ? suave(m) : 0);
    for (var i = 0; i < N; i++) {
      var i3 = i * 3, i4 = i * 4, x, yy, z, e = 0;
      if (mesmo) { x = PA[i3]; yy = PA[i3 + 1]; z = PA[i3 + 2]; for (var c = 0; c < 4; c++) COR[i4 + c] = cA[i4 + c]; }
      else {
        var mi = clamp((m - R1[i] * .3) / .7); e = mi * mi * (3 - 2 * mi);
        var sw = Math.sin(Math.PI * mi) * giro, cx = lerp(ax, bx, e), cy = lerp(ay, by, e);
        var px = lerp(PA[i3], PB[i3], e) - cx, py = lerp(PA[i3 + 1], PB[i3 + 1], e) - cy;
        var th = sw * (1.6 + 2.4 * R2[i]) * (R3[i] < .5 ? 1 : -1) * .9, cs = Math.cos(th), sn = Math.sin(th), esc = 1 + sw * (.25 + 1.1 * R3[i]);
        x = cx + (px * cs - py * sn) * esc + G1[i] * sw * 60; yy = cy + (px * sn + py * cs) * esc + G2[i] * sw * 60 + sw * 40 * R4[i];
        z = lerp(PA[i3 + 2], PB[i3 + 2], e) * (1 - .3 * sw);
        for (var c2 = 0; c2 < 4; c2++) COR[i4 + c2] = lerp(cA[i4 + c2], cB[i4 + c2], e);
        COR[i4 + 3] *= 1 - .35 * sw;
      }
      // mouse
      if (raioMouse) {
        var dx = x + OX[i] - mx, dy = yy + OY[i] - my, d2 = dx * dx + dy * dy;
        if (d2 < raioMouse * raioMouse) { var d = Math.sqrt(d2) || 1, f = (1 - d / raioMouse) * 2.4; VX[i] += dx / d * f; VY[i] += dy / d * f; }
      }
      VX[i] = (VX[i] - OX[i] * .045) * .88; VY[i] = (VY[i] - OY[i] * .045) * .88; OX[i] += VX[i]; OY[i] += VY[i];
      OUT[i3] = x + OX[i]; OUT[i3 + 1] = yy + OY[i]; OUT[i3 + 2] = z; COR[i4 + 3] *= (HALO[i] && fAt > 0) ? (some + (1 - some) * haloVis * (R1[i] < .5 ? 1 : .35)) : some;
      if (wEss > 0 && R4[i] > .35) COR[i4 + 3] *= 1 - wEss;
      if (nZ) {
        var qx = OUT[i3], qy = OUT[i3 + 1], kz = 1;
        for (var zz = 0; zz < nZ; zz++) if (qx > ZX0[zz] && qx < ZX1[zz] && qy > ZY0[zz] && qy < ZY1[zz] && ZK[zz] < kz) kz = ZK[zz];
        if (kz < 1) COR[i4 + 3] *= kz;
      }
    }

    // energia da mandala: acende quando o núcleo chega
    if (mandala && mandala.mandala) mandala.mandala.energia(B.e === E.nucleo ? (A === B ? 1 : m) : A.e === E.nucleo ? 1 - m : 0);
    // sobre a hero, os blocos pretos e o footer tudo fica na frente (o fundo some atrás das fotos e do preto)
    if (tudoFrente) { glF.desenhar(0, N); if (glB) glB.desenhar(0, 0); }
    else if (tudoFundo) { glF.desenhar(0, 0); glB.desenhar(0, N); }
    else { glF.desenhar(0, NF); glB.desenhar(NF, N - NF); }
  }

  var tRe;
  function refazer() { tamanho(); medir(); prepararAmostras(); listarLimpos(); }
  addEventListener("resize", function () { clearTimeout(tRe); tRe = setTimeout(refazer, 200); });
  addEventListener("idioma", function () { setTimeout(function () { if (sets) { var a = amostraTexto(sets, COR_CLARO); if (a) E.sets.am = a; } }, 60); });
  addEventListener("load", function () { medir(); prepararAmostras(); });
  // a altura da página muda com imagens e embeds: remede de tempos em tempos
  new ResizeObserver(function () { medir(); }).observe(document.body);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { refazer(); });
  tamanho(); medir(); prepararAmostras(); listarLimpos();
  requestAnimationFrame(quadro);
})();
