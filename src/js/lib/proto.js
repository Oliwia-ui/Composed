// "see the Figma file": the real Figma design file opens in a full-screen layer. Nothing loads until someone asks for it.
export function protoButtons() {
  document.querySelectorAll('[data-proto]').forEach(btn => btn.addEventListener('click', () => {
    const url = btn.dataset.proto;
    const lay = document.createElement('div');
    lay.className = 'protolay';
    lay.setAttribute('role', 'dialog');
    lay.setAttribute('aria-modal', 'true');
    lay.setAttribute('aria-label', 'Figma design file');
    lay.innerHTML = `<div class="bar"><span>the Figma file · zoom and pan around the canvas · <a href="${url}" target="_blank" rel="noopener">open in Figma ↗</a></span><button type="button">close ✕</button></div>
      <iframe title="Figma design file" allowfullscreen loading="eager" src="https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url)}"></iframe>`;
    document.body.appendChild(lay);
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => lay.classList.add('on'));
    const close = () => {
      lay.classList.remove('on');
      document.documentElement.style.overflow = '';
      removeEventListener('keydown', esc);
      setTimeout(() => lay.remove(), 350);
      btn.focus();
    };
    const esc = e => { if (e.key === 'Escape') close(); };
    lay.querySelector('button').addEventListener('click', close);
    addEventListener('keydown', esc);
    lay.querySelector('button').focus();
  }));
}
