// Функции работы с localStorage
function getCart() {
    return JSON.parse(localStorage.getItem('cart') || '[]');
}
function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCountDisplay();
}
function updateCartCountDisplay() {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const cartSpan = document.getElementById('cartCount');
    if (cartSpan) cartSpan.textContent = total;
}

// Рендер корзины
function renderCart() {
    const cart = getCart();
    const container = document.getElementById('cartItemsContainer');
    const summaryContainer = document.getElementById('cartSummary');
    const emptyDiv = document.getElementById('emptyCart');
    const cartLayout = document.querySelector('.cart-layout');

    if (!cart.length) {
        // Пустая корзина — показываем сообщение и кнопку «Перейти в каталог»
        if (container) container.innerHTML = '';
        if (summaryContainer) summaryContainer.innerHTML = '';
        if (emptyDiv) emptyDiv.style.display = 'block';
        if (cartLayout) cartLayout.style.display = 'none';
        return;
    }

    if (emptyDiv) emptyDiv.style.display = 'none';
    if (cartLayout) cartLayout.style.display = 'flex';

    // Рендер списка товаров
    let itemsHtml = '';
    let subtotal = 0;

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        itemsHtml += `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-image" style="background-image: url('${item.image || 'images/placeholder.webp'}');"></div>
                <div class="cart-item-details">
                    <div class="cart-item-title">${escapeHtml(item.name)}</div>
                    <div class="cart-item-price">${item.price.toLocaleString()} ₽</div>
                    <div class="cart-item-quantity">
                        <button class="qty-minus" data-id="${item.id}">−</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-plus" data-id="${item.id}">+</button>
                    </div>
                </div>
                <div class="cart-item-total">
                    <div class="item-total">${itemTotal.toLocaleString()} ₽</div>
                    <button class="remove-item" data-id="${item.id}"><i class="fas fa-trash-alt"></i></button>
                </div>
            </div>
        `;
    });

    container.innerHTML = itemsHtml;

    // Блок итогов
    const delivery = subtotal > 2000 ? 0 : 300;
    const total = subtotal + delivery;

    summaryContainer.innerHTML = `
        <div class="summary-card">
            <h3>Итого</h3>
            <div class="summary-row"><span>Товары (${cart.reduce((s,i)=>s+i.quantity,0)} шт.)</span><span>${subtotal.toLocaleString()} ₽</span></div>
            <div class="summary-row"><span>Доставка</span><span>${delivery === 0 ? 'Бесплатно' : delivery.toLocaleString() + ' ₽'}</span></div>
            <div class="summary-row total"><span>К оплате</span><span>${total.toLocaleString()} ₽</span></div>
            <button class="checkout-btn" id="checkoutBtn">Оформить заказ →</button>
            <a href="catalog.html" class="continue-shopping">← Продолжить покупки</a>
        </div>
    `;

    // Привязываем обработчики для кнопок +, -, удаления
    document.querySelectorAll('.qty-plus').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            changeQuantity(id, 1);
        });
    });
    document.querySelectorAll('.qty-minus').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            changeQuantity(id, -1);
        });
    });
    document.querySelectorAll('.remove-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            removeItem(id);
        });
    });

    // Кнопка оформления заказа
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            // Перенаправляем на страницу оформления заказа (можно создать order.html)
            window.location.href = 'order.html';
        });
    }
}

// Изменение количества товара
function changeQuantity(productId, delta) {
    let cart = getCart();
    const index = cart.findIndex(item => item.id === productId);
    if (index !== -1) {
        const newQty = cart[index].quantity + delta;
        if (newQty <= 0) {
            cart.splice(index, 1);
            showToast('Товар удалён из корзины', '#c2185b');
        } else {
            cart[index].quantity = newQty;
        }
        saveCart(cart);
        renderCart();           
        updateCartCountDisplay(); 
        window.dispatchEvent(new Event('storage'));
    }
}

function removeItem(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.id !== productId);
    saveCart(cart);
    renderCart();
    updateCartCountDisplay();
    showToast('Товар удалён', '#c2185b');
    window.dispatchEvent(new Event('storage'));
}

// Вспомогательная функция для экранирования HTML
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Уведомления
function showToast(message, bgColor) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.background = bgColor;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    renderCart();
    updateCartCountDisplay();
    window.addEventListener('storage', (e) => {
        if (e.key === 'cart') renderCart();
    });
});