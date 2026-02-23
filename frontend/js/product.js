// Данные товара 
const currentProduct = {
    id: 1,
    name: "Нежный шёпот",
    price: 2590,
    oldPrice: 3290,
    image: "images/rose-bouquet.webp",
    images: ["images/rose-bouquet.webp","images/rose-bouquet-2.webp","images/rose-bouquet-3.webp"],
    description: "Букет из 51 розы кремового оттенка...",
    stock: 12,
    inFav: false
};

// Рекомендации (блок "С этим букетом покупают")
const recommendations = [
    { id: 101, name: "Открытка с любовью", price: 290, image: "images/card.webp" },
    { id: 102, name: "Мягкая игрушка Зайка", price: 890, image: "images/toy.webp" },
    { id: 103, name: "Ваза хрустальная", price: 1490, image: "images/vase.webp" }
];

// Статистика популярности по месяцам (для календаря)
const monthStats = [
    { month: "Янв", count: 12 }, { month: "Фев", count: 24 }, { month: "Мар", count: 58 },
    { month: "Апр", count: 32 }, { month: "Май", count: 28 }, { month: "Июн", count: 18 },
    { month: "Июл", count: 15 }, { month: "Авг", count: 22 }, { month: "Сен", count: 35 },
    { month: "Окт", count: 40 }, { month: "Ноя", count: 45 }, { month: "Дек", count: 67 }
];

// Функции корзины и избранного (из common.js, но дублируем для автономности)
function addToCart(product) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.quantity += product.qty || 1;
    else cart.push({ ...product, quantity: product.qty || 1 });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showToast('Добавлено в корзину', '#9b4d96');
}
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const total = cart.reduce((s,i)=> s + (i.quantity||1),0);
    const span = document.getElementById('cartCount');
    if (span) span.textContent = total;
}
function toggleFavorite(product) {
    let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const exists = favs.some(f => f.id === product.id);
    if (exists) favs = favs.filter(f => f.id !== product.id);
    else favs.push(product);
    localStorage.setItem('favorites', JSON.stringify(favs));
    updateFavCount();
    showToast(exists ? 'Удалено из избранного' : 'Добавлено в избранное', '#c2185b');
    return !exists;
}
function updateFavCount() {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const span = document.getElementById('favoritesCount');
    if (span) span.textContent = favs.length;
}
function showToast(msg, bg) {
    const t = document.createElement('div');
    t.className = 'toast-notification';
    t.style.background = bg;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(()=>t.remove(),2000);
}

// Рендер рекомендаций
function renderRecommendations() {
    const container = document.getElementById('recommendationsGrid');
    if (!container) return;
    container.innerHTML = recommendations.map(rec => `
        <div class="rec-card">
            <img src="${rec.image}" alt="${rec.name}">
            <h4>${rec.name}</h4>
            <p>${rec.price} ₽</p>
            <button class="add-rec-to-cart" data-id="${rec.id}" data-name="${rec.name}" data-price="${rec.price}" data-image="${rec.image}">В корзину</button>
        </div>
    `).join('');
    document.querySelectorAll('.add-rec-to-cart').forEach(btn => {
        btn.addEventListener('click', () => {
            addToCart({ id: parseInt(btn.dataset.id), name: btn.dataset.name, price: parseInt(btn.dataset.price), image: btn.dataset.image, qty:1 });
        });
    });
}

// Рендер отзывов (из localStorage)
function renderReviews() {
    let reviews = JSON.parse(localStorage.getItem('product_reviews') || '[]');
    const container = document.getElementById('reviewsList');
    if (!container) return;
    if (reviews.length === 0) {
        container.innerHTML = '<p>Будьте первым, кто оставит отзыв!</p>';
        return;
    }
    container.innerHTML = reviews.map(r => `
        <div class="review-item">
            <strong>${escapeHtml(r.name)}</strong> 
            <span>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span>
            <p>${escapeHtml(r.text)}</p>
            <small>${r.date}</small>
        </div>
    `).join('');
}

// Добавление отзыва (с модерацией, сохраняем в localStorage)
function addReview(name, rating, text) {
    let reviews = JSON.parse(localStorage.getItem('product_reviews') || '[]');
    reviews.unshift({ name, rating, text, date: new Date().toISOString().slice(0,10), moderated: false });
    localStorage.setItem('product_reviews', JSON.stringify(reviews));
    renderReviews();
    showToast('Спасибо! Отзыв отправлен на модерацию', '#9b4d96');
}

// Календарь популярности (горизонтальные бары)
function renderCalendar() {
    const container = document.getElementById('calendarBars');
    if (!container) return;
    const maxCount = Math.max(...monthStats.map(m => m.count));
    container.innerHTML = monthStats.map(stat => `
        <div class="bar-item">
            <div class="bar" style="height: ${(stat.count / maxCount) * 100}px;"></div>
            <span>${stat.month}</span>
            <span>${stat.count}</span>
        </div>
    `).join('');
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    // Количество в карточке
    let qty = 1;
    const qtySpan = document.getElementById('productQty');
    document.getElementById('qtyMinus').addEventListener('click', () => {
        if (qty > 1) qty--;
        qtySpan.textContent = qty;
    });
    document.getElementById('qtyPlus').addEventListener('click', () => {
        qty++;
        qtySpan.textContent = qty;
    });
    // Добавление в корзину
    document.getElementById('addToCartBtn').addEventListener('click', () => {
        addToCart({ ...currentProduct, qty });
    });
    // Избранное
    const favBtn = document.getElementById('addToFavBtn');
    function updateFavButtonUI() {
        const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
        const isFav = favs.some(f => f.id === currentProduct.id);
        favBtn.innerHTML = isFav ? '<i class="fas fa-heart"></i> В избранном' : '<i class="far fa-heart"></i> В избранное';
    }
    favBtn.addEventListener('click', () => {
        toggleFavorite(currentProduct);
        updateFavButtonUI();
    });
    updateFavButtonUI();

    // Переключение миниатюр
    const thumbnails = document.querySelectorAll('.thumbnail');
    const mainImg = document.querySelector('.main-image img');
    thumbnails.forEach((thumb, idx) => {
        thumb.addEventListener('click', () => {
            mainImg.src = currentProduct.images[idx] || currentProduct.images[0];
            thumbnails.forEach(t => t.classList.remove('active'));
            thumb.classList.add('active');
        });
    });

    renderRecommendations();
    renderReviews();
    renderCalendar();
    updateCartCount();
    updateFavCount();

    // Форма отзыва
    const showBtn = document.getElementById('showReviewFormBtn');
    const formContainer = document.getElementById('reviewFormContainer');
    showBtn.addEventListener('click', () => formContainer.style.display = 'block');
    const starIcons = document.querySelectorAll('#reviewStars i');
    const ratingInput = document.getElementById('reviewRating');
    starIcons.forEach(star => {
        star.addEventListener('click', () => {
            const val = parseInt(star.dataset.star);
            ratingInput.value = val;
            starIcons.forEach((s, idx) => {
                s.textContent = idx < val ? '★' : '☆';
            });
        });
    });
    document.getElementById('reviewForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('reviewName').value.trim();
        const rating = parseInt(ratingInput.value);
        const text = document.getElementById('reviewText').value.trim();
        if (!name || !text) return alert('Заполните имя и текст отзыва');
        addReview(name, rating, text);
        formContainer.style.display = 'none';
        document.getElementById('reviewForm').reset();
    });
});

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}