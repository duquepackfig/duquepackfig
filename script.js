    const ageGate=document.getElementById('ageGate');
    const ageAccept=document.getElementById('ageAccept');
    const ageCancel=document.getElementById('ageCancel');
    const ageCountdown=document.getElementById('ageCountdown');
    ageAccept.setAttribute('aria-live','polite');
    const ageSessionKey='duquePackFigAgeConfirmed';
    const hasAgeConfirmation=()=>{try{return sessionStorage.getItem(ageSessionKey)==='true'}catch{return false}};
    const rememberAgeConfirmation=()=>{try{sessionStorage.setItem(ageSessionKey,'true')}catch{}};
    let ageTimer;
    const closeAgeGate=()=>{clearInterval(ageTimer);ageGate.classList.remove('is-open');ageGate.setAttribute('aria-hidden','true');document.body.classList.remove('age-locked')};
    const openAgeGate=(pack,paymentUrl)=>{clearInterval(ageTimer);let seconds=5;ageAccept.disabled=true;ageAccept.dataset.pack=pack;ageAccept.dataset.paymentUrl=paymentUrl;ageCountdown.textContent='Leia o aviso enquanto o botão é liberado.';ageAccept.textContent='AGUARDE '+seconds+' SEGUNDOS';ageGate.classList.add('is-open');ageGate.setAttribute('aria-hidden','false');document.body.classList.add('age-locked');ageTimer=setInterval(()=>{seconds-=1;if(seconds>0){ageAccept.textContent='AGUARDE '+seconds+' SEGUNDOS'}else{clearInterval(ageTimer);ageCountdown.textContent='Confirme sua maioridade para continuar.';ageAccept.textContent='SOU MAIOR DE 18 ANOS — CONTINUAR';ageAccept.disabled=false;ageAccept.focus()}},1000)};
    document.querySelectorAll('.buy-button[data-pack]').forEach(button => {
      button.addEventListener('click', event => {
        const { pack, paymentUrl } = button.dataset;
        if (pack !== 'Master Combo' && pack !== 'Hot +18') return;
        event.preventDefault();
        if (hasAgeConfirmation()) {
          if (paymentUrl) window.location.href = paymentUrl;
          return;
        }
        button.closest('.product-options-dialog[open]')?.close();
        openAgeGate(pack, paymentUrl);
      });
    });
    ageCancel.addEventListener('click',closeAgeGate);
    ageAccept.addEventListener('click',()=>{if(ageAccept.disabled)return;const paymentUrl=ageAccept.dataset.paymentUrl;rememberAgeConfirmation();closeAgeGate();if(paymentUrl)window.location.href=paymentUrl});

    document.querySelectorAll('.product-options-trigger').forEach(trigger => {
      const dialog = document.getElementById(trigger.getAttribute('aria-controls'));
      const close = dialog.querySelector('.product-options-close');
      trigger.addEventListener('click', () => {
        stopPreviewAudio();
        dialog.showModal();
      });
      close.addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        const outside = event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom;
        if (outside) dialog.close();
      });
    });

    const featuredGallery = document.querySelector('.pack-gallery');
    const featuredViewport = featuredGallery.parentElement;
    const featuredCards = [...featuredGallery.children];

    function repeatFeaturedCards() {
      return featuredCards.map(card => {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelector('video').removeAttribute('aria-label');
        return copy;
      });
    }

    featuredGallery.prepend(...repeatFeaturedCards());
    featuredGallery.append(...repeatFeaturedCards(), ...repeatFeaturedCards());

    const previewVideos = featuredGallery.querySelectorAll('.preview-video');
    const audioButtonTemplate = document.getElementById('previewAudioButton');
    let audiblePreview = null;

    function preparePreview(video) {
      if (video.hasAttribute('src')) return;
      const url = new URL(video.dataset.src, document.baseURI);
      url.searchParams.set('v', 'destaques-audio');
      video.src = url.href;
    }

    function stopPreviewAudio() {
      if (!audiblePreview) return;
      const { video, button } = audiblePreview;
      audiblePreview = null;
      video.muted = true;
      button.setAttribute('aria-pressed', 'false');
      button.title = 'Ativar som';
    }

    function togglePreviewAudio(video, button) {
      const wasAudible = audiblePreview?.video === video;
      stopPreviewAudio();
      if (wasAudible) return;

      const selection = { video, button };
      audiblePreview = selection;
      preparePreview(video);
      video.currentTime = 0;
      video.muted = false;
      button.setAttribute('aria-pressed', 'true');
      button.title = 'Silenciar';
      video.play().catch(() => {
        if (audiblePreview === selection) stopPreviewAudio();
      });
    }

    previewVideos.forEach(video => {
      const card = video.closest('figure');
      const button = audioButtonTemplate.content.firstElementChild.cloneNode(true);
      const label = video.getAttribute('aria-label') || card.querySelector('figcaption').textContent;
      button.setAttribute('aria-label', `Som da prévia — ${label}`);
      if (card.getAttribute('aria-hidden') === 'true') button.tabIndex = -1;
      button.addEventListener('click', () => togglePreviewAudio(video, button));
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) {
          button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      });
      card.append(button);
    });

    document.querySelectorAll('.product-preview-trigger').forEach(button => {
      button.addEventListener('click', stopPreviewAudio);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPreviewAudio();
    });

    const reduceFeaturedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const featuredCycleDuration = 38000;
    const manualScrollDelay = 650;
    let featuredCycleWidth = 0;
    let autoScrollPosition = 0;
    let resumeFeaturedAt = 0;
    let featuredVisible = !('IntersectionObserver' in window);
    let pointer = null;

    function setAutomaticPosition(position) {
      featuredViewport.scrollLeft = position;
      autoScrollPosition = featuredViewport.scrollLeft;
    }

    function measureFeaturedCycle() {
      const positionInCycles = featuredCycleWidth ? featuredViewport.scrollLeft / featuredCycleWidth : 1;
      featuredCycleWidth = featuredCards[0].offsetLeft - featuredGallery.firstElementChild.offsetLeft;
      setAutomaticPosition(positionInCycles * featuredCycleWidth);
    }

    measureFeaturedCycle();
    window.addEventListener('resize', measureFeaturedCycle);

    featuredViewport.addEventListener('scroll', () => {
      if (featuredViewport.scrollLeft !== autoScrollPosition) {
        resumeFeaturedAt = performance.now() + manualScrollDelay;
      }
      if (audiblePreview) {
        const viewport = featuredViewport.getBoundingClientRect();
        const video = audiblePreview.video.getBoundingClientRect();
        if (video.right <= viewport.left || video.left >= viewport.right) stopPreviewAudio();
      }
    });

    featuredViewport.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = {
        id: event.pointerId,
        isMouse: event.pointerType === 'mouse',
        x: event.clientX,
        startScroll: featuredViewport.scrollLeft,
        dragging: false
      };
    });

    window.addEventListener('pointermove', event => {
      if (pointer?.id !== event.pointerId || !pointer.isMouse) return;
      const distance = event.clientX - pointer.x;
      if (!pointer.dragging) {
        if (Math.abs(distance) < 6) return;
        pointer.dragging = true;
        featuredViewport.setPointerCapture(pointer.id);
        featuredViewport.classList.add('is-dragging');
      }
      featuredViewport.scrollLeft = pointer.startScroll - distance;
    });

    function releaseFeaturedPointer(event) {
      if (pointer?.id !== event.pointerId) return;
      if (pointer.dragging || event.type === 'pointercancel') {
        resumeFeaturedAt = performance.now() + manualScrollDelay;
      }
      pointer = null;
      featuredViewport.classList.remove('is-dragging');
    }

    window.addEventListener('pointerup', releaseFeaturedPointer);
    window.addEventListener('pointercancel', releaseFeaturedPointer);

    let previousFrame = performance.now();
    let remainingDistance = 0;

    function advanceFeaturedGallery(now) {
      const elapsed = Math.min(now - previousFrame, 50);
      previousFrame = now;
      requestAnimationFrame(advanceFeaturedGallery);
      if (!featuredVisible || !featuredCycleWidth || document.hidden || reduceFeaturedMotion.matches ||
          audiblePreview || pointer || now < resumeFeaturedAt) return;

      remainingDistance += elapsed * featuredCycleWidth / featuredCycleDuration;
      const pixels = Math.floor(remainingDistance);
      if (!pixels) return;
      remainingDistance -= pixels;

      const scrollableWidth = featuredViewport.scrollWidth - featuredViewport.clientWidth;
      if (scrollableWidth < featuredCycleWidth) return;
      const position = (featuredViewport.scrollLeft + pixels) % featuredCycleWidth;
      // An identical set on either side keeps the repeat out of view.
      const inset = scrollableWidth >= 2 * featuredCycleWidth ? featuredCycleWidth : 0;
      setAutomaticPosition(inset + position);
    }

    requestAnimationFrame(advanceFeaturedGallery);

    function playMutedPreview(video) {
      preparePreview(video);
      video.play().catch(() => {});
    }

    if ('IntersectionObserver' in window) {
      const previewObserver = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) playMutedPreview(target);
          else target.pause();
        });
      }, { rootMargin: '260px' });
      previewVideos.forEach(video => previewObserver.observe(video));

      const galleryObserver = new IntersectionObserver(entries => {
        featuredVisible = entries[0].isIntersecting;
        if (!featuredVisible) stopPreviewAudio();
      });
      galleryObserver.observe(featuredViewport);
    } else {
      previewVideos.forEach(playMutedPreview);
    }
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&ageGate.classList.contains('is-open'))closeAgeGate()});
