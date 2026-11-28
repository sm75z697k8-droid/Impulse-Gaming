(() => {
  const header = document.querySelector('header[aria-label="Store header"]');
  const search = header.querySelector('input[type="search"]');
  const panel = document.querySelector('#category-panel');
  const mobile = matchMedia('(max-width: 739.98px)');
  const landscape = matchMedia('(min-width: 600px) and (orientation: landscape) and (max-height: 500px)');
  const fullPlaceholder = search.placeholder;
  let scheduled = false;

  function update() {
    scheduled = false;
    const y = Math.max(0, window.scrollY);
    header.classList.toggle('is-scrolled', y > 12);
    const compact = header.classList.contains('is-compact');
    const eligible = mobile.matches && !landscape.matches;
    if (eligible && (panel.open || document.activeElement === search)) return;
    const next = eligible && (compact ? y > 80 : y >= 160);
    if (compact === next) return;
    header.classList.toggle('is-compact', next);
    search.placeholder = next ? 'Search…' : fullPlaceholder;
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  search.addEventListener('blur', schedule);
  panel.addEventListener('close', schedule);
  schedule();
})();
