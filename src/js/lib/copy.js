// "copy" next to the written-out email address.
export function copyButtons() {
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'copied'; }
    catch { b.textContent = 'select it above'; }
    setTimeout(() => { b.textContent = 'copy'; }, 1800);
  }));
}
