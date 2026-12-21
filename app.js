/* Atohmic · mídia kit · comportamento da página
   - percurso do átomo: centro da hero → acompanha a rolagem em 3D → o núcleo se solta e encaixa no centro da mandala
     → segue até o footer e volta para o centro do átomo
   - motion blur das fotos conforme a velocidade da rolagem
   - contadores, revelar ao rolar, copiar release, players, PDF */
(function () {
  "use strict";
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var CFG = window.ATOHMIC || {};
  var T = function (pt, en) { return window.Idioma ? window.Idioma.t(pt, en) : pt; };

  /* ---------- loader ---------- */
  var barra = $(".loader-barra i"), imgs = $$("img").filter(function (i) { return !i.loading || i.loading !== "lazy"; }), prontas = 0;
  function progresso() { prontas++; if (barra) barra.style.width = Math.min(100, prontas / Math.max(1, imgs.length) * 100) + "%"; }
  imgs.forEach(function (i) { if (i.complete) progresso(); else { i.addEventListener("load", progresso); i.addEventListener("error", progresso); } });
  function liberar() { document.documentElement.classList.add("pronto"); document.body.classList.add("pronto"); }
  window.addEventListener("load", function () { setTimeout(liberar, 350); });
  setTimeout(liberar, 4000);

  /* ---------- aviso ---------- */
  var aviso = $("#aviso"), tAviso;
  function avisar(txt) { aviso.textContent = txt; aviso.classList.add("visivel"); clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.classList.remove("visivel"); }, 2400); }

  /* ---------- revelar + contadores ---------- */
  function formatar(v, casas) { var t = casas ? v.toFixed(casas) : String(Math.round(v)); return T(t.replace(".", ","), t); }
  window.addEventListener("idioma", function () { $$("[data-contar][data-feito]").forEach(function (c) { c.textContent = formatar(parseFloat(c.dataset.contar), parseInt(c.dataset.casas || "0", 10)); }); });
  function contar(el) {
    var alvo = parseFloat(el.dataset.contar), casas = parseInt(el.dataset.casas || "0", 10), ini = performance.now(), dur = 1600;
    if (poucoMovimento) { el.textContent = formatar(alvo, casas); return; }
    (function passo(t) { var p = Math.min(1, (t - ini) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = formatar(alvo * e, casas); if (p < 1) requestAnimationFrame(passo); })(ini);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("visto");
      $$("[data-contar]", e.target).forEach(function (c) { if (!c.dataset.feito) { c.dataset.feito = 1; contar(c); } });
      io.unobserve(e.target);
    });
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  $$(".revela").forEach(function (el) { io.observe(el); });

  /* ---------- copiar release ---------- */
  var bCopiar = $("#copiarRelease");
  if (bCopiar) bCopiar.addEventListener("click", function () {
    var texto = $$("#releaseTexto p").map(function (p) { return p.textContent.trim(); }).join("\n\n");
    var falhou = function () { window.prompt(T("Copie o release:", "Copy the release:"), texto); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(function () { avisar(T("Release copiado", "Release copied")); }, falhou); else falhou();
  });

  /* ---------- PDF ---------- */
  var bPdf = $("#salvarPdf"); if (bPdf) bPdf.addEventListener("click", function () { window.print(); });

  /* ---------- SoundCloud: carrega o player só no clique (página mais leve) ---------- */
  $$(".embed").forEach(function (box) {
    var bt = $(".embed-play", box);
    function carregar() {
      var f = document.createElement("iframe"); f.src = box.dataset.embed.replace(/&amp;/g, "&"); f.title = box.dataset.titulo || "Player";
      f.allow = "autoplay"; f.loading = "lazy"; f.style.height = (box.dataset.altura || 460) + "px"; box.innerHTML = ""; box.appendChild(f);
    }
    if (bt) bt.addEventListener("click", carregar);
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { carregar(); o.disconnect(); } }, { rootMargin: "300px" }).observe(box);
  });

  /* ---------- Spotify: player único, faixa escolhida nos cards ---------- */
  var player = $("#spotifyPlayer");
  if (player) {
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { player.src = player.dataset.src.replace(/&amp;/g, "&"); o.disconnect(); } }, { rootMargin: "400px" }).observe(player);
    $$(".faixa").forEach(function (f, i) {
      if (i === 0) f.classList.add("tocando");
      var b = $("button", f);
      b.addEventListener("click", function () {
        player.src = "https://open.spotify.com/embed/track/" + f.dataset.track + "?utm_source=generator&theme=0";
        $$(".faixa").forEach(function (x) { x.classList.toggle("tocando", x === f); });
        player.scrollIntoView({ behavior: poucoMovimento ? "auto" : "smooth", block: "center" });
      });
    });
  }

  /* ---------- menu: seção ativa ---------- */
  var links = $$(".menu-tela a");
  var ioMenu = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("ativo", a.getAttribute("href") === "#" + e.target.id); }); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(function (s) { ioMenu.observe(s); });

  /* ---------- motion blur ligado à velocidade da rolagem ---------- */
  var fBlur = $("#mb feGaussianBlur"), fOff = $("#mb feOffset"), mbAtual = -1, velocidade = 0, yAnt = scrollY;
  function motionBlur() {
    var alvo = Math.min(1, Math.abs(velocidade) / 40);
    var v = Math.round((10 + 40 * alvo) * 2) / 2; // 10 parado (rastro leve, como nas fotos dele) → 50 rolando rápido
    if (v !== mbAtual && fBlur) { mbAtual = v; fBlur.setAttribute("stdDeviation", v + " 0"); fOff.setAttribute("dx", Math.round(v * 1.5) * (velocidade < 0 ? -1 : 1)); }
  }

  /* ---------- menu em tela cheia ---------- */
  var menuBt = $("#menuBt"), menuTela = $("#menuTela");
  $$("a", menuTela).forEach(function (a, i) { a.style.setProperty("--i", i); });
  function menu(abrir) {
    menuBt.setAttribute("aria-expanded", abrir); document.body.classList.toggle("menu-aberto", abrir);
    if (abrir) { menuTela.hidden = false; requestAnimationFrame(function () { menuTela.classList.add("visivel"); }); }
    else { menuTela.classList.remove("visivel"); setTimeout(function () { if (!menuTela.classList.contains("visivel")) menuTela.hidden = true; }, 500); }
  }
  menuBt.addEventListener("click", function () { menu(menuBt.getAttribute("aria-expanded") !== "true"); });
  $$("a", menuTela).forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var suave = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- seções escuras (hero, mandala, footer): topo claro e átomo claro por cima delas ---------- */
  var escuras = $$(".escura"), topoBar = $("#topoBar"), heroEl = $(".hero");
  function sobreEscura(yTela) {
    for (var i = 0; i < escuras.length; i++) { var r = escuras[i].getBoundingClientRect(); if (r.top <= yTela && r.bottom > yTela) return true; }
    return false;
  }
  function topo() {
    var aberto = document.body.classList.contains("menu-aberto");
    topoBar.classList.toggle("sobre-escuro", !aberto && sobreEscura(30));
    topoBar.classList.toggle("apos-hero", scrollY > heroEl.offsetHeight * .55);
  }

  /* ---------- galeria: o trilho corre para o lado enquanto a seção fica presa ---------- */
  var gal = $("#galeria"), galJan = $("#galJanela"), galTri = $("#galTrilho"), galProg = $$("#galProgresso li"), galExtra = 0;
  function galLigada() { return innerWidth > 900 && !poucoMovimento; }
  function galMedir() {
    if (!gal) return;
    if (!galLigada()) { gal.style.height = ""; galTri.style.transform = ""; return; }
    galExtra = Math.max(0, galTri.scrollWidth - galJan.clientWidth + innerWidth * .06);
    gal.style.height = (innerHeight + galExtra) + "px";
  }
  function galeria() {
    if (!gal || !galLigada()) return;
    var r = gal.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, galExtra), 0, 1);
    galTri.style.transform = "translate3d(" + (-p * galExtra).toFixed(1) + "px,0,0)";
    var n = galProg.length, x = p * n;
    galProg.forEach(function (li, i) { var f = clamp(x - i, 0, 1); li.style.setProperty("--p", f.toFixed(3)); li.classList.toggle("ativo", (f > 0 && f < 1) || (i === n - 1 && p >= 1)); });
  }
  galMedir(); addEventListener("resize", galMedir); addEventListener("load", galMedir);
  if (galTri) $$("img", galTri).forEach(function (im) { im.addEventListener("load", galMedir); });

  /* ---------- redes: elétrons em órbita em volta da foto ---------- */
  var orbita = $("#redesOrbita"), eletrons = $$(".redes-eletrons li");
  function redes(t) {
    if (!orbita || innerWidth <= 760) return;
    var r = orbita.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return;
    var cx = r.width / 2, cy = r.height / 2, rx = r.width * .4, ry = r.height * .38, giro = poucoMovimento ? 0 : t / 1000 * .06 + (innerHeight - r.top) / innerHeight * .5;
    eletrons.forEach(function (li, i) {
      var a = giro + i / eletrons.length * Math.PI * 2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry * (i % 2 ? 1 : .86);
      var frente = Math.sin(a) > -.15, esc = .86 + .14 * (Math.sin(a) + 1) / 2;
      li.style.transform = "translate(" + (x - li.offsetWidth / 2).toFixed(1) + "px," + (y - li.offsetHeight / 2).toFixed(1) + "px) scale(" + esc.toFixed(3) + ")";
      li.style.zIndex = frente ? 6 : 4; li.style.opacity = frente ? 1 : .72;
    });
  }

  /* ---------- ano a ano: o ano travado troca conforme o texto que passa pelo meio da tela ---------- */
  var aaAno = $("#aaAno"), aaItens = $$(".aa-item"), aaAtual = "";
  function anoAno() {
    if (!aaAno) return;
    var meio = innerHeight * .5, escolhido = aaItens[0];
    aaItens.forEach(function (it) { if (it.getBoundingClientRect().top < meio) escolhido = it; });
    aaItens.forEach(function (it) { it.classList.toggle("ativo", it === escolhido); });
    var ano = escolhido.dataset.ano;
    if (ano !== aaAtual) { aaAtual = ano; aaAno.textContent = ano; aaAno.classList.remove("trocando"); void aaAno.offsetWidth; aaAno.classList.add("trocando"); }
  }

  /* mandala: começa preta e vai ficando vermelha/laranja enquanto o bloco passa */
  var mandalaEl = $("#mandala"), conceitoEl = $("#conceito");
  function mandalaCor() {
    if (!mandalaEl || !mandalaEl.mandala) return;
    var r = conceitoEl.getBoundingClientRect(), p = -r.top / Math.max(1, r.height - innerHeight);
    mandalaEl.mandala.cor(suave((p - .05) / .7));
    if (mandalaEl.mandala.inclinar) mandalaEl.mandala.inclinar(clamp(p, 0, 1));
  }

  /* hero: a sublogo fica centrada em cima da frase "Matter · Becomes · Frequency" */
  var heroEl = $(".hero"), fraseEl = $(".hero-frase");
  // textos da hero somem enquanto a sublogo vai para o centro
  function heroTextos() { if (!heroEl) return; var p = scrollY / Math.max(1, heroEl.offsetHeight - innerHeight); heroEl.style.setProperty("--hero-txt", (1 - suave(p / .35)).toFixed(3)); }
  addEventListener("scroll", heroTextos, { passive: true }); heroTextos();
  var rMais = $("#releaseMais"), rTexto = $("#releaseTexto");
  if (rMais) rMais.addEventListener("click", function () { var ab = rTexto.classList.toggle("aberto"); rMais.setAttribute("aria-expanded", ab); rMais.firstChild.textContent = ab ? T("Ver menos", "Read less") : T("Ver mais", "Read more"); rMais.lastChild.textContent = ab ? " −" : " +"; });
  function fraseLargura() { if (heroEl && fraseEl) heroEl.style.setProperty("--frase-w", fraseEl.getBoundingClientRect().width + "px"); }
  fraseLargura(); addEventListener("resize", fraseLargura); if (document.fonts) document.fonts.ready.then(fraseLargura);

  function quadro(t) {
    mandalaCor();
    var y = scrollY; velocidade = lerp(velocidade, y - yAnt, .25); yAnt = y;
    topo(); galeria(); anoAno();
    motionBlur(); redes(t || 0);
    requestAnimationFrame(quadro);
  }
  if (poucoMovimento) {
    addEventListener("scroll", function () { topo(); redes(0); anoAno(); mandalaCor(); }); topo(); redes(0); anoAno();
  } else requestAnimationFrame(quadro);
})();

