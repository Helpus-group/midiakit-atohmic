/* Mandala Atohmic · a do template "Vértice AI · Mandala com núcleo" da biblioteca, no fundo claro
   A imagem (assets/img/mandala.webp) vira três discos em profundidade (frente, trás e halo) que giram em sentidos
   diferentes e se separam quando a peça inclina em 3D, com a onda de luz que corre do centro para a borda.
   Diferenças para o Vértice: aqui o fundo é papel, então o desenho nasce em PRETO e vai ficando vermelho e laranja
   (el.mandala.cor(0..1), ligado à rolagem no app.js); o átomo do centro fica vazado: quem ocupa o núcleo são as
   partículas (particulas.js). WebGL puro, sem three.js.
   Uso: <div data-mandala></div>. API: el.mandala.raio(), .energia(0..1), .cor(0..1), .inclinar(0..1). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IMG = { w: 1001, h: 969, cx: 494.5, cy: 486, r: 461, src: "assets/img/mandala.webp" };

  var VS = "attribute vec2 a;uniform mat3 rot;uniform float z,esc,giro,dist;uniform vec2 centro,tela;uniform float R;varying vec2 vP;" +
    "void main(){vec2 q=a*esc;float c=cos(giro),s=sin(giro);vec2 l=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vP=a;" +
    "vec3 p=rot*vec3(l,z);float f=dist/(dist-p.z);vec2 px=centro+vec2(p.x,-p.y)*R*f;" +
    "gl_Position=vec4(px.x/tela.x*2.-1.,1.-px.y/tela.y*2.,0.,1.);}";
  var FS = "precision mediump float;uniform sampler2D map;uniform float tempo,ganho,furo,cor,energia,opac;varying vec2 vP;" +
    "void main(){float r=length(vP);if(r>1.)discard;" +
    "vec2 px=vec2(" + IMG.cx.toFixed(1) + "+vP.x*" + IMG.r.toFixed(1) + "," + IMG.cy.toFixed(1) + "-vP.y*" + IMG.r.toFixed(1) + ");" +
    "vec3 c=texture2D(map,vec2(px.x/" + IMG.w.toFixed(1) + ",px.y/" + IMG.h.toFixed(1) + ")).rgb;" +
    "float lum=max(c.r,max(c.g,c.b));float ang=atan(vP.y,vP.x);" +
    "float onda=.78+.22*sin(r*14.-tempo*1.6)+.15*sin(ang*6.+tempo*.7)*smoothstep(.3,1.,r);" +
    "float al=smoothstep(.05,.45,lum)*ganho*onda*(1.+.35*energia)*smoothstep(furo,furo+.04,r)*opac;" +
    // amarelo do desenho original vira laranja; vermelho continua vermelho
    "vec3 viva=vec3(min(1.,c.r*1.08+.06),c.g*.52,c.b*.25);vec3 tinta=vec3(.05);" +
    "vec3 k=mix(tinta,viva,clamp(cor+energia*.25,0.,1.));al=clamp(al,0.,1.);gl_FragColor=vec4(k*al,al);}";

  function preparar(el) {
    var area = el.parentElement; if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.setAttribute("aria-hidden", "true");
    var tela = document.createElement("canvas"); el.appendChild(tela);
    var gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    var w = 0, h = 0, R = 0, dpr = Math.min(2, devicePixelRatio || 1);
    var energiaAlvo = 0, energia = 0, corAlvo = 0, cor = 0, incAlvo = 0, inc = 0, mouse = { x: 0, y: 0 }, mSuave = { x: 0, y: 0 };
    var visivel = false, rodando = false, ultimo = 0, tempo = 0, pronto = false;
    el.mandala = {
      raio: function () { return R; },
      energia: function (v) { energiaAlvo = Math.max(0, Math.min(1, v)); },
      cor: function (v) { corAlvo = Math.max(0, Math.min(1, v)); if (poucoMovimento) desenhar(); },
      inclinar: function (v) { incAlvo = Math.max(0, Math.min(1, v)); }
    };
    function medir() {
      w = el.clientWidth; h = el.clientHeight; if (!w || !h) return;
      R = Math.min(w * .42, h * .33);
      tela.width = w * dpr; tela.height = h * dpr; tela.style.width = w + "px"; tela.style.height = h + "px";
      if (gl) gl.viewport(0, 0, tela.width, tela.height);
      desenhar();
    }
    if (!gl) { // sem WebGL: a imagem plana
      var im = document.createElement("img"); im.src = IMG.src; im.alt = ""; im.className = "mandala-plana"; el.appendChild(im); tela.remove();
      medir(); new ResizeObserver(medir).observe(el); return;
    }
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
    // disco = grade de 2 triângulos por célula (fica plano, mas assim a perspectiva interpola bem)
    var n = 48, v = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var x0 = i / n * 2 - 1, x1 = (i + 1) / n * 2 - 1, y0 = j / n * 2 - 1, y1 = (j + 1) / n * 2 - 1;
      v.push(x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1);
    }
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    var aA = gl.getAttribLocation(pg, "a"); gl.enableVertexAttribArray(aA); gl.vertexAttribPointer(aA, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["rot", "z", "esc", "giro", "dist", "centro", "tela", "R", "map", "tempo", "ganho", "furo", "cor", "energia", "opac"].forEach(function (k) { U[k] = gl.getUniformLocation(pg, k); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var tex = gl.createTexture(), img = new Image();
    img.onload = function () {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      pronto = true; desenhar();
    };
    img.src = IMG.src;
    var CAMADAS = [ // como no Vértice: frente, trás (mais apagada e maior) e halo
      { z: -.6, esc: 1.2, ganho: .32, furo: .34, opac: .7, vel: .012 },
      { z: -.28, esc: 1.08, ganho: .55, furo: .3, opac: .85, vel: -.022 },
      { z: 0, esc: 1, ganho: 1.25, furo: .27, opac: 1, vel: .035 }
    ];
    function matriz(rx, ry) {
      var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
      // Ry * Rx, em coluna (mat3 do GLSL)
      return new Float32Array([cy, 0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx]);
    }
    function desenhar() {
      if (!pronto || !w) return;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      // inclinação (até ~30°, como no Vértice) + um pouco do mouse
      var ry = (-.32 + .64 * inc) + mSuave.x * .12, rx = .28 * Math.sin(inc * Math.PI) + .1 - mSuave.y * .1;
      if (poucoMovimento) { rx = .12; ry = -.1; }
      gl.uniformMatrix3fv(U.rot, false, matriz(rx, ry));
      gl.uniform1f(U.dist, 3.4); gl.uniform2f(U.centro, w / 2 * dpr, h * .44 * dpr); gl.uniform2f(U.tela, w * dpr, h * dpr); gl.uniform1f(U.R, R * dpr);
      gl.uniform1i(U.map, 0); gl.uniform1f(U.tempo, poucoMovimento ? 0 : tempo); gl.uniform1f(U.cor, cor); gl.uniform1f(U.energia, energia);
      CAMADAS.forEach(function (c) {
        gl.uniform1f(U.z, c.z); gl.uniform1f(U.esc, c.esc); gl.uniform1f(U.giro, poucoMovimento ? 0 : tempo * c.vel);
        gl.uniform1f(U.ganho, c.ganho); gl.uniform1f(U.furo, c.furo); gl.uniform1f(U.opac, c.opac);
        gl.drawArrays(gl.TRIANGLES, 0, n * n * 6);
      });
    }
    function laco(t) {
      if (!visivel || document.hidden) { rodando = false; ultimo = 0; return; }
      var dt = ultimo ? Math.min(.05, (t - ultimo) / 1000) : .016; ultimo = t; tempo += dt;
      var k = Math.min(1, dt * 3);
      energia += (energiaAlvo - energia) * k; cor += (corAlvo - cor) * k; inc += (incAlvo - inc) * k;
      mSuave.x += (mouse.x - mSuave.x) * k; mSuave.y += (mouse.y - mSuave.y) * k;
      desenhar(); requestAnimationFrame(laco);
    }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; requestAnimationFrame(laco); } }
    if (!poucoMovimento) {
      area.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = (e.clientY - r.top) / r.height * 2 - 1; });
      area.addEventListener("pointerleave", function () { mouse.x = mouse.y = 0; });
    }
    medir(); new ResizeObserver(medir).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }
  function iniciar() { document.querySelectorAll("[data-mandala]").forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
