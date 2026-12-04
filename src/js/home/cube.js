// The background cube: the site's navigation.
// Spin it by dragging anywhere, click a side and it zooms in until that side fills the screen,
// then its page loads. Coming back, the cube zooms out of the side you left from.
// Scroll down and it shrinks into the top-right corner, on the header line; hover it there (or tap it) and it grows back to full size
// so you can use it, then it shrinks away again when you leave.
import { gsap, ScrollTrigger } from '../lib/motion.js';
import { RM } from '../lib/env.js';
import { unfoldOut, foldIn } from './unfold.js';

const PAGES = { about: 'about.html', work: 'work.html', process: 'process.html', play: 'playground.html', hello: 'contact.html' };
const ANG = { home: [0, 0], about: [0, -90], work: [0, -180], process: [0, 90], play: [-90, 0], hello: [90, 0] };
const NORM = { home: [0, 0, 1], about: [1, 0, 0], work: [0, 0, -1], process: [-1, 0, 0], play: [0, -1, 0], hello: [0, 1, 0] };
const FROM_KEY = 'composed:from';
const INTRO_KEY = 'composed:intro';
// drag anywhere that isn't something else you can use
const NOPE = 'a,button:not(.bface),input,textarea,.hdr';

export function makeCube({ live, getLenis, intro = false }) {
  const wrap = document.getElementById('bg3d'), bc = document.getElementById('bcube'), faceLbl = document.getElementById('bface');
  const visEl = document.getElementById('vision');
  const FACES = [...bc.querySelectorAll('.bface')];
  const st = { rx: -16, ry: 28, vx: 0, vy: 0, x: 0, y: 0, s: 1 };
  let cmx = -1e5, cmy = -1e5, ctype = 'mouse';
  let mode = 'rest', front = 'home';
  const restPos = () => innerWidth <= 720 ? [innerWidth * .5, innerHeight * .58] : [innerWidth * .7, innerHeight * .64];
  [st.x, st.y] = restPos();
  addEventListener('resize', () => { if (mode === 'rest') [st.x, st.y] = restPos(); });

  /* ---------- the dock: small in the top-right corner once you scroll ---------- */
  // p: how far it has shrunk away (follows the scroll), o: how far it has grown back open (follows the pointer)
  const dk = { p: 0, o: 0, open: false, t: 0, leaving: false };
  const disp = { x: st.x, y: st.y, s: 1 }; // where the cube is actually drawn
  const phone = () => innerWidth <= 720;
  const smallPx = () => phone() ? 50 : 60;
  const dockPos = () => { const h = smallPx() * .72; return [innerWidth - (phone() ? 12 : 18) - h, 10 + h]; };
  const openPos = () => { const b = bc.offsetWidth, m = phone() ? .62 : .78; return [Math.max(innerWidth / 2, innerWidth - b * m), Math.min(innerHeight / 2, b * m)]; };
  // the cube only starts shrinking once the hero is done (the word fully there and held), i.e. at the end of its pinned scroll
  const heroEnd = () => { const t = ScrollTrigger.getAll().find(t => t.pin && t.trigger && t.trigger.id === 'hero'); return t ? t.end : innerHeight * .08; };
  const dockGoal = () => Math.min(1, Math.max(0, (scrollY - heroEnd()) / (innerHeight * .5)));
  const docked = () => dk.p > .5;
  const kbdFocus = () => { const ae = document.activeElement; return !!ae && bc.contains(ae) && ae.matches(':focus-visible'); };
  const near = (k = 1) => Math.hypot(cmx - disp.x, cmy - disp.y) < bc.offsetWidth * disp.s * .82 * k + 14;
  // opening: it grows out of the corner with a little overshoot; closing: it waits a moment after you leave,
  // then folds back with a quarter turn and settles small in the corner
  const CLOSE_AFTER = 1200;
  let otw = null;
  const setOpen = v => {
    clearTimeout(dk.t); dk.leaving = false;
    if (dk.open === v) return;
    dk.open = v; document.documentElement.classList.toggle('cubeopen', v);
    otw && otw.kill();
    if (RM) { dk.o = v ? 1 : 0; return; }
    otw = v
      ? gsap.to(dk, { o: 1, duration: .85, ease: 'back.out(1.25)' })
      : gsap.timeline()
        .add(() => { st.vx = st.vy = 0; })
        .to(dk, { o: 0, duration: 1.1, ease: 'expo.inOut' }, 0)
        .to(st, { ry: Math.round((st.ry + 90) / 90) * 90 + 28, rx: -16, duration: 1.1, ease: 'expo.inOut' }, 0);
  };
  const closeSoon = () => { clearTimeout(dk.t); dk.t = setTimeout(() => setOpen(false), CLOSE_AFTER); };
  // keyboard: tabbing onto a side opens the small cube
  bc.addEventListener('focusin', () => docked() && setOpen(true));
  bc.addEventListener('focusout', () => docked() && closeSoon());
  // after playing with the mouse, let go of the side's focus so the cube can close again
  addEventListener('pointerup', () => { const ae = document.activeElement; if (ae && bc.contains(ae) && !ae.matches(':focus-visible')) ae.blur(); });
  const scrollRot = () => live ? scrollY * .045 : 0;
  const rad = d => d * Math.PI / 180;
  const cover = () => Math.max(innerWidth, innerHeight) / bc.offsetWidth * 1.9;

  function frontOf(rx, ry) {
    const a = rad(rx), b = rad(ry); let best = null, bz = -9;
    for (const k in NORM) { const [x, y, z] = NORM[k]; const z1 = -x * Math.sin(b) + z * Math.cos(b); const z2 = y * Math.sin(a) + z1 * Math.cos(a); if (z2 > bz) { bz = z2; best = k; } }
    return best;
  }

  /* ---------- dragging ---------- */
  let down = null, moved = 0, lt = 0;
  addEventListener('pointerdown', e => {
    if (mode !== 'rest' || e.button > 0) return;
    const t = e.target; if (t.closest && t.closest(NOPE)) return;
    if (docked()) {
      // tapping the small cube opens it; tapping anywhere else closes it again
      cmx = e.clientX; cmy = e.clientY;
      if (!dk.open) { if (near()) setOpen(true); return; }
      if (!near(1.05)) { if (e.pointerType === 'touch') setOpen(false); return; }
    }
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, face: document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest && el.closest('.bface')).find(Boolean) };
    moved = 0; lt = e.timeStamp; st.vx = st.vy = 0;
  });
  addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - down.lx, dy = e.clientY - down.ly, dt = Math.max(8, e.timeStamp - lt);
    moved = Math.max(moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    // on a phone only sideways swipes turn the cube (unless you grab the cube itself); up and down stays page scrolling
    const tch = e.pointerType === 'touch' && !down.face, k = e.pointerType === 'touch' ? .42 : .32;
    if (moved > 5) { document.documentElement.classList.add('spin'); st.ry += dx * k; st.vx = dx * k / dt * 16; if (!tch) { st.rx -= dy * k; st.vy = -dy * k / dt * 16; } }
    down.lx = e.clientX; down.ly = e.clientY; lt = e.timeStamp;
  });
  const up = () => { if (!down) return; const f = down.face; down = null; document.documentElement.classList.remove('spin'); if (moved <= 5 && f && (!docked() || dk.o > .8)) go(f.dataset.p); };
  // the browser cancels the pointer when a swipe turns into a page scroll: stop turning, never open a side
  const cancel = () => { down = null; document.documentElement.classList.remove('spin'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  FACES.forEach(f => f.addEventListener('click', e => { if (e.detail === 0) go(f.dataset.p); })); // keyboard

  /* ---------- the lens: each side carries an inverted copy of itself, clipped to a circle under the pointer ---------- */
  FACES.forEach(f => { const o = document.createElement('span'); o.className = 'inv'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = f.innerHTML; f.appendChild(o); f._inv = o; f._r = 0; f._tx = 0; f._ty = 0; });
  addEventListener('pointermove', e => { cmx = e.clientX; cmy = e.clientY; ctype = e.pointerType; }, { passive: true });
  document.addEventListener('pointerleave', () => { cmx = cmy = -1e5; });
  const rX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
  const rY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
  const FROT = [p => p, p => rY(p, rad(90)), p => rY(p, rad(180)), p => rY(p, rad(-90)), p => rX(p, rad(90)), p => rX(p, rad(-90))];
  const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  // which side is under the pointer, and where on it: a ray from the eye solved against each face
  function hitTest(rx, ry) {
    const h = bc.offsetWidth / 2, D = 1800, sx = cmx - disp.x, sy = cmy - disp.y, A = rad(rx), B = rad(ry), S = disp.s;
    const W = (i, u, v) => { const p = rX(rY(FROT[i]([u, v, h]), B), A); return [p[0] * S, p[1] * S, p[2] * S]; };
    let best = null;
    for (let i = 0; i < 6; i++) {
      const c = W(i, 0, 0), x1 = W(i, 1, 0), y1 = W(i, 0, 1);
      const eu = [x1[0] - c[0], x1[1] - c[1], x1[2] - c[2]], ev = [y1[0] - c[0], y1[1] - c[1], y1[2] - c[2]];
      const n = [eu[1] * ev[2] - eu[2] * ev[1], eu[2] * ev[0] - eu[0] * ev[2], eu[0] * ev[1] - eu[1] * ev[0]];
      if (n[0] * (0 - c[0]) + n[1] * (0 - c[1]) + n[2] * (D - c[2]) <= 0) continue; // facing away
      const dir = [sx, sy, -D], rhs = [-c[0], -c[1], D - c[2]];
      const m = [[eu[0], ev[0], -dir[0]], [eu[1], ev[1], -dir[1]], [eu[2], ev[2], -dir[2]]];
      const d0 = det(m); if (Math.abs(d0) < 1e-9) continue;
      const col = k => m.map((row, r) => row.map((v, j) => j === k ? rhs[r] : v));
      const u = det(col(0)) / d0, v = det(col(1)) / d0, t = det(col(2)) / d0;
      if (Math.abs(u) <= h && Math.abs(v) <= h && t > 0 && (!best || t < best.t)) best = { i, u: u + h, v: v + h, t };
    }
    return best;
  }

  /* ---------- opening a side ---------- */
  function target(k, folded) {
    const [ax, ay] = ANG[k], so = folded ? 0 : scrollRot();
    const ry = ay - so + Math.round((st.ry - (ay - so)) / 360) * 360, rx = ax + Math.round((st.rx - ax) / 360) * 360;
    return { rx, ry };
  }
  function spinTo(k) { const t = target(k); st.vx = st.vy = 0; gsap.to(st, { rx: t.rx, ry: t.ry, duration: 1, ease: 'power3.inOut' }); }

  // how big the cube is drawn when its front side is used for the unfold, and how big that side looks on screen
  function flatSize() {
    const b = bc.offsetWidth, s = Math.min(innerWidth, innerHeight) * .44 / b, z = b / 2 * s;
    return { s, size: b * s * 1800 / (1800 - z) };
  }

  function go(k) {
    if (mode !== 'rest') return;
    if (k === 'home') { const l = getLenis(); l ? l.scrollTo(0, { duration: 1.8 }) : scrollTo({ top: 0, behavior: 'smooth' }); spinTo(k); return; }
    sessionStorage.setItem(FROM_KEY, k);
    if (RM) { location.href = PAGES[k]; return; }
    st.ry += scrollRot(); Object.assign(st, disp); mode = 'zoom'; st.vx = st.vy = 0; getLenis() && getLenis().stop();
    document.documentElement.classList.add('cubezoom'); // the cube goes in front of the page while it zooms
    clearTimeout(dk.t);
    // turn the picked side to face you in the middle of the screen, then the cube unfolds into the page
    const t = target(k, true), ki = FACES.findIndex(f => f.dataset.p === k), m = flatSize();
    gsap.timeline({ onComplete: () => unfoldOut({ faces: FACES, k: ki, size: m.size, onDone: () => { location.href = PAGES[k]; } }) })
      .to(st, { rx: t.rx, ry: t.ry, x: innerWidth / 2, y: innerHeight / 2, s: m.s, duration: .85, ease: 'power3.inOut' });
  }

  // back on the home page: start inside the side you left from and zoom back out to the cube
  function returnFrom(k) {
    if (!ANG[k] || RM) { mode = 'rest'; st.s = 1; [st.x, st.y] = restPos(); dk.p = dockGoal(); return; }
    const t = target(k, true), ki = FACES.findIndex(f => f.dataset.p === k), m = flatSize();
    Object.assign(st, { rx: t.rx, ry: t.ry, x: innerWidth / 2, y: innerHeight / 2, s: m.s, vx: 0, vy: 0 });
    mode = 'zoom';
    document.documentElement.classList.add('cubezoom');
    dk.p = 0; setOpen(false);
    // the page shrinks back into its side and the other sides fold in; then the real cube takes over and goes home
    foldIn({ faces: FACES, k: ki, size: m.size, onDone: () => {
      const [x0, y0] = restPos();
      gsap.timeline({ onComplete: () => { st.ry -= scrollRot(); [st.x, st.y] = restPos(); st.s = 1; mode = 'rest'; document.documentElement.classList.remove('cubezoom'); getLenis() && getLenis().start(); } })
        .to(st, { s: 1, x: x0, y: y0, duration: 1, ease: 'power3.inOut' }, 0)
        .to(st, { rx: st.rx - 16, ry: st.ry + 28, duration: 1.1, ease: 'power3.out' }, 0);
    } });
  }
  /* ---------- first visit: six flat squares fold into the cube, then the page appears ---------- */
  function playIntro() {
    const html = document.documentElement;
    html.classList.add('loading');
    getLenis() && getLenis().stop();
    const b = bc.offsetWidth, h = b / 2, g = b * .14;
    const s0 = Math.min(.42, innerWidth * .84 / (3 * b + 2 * g));
    Object.assign(st, { x: innerWidth / 2, y: innerHeight / 2, s: s0, rx: 0, ry: 0, vx: 0, vy: 0 });
    mode = 'intro';
    // each side: where it lies in the 3 × 2 grid of squares, and how it turns to become its side of the cube
    const TURN = [['rotateY', 0], ['rotateY', 90], ['rotateY', 180], ['rotateY', -90], ['rotateX', 90], ['rotateX', -90]];
    const fs = FACES.map((F, i) => ({ F, gx: (i % 3 - 1) * (b + g), gy: ((i / 3 | 0) - .5) * (b + g), t: TURN[i], pop: 0, k: 0 }));
    const draw = () => fs.forEach(f => {
      f.F.style.transform = `translate3d(${f.gx * (1 - f.k)}px,${f.gy * (1 - f.k)}px,0) ${f.t[0]}(${f.t[1] * f.k}deg) translateZ(${h * f.k}px) scale(${.4 + .6 * f.pop})`;
      f.F.style.opacity = Math.min(1, f.pop * 1.5);
    });
    draw();
    const [x1, y1] = restPos();
    gsap.timeline({ delay: .15, onUpdate: draw, onComplete: () => {
      fs.forEach(f => { f.F.style.transform = ''; f.F.style.opacity = ''; });
      st.ry = 28; [st.x, st.y] = restPos(); st.s = 1; mode = 'rest';
      getLenis() && getLenis().start();
    } })
      .to(fs, { pop: 1, duration: .55, ease: 'back.out(1.7)', stagger: .07 })
      .addLabel('fold', '+=.2')
      .to(fs, { k: 1, duration: 1.05, ease: 'expo.inOut', stagger: .045 }, 'fold')
      .to(st, { rx: -16, ry: 28 - 360, s: Math.max(s0, .62), duration: 1.25, ease: 'expo.inOut' }, 'fold')
      .addLabel('place', '-=.2')
      .to(st, { x: x1, y: y1, s: 1, duration: .95, ease: 'expo.inOut' }, 'place')
      .add(() => html.classList.remove('loading'), 'place+=.35');
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) { /* private mode: play it again next time */ }
    return 2.8; // seconds until the page is showing
  }

  const back = sessionStorage.getItem(FROM_KEY);
  if (back) { sessionStorage.removeItem(FROM_KEY); returnFrom(back); }
  let introLen = 0;
  if (!back && intro && !RM && !sessionStorage.getItem(INTRO_KEY) && !location.hash) introLen = playIntro();
  else document.documentElement.classList.remove('loading');
  // the browser's back button can restore this page exactly as we left it: zoomed into a side
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    const k = sessionStorage.getItem(FROM_KEY); sessionStorage.removeItem(FROM_KEY);
    returnFrom(k || front);
  });

  /* ---------- every frame ---------- */
  let hov = null;
  (function loop() {
    requestAnimationFrame(loop);
    if (mode === 'rest' && !down) {
      st.ry += st.vx; st.rx += st.vy; st.vx *= .95; st.vy *= .95;
      if (Math.abs(st.vx) < .02 && live && !RM) st.ry += .04; // idle drift
    }
    // shrink into the corner as you scroll; grow back while the pointer is on it
    if (mode === 'rest') {
      const k = RM ? 1 : .12;
      dk.p += (dockGoal() - dk.p) * k;
      if (!docked()) { if (dk.open) setOpen(false); }
      // a side keeps the cube open only while it has keyboard focus; after a mouse drag or click it can close as usual
      else if (dk.open && !down && ctype !== 'touch' && !kbdFocus()) {
        const [ddx, ddy] = dockPos(), onCorner = Math.hypot(cmx - ddx, cmy - ddy) < smallPx();
        if (near() || onCorner) { clearTimeout(dk.t); dk.leaving = false; } else if (!dk.leaving) { dk.leaving = true; closeSoon(); }
      }
      else if (!dk.open && dk.o < .35 && ctype !== 'touch' && near()) setOpen(true); // reopen only once it is back in the corner
      const [rx0, ry0] = restPos(), [dx, dy] = dockPos(), [ox, oy] = openPos(), sm = smallPx() / bc.offsetWidth;
      const cx = dx + (ox - dx) * dk.o, cy = dy + (oy - dy) * dk.o, cs = sm + (1 - sm) * dk.o;
      disp.x = rx0 + (cx - rx0) * dk.p; disp.y = ry0 + (cy - ry0) * dk.p; disp.s = 1 + (cs - 1) * dk.p;
    } else { disp.x = st.x; disp.y = st.y; disp.s = st.s; }
    document.documentElement.classList.toggle('docked', mode === 'rest' && docked());
    // once it has settled in the corner it sits on top of everything, so the opened cube covers the page instead of hiding under it
    document.documentElement.classList.toggle('cubetop', mode === 'rest' && dk.p > .95);
    // the big cube steps aside while the big sentence composes (the small one stays in its corner)
    const vr = visEl.getBoundingClientRect();
    const away = mode === 'rest' && !docked() && vr.top < innerHeight * .5 && vr.bottom > innerHeight * .5;
    wrap.classList.toggle('away', away);
    const rx = st.rx, ry = st.ry + (mode === 'rest' ? scrollRot() : 0);
    wrap.style.left = disp.x + 'px'; wrap.style.top = disp.y + 'px';
    bc.style.transform = `scale(${disp.s}) rotateX(${rx}deg) rotateY(${ry}deg)`;
    bc.style.setProperty('--ow', Math.min(6, 1 / disp.s).toFixed(2) + 'px');
    const f = frontOf(rx, ry); if (f !== front) { front = f; faceLbl.textContent = f; }
    const blocked = (() => { const el = document.elementFromPoint(cmx, cmy); return el && el.closest && el.closest(NOPE); })();
    const usable = !docked() || dk.o > .8;
    const hit = mode === 'rest' && !away && usable && ctype !== 'touch' && !blocked && cmx > -1e4 ? hitTest(rx, ry) : null;
    const hf = hit ? FACES[hit.i] : null;
    if (hf !== hov) { hov = hf; document.documentElement.classList.toggle('overface', !!hov); }
    const R = bc.offsetWidth * .16;
    FACES.forEach(F => {
      const on = F === hf; if (on) { F._tx = hit.u; F._ty = hit.v; } F._r += ((on ? R : 0) - F._r) * .22;
      F._inv.style.clipPath = F._r < .5 ? 'circle(0px at 50% 50%)' : `circle(${F._r.toFixed(1)}px at ${F._tx.toFixed(1)}px ${F._ty.toFixed(1)}px)`;
    });
  })();
  return { introLen };
}
