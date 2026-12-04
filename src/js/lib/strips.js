// Sideways screen strips in the case studies. The smooth page scroll swallows sideways scrolling,
// so the strip handles it itself: trackpad swipe or shift + wheel, drag with the mouse, or the arrow buttons.
export function screenStrips() {
  document.querySelectorAll('.phones').forEach(strip => {
    if (strip.scrollWidth <= strip.clientWidth + 4) return; // everything fits, nothing to scroll

    // trackpad sideways swipe, or shift + mouse wheel
    strip.addEventListener('wheel', e => {
      const side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (side) { e.stopPropagation(); return; } // let the browser scroll it natively
      if (e.shiftKey) { e.stopPropagation(); e.preventDefault(); strip.scrollLeft += e.deltaY; }
    }, { passive: false });

    // drag with the mouse
    let drag = null;
    strip.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      drag = { x: e.clientX, left: strip.scrollLeft, moved: false };
      strip.classList.add('dragging');
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      strip.scrollLeft = drag.left - dx;
    });
    addEventListener('pointerup', () => {
      if (!drag) return;
      const moved = drag.moved; drag = null;
      strip.classList.remove('dragging');
      if (moved) strip.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
    });
    strip.addEventListener('dragstart', e => e.preventDefault());

    // arrow buttons under the strip
    const nav = document.createElement('div');
    nav.className = 'strip-nav';
    nav.innerHTML = '<button type="button" aria-label="Previous screens">←</button><button type="button" aria-label="Next screens">→</button>';
    strip.after(nav);
    const [prev, next] = nav.querySelectorAll('button');
    const step = () => { const f = strip.querySelector('figure'); return f ? (f.offsetWidth + 14) * 2 : strip.clientWidth * .6; };
    prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }));
    const ends = () => {
      prev.disabled = strip.scrollLeft < 4;
      next.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4;
    };
    strip.addEventListener('scroll', ends, { passive: true });
    addEventListener('resize', ends);
    ends();
  });
}
