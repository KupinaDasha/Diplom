// favorites.js — отображение избранного, добавление в корзину, удаление

function getFavorites() {
    return JSON.parse(localStorage.getItem('favorites') || '[]');
}
function saveFavorites(favs) {
    localStorage.setItem('favorites', JSON.stringify(favs));
    updateFavCountDisplay();
}
function updateFavCountDisplay() {
    const favs = getFavorites();
    const span = document.getElementById('favoritesCount');
    if (span) span.textContent = favs.length;
}
function addToCart(product) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.quantity += 1;
    else cart.push({ ...product, quantity: 1 });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCountDisplay();
    showToast('Добавлено в корзину', '#9b4d96');
}
function updateCartCountDisplay() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const total = cart.reduce((s, i) => s + (i.quantity || 1), 0);
    const span = document.getElementById('cartCount');
    if (span) span.textContent = total;
}
function showToast(msg, bg) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.background = bg;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}
function renderFavorites() {
    const favs = getFavorites();
    const container = document.getElementById('favoritesGrid');
    const emptyDiv = document.getElementById('emptyFavorites');
    if (!favs.length) {
        container.innerHTML = '';
        emptyDiv.style.display = 'block';
        return;
    }
    emptyDiv.style.display = 'none';
    container.innerHTML = favs.map(item => `
        <div class="favorite-card" data-id="${item.id}">
            <div class="fav-card-image" style="background-image: url('${item.image || 'images/placeholder.webp'}');"></div>
            <div class="fav-card-info">
                <div class="fav-card-title">${escapeHtml(item.name)}</div>
                <div class="fav-card-price">${item.price.toLocaleString()} ₽</div>
                <div class="fav-card-actions">
                    <button class="btn-cart-from-fav" data-id="${item.id}" data-name="${item.name}" data-price="${item.price}" data-image="${item.image}">В корзину</button>
                    <button class="btn-remove-fav" data-id="${item.id}"><i class="fas fa-trash-alt"></i> Удалить</button>
                </div>
            </div>
        </div>
    `).join('');
    // обработчики
    document.querySelectorAll('.btn-cart-from-fav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            const name = btn.dataset.name;
            const price = parseInt(btn.dataset.price);
            const image = btn.dataset.image;
            addToCart({ id, name, price, image });
        });
    });
    document.querySelectorAll('.btn-remove-fav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            let favs = getFavorites();
            favs = favs.filter(f => f.id !== id);
            saveFavorites(favs);
            renderFavorites();
            showToast('Удалено из избранного', '#c2185b');
            // обновим счётчик в шапке
            const favSpan = document.getElementById('favoritesCount');
            if (favSpan) favSpan.textContent = favs.length;
        });
    });
}
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}
document.addEventListener('DOMContentLoaded', () => {
    renderFavorites();
    updateCartCountDisplay();
    updateFavCountDisplay();
});