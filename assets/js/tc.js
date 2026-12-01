(() => {
  // 1. 11-Era Progression Explorer (WAI-ARIA tablist + hidden="until-found" + beforematch sync)
  const explorer = document.querySelector('[data-era-explorer]');
  if (explorer) {
    const tablist = explorer.querySelector('[role="tablist"]');
    const tabs = Array.from(explorer.querySelectorAll('[role="tab"]'));
    const panels = Array.from(explorer.querySelectorAll('[role="tabpanel"]'));

    const panelForTab = (tab) =>
      panels.find((panel) => panel.getAttribute('aria-labelledby') === tab.id);

    const tabForPanel = (panel) =>
      tabs.find((tab) => tab.id === panel.getAttribute('aria-labelledby'));

    const selectTab = (nextTab, { focus = false } = {}) => {
      if (!nextTab) return;
      for (const tab of tabs) {
        const isSelected = tab === nextTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.tabIndex = isSelected ? 0 : -1;
        tab.toggleAttribute('focusgroupstart', isSelected);
      }
      for (const panel of panels) {
        const isActive = panel.getAttribute('aria-labelledby') === nextTab.id;
        if (isActive) {
          panel.hidden = false;
          panel.tabIndex = 0;
        } else {
          panel.hidden = 'until-found';
          panel.removeAttribute('tabindex');
        }
      }
      if (focus) {
        nextTab.focus();
      }
      try {
        nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
      } catch {
        nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    for (const tab of tabs) {
      tab.addEventListener('click', () => selectTab(tab));
    }

    if (tablist) {
      tablist.addEventListener('keydown', (event) => {
        const currentIndex = tabs.indexOf(document.activeElement);
        if (currentIndex === -1) return;
        let targetIndex = -1;
        if (event.key === 'ArrowRight') {
          targetIndex = (currentIndex + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft') {
          targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          targetIndex = 0;
        } else if (event.key === 'End') {
          targetIndex = tabs.length - 1;
        }
        if (targetIndex !== -1) {
          event.preventDefault();
          selectTab(tabs[targetIndex], { focus: true });
        }
      });

      // Scrollability edge-fade fallback when CSS scroll-driven animations are unavailable
      if (!CSS.supports('animation-timeline', 'scroll()') && tabs.length > 1) {
        const first = tabs[0];
        const last = tabs[tabs.length - 1];
        const observer = new IntersectionObserver(
          (entries) => {
            for (const { target, intersectionRatio } of entries) {
              tablist.classList.toggle(
                target === first ? 'more-start' : 'more-end',
                intersectionRatio < 1
              );
            }
          },
          { root: tablist, threshold: 1, rootMargin: '1px' }
        );
        observer.observe(first);
        observer.observe(last);
      }
    }

    // Synchronize tab selection when Find-in-page or fragment navigation reveals a hidden panel
    explorer.addEventListener('beforematch', (event) => {
      const matchedPanel = event.target.closest('[role="tabpanel"]');
      if (!matchedPanel) return;
      const matchedTab = tabForPanel(matchedPanel);
      if (matchedTab) {
        selectTab(matchedTab, { focus: false });
      }
    });

    const syncFromHash = () => {
      if (!window.location.hash) return;
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      if (target.getAttribute('role') === 'tab') {
        selectTab(target, { focus: false });
        return;
      }
      const containingPanel = target.closest('[role="tabpanel"]');
      if (containingPanel && explorer.contains(containingPanel)) {
        const ownerTab = tabForPanel(containingPanel);
        if (ownerTab && panelForTab(ownerTab) === containingPanel) {
          selectTab(ownerTab, { focus: false });
        }
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
  }

  // 2. 18-Mod Architecture Filter Matrix (<search> + aria-pressed)
  const filterButtons = Array.from(document.querySelectorAll('[data-mod-filter]'));
  const modCards = Array.from(document.querySelectorAll('[data-mod-group]'));
  const modCount = document.getElementById('tc-mod-count');

  if (filterButtons.length && modCards.length) {
    for (const btn of filterButtons) {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.modFilter || 'all';
        const label = btn.dataset.modLabel || filter;
        for (const item of filterButtons) {
          item.setAttribute('aria-pressed', item === btn ? 'true' : 'false');
        }
        let visible = 0;
        for (const card of modCards) {
          const match = filter === 'all' || card.dataset.modGroup === filter;
          card.hidden = !match;
          if (match) visible += 1;
        }
        if (modCount) {
          modCount.textContent =
            filter === 'all'
              ? `Showing all ${visible} independent NeoForge 26.3 modules`
              : `Showing ${visible} modules in ${label}`;
        }
      });
    }
  }

  // 3. Native <dialog closedby="any"> Lightbox + Safari pointer-bounds fallback
  const dialog = document.querySelector('[data-lightbox-dialog]');
  const dialogTitle = dialog && dialog.querySelector('[data-lightbox-heading]');
  const dialogImg = dialog && dialog.querySelector('[data-lightbox-image]');
  const dialogCaption = dialog && dialog.querySelector('[data-lightbox-caption]');
  const triggers = document.querySelectorAll('[data-lightbox-src]');

  if (dialog && dialogTitle && dialogImg && dialogCaption && triggers.length) {
    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const thumb = trigger.querySelector('img');
        dialogImg.src = trigger.dataset.lightboxSrc || '';
        dialogImg.alt = trigger.dataset.lightboxAlt || (thumb ? thumb.alt : '');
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
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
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
  }
})();
