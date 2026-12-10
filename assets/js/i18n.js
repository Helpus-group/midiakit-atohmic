/* Atohmic · PT / EN
   O português fica escrito no HTML; o inglês vai no próprio elemento:
     data-en="..."            troca o conteúdo (innerHTML)
     data-en-alt / data-en-aria-label / data-en-href / data-en-title   trocam o atributo
   A escolha fica salva (localStorage) e também pode vir na URL: ?lang=en ou ?lang=pt.
   Roda depois dos componentes da biblioteca: eles copiam os atributos ao montar, então a troca alcança tudo. */
(function () {
  "use strict";
  var CHAVE = "atohmic-lang", ATRS = ["alt", "aria-label", "href", "title"];
  var raiz = document.documentElement;

  function aplicar(l) {
    var en = l === "en";
    raiz.lang = en ? "en" : "pt-BR";
    raiz.setAttribute("data-idioma", en ? "en" : "pt");
    document.querySelectorAll("[data-en]").forEach(function (el) {
      if (el.dataset.pt === undefined) el.dataset.pt = el.innerHTML;
      el.innerHTML = en ? el.dataset.en : el.dataset.pt;
    });
    ATRS.forEach(function (a) {
      document.querySelectorAll("[data-en-" + a + "]").forEach(function (el) {
        var guardado = "data-pt-" + a;
        if (!el.hasAttribute(guardado)) el.setAttribute(guardado, el.getAttribute(a) || "");
        el.setAttribute(a, en ? el.getAttribute("data-en-" + a) : el.getAttribute(guardado));
      });
    });
    // títulos verticais dos progress-cards vêm do h3 (copiados como texto)
    document.querySelectorAll(".cx-pc-card").forEach(function (c) {
      var v = c.querySelector(".cx-pc-vertical"), h = c.querySelector(".cx-pc-corpo h3");
      if (v && h) v.textContent = h.textContent;
    });
    document.querySelectorAll(".idioma [data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === (en ? "en" : "pt")); });
    document.title = en ? "Atohmic · Media kit · Psytrance" : "Atohmic · Mídia kit · Psytrance";
    try { localStorage.setItem(CHAVE, en ? "en" : "pt"); } catch (e) {}
    window.dispatchEvent(new CustomEvent("idioma", { detail: en ? "en" : "pt" }));
  }

  window.Idioma = {
    atual: function () { return raiz.getAttribute("data-idioma") === "en" ? "en" : "pt"; },
    t: function (pt, en) { return window.Idioma.atual() === "en" ? en : pt; },
    definir: aplicar
  };

  document.querySelectorAll(".idioma [data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { aplicar(b.dataset.lang); });
  });
  aplicar(window.Idioma.atual());
})();
