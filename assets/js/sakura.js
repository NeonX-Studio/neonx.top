(() => {
  const video = document.querySelector('[data-stage-video]');
  const toggle = document.querySelector('[data-stage-toggle]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setVideoPaused(paused) {
    if (!video || !toggle) return;
    if (paused) {
      video.pause();
      toggle.dataset.paused = 'true';
      toggle.textContent = 'Play motion';
    } else {
      video.play().catch(() => {});
      toggle.dataset.paused = 'false';
      toggle.textContent = 'Pause motion';
    }
  }

  function syncReducedMotion(matches) {
    if (!video) return;
    if (matches) {
      video.removeAttribute('autoplay');
      setVideoPaused(true);
    }
  }

  if (video && toggle) {
    syncReducedMotion(reducedMotion.matches);
    reducedMotion.addEventListener('change', (event) => syncReducedMotion(event.matches));
    toggle.addEventListener('click', () => {
      setVideoPaused(!video.paused);
    });
  }

  const dialog = document.querySelector('[data-lightbox-dialog]') || document.getElementById('sakura-lightbox');
  const dialogTitle = (dialog && dialog.querySelector('[data-lightbox-heading]')) || document.getElementById('sakura-lightbox-title');
  const dialogImg = (dialog && dialog.querySelector('[data-lightbox-image]')) || document.getElementById('sakura-lightbox-img');
  const dialogCaption = (dialog && dialog.querySelector('[data-lightbox-caption]')) || document.getElementById('sakura-lightbox-caption');
  const triggers = document.querySelectorAll('[data-lightbox-src]');

  if (!dialog || !dialogTitle || !dialogImg || !dialogCaption || !triggers.length) return;

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const thumb = trigger.querySelector('img');
      dialogImg.src = trigger.dataset.lightboxSrc || '';
      dialogImg.alt = thumb ? thumb.alt : '';
      dialogTitle.textContent = trigger.dataset.lightboxTitle || 'In-engine capture';
      dialogCaption.textContent = trigger.dataset.lightboxCaption || '';
      dialog.showModal();
    });
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (event) => {
      pressedOutside = event.target === dialog && outside(event);
    });
    dialog.addEventListener('pointerup', (event) => {
      if (pressedOutside && event.target === dialog && outside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }
})();
