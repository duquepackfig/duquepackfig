(() => {
  'use strict';

  const dialog = document.getElementById('allPreviewsDialog');
  const openers = document.querySelectorAll('.product-preview-trigger');
  if (!dialog || !openers.length) return;

  const panel = document.getElementById('allPreviewsPanel');
  const title = document.getElementById('allPreviewsTitle');
  const sample = document.getElementById('allPreviewsSample');
  const carousel = document.getElementById('allPreviewsCarousel');
  const stage = document.getElementById('allPreviewsStage');
  const previous = document.getElementById('allPreviewsPrevious');
  const next = document.getElementById('allPreviewsNext');
  const position = document.getElementById('allPreviewsPosition');
  const empty = document.getElementById('allPreviewsEmpty');
  const closeButton = document.getElementById('allPreviewsClose');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Use o identificador do card e a ordem dos vídeos no carrossel.
  const packClips = {
    anime: [
      { src: 'previews-packs/animes-amostra.mp4', poster: 'previews-packs/animes-amostra.jpg' },
      { src: 'previews-packs/animes-amostra-2.mp4', poster: 'previews-packs/animes-amostra-2.jpg' },
      { src: 'previews-packs/animes-amostra-3.mp4', poster: 'previews-packs/animes-amostra-3.jpg' },
    ],
    'respostas-ironicas': [
      { src: 'previews-packs/respostas-amostra-1.mp4', poster: 'previews-packs/respostas-amostra-1.jpg' },
      { src: 'previews-packs/respostas-amostra-2.mp4', poster: 'previews-packs/respostas-amostra-2.jpg' },
      { src: 'previews-packs/respostas-amostra-3.mp4', poster: 'previews-packs/respostas-amostra-3.jpg' },
    ],
    flertes: [
      { src: 'previews-packs/flertes-amostra-1.mp4', poster: 'previews-packs/flertes-amostra-1.jpg' },
      { src: 'previews-packs/flertes-amostra-2.mp4', poster: 'previews-packs/flertes-amostra-2.jpg' },
    ],
    conselho: [
      { src: 'previews-packs/conselho-amostra-1.mp4', poster: 'previews-packs/conselho-amostra-1.jpg' },
    ],
    'humor-feminino': [
      { src: 'previews-packs/humor-feminino-amostra-1.mp4', poster: 'previews-packs/humor-feminino-amostra-1.jpg' },
      { src: 'previews-packs/humor-feminino-amostra-2.mp4', poster: 'previews-packs/humor-feminino-amostra-2.jpg' },
    ],
    futebol: [
      { src: 'previews-packs/futebol-amostra-1.mp4', poster: 'previews-packs/futebol-amostra-1.jpg' },
      { src: 'previews-packs/futebol-amostra-2.mp4', poster: 'previews-packs/futebol-amostra-2.jpg' },
      { src: 'previews-packs/futebol-amostra-3.mp4', poster: 'previews-packs/futebol-amostra-3.jpg' },
    ],
  };

  let previousFocus = null;
  let slides = [];
  let current = 0;
  let secondSide = 1;
  let drag = null;

  function setPlayback() {
    for (const { video } of slides) {
      if (dialog.open && !document.hidden) video.play().catch(() => {});
      else video.pause();
    }
  }

  function makeSlide(clip) {
    const card = document.createElement('div');
    card.className = 'all-previews-card';
    const video = document.createElement('video');
    video.className = 'all-previews-video';
    video.defaultMuted = true;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'auto';
    if (clip.poster) video.poster = clip.poster;
    video.src = clip.src;
    card.append(video);
    return { card, video };
  }

  function placeSlides() {
    slides.forEach(({ card }, index) => {
      const offset = (index - current + slides.length) % slides.length;
      const slot = offset === 0 ? 0 : (slides.length === 2 ? secondSide : (offset === 1 ? 1 : -1));
      card.dataset.slot = String(slot);
    });
    position.textContent = `Vídeo ${current + 1} de ${slides.length}`;
  }

  function moveSlides(direction) {
    if (slides.length < 2) return;
    const before = slides.map(({ card }) => ({
      transform: getComputedStyle(card).transform,
      scale: getComputedStyle(card).scale,
      opacity: getComputedStyle(card).opacity,
      slot: Number(card.dataset.slot),
    }));
    for (const { card } of slides) card.getAnimations().forEach(animation => animation.cancel());
    stage.style.removeProperty('--drag-offset');
    current = (current + direction + slides.length) % slides.length;
    secondSide = -direction;
    placeSlides();
    if (reduceMotion.matches) return;

    slides.forEach(({ card }, index) => {
      const { slot: oldSlot, ...start } = before[index];
      const style = getComputedStyle(card);
      const end = { transform: style.transform, scale: style.scale, opacity: style.opacity };
      const wraps = (Number(card.dataset.slot) - oldSlot) * direction > 0;
      const frames = wraps
        ? [start, { ...start, opacity: 0, offset: 0.38 }, { ...end, opacity: 0, offset: 0.46 }, end]
        : [start, end];
      card.animate(frames, { duration: 330, easing: 'cubic-bezier(.22,.75,.28,1)' });
    });
  }

  function clearDrag() {
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null;
    stage.style.removeProperty('--drag-offset');
  }

  function selectPack(pack, name) {
    panel.scrollTop = 0;
    clearDrag();
    for (const { video } of slides) video.pause();
    slides = (packClips[pack] ?? []).map(makeSlide);
    current = 0;
    secondSide = 1;
    stage.replaceChildren(...slides.map(({ card }) => card));
    carousel.hidden = slides.length === 0;
    carousel.classList.toggle('has-multiple-videos', slides.length > 1);
    previous.hidden = next.hidden = slides.length < 2;
    sample.hidden = slides.length === 0;
    empty.hidden = slides.length > 0;

    if (slides.length) {
      carousel.setAttribute('aria-label', `Vídeos de amostra — ${name}`);
      placeSlides();
      setPlayback();
    } else {
      empty.textContent = 'As prévias deste pack estarão disponíveis em breve.';
    }
  }

  openers.forEach(opener => {
    opener.addEventListener('click', () => {
      if (dialog.open) return;
      const { previewPack, previewName } = opener.dataset;
      previousFocus = opener;
      title.textContent = `Prévias — ${previewName}`;
      dialog.showModal();
      document.body.classList.add('all-previews-open');
      selectPack(previewPack, previewName);
      closeButton.focus({ preventScroll: true });
    });
  });
  previous.addEventListener('click', () => moveSlides(-1));
  next.addEventListener('click', () => moveSlides(1));
  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveSlides(event.key === 'ArrowRight' ? 1 : -1);
  });
  stage.addEventListener('pointerdown', event => {
    if (slides.length < 2 || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || reduceMotion.matches) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.abs(x) > Math.abs(y)) {
      stage.style.setProperty('--drag-offset', `${Math.max(-60, Math.min(60, x * 0.45))}px`);
    }
  });
  stage.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.abs(x) > 32 && Math.abs(x) > Math.abs(y)) moveSlides(x < 0 ? 1 : -1);
    clearDrag();
  });
  stage.addEventListener('pointercancel', clearDrag);
  stage.addEventListener('lostpointercapture', () => {
    drag = null;
    stage.style.removeProperty('--drag-offset');
  });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    clearDrag();
    setPlayback();
    stage.replaceChildren();
    slides = [];
    document.body.classList.remove('all-previews-open');
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
  });
  document.addEventListener('visibilitychange', setPlayback);
})();
