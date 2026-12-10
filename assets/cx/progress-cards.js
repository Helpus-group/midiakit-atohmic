/* Progress Cards · uso: <div data-cx="progress-cards"><article data-item data-imagem="..">..</article></div> */
(function () {
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function preparar(el) {
    var o = el.dataset, itens = [].slice.call(el.querySelectorAll(":scope > [data-item]")), iv = o.intervalo === undefined ? 4500 : parseFloat(o.intervalo), atual = 0, acc = 0, pausa = false, visivel = false;
    el.classList.add("cx-progress-cards"); el.style.setProperty("--cx-pc-dur", iv + "ms");
    itens.forEach(function (it, i) {
      var d = it.dataset, corpo = it.innerHTML, tit = (it.querySelector("h3") || {}).textContent || ""; it.classList.add("cx-pc-card"); it.tabIndex = 0;
      it.innerHTML = (d.imagem ? '<img class="cx-pc-foto" src="' + d.imagem + '" alt="" loading="lazy">' : "") + '<span class="cx-pc-num">' + (d.numero || String(i + 1).padStart(2, "0")) + '</span><span class="cx-pc-vertical" aria-hidden="true">' + tit + "</span>" +
        '<div class="cx-pc-corpo">' + (d.tag ? '<span class="cx-pc-tag">' + d.tag + "</span>" : "") + corpo + '</div><span class="cx-pc-barra" aria-hidden="true"><i></i></span>';
      it.addEventListener("click", function () { ir(i); acc = 0; }); it.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(i); acc = 0; } });
    });
    function ir(i) { atual = i; itens.forEach(function (it, k) { it.classList.toggle("is-ativo", k === i); it.setAttribute("aria-expanded", k === i); var b = it.querySelector(".cx-pc-barra i"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }); }
    el.addEventListener("pointerenter", function () { pausa = true; }); el.addEventListener("pointerleave", function () { pausa = false; });
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; }).observe(el);
    ir(0); if (poucoMov || !(iv > 0)) { el.classList.add("is-parado"); return; }
    var ult = performance.now();
    (function laco(t) { var dt = t - ult; ult = t; var parado = pausa || !visivel || document.hidden; el.classList.toggle("is-pausado", parado); if (!parado) { acc += dt; if (acc >= iv) { acc = 0; ir((atual + 1) % itens.length); } } requestAnimationFrame(laco); })(ult);
  }
  function iniciar() { document.querySelectorAll('[data-cx="progress-cards"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
