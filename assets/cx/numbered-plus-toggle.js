/* Numbered Plus Toggle
   Uso:
   <div data-cx="numbered-plus-toggle" data-fundo="assets/img/foto.webp">
     <div data-item><h3>Bio</h3><p>Texto...</p></div>
     <div data-item><h3>Residências</h3><p>...</p></div>
   </div>
   Opções: data-fundo (foto do card), data-inicial (0; -1 = tudo fechado), data-varios (sim = vários abertos). */
(function () {
  var n = 0;
  function preparar(el) {
    var id = "cx-npt-" + (++n), varios = el.dataset.varios === "sim";
    var fontes = Array.from(el.querySelectorAll(":scope > [data-item]"));
    el.classList.add("cx-numbered-plus-toggle");
    if (el.dataset.fundo) el.style.setProperty("--cx-npt-fundo", "url('" + el.dataset.fundo + "')");
    var itens = fontes.map(function (f, i) {
      var h = f.querySelector("h1,h2,h3,h4,h5,h6");
      var corpo = Array.from(f.children).filter(function (c) { return c !== h; }).map(function (c) { return c.outerHTML; }).join("");
      var it = document.createElement("div"); it.className = "cx-npt-item";
      it.innerHTML = '<button type="button" class="cx-npt-cab" aria-expanded="false" aria-controls="' + id + i + '">' +
        '<span class="cx-npt-num">' + String(i + 1).padStart(2, "0") + "</span><span>" + (h ? h.innerHTML : "Item " + (i + 1)) + '</span><span class="cx-npt-ico" aria-hidden="true"></span></button>' +
        '<div class="cx-npt-painel" id="' + id + i + '" role="region"><div><div class="cx-npt-corpo">' + corpo + "</div></div></div>";
      return it;
    });
    el.replaceChildren.apply(el, itens);
    function definir(i, aberto) {
      itens.forEach(function (it, k) {
        var sim = k === i ? aberto : (varios ? it.classList.contains("is-aberto") : false);
        it.classList.toggle("is-aberto", sim);
        it.querySelector(".cx-npt-cab").setAttribute("aria-expanded", sim);
      });
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".cx-npt-cab"); if (!b) return;
      var i = itens.indexOf(b.parentElement);
      definir(i, !itens[i].classList.contains("is-aberto"));
    });
    var ini = parseInt(el.dataset.inicial, 10); if (isNaN(ini)) ini = 0;
    if (ini >= 0 && itens[ini]) definir(ini, true);
  }
  function iniciar() { document.querySelectorAll('[data-cx="numbered-plus-toggle"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
