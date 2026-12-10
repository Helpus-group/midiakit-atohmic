/* Progress Steps · uso: <ol data-cx="progress-steps"><li><h3>..</h3><p>..</p></li></ol> */
(function () {
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function preparar(el) {
    var o = el.dataset, st = el.style, itens = [].slice.call(el.children), raf = 0, ponto = (parseFloat(o.ponto) || 60) / 100;
    el.classList.add("cx-progress-steps");
    if (o.corLinha) st.setProperty("--cx-pg-linha", o.corLinha); if (o.corProgresso) st.setProperty("--cx-pg-prog", o.corProgresso); if (o.corCard) st.setProperty("--cx-pg-card", o.corCard);
    el.insertAdjacentHTML("afterbegin", '<span class="cx-pg-trilho" aria-hidden="true"><i></i></span>');
    itens.forEach(function (li, i) { li.classList.add("cx-pg-etapa"); li.insertAdjacentHTML("afterbegin", '<span class="cx-pg-num" aria-hidden="true">' + String(i + 1).padStart(2, "0") + "</span>"); });
    var barra = el.querySelector(".cx-pg-trilho i");
    function atualizar() {
      raf = 0; var r = el.getBoundingClientRect(), y = innerHeight * ponto, p = poucoMov ? 1 : Math.min(1, Math.max(0, (y - r.top) / r.height));
      barra.style.transform = "scaleY(" + p.toFixed(4) + ")";
      itens.forEach(function (li) { var b = li.getBoundingClientRect(); li.classList.toggle("is-ativo", poucoMov || b.top + 24 < y); });
    }
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(atualizar); }, { passive: true }); addEventListener("resize", atualizar); atualizar();
  }
  function iniciar() { document.querySelectorAll('[data-cx="progress-steps"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
