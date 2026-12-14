(function () {
  // $10K Weekly Raffle. Resets every Friday 21:00 UTC, geo-independent.
  // Shows days normally; on raffle day (Friday before 21:00 UTC) shows hours.
  function raffleLabel() {
    var now = new Date();
    var dow = now.getUTCDay();    // 0=Sun … 5=Fri … 6=Sat
    var h = now.getUTCHours();

    if (dow === 5 && h < 21) {
      var target = new Date(now);
      target.setUTCHours(21, 0, 0, 0);
      var hrs = Math.ceil((target - now) / 3600000);
      return hrs + "h";
    }

    var daysAway = (dow === 5) ? 7 : ((5 - dow + 7) % 7);
    return daysAway + "d";
  }

  function decorate() {
    try {
      var link = document.querySelector("a.submenu-link.weekly-raffle-deco") ||
        Array.prototype.find.call(
          document.querySelectorAll("a.submenu-link"),
          function (a) { return /raffle/i.test(a.textContent); }
        );
      if (!link) return;
      link.classList.add("weekly-raffle-deco");

      Array.prototype.slice.call(link.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim()) n.remove();
      });

      if (!link.querySelector(".rf-label")) {
        var lbl = document.createElement("span");
        lbl.className = "rf-label";
        lbl.innerHTML =
          '<span class="rf-amount">$10K</span>' +
          '<span class="rf-sub">Weekly Raffle</span>';
        link.appendChild(lbl);
      }

      var badge = link.querySelector(".rf-days");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "rf-days";
        link.appendChild(badge);
      }

      var t = raffleLabel();
      if (badge.textContent !== t) badge.textContent = t;
    } catch (e) {}
  }

  decorate();
  if (window.__raffleTimer) clearInterval(window.__raffleTimer);
  window.__raffleTimer = setInterval(decorate, 1500);
}());