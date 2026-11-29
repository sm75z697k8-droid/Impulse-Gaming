(async () => {
  const grid = document.querySelector('#product-preview-grid');
  const template = document.querySelector('#product-card-template');
  const credits = document.querySelector('#product-photo-credits');
  if (!grid || !template || !credits) return;
  const formatPrice = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', currencyDisplay: 'symbol' });
  const fragment = document.createDocumentFragment();
  const creditFragment = document.createDocumentFragment();
  function setupCardFeedback(grid) {
    let press = null;
    function clearPress() {
      if (!press) return;
      press.card.classList.remove('is-pressed');
      press = null;
    }
    grid.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      const card = event.target.closest('.product-card');
      if (!card || !grid.contains(card)) return;
      clearPress();
      press = { card, id: event.pointerId, x: event.clientX, y: event.clientY };
      card.classList.add('is-pressed');
    }, { passive: true });
    window.addEventListener('pointermove', event => {
      if (press && press.id === event.pointerId &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) clearPress();
    }, { passive: true });
    function finish(event) {
      if (press && press.id === event.pointerId) clearPress();
    }
    window.addEventListener('pointerup', finish, { passive: true });
    window.addEventListener('pointercancel', finish, { passive: true });
    window.addEventListener('scroll', clearPress, { passive: true });
    window.addEventListener('blur', clearPress);
    window.addEventListener('pagehide', clearPress);
  }

  function renderOffer(card, product, formatPrice) {
    const price = card.querySelector('.product-price');
    const previous = card.querySelector('.product-original-price');
    const status = card.querySelector('.product-availability');
    const label = status.querySelector('.product-availability-label');
    const validPrice = Number.isSafeInteger(product.priceSen) && product.priceSen >= 0;
    const sale = validPrice && Number.isSafeInteger(product.originalPriceSen) &&
      product.originalPriceSen > product.priceSen;
    price.textContent = validPrice ? formatPrice.format(product.priceSen / 100) : 'Price unavailable';
    price.classList.toggle('is-sale', sale);
    previous.hidden = !sale;
    if (sale) previous.querySelector('del').textContent = formatPrice.format(product.originalPriceSen / 100);
    const labels = { 'in-stock': 'In stock', 'pre-order': 'Pre-order', 'out-of-stock': 'Out of stock' };
    const state = Object.prototype.hasOwnProperty.call(labels, product.availability) ? product.availability : 'unknown';
    status.dataset.state = state;
    label.textContent = (product.demoOffer ? 'Demo · ' : '') + (labels[state] || 'Availability unverified');
  }

  function renderVariants(card, product) {
    const group = card.querySelector('.product-variants');
    const variants = Array.isArray(product.variants) ? product.variants : [];
    if (variants.length < 2) return;
    const swatches = group.querySelector('.product-swatches');
    const count = group.querySelector('.product-variant-count');
    for (const variant of variants.slice(0, 3)) {
      const dot = document.createElement('span');
      dot.className = 'product-swatch';
      const colours = (Array.isArray(variant.swatch) ? variant.swatch : [])
        .filter(colour => typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour))
        .slice(0, 2);
      if (colours.length === 2) {
        dot.style.background = 'linear-gradient(90deg, ' + colours[0] + ' 50%, ' + colours[1] + ' 50%)';
      } else if (colours.length === 1) {
        dot.style.backgroundColor = colours[0];
      }
      swatches.append(dot);
    }
    count.textContent = variants.length + ' colours';
    group.setAttribute('aria-label', count.textContent + ': ' + variants.map(v => v.name).join(', '));
    group.hidden = false;
  }

  let products;
  try {
    const response = await fetch('./data/products.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Catalogue unavailable');
    products = await response.json();
    if (!Array.isArray(products)) throw new Error('Invalid catalogue');
  } catch {
    grid.textContent = 'Products are temporarily unavailable. Please refresh.';
    return;
  }
  const visible = products.filter(p => p.published !== false && p.placements?.includes('new-arrivals'));
  if (!visible.length) { grid.textContent = 'No products to display yet.'; return; }
  for (const product of visible) {
    const card = template.content.cloneNode(true);
    const article = card.querySelector('.product-card');
    article.dataset.productId = product.id;
    const image = card.querySelector('img');
    const fallback = card.querySelector('.product-image-fallback');
    image.alt = product.alt;
    image.addEventListener('error', () => {
      image.hidden = true;
      fallback.hidden = false;
    }, { once: true });
    image.referrerPolicy = 'no-referrer';
    image.src = product.image;
    card.querySelector('.product-brand').textContent = product.brand || product.category;
    card.querySelector('.product-name').textContent = product.name;
    renderOffer(card, product, formatPrice);
    renderVariants(card, product);
    fragment.append(card);

    if (!product.credit?.source) continue;
    const credit = document.createElement('li');
    const source = document.createElement('a');
    source.href = product.credit.source;
    source.textContent = product.name + ' — ' + product.credit.author;
    credit.append(source);
    if (product.credit.licenseUrl && product.credit.license) {
      const license = document.createElement('a');
      license.href = product.credit.licenseUrl;
      license.textContent = product.credit.license;
      credit.append(' · ', license);
    } else if (product.credit.notice) {
      credit.append(' · ', product.credit.notice);
    }
    creditFragment.append(credit);
  }
  grid.replaceChildren(fragment);
  setupCardFeedback(grid);
  credits.replaceChildren(creditFragment);
})();
