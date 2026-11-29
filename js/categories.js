(() => {
  const trigger = document.querySelector('.menu');
  const panel = document.querySelector('#category-panel');
  const title = panel.querySelector('#category-title');
  const back = panel.querySelector('.category-back');
  const groups = panel.querySelector('.category-groups');
  const rows = Array.from(groups.querySelectorAll('.category-row'));
  const views = Array.from(panel.querySelectorAll('.subcategory-view'));
  const desktop = matchMedia('(min-width: 740px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ROOT_TITLE = 'Explore';
  const PANEL_WIDTH = 760;
  let mode = desktop.matches;
  let selected = null;
  let rootScroll = 0;
  let motion = null;
  let resizeFrame = 0;

  function listenMedia(query, handler) {
    if (query.addEventListener) query.addEventListener('change', handler);
    else query.addListener(handler);
  }

  function stopMotion() {
    if (motion) motion.cancel();
    motion = null;
  }

  function animate(view, direction) {
    stopMotion();
    if (reduced.matches || typeof view.animate !== 'function') return;
    const running = view.animate([
      { transform: `translateX(${direction * 24}px)`, opacity: .35 },
      { transform: 'translateX(0)', opacity: 1 }
    ], { duration: 240, easing: 'cubic-bezier(.22,.61,.36,1)' });
    motion = running;
    const clear = () => { if (motion === running) motion = null; };
    running.onfinish = running.oncancel = clear;
  }

  function render(row = null) {
    stopMotion();
    const view = row && document.getElementById(row.getAttribute('aria-controls'));
    selected = view ? row : null;
    const drillDown = Boolean(selected && !mode);
    title.textContent = drillDown ? row.textContent.trim() : ROOT_TITLE;
    panel.classList.toggle('is-subcategory', drillDown);
    groups.hidden = drillDown;
    back.hidden = !drillDown;
    rows.forEach(item => item.setAttribute('aria-expanded', String(item === selected)));
    views.forEach(item => {
      item.hidden = item !== view;
      if (mode && item === view) item.tabIndex = 0;
      else item.removeAttribute('tabindex');
    });
    return view;
  }

  function reset() {
    mode = desktop.matches;
    rootScroll = 0;
    render(mode ? rows[0] : null);
    panel.scrollTop = 0;
    groups.scrollTop = 0;
  }

  function position() {
    const header = trigger.closest('header').getBoundingClientRect();
    const width = Math.min(PANEL_WIDTH, window.innerWidth * .9);
    const left = Math.max(12, Math.min(trigger.getBoundingClientRect().left, window.innerWidth - width - 12));
    panel.style.setProperty('--panel-left', `${left}px`);
    panel.style.setProperty('--panel-top', `${Math.max(8, header.bottom + 8)}px`);
  }

  const isInteractive = () => panel.open && !panel.classList.contains('is-folded');

  function sync() {
    if (!isInteractive()) return;
    if (mode !== desktop.matches) {
      reset();
      title.focus({ preventScroll: true });
    }
    position();
  }

  function scheduleSync() {
    if (!isInteractive() || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      sync();
    });
  }

  function select(row) {
    if (!isInteractive()) return;
    sync();
    if (!mode && selected) return;
    if (!mode) rootScroll = panel.scrollTop;
    const view = render(row);
    if (!view) return;
    view.scrollTop = 0;
    if (!mode) {
      panel.scrollTop = 0;
      title.focus({ preventScroll: true });
      animate(view, 1);
    }
  }

  function goBack() {
    if (!isInteractive()) return;
    sync();
    if (mode || !selected) return;
    const previous = selected;
    render();
    panel.scrollTop = rootScroll;
    previous.focus({ preventScroll: true });
    if (!previous.matches(':focus-visible')) animate(groups, -1);
  }

  function open() {
    if (panel.open) return;
    reset();
    position();
    panel.classList.add('is-folded');
    panel.showModal();
    panel.getBoundingClientRect();
    panel.classList.remove('is-folded');
    trigger.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('categories-open');
    title.focus({ preventScroll: true });
  }

  function finishClose() {
    stopMotion();
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
    panel.close();
    render();
    panel.scrollTop = 0;
    panel.classList.remove('is-folded');
    document.documentElement.classList.remove('categories-open');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  function close() {
    if (!isInteractive()) return;
    stopMotion();
    panel.classList.add('is-folded');
    const duration = parseFloat(getComputedStyle(panel).transitionDuration) * 1000;
    if (!(duration > 0)) { finishClose(); return; }
    const fallback = setTimeout(finish, duration + 40);
    panel.addEventListener('transitionend', onEnd);
    function onEnd(event) {
      if (event.target === panel && event.propertyName === 'transform') finish();
    }
    function finish() {
      clearTimeout(fallback);
      panel.removeEventListener('transitionend', onEnd);
      finishClose();
    }
  }

  trigger.addEventListener('click', open);
  rows.forEach(row => row.addEventListener('click', () => select(row)));
  back.addEventListener('click', goBack);
  panel.querySelector('.category-close').addEventListener('click', close);
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  listenMedia(desktop, sync);
  listenMedia(reduced, () => { if (reduced.matches) stopMotion(); });
  window.addEventListener('resize', scheduleSync);
  window.addEventListener('pageshow', sync);
  window.visualViewport?.addEventListener('resize', scheduleSync);
  trigger.disabled = false;
})();
