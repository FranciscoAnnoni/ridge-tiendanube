/* PROTOTIPO — descartable. 3 opciones para el botón "Ver" del listado.
 * ?ver=1 Verde pino · ?ver=2 Con moño · ?ver=3 Cartel de luces. ← → para cambiar. */
(function () {
  var K = ["1", "2", "3"], N = { 1: "Verde pino", 2: "Con moño", 3: "Cartel de luces" };
  var q = new URLSearchParams(location.search).get("ver");
  var v = K.indexOf(q) >= 0 ? q : localStorage.getItem("vv") || "1";
  localStorage.setItem("vv", v);
  document.documentElement.classList.add("vv-" + v);
  function go(d) {
    var k = K[(K.indexOf(v) + d + 3) % 3]; localStorage.setItem("vv", k);
    var u = new URL(location.href); u.searchParams.set("ver", k); location.replace(u);
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div"); b.className = "vv-bar";
    b.innerHTML = '<button type="button" data-d="-1">←</button><span>Botón Ver · <b>' + v + "</b> " + N[v] + ' <small>(' + v + '/3)</small></span><button type="button" data-d="1">→</button>';
    b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) go(Number(x.dataset.d)); });
    document.body.appendChild(b);
  });
  addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1);
  });
})();
