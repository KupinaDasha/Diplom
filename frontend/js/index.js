// index.js — логика главной страницы с загрузкой из БД

const API_BASE = '/api';
let products = [];

// Загрузка товаров из базы данных
async function loadProductsFromDB() {
    try {
        const response = await fetch(`${API_BASE}/products`);
        const data = await response.json();
        if (data.success) {
            products = data.products;
            loadBestsellers();
            loadNewArrivals();
        }
    } catch (error) {
        console.error('Ошибка загрузки товаров:', error);
    }
}

// Рендер карточек товаров
function renderProducts(productsArray, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (!productsArray.length) {
        container.innerHTML = '<div class="empty-message">Товары загружаются...</div>';
        return;
    }
    
    container.innerHTML = productsArray.map(product => `
        <div class="product-card" data-id="${product.id}">
            <div class="product-badge">
                ${product.is_hit ? '<span class="badge-hit">Хит продаж</span>' : ''}
                ${product.is_new ? '<span class="badge-new">Новинка</span>' : ''}
                ${product.stock < 5 && product.stock > 0 ? '<span class="badge-low"> Скоро закончится</span>' : ''}
            </div>
            <div class="product-image" style="background-image: url('${product.image || '/images/placeholder.webp'}');"></div>
            <div class="product-info">
                <h3 class="product-title">${escapeHtml(product.name)}</h3>
                <div class="product-price">
                    <span class="current-price">${product.price.toLocaleString()} ₽</span>
                    ${product.old_price ? `<span class="old-price">${product.old_price.toLocaleString()} ₽</span>` : ''}
                </div>
                <div class="product-actions">
                    <button class="add-to-cart-btn" data-id="${product.id}" data-name="${escapeHtml(product.name)}" data-price="${product.price}" data-image="${product.image || '/images/placeholder.webp'}">
                        <i class="fas fa-shopping-bag"></i> В корзину
                    </button>
                    <button class="add-to-fav-btn" data-id="${product.id}" data-name="${escapeHtml(product.name)}" data-price="${product.price}" data-image="${product.image || '/images/placeholder.webp'}">
                        <i class="far fa-heart"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    attachProductEvents();
}

function attachProductEvents() {
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            addToCart({
                id: parseInt(btn.dataset.id),
                name: btn.dataset.name,
                price: parseInt(btn.dataset.price),
                image: btn.dataset.image,
                quantity: 1
            });
        });
    });
    
    document.querySelectorAll('.add-to-fav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const product = {
                id: parseInt(btn.dataset.id),
                name: btn.dataset.name,
                price: parseInt(btn.dataset.price),
                image: btn.dataset.image
            };
            toggleFavorite(product);
            updateFavButtonStyle(btn, product.id);
        });
        updateFavButtonStyle(btn, parseInt(btn.dataset.id));
    });
}

function updateFavButtonStyle(btn, productId) {
    let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const isFav = favs.some(item => item.id === productId);
    btn.innerHTML = isFav ? '<i class="fas fa-heart" style="color:#c2185b;"></i>' : '<i class="far fa-heart"></i>';
}

// Корзина
function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
function saveCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); updateCartCount(); }

function addToCart(product) {
    let cart = getCart();
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCart(cart);
    showToast('Товар добавлен в корзину', 'success');
}

function updateCartCount() {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const cartSpan = document.getElementById('cartCount');
    if (cartSpan) cartSpan.textContent = total;
}

// Избранное
function getFavorites() { return JSON.parse(localStorage.getItem('favorites') || '[]'); }
function saveFavorites(favs) { localStorage.setItem('favorites', JSON.stringify(favs)); updateFavCount(); }

function toggleFavorite(product) {
    let favs = getFavorites();
    const exists = favs.some(item => item.id === product.id);
    if (exists) {
        favs = favs.filter(item => item.id !== product.id);
        showToast('Удалено из избранного', 'info');
    } else {
        favs.push(product);
        showToast('Добавлено в избранное', 'success');
    }
    saveFavorites(favs);
    return !exists;
}

function updateFavCount() {
    const favs = getFavorites();
    const favSpan = document.getElementById('favoritesCount');
    if (favSpan) favSpan.textContent = favs.length;
}

// Уведомления
function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${type === 'success' ? '#4caf50' : '#9b4d96'}; color:white; padding:12px 24px; border-radius:40px; z-index:10000;`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}

// Хиты продаж и новинки
function loadBestsellers() {
    const hits = products.filter(p => p.is_hit === 1);
    renderProducts(hits.slice(0, 4), 'bestsellersGrid');
}

function loadNewArrivals() {
    const news = products.filter(p => p.is_new === 1);
    renderProducts(news.slice(0, 4), 'newArrivalsGrid');
}

// Отзывы
function initReviews() {
    let reviews = JSON.parse(localStorage.getItem('reviews') || '[]');
    if (reviews.length === 0) {
        reviews = [
            { name: "Анна", rating: 5, text: "Заказывала розы на годовщину. Цветы свежайшие, доставка вовремя!", date: "2026-03-15" },
            { name: "Дмитрий", rating: 5, text: "Отличный сервис! Доставка точно в интервал, букет супер.", date: "2026-03-10" },
            { name: "Елена", rating: 4, text: "Очень понравился букет невесты, сделали как на фото.", date: "2026-03-05" }
        ];
        localStorage.setItem('reviews', JSON.stringify(reviews));
    }
    displayReviews(reviews);
}

function displayReviews(reviews) {
    const container = document.getElementById('reviewsSliderWrapper');
    if (!container) return;
    container.innerHTML = reviews.map(rev => `
        <div class="swiper-slide review-card">
            <div class="review-header"><div class="review-stars">${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)}</div><span class="review-name">${escapeHtml(rev.name)}</span></div>
            <p class="review-text">${escapeHtml(rev.text)}</p><span class="review-date">${rev.date}</span>
        </div>
    `).join('');
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;');
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    loadProductsFromDB();
    initReviews();
    updateCartCount();
    updateFavCount();
    
    // Модальное окно отзыва
    const modal = document.getElementById('reviewModal');
    const addBtn = document.getElementById('addReviewBtn');
    const closeBtn = document.querySelector('.modal-close');
    const stars = document.querySelectorAll('#ratingStars i');
    const ratingInput = document.getElementById('reviewRating');
    const form = document.getElementById('reviewForm');
    
    if (addBtn) addBtn.onclick = () => modal.style.display = 'flex';
    if (closeBtn) closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    
    stars.forEach(star => {
        star.onclick = () => {
            const rate = parseInt(star.dataset.rate);
            ratingInput.value = rate;
            stars.forEach((s, idx) => s.className = idx < rate ? 'fas fa-star' : 'far fa-star');
        };
    });
    
    if (form) {
        form.onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('reviewName').value.trim();
            const rating = parseInt(ratingInput.value);
            const text = document.getElementById('reviewText').value.trim();
            const consent = document.getElementById('reviewConsent').checked;
            if (!name || !text) { alert('Заполните имя и отзыв'); return; }
            if (!consent) { alert('Необходимо согласие на обработку данных'); return; }
            let reviews = JSON.parse(localStorage.getItem('reviews') || '[]');
            reviews.unshift({ name, rating, text, date: new Date().toISOString().slice(0,10) });
            localStorage.setItem('reviews', JSON.stringify(reviews));
            displayReviews(reviews);
            modal.style.display = 'none';
            form.reset();
            showToast('Спасибо! Отзыв отправлен на модерацию', 'success');
        };
    }
});

// Синхронизация между вкладками
window.addEventListener('storage', (e) => {
    if (e.key === 'cart') updateCartCount();
    if (e.key === 'favorites') updateFavCount();
});