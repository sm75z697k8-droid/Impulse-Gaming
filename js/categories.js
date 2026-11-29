const trigger = document.querySelector('.menu');
const panel = document.querySelector('#category-panel');
const closeButton = panel.querySelector('.category-close');


const title = panel.querySelector('#category-title');
const back = panel.querySelector('.category-back');
const groups = panel.querySelector('.category-groups');
const rows = Array.from(groups.querySelectorAll('.category-row'));
let currentRow = null;
let rootScroll = 0;
const desktopPanel = matchMedia('(min-width: 740px)');
let wasDesktop = desktopPanel.matches;
const views = Array.from(panel.querySelectorAll('.subcategory-view'));

function selectDesktop(row) {
  const view = document.getElementById(row.getAttribute('aria-controls'));
  if (!view) return;
  stopViewMotion();
  currentRow = row;
  title.textContent = 'Explore';
  groups.hidden = false;
  back.hidden = true;
  panel.classList.remove('is-subcategory');
  rows.forEach(item => item.setAttribute('aria-expanded', String(item === row)));
  views.forEach(item => { item.hidden = item !== view; });
}


/* Motion stays local to the content; the dialog's own animation is untouched. */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let viewAnimation = null;

function stopViewMotion() {
  if (viewAnimation) viewAnimation.cancel();
  viewAnimation = null;
}

function animateView(view, direction) {
  stopViewMotion();
  if (reduceMotion.matches || typeof view.animate !== 'function') return;
  const animation = view.animate(
    [
      { transform: 'translateX(' + (direction * 24) + 'px)', opacity: .35 },
      { transform: 'translateX(0)', opacity: 1 }
    ],
    { duration: 240, easing: 'cubic-bezier(.22,.61,.36,1)' }
  );
  viewAnimation = animation;
  const clear = () => { if (viewAnimation === animation) viewAnimation = null; };
  animation.onfinish = clear;
  animation.oncancel = clear;
}

function handleMotionPreference() {
  if (reduceMotion.matches) stopViewMotion();
}
if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', handleMotionPreference);
else if (reduceMotion.addListener) reduceMotion.addListener(handleMotionPreference);


function showCategory(row) {
  if (!panel.open || panel.classList.contains('is-folded')) return;
  syncPanelMode();
  if (desktopPanel.matches) { selectDesktop(row); return; }
  if (currentRow) return;
  const view = document.getElementById(row.getAttribute('aria-controls'));
  if (!view) return;
  rootScroll = panel.scrollTop;
  currentRow = row;
  row.setAttribute('aria-expanded', 'true');
  title.textContent = row.textContent.trim();
  panel.classList.add('is-subcategory');
  groups.hidden = true;
  back.hidden = false;
  views.forEach(item => { item.hidden = item !== view; });
  panel.scrollTop = 0;
  title.focus({ preventScroll: true });
  animateView(view, 1);
}

function showRoot(restoreFocus = false) {
  stopViewMotion();
  const previous = currentRow;
  views.forEach(view => { view.hidden = true; });
  rows.forEach(row => row.setAttribute('aria-expanded', 'false'));
  title.textContent = 'Explore';
  groups.hidden = false;
  back.hidden = true;
  panel.classList.remove('is-subcategory');
  currentRow = null;
  panel.scrollTop = restoreFocus ? rootScroll : 0;
  if (restoreFocus && previous) {
    previous.focus({ preventScroll: true });
    // Do not fade the focused row when navigating with a keyboard.
    if (!previous.matches(':focus-visible')) animateView(groups, -1);
  }
}

rows.forEach(row => row.addEventListener('click', () => showCategory(row)));
back.addEventListener('click', () => {
  if (panel.open && !panel.classList.contains('is-folded') && currentRow) showRoot(true);
});

function positionPanel() {
  const header = trigger.closest('header').getBoundingClientRect();
  const width = Math.min(760, window.innerWidth * .9);
  const left = Math.max(12, Math.min(trigger.getBoundingClientRect().left, window.innerWidth - width - 12));
  panel.style.setProperty('--panel-left', left + 'px');
  panel.style.setProperty('--panel-top', Math.max(8, header.bottom + 8) + 'px');
}

trigger.disabled = false;
trigger.addEventListener('click', () => {
  showRoot();
  wasDesktop = desktopPanel.matches;
  if (wasDesktop) selectDesktop(rows[0]);
  positionPanel();
  panel.classList.add('is-folded');
  panel.showModal();
  // Establish the starting position before transitioning into view.
  panel.getBoundingClientRect();
  panel.classList.remove('is-folded');
  trigger.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('categories-open');
  panel.querySelector('#category-title').focus({ preventScroll: true });
});

function syncPanelMode() {
  if (!panel.open || panel.classList.contains('is-folded')) return;
  const nextDesktop = desktopPanel.matches;
  if (wasDesktop !== nextDesktop) {
    wasDesktop = nextDesktop;
    showRoot();
    if (nextDesktop) selectDesktop(rows[0]);
    title.focus({ preventScroll: true });
  }
  positionPanel();
}

// Listen to the actual layout breakpoint, not only window resize events.
if (desktopPanel.addEventListener) desktopPanel.addEventListener('change', syncPanelMode);
else if (desktopPanel.addListener) desktopPanel.addListener(syncPanelMode);
window.addEventListener('resize', syncPanelMode);
window.addEventListener('pageshow', syncPanelMode);
window.visualViewport?.addEventListener('resize', syncPanelMode);

closeButton.addEventListener('click', closePanel);
panel.addEventListener('cancel', event => {
  event.preventDefault();
  closePanel();
});
panel.addEventListener('click', event => {
  if (event.target !== panel) return;
  const rect = panel.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) closePanel();
});

function closePanel() {
  if (!panel.open || panel.classList.contains('is-folded')) return;
  stopViewMotion();
  panel.classList.add('is-folded');
  const duration = parseFloat(getComputedStyle(panel).transitionDuration) * 1000;
  if (duration > 0) {
    // Also complete dismissal if resizing or backgrounding interrupts the transition.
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
  } else {
    finishClose();
  }
}

function finishClose() {
  panel.close();
  showRoot();
  panel.classList.remove('is-folded');
  document.documentElement.classList.remove('categories-open');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.focus();
}
