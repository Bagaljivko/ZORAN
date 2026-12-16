/*
 * Zoran — pokreti u interfejsu (Cookbook: recipes/ui-motion-standards.md), u stilu „Stari priručnik“.
 * Klizni izbor (4), poništavanje (11), drži za potvrdu (2), dugme sa napretkom (6), tresenje na grešku (12),
 * brojevi koji se odbrojavaju (13). Sve radi i tastaturom; uz „smanji pokrete“ stanje se menja odmah.
 */
(function (koren) {
  'use strict';
  var upit = koren.matchMedia ? koren.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function mirno() { return !!(upit && upit.matches); }
  function ponovo(el, klasa) { el.classList.remove(klasa); void el.offsetWidth; el.classList.add(klasa); }

  // ------------------------------------------------------------------
  // 4 · Klizni izbor: oznaka klizi do izabrane opcije (segmentni izbori i kartice)
  // ------------------------------------------------------------------
  var grupe = [];
  function postaviOznaku(g) {
    var m = g._oznaka, inp = g.querySelector('input:checked');
    if (!m) return;
    if (!inp || !g.offsetWidth) { m.style.opacity = '0'; return; }
    var s = inp.nextElementSibling || inp.parentNode;
    var r = s.getBoundingClientRect(), gr = g.getBoundingClientRect();
    m.style.width = r.width + 'px';
    m.style.height = r.height + 'px';
    m.style.transform = 'translate(' + (r.left - gr.left - g.clientLeft) + 'px,' + (r.top - gr.top - g.clientTop) + 'px)';
    m.style.opacity = '1';
    if (!g._spremno) { void m.offsetWidth; g._spremno = true; g.classList.add('pokret-spremno'); }
  }
  function klizniIzbori(koren2) {
    Array.prototype.forEach.call((koren2 || document).querySelectorAll('.prekidac'), function (g) {
      if (g._oznaka) return;
      var m = document.createElement('span');
      m.className = 'pokret-oznaka';
      m.setAttribute('aria-hidden', 'true');
      g.appendChild(m); // na kraj, da :first-child i :nth-child na opcijama ostanu isti
      g._oznaka = m;
      g.classList.add('pokret-klizni');
      g.addEventListener('change', function () { postaviOznaku(g); });
      if (koren.ResizeObserver) new ResizeObserver(function () { postaviOznaku(g); }).observe(g);
      grupe.push(g);
      postaviOznaku(g);
    });
  }
  function osveziIzbore() { grupe.forEach(postaviOznaku); }

  var trake = [];
  function postaviTraku(nav) {
    var m = nav._oznaka, b = nav.querySelector('[aria-current="page"]');
    if (!m) return;
    if (!b || !nav.offsetWidth) { m.style.opacity = '0'; return; }
    var cilj = nav.classList.contains('donja-traka') ? (b.querySelector('span') || b) : b;
    var r = cilj.getBoundingClientRect(), nr = nav.getBoundingClientRect();
    m.style.width = r.width + 'px';
    m.style.transform = 'translate(' + (r.left - nr.left) + 'px,' + (r.bottom - nr.top - 2) + 'px)';
    m.style.opacity = '1';
    if (!nav._spremno) { void m.offsetWidth; nav._spremno = true; nav.classList.add('pokret-spremno'); }
  }
  function kartice(selektori) {
    Array.prototype.forEach.call(document.querySelectorAll(selektori), function (nav) {
      if (nav._oznaka) return;
      var m = document.createElement('span');
      m.className = 'pokret-traka';
      m.setAttribute('aria-hidden', 'true');
      nav.appendChild(m);
      nav._oznaka = m;
      nav.classList.add('pokret-kartice');
      if (koren.ResizeObserver) new ResizeObserver(function () { postaviTraku(nav); }).observe(nav);
      trake.push(nav);
    });
    trake.forEach(postaviTraku);
  }
  function osveziKartice() { trake.forEach(postaviTraku); }

  // ------------------------------------------------------------------
  // 11 · Poništi: promena odmah, traka 7 s sa „Poništi“ (Cookbook: snippets/undo-bar-soft-delete.md)
  // ------------------------------------------------------------------
  var ponistiStanje = null, traka = null, tajmerSkrivanja = 0;
  function trakaPonisti() {
    if (traka) return traka;
    traka = document.createElement('div');
    traka.id = 'pokret-ponisti';
    traka.className = 'pokret-ponisti';
    traka.setAttribute('role', 'status');
    traka.hidden = true;
    traka.innerHTML = '<span class="pokret-ponisti-tekst"></span><button type="button" class="pokret-ponisti-dugme">Poništi</button><i aria-hidden="true"></i>';
    traka.querySelector('button').addEventListener('click', vratiPoslednje);
    document.body.appendChild(traka);
    return traka;
  }
  function sakrijTraku() {
    if (!traka) return;
    traka.classList.remove('prikazana');
    document.documentElement.classList.remove('ima-ponisti');
    clearTimeout(tajmerSkrivanja);
    tajmerSkrivanja = setTimeout(function () { if (!traka.classList.contains('prikazana')) traka.hidden = true; }, mirno() ? 0 : 320);
  }
  /** Prikaži „Poništi“: vrati() vraća staro stanje, potvrdi() (neobavezno) se zove kad traka istekne, natpis menja „Poništi“. */
  function ponisti(poruka, vrati, potvrdi, natpis) {
    zavrsiPonisti();
    var t = trakaPonisti();
    t.querySelector('.pokret-ponisti-tekst').textContent = poruka;
    t.querySelector('.pokret-ponisti-dugme').textContent = natpis || 'Poništi';
    clearTimeout(tajmerSkrivanja);
    t.hidden = false;
    ponovo(t, 'prikazana');
    document.documentElement.classList.add('ima-ponisti');
    ponistiStanje = { vrati: vrati, potvrdi: potvrdi, tajmer: setTimeout(zavrsiPonisti, 7000) };
  }
  function zavrsiPonisti() {
    if (!ponistiStanje) return;
    var u = ponistiStanje; ponistiStanje = null; clearTimeout(u.tajmer);
    try { if (u.potvrdi) u.potvrdi(); } catch (e) { /* potvrda nije obavezna */ }
    sakrijTraku();
  }
  function vratiPoslednje() {
    if (!ponistiStanje) return;
    var u = ponistiStanje; ponistiStanje = null; clearTimeout(u.tajmer);
    sakrijTraku();
    u.vrati();
  }
  koren.addEventListener('pagehide', zavrsiPonisti);

  // ------------------------------------------------------------------
  // 2 · Drži za potvrdu (za radnju koja ne može da se poništi)
  // ------------------------------------------------------------------
  function drziZaPotvrdu(dugme, akcija, opcije) {
    opcije = opcije || {};
    var tekst = dugme.textContent.trim();
    dugme.classList.add('pokret-drzi');
    dugme.setAttribute('data-tekst', tekst);
    dugme.innerHTML = '<span>' + tekst.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</span>';
    var tajmer = 0, gotovo = false;
    function pocni() {
      if (gotovo) return;
      dugme.classList.add('drzi');
      tajmer = setTimeout(function () {
        gotovo = true;
        dugme.classList.remove('drzi');
        dugme.classList.add('potvrdjeno');
        if (opcije.posle) dugme.querySelector('span').textContent = opcije.posle;
        akcija();
      }, 1200);
    }
    function prekini() { clearTimeout(tajmer); dugme.classList.remove('drzi'); }
    dugme.addEventListener('pointerdown', function (e) { if (e.button === 0 || e.pointerType !== 'mouse') pocni(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { dugme.addEventListener(t, prekini); });
    dugme.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); pocni(); } });
    dugme.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); prekini(); } });
    dugme.addEventListener('click', function (e) { e.preventDefault(); });
    dugme.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  // ------------------------------------------------------------------
  // 6 · Dugme sa napretkom: procenat samo kad je napredak stvarno poznat, pa kvačica
  // ------------------------------------------------------------------
  function napredak(el, tekst) {
    var natpis = el.querySelector('.pn-tekst');
    if (!natpis) { natpis = document.createElement('span'); natpis.className = 'pn-tekst'; natpis.textContent = el.textContent.trim(); el.textContent = ''; el.appendChild(natpis); }
    var puni = el.querySelector('.pn-puni');
    if (!puni) { puni = document.createElement('span'); puni.className = 'pn-puni'; puni.setAttribute('aria-hidden', 'true'); el.insertBefore(puni, el.firstChild); }
    var izvorno = el._izvorno || (el._izvorno = natpis.textContent);
    clearTimeout(el._tajmer);
    el.classList.remove('pn-gotovo');
    el.classList.add('pokret-napredak', 'pn-u-toku', 'pn-bez-procenta');
    el.setAttribute('aria-busy', 'true');
    natpis.textContent = tekst;
    el.setAttribute('aria-label', tekst);
    puni.style.transform = '';
    function vrati() {
      el.classList.remove('pn-u-toku', 'pn-bez-procenta', 'pn-gotovo');
      el.removeAttribute('aria-busy'); el.removeAttribute('aria-label');
      natpis.textContent = izvorno; puni.style.transform = '';
    }
    return {
      procenat: function (p) {
        p = Math.max(0, Math.min(100, Math.round(p)));
        el.classList.remove('pn-bez-procenta');
        puni.style.transform = 'scaleX(' + (p / 100) + ')';
        natpis.textContent = tekst + ' ' + p + ' %';
        el.setAttribute('aria-label', tekst + ', ' + p + ' %');
      },
      gotovo: function (poruka) {
        el.classList.remove('pn-u-toku', 'pn-bez-procenta');
        el.classList.add('pn-gotovo');
        el.removeAttribute('aria-busy');
        natpis.textContent = '✓ ' + poruka;
        el.setAttribute('aria-label', poruka);
        ponovo(el, 'pn-gotovo');
        el._tajmer = setTimeout(vrati, 1600);
      },
      prekini: vrati
    };
  }

  // ------------------------------------------------------------------
  // 12 · Tresenje na grešku: samo kad se greška tek pojavi (posle izlaska iz polja ili slanja), nikad dok se kuca
  // ------------------------------------------------------------------
  function tresi(el) {
    if (!el) return;
    if (mirno()) { el.classList.remove('pokret-tresi'); return; }
    ponovo(el, 'pokret-tresi');
    el.addEventListener('animationend', function () { el.classList.remove('pokret-tresi'); }, { once: true });
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches('input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea')) return;
    setTimeout(function () {
      var sada = el.getAttribute('aria-invalid') === 'true';
      if (sada && !el._bilaGreska) tresi(el);
      el._bilaGreska = sada;
    }, 60);
  }, true);

  // ------------------------------------------------------------------
  // 13 · Broj se odbrojava do nove vrednosti (900 ms, usporava na kraju)
  // ------------------------------------------------------------------
  function rolaj(el, od, doVrednosti, format) {
    if (mirno() || !isFinite(od) || !isFinite(doVrednosti) || od === doVrednosti) { el.textContent = format(doVrednosti); return; }
    var t0 = 0, D = 900, kraj = format(doVrednosti);
    // čitač ekrana odmah dobija konačnu vrednost; brojanje je samo vizuelna kopija
    el.innerHTML = '';
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = kraj;
    var vid = document.createElement('span'); vid.setAttribute('aria-hidden', 'true'); vid.textContent = format(od);
    el.appendChild(sr); el.appendChild(vid);
    el.classList.add('pokret-rola');
    var token = el._rola = {};
    function korak(t) {
      if (el._rola !== token || !el.isConnected) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      if (k < 1) { vid.textContent = format(od + (doVrednosti - od) * e); requestAnimationFrame(korak); }
      else { el.textContent = kraj; el.classList.remove('pokret-rola'); }
    }
    requestAnimationFrame(korak);
  }

  koren.Pokret = {
    mirno: mirno,
    klizniIzbori: klizniIzbori,
    osveziIzbore: osveziIzbore,
    kartice: kartice,
    osveziKartice: osveziKartice,
    ponisti: ponisti,
    zavrsiPonisti: zavrsiPonisti,
    vratiPoslednje: vratiPoslednje,
    drziZaPotvrdu: drziZaPotvrdu,
    napredak: napredak,
    tresi: tresi,
    rolaj: rolaj
  };
})(window);
