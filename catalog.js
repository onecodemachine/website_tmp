const categories = {
  cosmetics: 'Cosmetics',
  essentials: 'Daily Essentials',
};

const products = [
  { name: 'Botanical Face Serum', category: 'cosmetics', image: 'serum', priceCents: 2850, description: 'A facial serum in a glass dropper bottle, shown as an example of everyday skincare.' },
  { name: 'Daily Moisture Cream', category: 'cosmetics', image: 'cream', priceCents: 2390, description: 'A face cream in a compact jar, shown as part of a simple daily skincare routine.' },
  { name: 'Soft Rose Lip Color', category: 'cosmetics', image: 'lip-color', priceCents: 1575, description: 'A rose-toned lipstick with a muted finish for everyday makeup looks.' },
  { name: 'Ribbed Cotton Towels', category: 'essentials', image: 'towels', priceCents: 1840, description: 'Textured cotton towels for the bathroom or guest room.' },
  { name: 'Everyday Hand Wash', category: 'essentials', image: 'hand-wash', priceCents: 1025, description: 'A liquid hand wash in an amber pump bottle for the kitchen or bathroom sink.' },
  { name: 'Travel Comb & Pouch', category: 'essentials', image: 'comb', priceCents: 895, description: 'A compact comb paired with a woven pouch for carrying in a bag or keeping on a dresser.' },
];

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const grid = document.querySelector('#products');
const count = document.querySelector('.item-count');
const filterButtons = document.querySelectorAll('.filters button');
const dialog = document.querySelector('#product-dialog');
const closeDetail = dialog.querySelector('.close');
const detailAdd = document.querySelector('#detail-add');
const detailFeedback = document.querySelector('#detail-feedback');
const cartDialog = document.querySelector('#cart-dialog');
const cartCount = document.querySelector('#cart-count');
const cartItems = document.querySelector('#cart-items');
const cartEmpty = document.querySelector('#cart-empty');
const cartSubtotal = document.querySelector('#cart-subtotal');
const closeCart = document.querySelector('#close-cart');
const cartFeedback = document.querySelector('#cart-feedback');
const cartKey = 'zirun-cart-v1';
const maxQuantity = 99;
let detailProduct;
let cart = readCart();
let feedbackTimer;

function formatPrice(cents) {
  return currency.format(cents / 100);
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey));
    return new Map(products.flatMap(product => {
      const quantity = saved?.[product.image];
      return Number.isInteger(quantity) && quantity > 0
        ? [[product.image, Math.min(quantity, maxQuantity)]]
        : [];
    }));
  } catch {
    return new Map();
  }
}

