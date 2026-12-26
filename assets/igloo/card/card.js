export function playerCard(onOpen) {
  const dialog = document.querySelector('#player-card');
  const views = dialog.querySelectorAll('figure');
  const toggles = dialog.querySelectorAll('button[aria-controls]');

  function showView(id) {
    for (const view of views) view.hidden = view.id !== id;
    for (const toggle of toggles) {
      toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-controls') === id));
    }
  }

  function open() {
    if (dialog.open) return;
    onOpen();
    showView('portrait');
    dialog.showModal();
  }

  dialog.querySelector('.card-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      const selected = toggle.getAttribute('aria-pressed') === 'true';
      showView(selected ? 'portrait' : toggle.getAttribute('aria-controls'));
    });
  }

  return { open, get active() { return dialog.open; } };
}