/* ---------- 06 vídeos (v4.4): loop mudo só quando visível; clique abre o vídeo inteiro com som ---------- */
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll(".vid-bt"));
  if (!vids.length) return;
  var calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        if (calmo) return;
        if (!v.src) { v.src = v.dataset.src; }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (v.src) v.pause();
    });
  }, { rootMargin: "120px 0px", threshold: 0.15 });
  vids.forEach(function (b) { io.observe(b.querySelector(".vid-loop")); });

  // trilho: setas e barra de progresso
  var trilho = document.querySelector(".vids"), bAnt = document.getElementById("vidsAnt"), bProx = document.getElementById("vidsProx"), barra = document.getElementById("vidsBarra");
  function passo() { var c = trilho.querySelector(".vid"); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(trilho).columnGap || 16) : 300; }
  function estado() {
    var max = trilho.scrollWidth - trilho.clientWidth, x = trilho.scrollLeft;
    if (bAnt) bAnt.disabled = x < 4; if (bProx) bProx.disabled = x > max - 4;
    if (barra) { var w = Math.min(1, trilho.clientWidth / trilho.scrollWidth), pw = barra.parentNode.clientWidth; barra.style.setProperty("--w", (w * 100) + "%"); barra.style.setProperty("--x", (max > 0 ? x / max * (1 - w) * pw : 0) + "px"); }
  }
  if (trilho) {
    if (bAnt) bAnt.addEventListener("click", function () { trilho.scrollBy({ left: -passo() * 2, behavior: "smooth" }); });
    if (bProx) bProx.addEventListener("click", function () { trilho.scrollBy({ left: passo() * 2, behavior: "smooth" }); });
    trilho.addEventListener("scroll", estado, { passive: true }); addEventListener("resize", estado); estado();
  }

  var tela = document.getElementById("vidTela"), tv = document.getElementById("vidTelaV"), tit = document.getElementById("vidTelaTit"), atual = 0;
  if (!tela || !tela.showModal) { vids.forEach(function (b) { b.addEventListener("click", function () { window.open(b.dataset.video, "_blank"); }); }); return; }
  function abrir(i) {
    atual = (i + vids.length) % vids.length;
    var b = vids[atual];
    tv.src = b.dataset.video; tv.poster = b.querySelector(".vid-loop").poster;
    tit.textContent = "Drop " + String(atual + 1).padStart(2, "0") + " · " + b.dataset.titulo;
    if (!tela.open) tela.showModal();
    var p = tv.play(); if (p && p.catch) p.catch(function () {});
  }
  function fechar() { tv.pause(); tv.removeAttribute("src"); tv.load(); if (tela.open) tela.close(); }
  vids.forEach(function (b, i) { b.addEventListener("click", function () { abrir(i); }); });
  document.getElementById("vidTelaFechar").addEventListener("click", fechar);
  Array.prototype.forEach.call(tela.querySelectorAll(".vid-tela-nav"), function (n) { n.addEventListener("click", function () { abrir(atual + parseInt(n.dataset.passo, 10)); }); });
  tela.addEventListener("click", function (e) { if (e.target === tela) fechar(); });
  tela.addEventListener("cancel", function (e) { e.preventDefault(); fechar(); });
  tela.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") abrir(atual + 1); if (e.key === "ArrowLeft") abrir(atual - 1); });
  tv.addEventListener("ended", function () { abrir(atual + 1); });
})();

/* ---------- vídeo horizontal em destaque: carrega o YouTube só no clique ---------- */
document.querySelectorAll(".vdest-capa").forEach(function (bt) {
  bt.addEventListener("click", function () {
    var f = document.createElement("iframe");
    f.title = bt.dataset.titulo;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.src = "https://www.youtube-nocookie.com/embed/" + bt.dataset.yt + "?autoplay=1&rel=0&playsinline=1";
    bt.replaceWith(f); f.focus();
  });
});
