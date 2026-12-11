(() => {
  'use strict';

  for (const versions of document.querySelectorAll('.pack-versions')) {
    const controls = versions.querySelector('.pack-version-tabs');
    const tabs = [...controls.querySelectorAll('button')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

    function select(selected) {
      tabs.forEach((tab, index) => {
        const active = index === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[index].hidden = !active;
      });
    }

    controls.setAttribute('role', 'tablist');
    tabs.forEach((tab, index) => {
      tab.setAttribute('role', 'tab');
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', event => {
        const last = tabs.length - 1;
        const targets = {
          ArrowRight: index === last ? 0 : index + 1,
          ArrowLeft: index === 0 ? last : index - 1,
          Home: 0,
          End: last,
        };
        if (!Object.hasOwn(targets, event.key)) return;
        event.preventDefault();
        const next = targets[event.key];
        select(next);
        tabs[next].focus();
      });
    });
    select(0);
    controls.hidden = false;
    versions.classList.add('is-enhanced');
  }

  const dialog = document.getElementById('pack-preview');
  if (typeof dialog?.showModal !== 'function') return;

  const title = document.getElementById('pack-preview-title');
  const player = document.getElementById('pack-preview-video');
  const count = document.getElementById('pack-preview-position');
  const error = document.getElementById('pack-preview-error');
  const previous = document.getElementById('pack-preview-previous');
  const next = document.getElementById('pack-preview-next');
  let sources = [];
  let current = 0;

  function showClip(index) {
    if (index < 0 || index >= sources.length) return;
    current = index;
    error.hidden = true;
    previous.disabled = index === 0;
    next.disabled = index === sources.length - 1;
    count.textContent = `Vídeo ${index + 1} de ${sources.length}`;
    player.pause();
    player.src = sources[index];
  }

  for (const link of document.querySelectorAll('.pack-preview-link')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || dialog.open) return;
      event.preventDefault();
      title.textContent = link.dataset.previewName;
      sources = [link.href, link.dataset.previewNext];
      dialog.showModal();
      showClip(0);
    });
  }

  previous.addEventListener('click', () => showClip(current - 1));
  next.addEventListener('click', () => showClip(current + 1));
  player.addEventListener('error', () => { if (dialog.open) error.hidden = false; });
  dialog.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
  });
})();
