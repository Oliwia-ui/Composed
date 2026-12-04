// The opening carousel in a case study: every screen of the project in a row, the middle one in front.
// It moves on by itself, stops while you look at it, and follows drag, swipe, arrows, keys and clicks.
import { gsap } from './motion.js';
import { RM } from './env.js';

export function caseCarousel() {
  // the focus ring on the front screen is only for people using the keyboard, not after a mouse click
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.documentElement.classList.add('kbd'); });
  addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'));
  document.querySelectorAll('.cs-stage').forEach(stage => {
    const items = [...stage.querySelectorAll('.cs-item')], n = items.length;
    const root = stage.closest('.chero'), count = root.querySelector('.cs-count');
    const st = { pos: 0 }; // fractional position, so moves can be eased
    let target = 0, timer = 0, paused = false;

    const layout = () => {
      const w = items[0].offsetWidth, gap = w * .78;
      items.forEach((it, i) => {
        let o = i - st.pos;
        o = ((o % n) + n + n / 2) % n - n / 2; // wrap around: the row never ends
        const a = Math.abs(o);
        it.style.transform = `translateX(${o * gap}px) translateZ(${-a * 120}px) rotateY(${Math.max(-40, Math.min(40, -o * 22))}deg) scale(${Math.max(.6, 1 - a * .12)})`;
        it.style.opacity = a > 3.2 ? 0 : Math.min(1, 1.25 - a * .22);
        it.style.zIndex = 100 - Math.round(a * 10);
        it.classList.toggle('on', a < .5);
        it.setAttribute('aria-hidden', a < .5 ? 'false' : 'true');
      });
      const k = ((Math.round(st.pos) % n) + n) % n;
      count.textContent = `${String(k + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    };
    const go = to => {
      target = to;
      gsap.to(st, { pos: target, duration: RM ? 0 : .9, ease: 'expo.out', overwrite: true, onUpdate: layout });
    };
    const auto = () => { clearInterval(timer); if (!RM) timer = setInterval(() => { if (!paused) go(target + 1); }, 3200); };

    root.querySelector('.cs-prev').addEventListener('click', () => { go(Math.round(target) - 1); auto(); });
    root.querySelector('.cs-next').addEventListener('click', () => { go(Math.round(target) + 1); auto(); });
    stage.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { go(Math.round(target) + 1); auto(); }
      if (e.key === 'ArrowLeft') { go(Math.round(target) - 1); auto(); }
    });
    // drag or swipe
    let drag = null, moved = false;
    stage.addEventListener('pointerdown', e => {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, pos: st.pos, w: items[0].offsetWidth * .78, side: null };
      moved = false; gsap.killTweensOf(st);
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (drag.side === null && Math.hypot(dx, dy) > 6) drag.side = Math.abs(dx) > Math.abs(dy);
      if (!drag.side) return;
      moved = true; stage.classList.add('dragging');
      st.pos = drag.pos - dx / drag.w; layout();
    });
    addEventListener('pointerup', e => {
      if (!drag) return;
      drag = null; stage.classList.remove('dragging');
      // a tap on a screen at the side (no drag) brings that one to the front
      const hit = !moved && document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('cs-item') && stage.contains(el));
      if (hit) {
        let o = items.indexOf(hit) - st.pos; o = ((o % n) + n + n / 2) % n - n / 2;
        go(Math.round(st.pos + o));
      } else go(Math.round(st.pos));
      auto();
      moved = false;
    });
    // trackpad sideways swipe moves it too; up/down still scrolls the page
    let wheelLock = 0;
    stage.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); e.stopPropagation();
      const now = performance.now(); if (now - wheelLock < 450 || Math.abs(e.deltaX) < 8) return;
      wheelLock = now; go(Math.round(target) + Math.sign(e.deltaX)); auto();
    }, { passive: false });

    // only move on its own while it's on screen and nobody is pointing at it
    root.addEventListener('pointerenter', () => { paused = true; });
    root.addEventListener('pointerleave', () => { paused = false; });
    root.addEventListener('focusin', () => { paused = true; });
    root.addEventListener('focusout', () => { paused = false; });
    new IntersectionObserver(([en]) => { if (en.isIntersecting) auto(); else clearInterval(timer); }).observe(root);
    addEventListener('resize', layout);
    layout();
  });
}
