const trigger = document.querySelector('.menu');
const panel = document.querySelector('#category-panel');
const closeButton = panel.querySelector('.category-close');

function positionPanel() {
  const header = trigger.closest('header').getBoundingClientRect();
  panel.style.setProperty('--panel-left', trigger.getBoundingClientRect().left + 'px');
  panel.style.setProperty('--panel-top', Math.max(8, header.bottom + 8) + 'px');
}

trigger.disabled = false;
trigger.addEventListener('click', () => {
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

window.addEventListener('resize', () => {
  if (panel.open) positionPanel();
});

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
  panel.classList.remove('is-folded');
  document.documentElement.classList.remove('categories-open');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.focus();
}
