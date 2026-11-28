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
  panel.showModal();
  trigger.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('categories-open');
  closeButton.focus();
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
  panel.close();
  document.documentElement.classList.remove('categories-open');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.focus();
}
