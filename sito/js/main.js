/* Tap · Gruppo RanocchIA — interazioni del sito (vanilla JS, nessuna libreria)
   Tutto è miglioramento progressivo: senza JS, o con il movimento ridotto,
   ogni contenuto è già visibile nel suo stato finale. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = window.matchMedia('(min-width: 901px)');
  const fineMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => reduceMQ.matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const scrollBehavior = () => (reduced() ? 'auto' : 'smooth');
  const hasIO = 'IntersectionObserver' in window;
  const onMQ = (mq, fn) => (mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Animazioni guidate dallo scroll: se mancano, qui sotto c'è la riserva con IntersectionObserver
  const sda = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  doc.classList.add(sda ? 'sda' : 'no-sda');

  // Un solo ciclo per lo scroll: ogni modulo aggiunge il suo lavoro
  const jobs = [];
  let ticking = false;
  const runJobs = () => { ticking = false; jobs.forEach((fn) => fn()); };
  const requestJobs = () => { if (!ticking) { ticking = true; requestAnimationFrame(runJobs); } };
  let refreshScrollies = () => {};

  /* ------------------------------------------------------------
     1. Hero: coreografia d'apertura (una volta, interrompibile)
     ------------------------------------------------------------ */
  const hero = $('[data-hero]');
  const endIntro = (() => {
    if (!doc.classList.contains('intro')) return () => {};
    const t0 = typeof window.__tapIntro === 'number' ? window.__tapIntro : performance.now();
    // la battitura parte a 0,8 s (0,5 s su schermi stretti, dove la goccia iniziale non c'è)
    const T_TYPE = desktopMQ.matches ? 800 : 500;
    const typeEl = $('[data-type]');
    const ask = $('[data-ask]');
    const original = typeEl ? typeEl.textContent : '';
    const stops = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    const timers = [];
    let raf = 0;
    let done = false;

    const onScrollEnd = () => { if (window.scrollY > 2) end(); };
    function end() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      stops.forEach((ev) => window.removeEventListener(ev, end, true));
      window.removeEventListener('scroll', onScrollEnd);
      if (typeEl && typeEl.querySelector('.ch')) typeEl.textContent = original;
      if (ask) ask.classList.add('is-typed');
      doc.classList.remove('intro', 'js-typing');   // stato finale, subito
    }

    // Scroll, rotellina, tocco, clic o tasto: si salta alla fine
    stops.forEach((ev) => window.addEventListener(ev, end, { capture: true, passive: true }));
    window.addEventListener('scroll', onScrollEnd, { passive: true });
    if (window.scrollY > 40) { end(); return end; }

    let endAt = T_TYPE + 1700;      // ≈ 2,5 s in tutto
    timers.push(setTimeout(end, Math.max(0, t0 + endAt - performance.now())));

    try {
      // Battitura carattere per carattere solo se il CSS non ha già mostrato il testo
      if (typeEl && ask && performance.now() - t0 < T_TYPE - 60) {
        const chars = Array.from(original);
        const times = [];
        let acc = T_TYPE;
        chars.forEach((c, i) => { times.push(acc); acc += 9 + ((i * 7) % 5) * 1.5 + (/\s/.test(c) ? 6 : 0); });
        const caret0 = document.createElement('span');
        caret0.className = 'ch-start is-caret';
        const spans = chars.map((c) => {
          const s = document.createElement('span');
          s.className = 'ch';
          s.textContent = c;
          return s;
        });
        typeEl.replaceChildren(caret0, ...spans);
        doc.classList.add('js-typing');

        let shown = 0;
        let caret = caret0;
        const step = (now) => {
          const t = now - t0;
          while (shown < spans.length && t >= times[shown]) spans[shown++].classList.add('on');
          const c = shown ? spans[shown - 1] : caret0;
          if (c !== caret) { caret.classList.remove('is-caret'); c.classList.add('is-caret'); caret = c; }
          if (shown < spans.length) raf = requestAnimationFrame(step);
          else timers.push(setTimeout(() => ask.classList.add('is-typed'), 120));
        };
        raf = requestAnimationFrame(step);

        // fine: badge e numero che rotola (≈ 0,8 s) dopo l'ultima lettera
        const typedEnd = acc + 120 + 800;
        if (typedEnd > endAt) {
          endAt = typedEnd;
          clearTimeout(timers.shift());
          timers.push(setTimeout(end, Math.max(0, t0 + endAt - performance.now())));
        }
      }
    } catch (e) {
      end();
    }
    return end;
  })();
  onMQ(reduceMQ, () => { if (reduced()) endIntro(); });

  /* ------------------------------------------------------------
     2. Hero: profondità con il puntatore (solo mouse) e con lo scroll
     ------------------------------------------------------------ */
  const scene = $('.scene');
  if (hero && scene) {
    let tx = 0, ty = 0, cx = 0, cy = 0, praf = 0;
    const paint = () => {
      scene.style.setProperty('--px', cx.toFixed(3));
      scene.style.setProperty('--py', cy.toFixed(3));
    };
    const frame = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (Math.abs(tx - cx) < 0.002 && Math.abs(ty - cy) < 0.002) { cx = tx; cy = ty; praf = 0; }
      else praf = requestAnimationFrame(frame);
      paint();
    };
    const kick = () => { if (!praf) praf = requestAnimationFrame(frame); };
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !fineMQ.matches || reduced()) return;
      const r = hero.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      kick();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
    onMQ(reduceMQ, () => {
      if (!reduced()) return;
      cancelAnimationFrame(praf);
      praf = 0; tx = ty = cx = cy = 0;
      paint();
    });

    // Riserva per i browser senza animation-timeline: la stessa curva "exit" della view-timeline
    if (!sda) {
      const headerEl = $('[data-header]');
      jobs.push(() => {
        if (!fineMQ.matches || reduced()) return;
        const r = hero.getBoundingClientRect();
        const hh = headerEl ? headerEl.offsetHeight : 68;
        const range = window.innerHeight - hh;
        if (range <= 0) return;
        hero.style.setProperty('--hp', clamp((window.innerHeight - r.bottom) / range, 0, 1).toFixed(4));
      });
    }
  }

  /* ------------------------------------------------------------
     3. Pillola-stagno: il livello dell'acqua = percentuale di lettura
     ------------------------------------------------------------ */
  const header = $('[data-header]');
  const pond = $('[data-pond]');
  const pondPct = $('[data-pond-pct]');
  const pondShort = $('[data-pond-short]');

  // "al 62%", ma "allo 0%", "all'1%", "all'8%", "all'11%", "all'80%"…"all'89%"
  const alPct = (n) => {
    if (n === 0) return 'allo 0%';
    if (n === 1 || n === 8 || n === 11 || (n >= 80 && n <= 89)) return "all'" + n + '%';
    return 'al ' + n + '%';
  };
  let lastPct = -1;
  let moveTimer = 0;

  jobs.push(() => {
    const max = doc.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    const p = max > 0 ? clamp(y / max, 0, 1) : 0;
    const pct = Math.round(p * 100);
    if (pond) {
      pond.style.setProperty('--level', p.toFixed(4));
      if (pct !== lastPct) {
        if (pondPct) pondPct.textContent = 'Stagno ' + alPct(pct);
        if (pondShort) pondShort.textContent = pct + '%';
        lastPct = pct;
      }
    }
    if (header) header.classList.toggle('is-scrolled', y > 8);
  });

  // Torna in cima (pillola, logo, "Torna su")
  const main = $('#contenuto');
  $$('a[href="#inizio"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      if (main) main.focus({ preventScroll: true });
    });
  });

  /* ------------------------------------------------------------
     4. Menu mobile
     ------------------------------------------------------------ */
  const toggle = $('.nav-toggle');
  const menu = $('#nav-menu');
  if (toggle && menu) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('is-open') && !e.target.closest('.site-nav')) setMenu(false);
    });
    onMQ(window.matchMedia('(min-width: 1200px)'), (e) => { if (e.matches) setMenu(false); });
  }

  /* ------------------------------------------------------------
     5. Sezione attiva nella navigazione
     ------------------------------------------------------------ */
  const navLinks = $$('.nav-links a');
  if (hasIO && navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const clear = () => navLinks.forEach((a) => a.removeAttribute('aria-current'));
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        clear();
        const link = byId.get(en.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) navIO.observe(s); });
    if (hero) navIO.observe(hero);
  }

  /* ------------------------------------------------------------
     6. Comparsa morbida: 600 ms, sfalsata di 70 ms tra gli elementi
        che entrano insieme
     ------------------------------------------------------------ */
  const reveals = $$('.reveal');
  if (hasIO && !reduced()) {
    const revealIO = new IntersectionObserver((entries) => {
      let i = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.style.setProperty('--i', String(i++));
        el.classList.add('is-in');
        revealIO.unobserve(el);
        // dopo la comparsa il ritardo non deve frenare altri passaggi (es. il pilastro attivo)
        setTimeout(() => el.style.removeProperty('--i'), 1300);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach((el) => revealIO.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ------------------------------------------------------------
     7. Il problema: il 94% conta da 0 e l'acqua riempie le cifre
     ------------------------------------------------------------ */
  const countEl = $('[data-count]');
  if (countEl && hasIO && !reduced()) {
    const digits = $('.stat__digits', countEl);
    const target = digits ? parseInt(digits.textContent, 10) : NaN;
    const r0 = countEl.getBoundingClientRect();
    const alreadyVisible = r0.top < window.innerHeight && r0.bottom > 0;
    if (!isNaN(target) && !alreadyVisible) {
      const fx = document.createElement('span');
      fx.className = 'count-fx';
      fx.setAttribute('aria-hidden', 'true');
      const layer = (mod) => '<span class="count-fx__layer count-fx__layer--' + mod + '"><span class="count-fx__d">0</span><span class="stat__unit">%</span></span>';
      fx.innerHTML = layer('empty') + layer('full');
      fx.style.setProperty('--lvl', '0');
      countEl.append(fx);
      countEl.classList.add('is-counting');
      const ds = $$('.count-fx__d', fx);
      // le cifre restano allineate a destra nella stessa larghezza del "94": il % non si muove
      const fit = () => { const w = digits.getBoundingClientRect().width; ds.forEach((d) => { d.style.width = w + 'px'; }); };
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

      const countIO = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        countIO.disconnect();
        fit();
        const start = performance.now();
        const dur = 1600;
        let last = 0;
        const step = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const e = 1 - Math.pow(1 - t, 3);
          const n = Math.round(target * e);
          if (n !== last) { ds.forEach((d) => { d.textContent = String(n); }); last = n; }
          fx.style.setProperty('--lvl', e.toFixed(3));
          if (t < 1) requestAnimationFrame(step);
          else { fx.remove(); countEl.classList.remove('is-counting'); }
        };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      countIO.observe(countEl);
    }
  }

  /* ------------------------------------------------------------
     8. Racconto con lo scroll (desktop): Come funziona e i tre task.
        La schermata attiva è quella dell'ultimo passo che ha superato
        metà schermo; quella nuova entra in dissolvenza sopra la vecchia.
     ------------------------------------------------------------ */
  const scrollies = [];
  const story = $('[data-story]');
  if (story) {
    const pillars = $$('.pillar', story);
    const steps = $$('.story__steps li', story);
    scrollies.push({
      root: story,
      line: 0.4,                  // le schede stanno in alto accanto alla cornice: si cambia un po' prima
      triggers: $$('[data-shot]', story),
      shots: $$('.story__screen .shot', story),
      mark(trig) {
        const pi = trig ? pillars.indexOf(trig.closest('.pillar')) : -1;
        pillars.forEach((el, k) => el.classList.toggle('is-current', k === pi));
        steps.forEach((el, k) => el.classList.toggle('is-on', k === Math.max(0, pi)));
      }
    });
  }
  $$('[data-scrolly-root]').forEach((root) => {
    scrollies.push({
      root,
      triggers: $$('[data-shot]', root),
      shots: $$('.scrolly .shot', root),
      mark(trig, prev) {
        if (prev) prev.classList.remove('is-current');
        if (trig) trig.classList.add('is-current');
      }
    });
  });

  if (scrollies.length) {
    scrollies.forEach((s) => {
      s.cur = Math.max(0, s.shots.findIndex((el) => el.classList.contains('is-active')));
      s.trig = null;
      s.timer = 0;
    });

    const showShot = (s, i) => {
      const next = s.shots[i];
      const prev = s.shots[s.cur];
      if (!next || next === prev) return;
      s.shots.forEach((el) => { if (el !== prev && el !== next) el.classList.remove('is-prev', 'is-active', 'is-zoomed'); });
      if (next.classList.contains('is-prev')) {
        // torna indietro: riparte da trasparente, così la dissolvenza si vede anche all'indietro
        next.style.transition = 'none';
        next.classList.remove('is-prev');
        void next.offsetWidth;
        next.style.transition = '';
      }
      if (prev) { prev.classList.remove('is-active'); prev.classList.add('is-prev'); }
      next.classList.add('is-active');
      s.cur = i;
      clearTimeout(s.timer);
      s.timer = setTimeout(() => { if (prev && s.shots[s.cur] !== prev) prev.classList.remove('is-prev', 'is-zoomed'); }, 800);
    };

    const update = (s) => {
      if (!desktopMQ.matches || s.root.closest('[hidden]')) return;
      const line = window.innerHeight * (s.line || 0.5);
      let trig = null;
      s.triggers.forEach((t) => { if (t.getBoundingClientRect().top < line) trig = t; });
      if (trig !== s.trig) { s.mark(trig, s.trig); s.trig = trig; }
      showShot(s, trig ? Number(trig.dataset.shot) || 0 : 0);
      // il dettaglio si ingrandisce solo quando il racconto è partito (il primo passo ha superato la linea)
      const cur = s.shots[s.cur];
      if (cur) cur.classList.toggle('is-zoomed', !!trig);
    };
    const reset = (s) => { s.mark(null, s.trig); s.trig = null; s.shots.forEach((el) => el.classList.remove('is-zoomed')); };

    const near = new Set();
    if (hasIO) {
      const nearIO = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          const s = scrollies.find((x) => x.root === en.target);
          if (!s) return;
          if (en.isIntersecting) { near.add(s); update(s); } else near.delete(s);
        });
      }, { rootMargin: '30% 0px 30% 0px' });
      scrollies.forEach((s) => nearIO.observe(s.root));
    } else {
      scrollies.forEach((s) => near.add(s));
    }
    jobs.push(() => near.forEach(update));
    refreshScrollies = () => scrollies.forEach(update);
    onMQ(desktopMQ, () => { if (desktopMQ.matches) refreshScrollies(); else scrollies.forEach(reset); });
  }

  /* ------------------------------------------------------------
     9. Percorso (desktop): la rana salta di ninfea in ninfea
        seguendo la scheda che si sta leggendo
     ------------------------------------------------------------ */
  const journey = $('[data-journey]');
  const lily = $('[data-lilypath]');
  if (journey && lily) {
    const stops = $$('.stop', journey);
    const pads = $$('.lilypad', lily);
    const frog = $('.lilypath__frog', lily);
    const hopEl = $('.lilypath__hop', lily);
    const ripple = $('.lilypath__ripple', lily);
    const LAST = 4;                 // «Siamo qui»: la ninfea «Prossimo» resta vuota
    let at = LAST;
    let busy = false;
    let visible = false;
    let anims = [];
    let landTimer = 0;
    const canHop = frog && hopEl && typeof frog.animate === 'function';
    const live = () => canHop && desktopMQ.matches && !reduced();

    const markPads = (k) => pads.forEach((p, i) => {
      p.classList.toggle('is-reached', i + 1 <= k);
      p.classList.toggle('is-current', i + 1 === k);
    });
    const place = (k) => {
      at = k;
      lily.style.setProperty('--fx', String(k));
      lily.style.setProperty('--rx', String(k));
      markPads(k);
    };
    const target = () => {
      const line = window.innerHeight * 0.55;
      let k = 1;
      stops.forEach((s, i) => { if (s.getBoundingClientRect().top < line) k = i + 1; });
      return Math.min(k, LAST);
    };
    const stopHop = () => {
      clearTimeout(landTimer);
      anims.forEach((a) => a.cancel());
      anims = [];
      busy = false;
    };

    const hop = (to) => {
      const from = at;
      const dist = Math.abs(to - from);
      const center = (k) => { const r = pads[k - 1].getBoundingClientRect(); return r.left + r.width / 2; };
      const dx = center(to) - center(from);
      const h = Math.min(20, 17 + 3 * (dist - 1));      // la fascia è bassa: il salto resta dentro
      const dur = Math.min(880, 600 + 90 * (dist - 1));
      busy = true;
      anims = [
        // in orizzontale: parte dopo l'accovacciata, arriva all'atterraggio
        frog.animate([
          { transform: 'translateX(0)' },
          { transform: 'translateX(0)', offset: 0.16, easing: 'cubic-bezier(.45, .1, .55, .9)' },
          { transform: 'translateX(' + dx + 'px)', offset: 0.84 },
          { transform: 'translateX(' + dx + 'px)' }
        ], { duration: dur, fill: 'forwards' }),
        // in verticale: accovacciata, arco (sale rallentando, scende accelerando), atterraggio schiacciato
        hopEl.animate([
          { transform: 'translateY(0) scale(1, 1)', easing: 'ease-out' },
          { transform: 'translateY(0) scale(1.1, .86)', offset: 0.16, easing: 'cubic-bezier(.25, .6, .45, 1)' },
          { transform: 'translateY(' + (-h) + 'px) scale(.95, 1.07)', offset: 0.5, easing: 'cubic-bezier(.55, 0, .75, .4)' },
          { transform: 'translateY(0) scale(1.12, .85)', offset: 0.84, easing: 'ease-out' },
          { transform: 'translateY(0) scale(1, 1)' }
        ], { duration: dur, fill: 'forwards' })
      ];
      // all'atterraggio: increspatura e la ninfea che si abbassa
      landTimer = setTimeout(() => {
        lily.style.setProperty('--rx', String(to));
        markPads(to);
        if (ripple && typeof ripple.animate === 'function') {
          ripple.animate([
            { opacity: 0.95, transform: 'scale(.45)' },
            { opacity: 0, transform: 'scale(1.3)' }
          ], { duration: 950, easing: 'cubic-bezier(.2, .6, .3, 1)' });
        }
      }, dur * 0.84);
      anims[0].onfinish = () => {
        place(to);                       // la posizione nuova e la fine dell'animazione nello stesso fotogramma
        anims.forEach((a) => a.cancel());
        anims = [];
        busy = false;
        sync();                          // se nel frattempo si è scorso oltre, salta ancora
      };
    };

    function sync() {
      if (!live() || busy) return;
      const t = target();
      if (t === at) return;
      if (!visible) { place(t); return; }
      hop(t);
    }
    const resync = () => {
      stopHop();
      if (!desktopMQ.matches) return;
      place(live() ? target() : LAST);  // movimento ridotto: la rana resta su «Siamo qui»
    };

    resync();
    if (hasIO) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => { visible = en.isIntersecting; });
        if (visible) sync();
      }).observe(journey);
    } else {
      visible = true;
    }
    jobs.push(sync);
    onMQ(desktopMQ, resync);
    onMQ(reduceMQ, resync);
  }

  /* ------------------------------------------------------------
     10. Notte e portatile: riserva quando mancano le animazioni
         guidate dallo scroll
     ------------------------------------------------------------ */
  if (!sda && !reduced()) {
    const once = (el, cls, rootMargin) => {
      if (!el) return;
      if (!hasIO) { el.classList.add(cls); return; }
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        el.classList.add(cls);
        io.disconnect();
      }, { rootMargin });
      io.observe(el);
    };
    once($('[data-night]'), 'is-dark', '0px 0px -35% 0px');
    once($('[data-laptop]'), 'is-in', '0px 0px -15% 0px');
  }

  /* ------------------------------------------------------------
     11. Fuori schermo le animazioni decorative in loop si fermano
     ------------------------------------------------------------ */
  if (hasIO) {
    const loopIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.target.classList.toggle('is-paused', !en.isIntersecting));
    }, { rootMargin: '120px 0px' });
    $$('[data-loop-root]').forEach((el) => loopIO.observe(el));
  }

  /* ------------------------------------------------------------
     12. Simulatore del badge di stima
     ------------------------------------------------------------ */
  const sim = $('[data-sim]');
  if (sim) {
    const DATA = {
      testo: { n: 5, lvl: 'leggera', attach: false, text: 'Spiegami la differenza tra JOIN e LEFT JOIN con un esempio sulle nostre tabelle' },
      pdf: { n: 12, lvl: 'media', attach: true, text: 'Spiegami la differenza tra JOIN e LEFT JOIN, basandoti su queste slide' },
      video: { n: 60, lvl: 'pesante', attach: false, text: "Genera un video dell'avatar per il gruppo, in HD" }
    };
    const badge = $('[data-sim-badge]', sim);
    const nEl = $('[data-sim-n]', sim);
    const lvlEl = $('[data-sim-lvl]', sim);
    const srEl = $('[data-sim-sr]', sim);
    const textEl = $('[data-sim-text]', sim);
    const attach = $('[data-sim-attach]', sim);
    const segs = $$('[data-level-seg]', sim);
    let shown = 5;
    let raf = 0;

    const countTo = (target) => {
      cancelAnimationFrame(raf);
      if (reduced()) { shown = target; nEl.textContent = String(target); return; }
      const from = shown;
      const start = performance.now();
      const dur = 650;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        shown = Math.round(from + (target - from) * eased);
        nEl.textContent = String(shown);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const pop = (el) => {
      if (reduced()) return;
      el.classList.remove('is-pop');
      void el.offsetWidth; // riavvia l'animazione
      el.classList.add('is-pop');
    };

    const apply = (key, animate) => {
      const d = DATA[key];
      if (!d) return;
      badge.classList.remove('badge--leggera', 'badge--media', 'badge--pesante');
      badge.classList.add('badge--' + d.lvl);
      lvlEl.textContent = d.lvl;
      srEl.textContent = 'Stima: circa ' + d.n + ' gocce, livello ' + d.lvl;
      textEl.textContent = d.text;
      attach.hidden = !d.attach;
      segs.forEach((s) => s.classList.toggle('is-active', s.dataset.levelSeg === d.lvl));
      if (animate) {
        countTo(d.n);
        pop(badge);
        pop(textEl);
      } else {
        shown = d.n;
        nEl.textContent = String(d.n);
      }
    };

    sim.addEventListener('change', (e) => {
      if (e.target && e.target.name === 'sim') apply(e.target.value, true);
    });
    const checked = $('input[name="sim"]:checked', sim);
    apply(checked ? checked.value : 'testo', false);
  }

  /* ------------------------------------------------------------
     13. Mappa annotata: marcatori <-> legenda
     ------------------------------------------------------------ */
  const mapEl = $('[data-map]');
  if (mapEl) {
    const spots = $$('.spot', mapEl);
    const items = $$('.legend__item', mapEl);
    const ghosts = $$('.ghost', mapEl);
    const all = spots.concat(items);
    const marks = all.concat(ghosts);
    const smallScreen = window.matchMedia('(max-width: 900px)');
    let pinned = null;

    all.forEach((el) => el.setAttribute('aria-pressed', 'false'));
    const setHi = (id, on) => marks.forEach((el) => { if (el.dataset.spot === id) el.classList.toggle('is-hi', on); });

    all.forEach((el) => {
      const id = el.dataset.spot;
      el.addEventListener('mouseenter', () => setHi(id, true));
      el.addEventListener('mouseleave', () => setHi(id, false));
      el.addEventListener('focus', () => setHi(id, true));
      el.addEventListener('blur', () => setHi(id, false));
      el.addEventListener('click', () => {
        const same = pinned === id;
        all.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        marks.forEach((x) => x.classList.remove('is-active'));
        pinned = same ? null : id;
        if (!pinned) return;
        marks.filter((x) => x.dataset.spot === id).forEach((x) => {
          x.classList.add('is-active');
          if (x.tagName === 'BUTTON') x.setAttribute('aria-pressed', 'true');
        });
        // Su schermi piccoli la legenda sta sotto l'immagine: porta in vista il marcatore
        if (el.classList.contains('legend__item') && smallScreen.matches) {
          const spot = spots.find((s) => s.dataset.spot === id);
          if (spot) spot.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
        }
      });
    });
  }

  /* ------------------------------------------------------------
     14. Prototipo: poster -> iframe Figma
     ------------------------------------------------------------ */
  const proto = $('[data-proto]');
  if (proto) {
    const start = $('[data-proto-start]', proto);
    if (start) {
      start.addEventListener('click', () => {
        const iframe = document.createElement('iframe');
        iframe.title = 'Prototipo interattivo di Tap (Figma)';
        iframe.src = proto.dataset.src;
        iframe.setAttribute('allowfullscreen', '');
        proto.classList.add('is-live');
        proto.replaceChildren(iframe);
        iframe.focus();
      });
    }
  }

  /* ------------------------------------------------------------
     15. Tab dei tre task (ARIA + tastiera + ancore #task-1/2/3)
     ------------------------------------------------------------ */
  const tabsRoot = $('[data-tabs]');
  if (tabsRoot) {
    const tabs = $$('[role="tab"]', tabsRoot);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));

    const activate = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      refreshScrollies();   // la cornice del pannello appena aperto mostra la schermata giusta
    };
    const setHash = (i) => history.replaceState(null, '', '#task-' + (i + 1));

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { activate(i, false); setHash(i); });
      t.addEventListener('keydown', (e) => {
        let k = null;
        if (e.key === 'ArrowRight') k = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') k = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') k = 0;
        else if (e.key === 'End') k = tabs.length - 1;
        if (k !== null) {
          e.preventDefault();
          activate(k, true);
          setHash(k);
        }
      });
    });

    const taskFromHash = () => {
      const m = location.hash.match(/^#task-([1-3])$/);
      return m ? Number(m[1]) - 1 : -1;
    };
    const goToTask = (i, behavior) => {
      activate(i, false);
      tabsRoot.scrollIntoView({ behavior, block: 'start' });
    };

    const initial = taskFromHash();
    activate(initial >= 0 ? initial : 0, false);
    if (initial >= 0) {
      requestAnimationFrame(() => goToTask(initial, 'auto'));
      window.addEventListener('load', () => goToTask(initial, 'auto'), { once: true });
    }

    window.addEventListener('hashchange', () => {
      const i = taskFromHash();
      if (i >= 0) goToTask(i, scrollBehavior());
    });

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#task-"]');
      if (!a) return;
      const m = a.getAttribute('href').match(/^#task-([1-3])$/);
      if (!m) return;
      e.preventDefault();
      const i = Number(m[1]) - 1;
      history.pushState(null, '', a.getAttribute('href'));
      goToTask(i, scrollBehavior());
      tabs[i].focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------
     16. Lightbox (dialog nativo: Esc chiude, frecce scorrono, focus intrappolato)
     ------------------------------------------------------------ */
  const lb = $('[data-lightbox]');
  if (lb && typeof lb.showModal === 'function') {
    const media = $('[data-lb-media]', lb);
    const cap = $('[data-lb-caption]', lb);
    const count = $('[data-lb-count]', lb);
    const prev = $('[data-lb-prev]', lb);
    const next = $('[data-lb-next]', lb);
    const close = $('[data-lb-close]', lb);
    const img = document.createElement('img');
    img.decoding = 'async';
    media.append(img);
    let items = [];
    let idx = 0;
    let opener = null;

    const captionFor = (btn) => {
      if (btn.dataset.caption) return btn.dataset.caption;
      const fig = btn.closest('figure');
      const fc = fig ? fig.querySelector('figcaption') : null;
      return fc ? fc.textContent.trim() : '';
    };

    const show = (i) => {
      idx = (i + items.length) % items.length;
      const btn = items[idx];
      // nelle schermate composte il testo alternativo è sulla scheda/pannello sovrapposto
      const thumb = btn.querySelector('.shot__over') || btn.querySelector('img');
      img.width = Number(btn.dataset.w) || 1280;
      img.height = Number(btn.dataset.h) || 800;
      img.src = btn.dataset.full;
      img.alt = thumb ? thumb.alt : '';
      img.classList.toggle('is-card', btn.hasAttribute('data-card') || !!btn.closest('.shot--card'));
      cap.textContent = captionFor(btn);
      count.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
      prev.hidden = items.length < 2;
      next.hidden = items.length < 2;
    };

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.shot__btn');
      if (!btn) return;
      const group = btn.closest('[data-gallery]') || btn.parentElement;
      items = $$('.shot__btn', group);
      opener = btn;
      show(Math.max(0, items.indexOf(btn)));
      lb.showModal();
    });

    prev.addEventListener('click', () => show(idx - 1));
    next.addEventListener('click', () => show(idx + 1));
    close.addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox__inner')) lb.close();
    });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' && items.length > 1) { e.preventDefault(); show(idx + 1); }
      else if (e.key === 'ArrowLeft' && items.length > 1) { e.preventDefault(); show(idx - 1); }
      else if (e.key === 'Tab') {
        const f = [close, prev, next].filter((b) => !b.hidden);
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    lb.addEventListener('close', () => {
      img.removeAttribute('src');
      if (opener) opener.focus();
    });
  }

  /* ------------------------------------------------------------
     17. Increspatura sui bottoni principali
     ------------------------------------------------------------ */
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-ripple]');
    if (!btn || reduced()) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const ring = document.createElement('span');
    ring.className = 'ripple';
    ring.style.width = ring.style.height = size + 'px';
    ring.style.left = (e.clientX - r.left - size / 2) + 'px';
    ring.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.append(ring);
    ring.addEventListener('animationend', () => ring.remove());
  });

  /* ------------------------------------------------------------
     Avvio del ciclo di scroll
     ------------------------------------------------------------ */
  window.addEventListener('scroll', () => {
    requestJobs();
    if (pond && !reduced()) {
      pond.classList.add('is-moving');
      clearTimeout(moveTimer);
      moveTimer = setTimeout(() => pond.classList.remove('is-moving'), 450);
    }
  }, { passive: true });
  window.addEventListener('resize', requestJobs, { passive: true });
  window.addEventListener('load', runJobs);
  runJobs();
})();
