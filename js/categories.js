const trigger = document.querySelector('.menu');
const panel = document.querySelector('#category-panel');
const closeButton = panel.querySelector('.category-close');


const title = panel.querySelector('#category-title');
const back = panel.querySelector('.category-back');
const groups = panel.querySelector('.category-groups');
const rows = Array.from(groups.querySelectorAll('.category-row'));
let currentRow = null;
let rootScroll = 0;

function showCategory(row) {
  if (panel.classList.contains('is-folded')) return;
  const view = document.getElementById(row.getAttribute('aria-controls'));
  if (!view) return;
  rootScroll = panel.scrollTop;
  currentRow = row;
  title.textContent = row.textContent.trim();
  panel.classList.add('is-subcategory');
  groups.hidden = true;
  back.hidden = false;
  view.hidden = false;
  panel.scrollTop = 0;
  title.focus({ preventScroll: true });
}

function showRoot(restoreFocus = false) {
  const previous = currentRow;
  panel.querySelectorAll('.subcategory-view').forEach(view => { view.hidden = true; });
  title.textContent = 'Categories';
  groups.hidden = false;
  back.hidden = true;
  panel.classList.remove('is-subcategory');
  currentRow = null;
  panel.scrollTop = restoreFocus ? rootScroll : 0;
  if (restoreFocus && previous) previous.focus({ preventScroll: true });
}

rows.forEach(row => row.addEventListener('click', () => showCategory(row)));
back.addEventListener('click', () => showRoot(true));

function positionPanel() {
  const header = trigger.closest('header').getBoundingClientRect();
  panel.style.setProperty('--panel-left', trigger.getBoundingClientRect().left + 'px');
  panel.style.setProperty('--panel-top', Math.max(8, header.bottom + 8) + 'px');
}

trigger.disabled = false;
trigger.addEventListener('click', () => {
  showRoot();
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
  showRoot();
  panel.classList.remove('is-folded');
  document.documentElement.classList.remove('categories-open');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.focus();
}
