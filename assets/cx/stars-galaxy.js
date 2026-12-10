/* Stars Galaxy
   Uso (dentro de uma seção com position relative): <div data-cx="stars-galaxy"></div>
   Estrelas em perspectiva saindo (ou entrando) de um ponto central, com brilho por profundidade e cintilação.
   Opções: data-estrelas (1000), data-velocidade (2), data-espalhar (5), data-foco (2), data-cintilar (0.35),
           data-tamanho (2), data-rastro (0.75: 0 = sem rastro), data-entrando (sim|nao, padrão sim),
           data-seguir-mouse (sim|nao), data-fundo (padrão --fundo), data-cor (padrão --texto). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function preparar(el) {
    var area = el.parentElement; if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-stars-galaxy"); el.setAttribute("aria-hidden", "true");
    var o = el.dataset, n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var N = n("estrelas", 1000), VEL = Math.min(10, n("velocidade", 2)), ESP = n("espalhar", 5), FOC = Math.max(.01, n("foco", 2));
    var TW = n("cintilar", .35), TAM = n("tamanho", 2), RAST = n("rastro", .75), FADE = n("desvanecer", 5), entrando = o.entrando !== "nao";
    var tela = document.createElement("canvas"), ctx = tela.getContext("2d"); el.appendChild(tela);
    var w = 0, h = 0, cx = 0, cy = 0, alvo = null, st = [], fundo = "#000", cor = "#fff", visivel = false, rodando = false, tick = 0, ultimo = 0;
    function nova(s, z) { s.x = (Math.random() - .5) * ESP; s.y = (Math.random() - .5) * ESP; s.z = z === undefined ? Math.random() : z; s.tw = Math.random() * 6.28; return s; }
    function lerCores() { var cs = getComputedStyle(el); fundo = o.fundo || cs.getPropertyValue("--fundo").trim() || "#000"; cor = o.cor || cs.getPropertyValue("--texto").trim() || "#fff"; }
    function medir() { w = tela.width = el.clientWidth; h = tela.height = el.clientHeight; cx = w / 2; cy = h / 2; ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h); }
    for (var i = 0; i < N; i++) st.push(nova({}));
    function quadro(agora) {
      var dt = ultimo ? Math.min(3, (agora - ultimo) / 16.67) : 1; ultimo = agora;
      if (tick++ % 60 === 0) lerCores();
      // rastro: pinta o fundo com transparência para as estrelas deixarem trilha
      ctx.globalAlpha = poucoMovimento ? 1 : 1 - RAST * .85; ctx.fillStyle = fundo; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
      if (alvo) { cx += (alvo[0] - cx) * .05; cy += (alvo[1] - cy) * .05; }
      ctx.fillStyle = cor;
      for (var i = 0; i < st.length; i++) {
        var s = st[i];
        if (!poucoMovimento) { s.z += (entrando ? -1 : 1) * VEL * .002 * dt; s.tw += TW * .05 * dt; }
        if (s.z <= 0 || s.z > 1) { nova(s, entrando ? 1 : .001); continue; }
        var d = s.z * FOC + .001, px = cx + s.x / d * w * .5, py = cy + s.y / d * h * .5;
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) { if (!entrando) nova(s, .001); continue; }
        var r = TAM * (1 - s.z) * (1 + Math.sin(s.tw) * TW);
        ctx.globalAlpha = Math.max(0, Math.min(1, 1 - s.z / (FADE / 5)));
        ctx.beginPath(); ctx.arc(px, py, Math.max(.3, r), 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function laco(t) { if (!visivel || document.hidden) { rodando = false; ultimo = 0; return; } quadro(t); requestAnimationFrame(laco); }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; requestAnimationFrame(laco); } }
    if (o.seguirMouse === "sim") {
      area.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); alvo = [e.clientX - r.left, e.clientY - r.top]; });
      area.addEventListener("pointerleave", function () { alvo = [w / 2, h / 2]; });
    }
    lerCores(); medir(); quadro(performance.now());
    new ResizeObserver(medir).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }
  function iniciar() { document.querySelectorAll('[data-cx="stars-galaxy"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
