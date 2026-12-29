"use strict";
(() => {
  const $ = (s, w = document) => w.querySelector(s), alle = (s) => [...document.querySelectorAll(s)];
  const wurzel = document.documentElement, windows = /Windows NT/.test(navigator.userAgent), leiste = $("#leiste"), knopf = $("#knopf");

  // Kein Windows-PC: statt des Downloads ein klarer Satz und ein Knopf, der den Link zum PC schickt
  if (!windows && knopf) {
    wurzel.classList.add("fern"); knopf.hidden = true; $(".fakten").hidden = true; $("#handy").hidden = false; $(".knopfbild")?.removeAttribute("href");
    const k = $("#leiste .knopf"); if (k) k.hidden = true;
    for (const b of alle(".teilen")) b.hidden = false;                             // derselbe Knopf steht am Schluss der Seite nochmals
  }
  const adresse = location.href.split("#")[0];
  for (const b of alle(".teilen")) {
    if (navigator.share) b.textContent = b.dataset.teilen;
    b.addEventListener("click", async () => {
      if (navigator.share) { try { await navigator.share({ title: document.title, url: adresse }); return; } catch (x) { if (x.name === "AbortError") return; } }
      try { await navigator.clipboard.writeText(adresse); }
      catch { const f = document.createElement("input"); f.value = adresse; document.body.append(f); f.select(); document.execCommand("copy"); f.remove(); }
      b.textContent = b.dataset.fertig;
    });
  }

  // Nach dem Klick auf Herunterladen: Hinweis oben rechts, dort zeigt der Browser den Download
  const danach = $("#danach");
  for (const k of alle("[data-laden],.knopfbild")) k.addEventListener("click", () => { if (danach && k.hasAttribute("href")) danach.hidden = false; });
  danach?.addEventListener("click", (e) => { if (e.target.closest("a,button")) danach.hidden = true; });

  // Der Tag als Film: Die Bilder stehen still und blenden ineinander, die Sonne wandert auf der Zeitlinie mit
  const weg = $("#leiste-weg"), los = $("#los"), film = $("#tag"), buehne = $(".leinwand"), szenen = alle(".film .szene"), tagLauf = $("#tageslauf"), ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  const uhr = szenen.map((s) => { const z = $(".zeit", s)?.textContent.split(":"); return z ? +z[0] + +z[1] / 60 : null; });
  const von = Math.min(...uhr.filter((x) => x !== null)), bis = Math.max(...uhr.filter((x) => x !== null)), ort = uhr.map((u) => (u === null ? 0 : (u - von) / (bis - von || 1)));
  const zeiten = alle("#tageslauf a"); zeiten.forEach((a, i) => a.parentElement.style.setProperty("--t", ort[i + 1]));
  film.style.setProperty("--bilder", szenen.length);
  let jetzt = -1, heldWeg = false, imFilm = false, wartet = false;
  const kino = () => wurzel.classList.contains("kino");
  const stelle = (i) => film.offsetTop + (kino() ? (film.offsetHeight - buehne.offsetHeight) * (i + .5) / szenen.length : szenen[i].offsetTop);

  // Neue Bilder tauchen beim Hereinfahren aus der Nacht auf, so gibt es keine harte Kante; der Brief blendet einmal auf
  const tore = alle(".auftakt, .bord .szene, .schluss"), brief = $(".brief");
  function blende(h) {
    for (const s of tore) {
      const r = s.getBoundingClientRect(), a = kino() && r.height ? Math.min(1, Math.max(0, (h - r.top) / Math.min(h * .96, r.height))) : 1, w = a.toFixed(3);
      if (s.dataset.auf !== w) { s.dataset.auf = w; $(".voll", s).style.setProperty("--auf", w); }
    }
    if (brief.getBoundingClientRect().top < h * .55) brief.classList.add("da");
  }
  function zeige() {
    wartet = false;
    const r = film.getBoundingClientRect(), h = innerHeight, n = szenen.length;
    blende(h);
    let f;                                                                        // 0..n: wo im Film
    if (kino()) f = Math.min(.9999, Math.max(0, -r.top / Math.max(1, r.height - buehne.offsetHeight))) * n;
    else f = Math.min(n - .0001, Math.max(0, (h * .5 - r.top) / (r.height / n)));
    const i = Math.floor(f);
    if (i !== jetzt) {
      jetzt = i;
      szenen.forEach((s, k) => { s.classList.toggle("nah", Math.abs(k - i) < 2); s.classList.toggle("da", k === i); });
      zeiten.forEach((a, k) => (k === i - 1 ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    }
    const m = Math.min(n - 1, Math.max(0, f - .5)), a = Math.floor(m), b = Math.min(n - 1, a + 1), p = ort[a] + (ort[b] - ort[a]) * (m - a);
    tagLauf.style.setProperty("--p", p.toFixed(4)); tagLauf.style.setProperty("--hoehe", (54 - 92 * Math.sin(Math.PI * p)).toFixed(1) + "%");
    imFilm = r.top < h * .4 && r.bottom > h * .55;
    tagLauf.classList.toggle("da", imFilm); tagLauf.inert = !imFilm;
    if (weg) { const l = los.getBoundingClientRect(); weg.classList.toggle("da", !imFilm && (l.top > h * .7 || l.bottom < h * .3)); }      // vor und nach dem Film steht dort der Weg zu den drei Schritten
    leistenStand();
  }
  function leistenStand() {
    const da = heldWeg && (imFilm || !!$("#leiste .knopf:not([hidden])"));
    leiste.classList.toggle("da", da); leiste.inert = !da;
  }
  function art() { wurzel.classList.toggle("kino", !ruhig.matches && innerHeight > 300); jetzt = -1; zeige(); }
  ruhig.addEventListener("change", art);
  const melde = () => { if (!wartet) { wartet = true; requestAnimationFrame(zeige); } };
  addEventListener("scroll", melde, { passive: true }); addEventListener("resize", melde);
  zeiten.forEach((a, k) => a.addEventListener("click", (e) => { if (!kino()) return; e.preventDefault(); scrollTo({ top: stelle(k + 1), behavior: "smooth" }); }));

  // Die Leiste kommt, sobald der grosse Knopf aus dem Bild ist: Es ist immer genau ein Knopf zu sehen
  const desktopLogo = $(".schritt-3 i img"), wortmarke = $(".leiste-name");
  if (desktopLogo && wortmarke) {
    let sicht;
    function beobachteLogo() {
      sicht?.disconnect();
      sicht = new IntersectionObserver(([e]) => {
        wortmarke.classList.toggle("mit-symbol", e.isIntersecting && e.intersectionRatio >= .5);
      }, {rootMargin: `0px 0px -${leiste.offsetHeight}px 0px`, threshold: .5});
      sicht.observe(desktopLogo);
    }
    beobachteLogo();
    if ("ResizeObserver" in window) new ResizeObserver(beobachteLogo).observe(leiste);
  }
  const ziel = $("#laden");
  if (ziel) new IntersectionObserver(([e]) => { heldWeg = !e.isIntersecting && e.boundingClientRect.top < innerHeight / 2; leistenStand(); }).observe(ziel);
  art();

  // Bilder gross ansehen: blättern mit den Pfeilen, am Handy mit dem Finger; danach geht es beim angesehenen Bild weiter
  const d = $("#gross"), gross = $("img", d), stills = alle(".band a"); let bild = 0, finger = null;
  const lege = (i) => {
    bild = (i + stills.length) % stills.length; const a = stills[bild], g = $("img", a);
    gross.removeAttribute("srcset"); gross.sizes = "min(100vw, 170vh)"; gross.src = a.href; gross.srcset = g.srcset; gross.alt = g.alt; $("p", d).textContent = $("p", a.parentElement).textContent;
  };
  stills.forEach((a, i) => a.addEventListener("click", (e) => { if (!d.showModal || e.ctrlKey || e.shiftKey || e.metaKey) return; e.preventDefault(); lege(i); d.showModal(); }));
  $("#gross-weiter").addEventListener("click", () => lege(bild + 1));
  $("#gross-zurueck").addEventListener("click", () => lege(bild - 1));
  $("#gross-zu").addEventListener("click", () => d.close());
  d.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") lege(bild + 1); else if (e.key === "ArrowLeft") lege(bild - 1); });
  d.addEventListener("touchstart", (e) => { finger = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  d.addEventListener("touchend", (e) => {
    if (!finger || e.touches.length) return;
    const x = e.changedTouches[0].clientX - finger.clientX, y = e.changedTouches[0].clientY - finger.clientY; finger = null;
    if (Math.abs(x) > 50 && Math.abs(x) > 1.5 * Math.abs(y)) lege(bild + (x < 0 ? 1 : -1));
  });
  d.addEventListener("close", () => { gross.removeAttribute("srcset"); gross.removeAttribute("src"); stills[bild].focus(); });
})();
