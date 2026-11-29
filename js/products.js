(() => {
  const grid = document.querySelector('#product-preview-grid');
  const template = document.querySelector('#product-card-template');
  if (!grid || !template) return;
  // Illustrative products only. Replace with verified catalogue records in Step 3.2.
  const products = [
    { id: 'demo-controller', category: 'Controllers', name: 'Wireless Gaming Controller', priceSen: 36900, image: './assets/images/products/demo-controller.svg', alt: 'Illustration of a black wireless controller' },
    { id: 'demo-handheld', category: 'Consoles', name: 'Handheld Gaming Console', priceSen: 248800, image: './assets/images/products/demo-handheld.svg', alt: 'Illustration of a handheld gaming console' }
  ];
  const formatPrice = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', currencyDisplay: 'symbol' });
  const fragment = document.createDocumentFragment();
  for (const product of products) {
    const card = template.content.cloneNode(true);
    const article = card.querySelector('.product-card');
    article.dataset.productId = product.id;
    const image = card.querySelector('img');
    image.src = product.image;
    image.alt = product.alt;
    card.querySelector('.product-category').textContent = product.category;
    card.querySelector('.product-name').textContent = product.name;
    card.querySelector('.product-price').textContent = formatPrice.format(product.priceSen / 100);
    fragment.append(card);
  }
  grid.replaceChildren(fragment);
})();
