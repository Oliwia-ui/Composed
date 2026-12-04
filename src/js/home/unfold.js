// Opening a side of the cube: the cube opens up quietly. The side you picked grows into the whole page,
// the other five slide a little way out and fade. Coming back plays it the other way round.
import { gsap } from '../lib/motion.js';

// where the five other sides land around the picked one, in tile widths
const NET = [[-.55, 0], [.55, 0], [0, -.55], [0, .55], [0, 0]];

function overlay() {
  const lay = document.createElement('div');
  lay.className = 'unfold';
  document.body.appendChild(lay);
  return { lay };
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
  return t;
}

const coverScale = size => Math.hypot(innerWidth, innerHeight) / size * 1.04;

// the picked side (index k) is facing you, centred, `size` px wide on screen
export function unfoldOut({ faces, k, size, onDone }) {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const { lay } = overlay();
  const others = faces.map((f, i) => i).filter(i => i !== k).map(i => tile(faces[i], size, cx, cy, lay));
  const main = tile(faces[k], size, cx, cy, lay);
  main.classList.add('main');
  document.documentElement.classList.add('unfolding');

  const tl = gsap.timeline({ onComplete: onDone });
  others.forEach((t, i) => {
    const [nx, ny] = NET[i];
    tl.fromTo(t, { x: 0, y: 0, opacity: 1 },
      { x: nx * size, y: ny * size, opacity: 0, duration: .55, ease: 'power2.out' }, 0);
  });
  tl.to(main._face.children, { opacity: 0, duration: .3, ease: 'power1.in' }, .15)
    .to(main, { scale: coverScale(size), duration: .75, ease: 'power3.inOut' }, .15);
  return tl;
}

// back from side k: the page shrinks into its side, the others fold in, then the real cube takes over
export function foldIn({ faces, k, size, onDone }) {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const { lay } = overlay();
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
    gsap.set(t, { x: nx * size, y: ny * size, opacity: 0, scale: 1 });
    tl.to(t, { x: 0, y: 0, opacity: 1, scale: 1, duration: .5, ease: 'power2.inOut' }, .35);
  });
  return tl;
}
