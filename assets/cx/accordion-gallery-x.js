/* Accordion Gallery X
   Uso:
   <div data-cx="accordion-gallery-x">
     <div data-item data-imagem="assets/img/1.webp" data-alt="..." data-tag="Residência">
       <h3>Nome</h3><p>Cargo ou subtítulo</p><a data-cta href="#">Ver mais</a>
     </div>
     ...
   </div>
   Opções: data-inicial (0), data-raio (16), data-gap (8), data-aberta (440), data-fechada (54),
           data-numero (sim|nao), data-parallax (sim|nao), data-hover (sim = abre no hover, padrão clique). */
(function () {
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function preparar(el) {
    var o = el.dataset;
    el.classList.add("cx-accordion-gallery-x");
    [["raio", "--cx-agx-raio"], ["gap", "--cx-agx-gap"], ["aberta", "--cx-agx-aberta"], ["fechada", "--cx-agx-fechada"]].forEach(function (p) {
      if (o[p[0]]) el.style.setProperty(p[1], o[p[0]] + "px");
    });
    if (o.numero === "nao") el.classList.add("sem-numero");
    var faixas = Array.from(el.querySelectorAll(":scope > [data-item]")).map(function (f, i) {
      var h = f.querySelector("h1,h2,h3,h4,h5,h6"), p = f.querySelector("p"), a = f.querySelector("a[data-cta]");
      var b = document.createElement("div");
      b.className = "cx-agx-faixa"; b.tabIndex = 0; b.setAttribute("role", "button");
      b.setAttribute("aria-label", (h ? h.textContent : "Item " + (i + 1)));
      b.innerHTML = '<img src="' + (f.dataset.imagem || "") + '" alt="' + (f.dataset.alt || "") + '" decoding="async">' +
        '<span class="cx-agx-num">' + String(i + 1).padStart(2, "0") + "</span>" +
        (f.dataset.tag ? '<span class="cx-agx-tag">' + f.dataset.tag + "</span>" : "") +
        '<div class="cx-agx-info"><h3>' + (h ? h.innerHTML : "") + '</h3><div class="cx-agx-linha"></div>' +
        (p ? '<p class="cx-agx-sub">' + p.innerHTML + "</p>" : "<span></span>") +
        (a ? '<a href="' + a.getAttribute("href") + '"' + (a.target ? ' target="' + a.target + '"' : "") + ">" + a.innerHTML + "</a>" : "") + "</div>";
      return b;
    });
    el.replaceChildren.apply(el, faixas);
    function abrir(i) {
      faixas.forEach(function (f, k) {
        f.classList.toggle("is-aberta", k === i);
        f.setAttribute("aria-expanded", k === i);
        f.querySelectorAll("a").forEach(function (a) { a.tabIndex = k === i ? 0 : -1; });
      });
    }
    el.addEventListener("click", function (e) { if (e.target.closest("a")) return; var f = e.target.closest(".cx-agx-faixa"); if (f) abrir(faixas.indexOf(f)); });
    el.addEventListener("keydown", function (e) {
      var f = e.target.closest(".cx-agx-faixa"); if (!f || e.target !== f) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(faixas.indexOf(f)); }
    });
    if (o.hover === "sim") el.addEventListener("pointerover", function (e) { var f = e.target.closest(".cx-agx-faixa"); if (f && e.pointerType === "mouse") abrir(faixas.indexOf(f)); });
    // parallax: a foto anda mais devagar que a rolagem
    if (o.parallax !== "nao" && !poucoMovimento) {
      var pedido = false;
      var atualizar = function () {
        pedido = false;
        faixas.forEach(function (f) {
          var r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
          f.style.setProperty("--py", ((r.top + r.height / 2 - innerHeight / 2) * -.08).toFixed(1) + "px");
        });
      };
      addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } }, { passive: true });
      atualizar();
    }
    abrir(Math.min(faixas.length - 1, parseInt(o.inicial, 10) || 0));
  }
  function iniciar() { document.querySelectorAll('[data-cx="accordion-gallery-x"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
