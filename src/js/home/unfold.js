// Opening a side of the cube: the cube unfolds. The side you picked grows into the whole page,
// the other five fly out flat like a cube net and burst into particles in their own colours.
// Coming back plays it the other way round: the page shrinks into its side and the others fold back in.
import { gsap } from '../lib/motion.js';

// where the five other sides land around the picked one, in tile widths
const NET = [[-1.12, 0], [1.12, 0], [0, -1.12], [0, 1.12], [2.24, 0]];

function overlay() {
  const lay = document.createElement('div');
  lay.className = 'unfold';
  const cv = document.createElement('canvas');
  cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
  lay.appendChild(cv);
  document.body.appendChild(lay);
  return { lay, cv };
}

// a flat copy of one side, sized like the side on screen
function tile(face, size, cx, cy, lay) {
  const t = document.createElement('div');
  t.className = 'uf-tile';
  t.style.cssText = `--b:${size}px;width:${size}px;height:${size}px;left:${cx - size / 2}px;top:${cy - size / 2}px`;
  const c = face.cloneNode(true);
  c.removeAttribute('data-p'); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1;
  const inv = c.querySelector('.inv'); inv && inv.remove();
  t.appendChild(c);
  lay.appendChild(t);
  t._face = c;
  t._colour = getComputedStyle(face).backgroundColor;
  return t;
}

// little squares that burst out of a tile and drift away
function particles(cv) {
  const ctx = cv.getContext('2d'), dpr = devicePixelRatio, P = [];
  let running = false;
  const step = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= 1 / 60;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      p.vx *= .985; p.vy = p.vy * .985 + .06; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.6);
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x * dpr, p.y * dpr); ctx.rotate(p.r);
      ctx.fillRect(-p.s * dpr / 2, -p.s * dpr / 2, p.s * dpr, p.s * dpr);
      ctx.restore();
    }
    if (P.length) requestAnimationFrame(step); else running = false;
  };
  return (rect, colour, n = 110) => {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    for (let i = 0; i < n; i++) {
      const x = rect.left + Math.random() * rect.width, y = rect.top + Math.random() * rect.height;
      const a = Math.atan2(y - cy, x - cx) + (Math.random() - .5) * 1.2, v = 2 + Math.random() * 7;
      const max = .7 + Math.random() * .9;
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, s: 3 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colour, life: max, max });
    }
    if (!running) { running = true; requestAnimationFrame(step); }
  };
}

const coverScale = size => Math.hypot(innerWidth, innerHeight) / size * 1.04;

// the picked side (index k) is facing you, centred, `size` px wide on screen
export function unfoldOut({ faces, k, size, onDone }) {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const { lay, cv } = overlay();
  const burst = particles(cv);
  const others = faces.map((f, i) => i).filter(i => i !== k).map(i => tile(faces[i], size, cx, cy, lay));
  const main = tile(faces[k], size, cx, cy, lay);
  main.classList.add('main');
  document.documentElement.classList.add('unfolding');

  const tl = gsap.timeline({ onComplete: onDone });
  others.forEach((t, i) => {
    const [nx, ny] = NET[i];
    tl.fromTo(t, { x: 0, y: 0, rotationY: nx ? -nx * 70 : 0, rotationX: ny ? ny * 70 : 0, scale: .96 },
      { x: nx * size, y: ny * size, rotationY: 0, rotationX: 0, scale: 1, duration: .6, ease: 'power3.out' }, .04 * i);
    tl.add(() => burst(t.getBoundingClientRect(), t._colour), .5 + .05 * i);
    tl.to(t, { opacity: 0, scale: .82, duration: .35, ease: 'power2.in' }, .5 + .05 * i);
  });
  tl.to(main._face.children, { opacity: 0, duration: .25, ease: 'power1.in' }, .55)
    .to(main, { scale: coverScale(size), duration: .8, ease: 'expo.inOut' }, .55);
  return tl;
}

// back from side k: the page shrinks into its side, the others fold in, then the real cube takes over
export function foldIn({ faces, k, size, onDone }) {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const { lay, cv } = overlay();
  const burst = particles(cv);
  const others = faces.map((f, i) => i).filter(i => i !== k).map(i => tile(faces[i], size, cx, cy, lay));
  const main = tile(faces[k], size, cx, cy, lay);
  main.classList.add('main');
  document.documentElement.classList.add('unfolding');
  gsap.set(main, { scale: coverScale(size) });
  gsap.set(main._face.children, { opacity: 0 });

  const tl = gsap.timeline({ onComplete: () => { lay.remove(); document.documentElement.classList.remove('unfolding'); onDone && onDone(); } });
  tl.to(main, { scale: 1, duration: .9, ease: 'expo.out' }, 0)
    .to(main._face.children, { opacity: 1, duration: .4 }, .45);
  others.forEach((t, i) => {
    const [nx, ny] = NET[i];
    gsap.set(t, { x: nx * size, y: ny * size, opacity: 0, scale: .82 });
    tl.add(() => burst(t.getBoundingClientRect(), t._colour, 60), .3 + .04 * i);
    tl.to(t, { opacity: 1, scale: 1, duration: .3, ease: 'power2.out' }, .35 + .04 * i)
      .to(t, { x: 0, y: 0, rotationY: nx ? -nx * 80 : 0, rotationX: ny ? ny * 80 : 0, opacity: 0, duration: .55, ease: 'power3.in' }, .6 + .04 * i);
  });
  return tl;
}
