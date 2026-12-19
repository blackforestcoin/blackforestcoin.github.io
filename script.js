(function () {
  "use strict";
  var cfg = window.KUCKU || (typeof KUCKU !== "undefined" ? KUCKU : {});
  var NS = "http://www.w3.org/2000/svg";

  /* ---------- fill in config values ---------- */
  function setLink(id, url) {
    var el = document.getElementById(id);
    if (!el) return;
    if (url && /^https:\/\//.test(url)) {
      el.href = url;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    } else {
      el.classList.add("disabled");
      el.removeAttribute("href");
      el.title = el.getAttribute("data-missing") || "coming soon";
    }
  }
  setLink("btn-pump", cfg.pumpFunLink);
  setLink("btn-x", cfg.xLink);
  setLink("btn-x2", cfg.xLink);
  setLink("btn-tg", cfg.telegramLink);
  setLink("btn-tg2", cfg.telegramLink);

  var ca = document.getElementById("ca");
  var copyBtn = document.getElementById("copy");
  if (cfg.contractAddress) {
    ca.textContent = cfg.contractAddress;
    copyBtn.hidden = false;
    copyBtn.addEventListener("click", function () {
      navigator.clipboard.writeText(cfg.contractAddress).then(function () {
        copyBtn.textContent = "Copied";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1500);
      });
    });
  }
  if (cfg.launchText) document.getElementById("launch-text").textContent = cfg.launchText;
  if (cfg.devBuySol) {
    document.getElementById("devbuy").textContent =
      cfg.devBuySol + " SOL" + (cfg.devBuyPercent ? " = " + cfg.devBuyPercent + "% of supply" : "");
  }
  if (cfg.devWallet) document.getElementById("devwallet").textContent = cfg.devWallet;

  /* ---------- foundling picture: hide the frame until the image exists ---------- */
  var fImg = document.getElementById("foundling-img");
  if (fImg) {
    var hideF = function () { document.getElementById("foundling").classList.add("noimg"); };
    if (fImg.complete && fImg.naturalWidth === 0) hideF();
    fImg.addEventListener("error", hideF);
  }

  /* ---------- forest silhouettes ---------- */
  var seed = 7;
  function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  var forest = document.getElementById("forest");
  if (forest) {
    var W = 1600, H = 800;
    forest.setAttribute("viewBox", "0 0 " + W + " " + H);
    var layers = [
      { base: 330, hill: 70, size: 55, gap: 26, color: "#5d6468" },
      { base: 450, hill: 60, size: 75, gap: 34, color: "#3a4544" },
      { base: 580, hill: 45, size: 100, gap: 44, color: "#1c2723" },
      { base: 700, hill: 30, size: 140, gap: 60, color: "#0a110d" }
    ];
    layers.forEach(function (L, i) {
      var phase = rand() * 6;
      function ground(x) {
        return L.base - Math.sin(x / 260 + phase) * L.hill - Math.sin(x / 90 + phase * 2) * L.hill * 0.25;
      }
      var d = "M0 " + H + " L0 " + ground(0).toFixed(1);
      for (var x = 0; x <= W; x += 20) d += " L" + x + " " + ground(x).toFixed(1);
      d += " L" + W + " " + H + " Z";
      for (var t = -20; t < W + 40; t += L.gap * (0.6 + rand() * 0.8)) {
        var s = L.size * (0.6 + rand() * 0.6);
        var gy = ground(t) + 6;
        var w = s * 0.32;
        // fir: three stacked tiers
        d += " M" + t + " " + (gy - s);
        d += " L" + (t + w * 0.6) + " " + (gy - s * 0.62) + " L" + (t + w * 0.3) + " " + (gy - s * 0.62);
        d += " L" + (t + w * 0.85) + " " + (gy - s * 0.3) + " L" + (t + w * 0.45) + " " + (gy - s * 0.3);
        d += " L" + (t + w) + " " + gy + " L" + (t - w) + " " + gy;
        d += " L" + (t - w * 0.45) + " " + (gy - s * 0.3) + " L" + (t - w * 0.85) + " " + (gy - s * 0.3);
        d += " L" + (t - w * 0.3) + " " + (gy - s * 0.62) + " L" + (t - w * 0.6) + " " + (gy - s * 0.62) + " Z";
      }
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", L.color);
      forest.appendChild(p);
      if (i < layers.length - 1) {
        var mist = document.createElementNS(NS, "rect");
        mist.setAttribute("x", 0); mist.setAttribute("y", L.base - 10);
        mist.setAttribute("width", W); mist.setAttribute("height", 120);
        mist.setAttribute("fill", "#e9dfc8"); mist.setAttribute("opacity", 0.08);
        forest.appendChild(mist);
      }
    });
    // rock with a lone wanderer above the sea of fog
    var rock = document.createElementNS(NS, "path");
    rock.setAttribute("d", "M560 800 L600 690 Q650 650 700 640 L760 612 Q800 600 830 606 L880 628 Q930 640 960 668 L1010 720 L1040 800 Z");
    rock.setAttribute("fill", "#070c09");
    forest.appendChild(rock);
    var man = document.createElementNS(NS, "g");
    man.setAttribute("transform", "translate(800 606) scale(0.62)");
    man.setAttribute("fill", "#070c09");
    man.innerHTML =
      '<path d="M-14 0 L-10 -48 L-20 -54 L-18 -96 Q0 -112 18 -96 L22 -56 L10 -48 L14 0 L6 0 L0 -44 L-6 0 Z"/>' +
      '<circle cx="0" cy="-118" r="11"/>' +
      '<path d="M-12 -122 Q0 -136 12 -122 Z"/>' +
      '<path d="M18 -80 L34 0" stroke="#070c09" stroke-width="4"/>';
    forest.appendChild(man);
  }

  /* ---------- cuckoo ---------- */
  var clock = document.getElementById("clock");
  var bubble = document.getElementById("bubble");
  var busy = false;
  function call() {
    if (busy) return;
    busy = true;
    clock.classList.add("calling");
    if (window.kuckuSound) window.kuckuSound();
    bubble.classList.add("show");
    setTimeout(function () {
      clock.classList.remove("calling");
      bubble.classList.remove("show");
      setTimeout(function () { busy = false; }, 400);
    }, 1600);
  }
  clock.addEventListener("click", call);
  setTimeout(call, 1500);
  setInterval(call, 20000);
})();
