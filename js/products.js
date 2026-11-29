import { products } from './catalogue.js?v=3.2.3';

(() => {
  const grid = document.querySelector('#product-preview-grid');
  const template = document.querySelector('#product-card-template');
  const credits = document.querySelector('#product-photo-credits');
  if (!grid || !template || !credits) return;
  const formatPrice = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', currencyDisplay: 'symbol' });
  const fragment = document.createDocumentFragment();
  const creditFragment = document.createDocumentFragment();
  for (const product of products) {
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
    card.querySelector('.product-price').textContent = formatPrice.format(product.priceSen / 100);
    fragment.append(card);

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
  credits.replaceChildren(creditFragment);
})();