function setQuantity(product, quantity, focusAction) {
  if (quantity > 0) cart.set(product.image, Math.min(quantity, maxQuantity));
  else cart.delete(product.image);
  try {
    localStorage.setItem(cartKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // The cart still works for the current page if storage is unavailable.
  }
  renderCart();
  if (focusAction) {
    const control = cartItems.querySelector(`[data-item="${product.image}"] [data-action="${focusAction}"]`);
    (control && !control.disabled ? control : closeCart).focus();
  }
}

function addToCart(product, feedback) {
  const quantity = cart.get(product.image) ?? 0;
  if (quantity === maxQuantity) {
    feedback.textContent = `Your cart already contains ${maxQuantity} units of ${product.name}.`;
    return;
  }
  setQuantity(product, quantity + 1);
  feedback.textContent = `${product.name} added. Quantity in cart: ${quantity + 1}.`;
}

function renderCart() {
  const cartProducts = products.filter(product => cart.has(product.image));
  const subtotalCents = cartProducts.reduce((total, product) => total + product.priceCents * cart.get(product.image), 0);
  cartCount.textContent = String([...cart.values()].reduce((sum, quantity) => sum + quantity, 0));
  cartEmpty.hidden = cart.size > 0;
  cartSubtotal.textContent = formatPrice(subtotalCents);
  cartItems.replaceChildren(...cartProducts.map(product => {
    const quantity = cart.get(product.image);
    const row = document.createElement('li');
    row.dataset.item = product.image;
    row.innerHTML = `
      <img src="assets/${product.image}.webp" alt="" width="64" height="64">
      <div class="cart-item-info">
        <strong></strong>
        <p class="cart-unit-price"></p>
        <div class="quantity-controls" role="group">
          <button type="button" data-action="decrease" aria-label="Decrease quantity">−</button>
          <span aria-live="polite"></span>
          <button type="button" data-action="increase" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <button class="cart-remove" type="button">Remove</button>`;
    row.querySelector('strong').textContent = product.name;
    row.querySelector('.cart-unit-price').textContent = `${formatPrice(product.priceCents)} each`;
    row.querySelector('.quantity-controls').setAttribute('aria-label', `Quantity for ${product.name}`);
    row.querySelector('.quantity-controls span').textContent = String(quantity);
    const decrease = row.querySelector('[data-action="decrease"]');
    const increase = row.querySelector('[data-action="increase"]');
    const remove = row.querySelector('.cart-remove');
    decrease.disabled = quantity === 1;
    increase.disabled = quantity === maxQuantity;
    decrease.addEventListener('click', () => setQuantity(product, quantity - 1, quantity === 2 ? 'increase' : 'decrease'));
    increase.addEventListener('click', () => setQuantity(product, quantity + 1, quantity === maxQuantity - 1 ? 'decrease' : 'increase'));
    remove.setAttribute('aria-label', `Remove ${product.name}`);
    remove.addEventListener('click', () => setQuantity(product, 0, 'remove'));
    return row;
  }));
}

function showDetails(product) {
  detailProduct = product;
  detailFeedback.textContent = '';
  const image = dialog.querySelector('#detail-image');
  image.src = `assets/${product.image}.webp`;
  image.alt = product.name;
  dialog.querySelector('#detail-name').textContent = product.name;
  dialog.querySelector('#detail-price').textContent = formatPrice(product.priceCents);
  dialog.querySelector('#detail-category').textContent = categories[product.category];
  dialog.querySelector('#detail-description').textContent = product.description;
  dialog.showModal();
  closeDetail.focus();
}

function renderProducts(category) {
  const visible = products.filter(product => category === 'all' || product.category === category);
  grid.replaceChildren(...visible.map(product => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.innerHTML = `
      <button type="button" class="product-details" aria-haspopup="dialog">
        <span class="product-media"><img src="assets/${product.image}.webp" alt="" width="480" height="480" loading="lazy"></span>
        <span class="product-info"><span class="category"></span><span class="name"></span><span class="product-price"></span></span>
      </button>
      <button type="button" class="button add-to-cart">Add to Cart</button>`;
    card.querySelector('.category').textContent = categories[product.category];
    card.querySelector('.name').textContent = product.name;
    card.querySelector('.product-price').textContent = formatPrice(product.priceCents);
    card.querySelector('.product-details').addEventListener('click', () => showDetails(product));
    const addButton = card.querySelector('.add-to-cart');
    addButton.setAttribute('aria-label', `Add to Cart: ${product.name}`);
    addButton.addEventListener('click', () => {
      addToCart(product, cartFeedback);
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => { cartFeedback.textContent = ''; }, 3500);
    });
    return card;
  }));
  filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
  count.textContent = `${visible.length} products`;
}

document.querySelectorAll('[data-category]').forEach(control => {
  control.addEventListener('click', () => renderProducts(control.dataset.category));
});

closeDetail.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
detailAdd.addEventListener('click', () => addToCart(detailProduct, detailFeedback));
document.querySelector('#open-cart').addEventListener('click', () => cartDialog.showModal());
closeCart.addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', event => {
  if (event.target === cartDialog) cartDialog.close();
});

renderProducts('all');
renderCart();
