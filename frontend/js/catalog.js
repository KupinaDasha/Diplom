// catalog.js — каталог с фильтрами, загрузка из БД, моментальное обновление счетчиков

const API_BASE = '/api';
let products = [];
let filteredProducts = [];
let currentPage = 1;
const itemsPerPage = 9;
let activeFilters = { categories: [], minPrice: 0, maxPrice: 10000, hits: false, new: false };
let priceSlider = null;

// DOM элементы
const drawer = document.getElementById('filterDrawer');
const openBtn = document.getElementById('openFilterDrawer');
const closeBtn = document.getElementById('closeDrawer');
const overlay = document.getElementById('drawerOverlay');
const applyBtn = document.getElementById('applyFiltersDrawer');
const resetBtn = document.getElementById('resetFiltersDrawer');
const categoryChips = document.querySelectorAll('#categoryChips span');
const minPriceInput = document.getElementById('minPriceDrawer');
const maxPriceInput = document.getElementById('maxPriceDrawer');
const hitsCheck = document.getElementById('filterHitsDrawer');
const newCheck = document.getElementById('filterNewDrawer');
const sortSelect = document.getElementById('sortSelect');
const activeFiltersContainer = document.getElementById('activeFilters');
const filterCountSpan = document.getElementById('filterActiveCount');

//ЗАГРУЗКА ТОВАРОВ ИЗ БД 
async function loadProductsFromDB() {
    try {
        const response = await fetch(`${API_BASE}/products`);
        const data = await response.json();
        if (data.success) {
            products = data.products;
            // Обновляем максимальную цену
            const maxPrice = Math.max(...products.map(p => p.price), 10000);
            activeFilters.maxPrice = maxPrice;
            if (priceSlider) {
                priceSlider.set([activeFilters.minPrice, maxPrice]);
            }
            filterAndRenderProducts();
        } else {
            console.error('Ошибка загрузки товаров');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showToast('Ошибка загрузки товаров', '#c2185b');
    }
}

//ОБНОВЛЕНИЕ СЧЕТЧИКОВ МГНОВЕННО 
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const total = cart.reduce((s, i) => s + (i.quantity || 1), 0);
    const cartSpan = document.getElementById('cartCount');
    if (cartSpan) cartSpan.textContent = total;
}

function updateFavCount() {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const favSpan = document.getElementById('favoritesCount');
    if (favSpan) favSpan.textContent = favs.length;
}

// ФУНКЦИИ КОРЗИНЫ И ИЗБРАННОГО
function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
function saveCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); updateCartCount(); window.dispatchEvent(new Event('storage')); }

function addToCart(product) {
    let cart = getCart();
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCart(cart);
    showToast('Добавлено в корзину', '#9b4d96');
}

function toggleFavorite(product) {
    let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const exists = favs.some(i => i.id === product.id);
    if (exists) {
        favs = favs.filter(i => i.id !== product.id);
        showToast('Удалено из избранного', '#c2185b');
    } else {
        favs.push(product);
        showToast('Добавлено в избранное', '#9b4d96');
    }
    localStorage.setItem('favorites', JSON.stringify(favs));
    updateFavCount();
    window.dispatchEvent(new Event('storage'));
    return !exists;
}

function showToast(message, bgColor) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${bgColor}; color:white; padding:12px 24px; border-radius:40px; z-index:9999; font-weight:500; animation:slideIn 0.3s ease;`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}

// ФИЛЬТРАЦИЯ И СОРТИРОВКА 
function filterAndRenderProducts() {
    let filtered = [...products];
    
    if (activeFilters.categories.length) {
        filtered = filtered.filter(p => activeFilters.categories.includes(p.category));
    }
    filtered = filtered.filter(p => p.price >= activeFilters.minPrice && p.price <= activeFilters.maxPrice);
    if (activeFilters.hits) filtered = filtered.filter(p => p.is_hit);
    if (activeFilters.new) filtered = filtered.filter(p => p.is_new);
    
    const sortVal = sortSelect.value;
    if (sortVal === 'price-asc') filtered.sort((a,b) => a.price - b.price);
    else if (sortVal === 'price-desc') filtered.sort((a,b) => b.price - a.price);
    else if (sortVal === 'name-asc') filtered.sort((a,b) => a.name.localeCompare(b.name));
    else if (sortVal === 'name-desc') filtered.sort((a,b) => b.name.localeCompare(a.name));
    
    filteredProducts = filtered;
    currentPage = 1;
    renderProductsAndPagination();
}

function renderProductsAndPagination() {
    const total = filteredProducts.length;
    const totalPages = Math.ceil(total / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const pageProducts = filteredProducts.slice(start, start + itemsPerPage);
    
    document.getElementById('resultsCount').innerText = `Показано ${pageProducts.length} из ${total} букетов`;
    
    const grid = document.getElementById('catalogProductsGrid');
    grid.innerHTML = pageProducts.map(product => {
        let badgeHtml = '';
        if (product.is_hit) badgeHtml += '<span class="badge-hit">Хит продаж</span>';
        if (product.is_new) badgeHtml += '<span class="badge-new">Новинка</span>';
        if (product.stock < 5 && product.stock > 0) badgeHtml += '<span class="badge-low">Скоро закончится</span>';
        
        return `
            <div class="product-card" data-id="${product.id}">
                <div class="product-badge">${badgeHtml}</div>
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
        `;
    }).join('');
    
    attachProductEvents();
    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    const paginationDiv = document.getElementById('pagination');
    if (totalPages <= 1) { paginationDiv.innerHTML = ''; return; }
    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    paginationDiv.innerHTML = html;
    document.querySelectorAll('.pagination button').forEach(btn => {
        btn.addEventListener('click', () => {
            currentPage = parseInt(btn.dataset.page);
            renderProductsAndPagination();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });
}

function attachProductEvents() {
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.removeEventListener('click', cartHandler);
        btn.addEventListener('click', cartHandler);
    });
    document.querySelectorAll('.add-to-fav-btn').forEach(btn => {
        btn.removeEventListener('click', favHandler);
        btn.addEventListener('click', favHandler);
        updateFavButtonUI(btn, parseInt(btn.dataset.id));
    });
}

function cartHandler(e) {
    const btn = e.currentTarget;
    addToCart({ 
        id: parseInt(btn.dataset.id), 
        name: btn.dataset.name, 
        price: parseInt(btn.dataset.price), 
        image: btn.dataset.image,
        quantity: 1 
    });
}

function favHandler(e) {
    const btn = e.currentTarget;
    const product = { 
        id: parseInt(btn.dataset.id), 
        name: btn.dataset.name, 
        price: parseInt(btn.dataset.price), 
        image: btn.dataset.image 
    };
    toggleFavorite(product);
    updateFavButtonUI(btn, product.id);
}

function updateFavButtonUI(btn, productId) {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const isFav = favs.some(f => f.id === productId);
    btn.innerHTML = isFav ? '<i class="fas fa-heart" style="color:#c2185b;"></i>' : '<i class="far fa-heart"></i>';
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

//ФИЛЬТРЫ 
function initPriceSlider() {
    const maxPrice = Math.max(...products.map(p => p.price), 10000);
    const sliderDiv = document.getElementById('priceSliderDrawer');
    if (!sliderDiv) return;
    
    noUiSlider.create(sliderDiv, {
        start: [0, maxPrice],
        connect: true,
        step: 100,
        range: { min: 0, max: maxPrice },
        format: { to: v => Math.round(v), from: v => Math.round(v) }
    });
    priceSlider = sliderDiv.noUiSlider;
    priceSlider.on('update', (values) => {
        minPriceInput.value = Math.round(values[0]);
        maxPriceInput.value = Math.round(values[1]);
    });
    minPriceInput.addEventListener('change', () => {
        let min = +minPriceInput.value || 0;
        let max = +maxPriceInput.value || maxPrice;
        if (priceSlider) priceSlider.set([min, max]);
    });
    maxPriceInput.addEventListener('change', () => {
        let min = +minPriceInput.value || 0;
        let max = +maxPriceInput.value || maxPrice;
        if (priceSlider) priceSlider.set([min, max]);
    });
}

function openDrawer() { drawer.classList.add('open'); }
function closeDrawer() { drawer.classList.remove('open'); }

function collectFiltersFromUI() {
    const categories = Array.from(categoryChips).filter(chip => chip.classList.contains('active')).map(chip => chip.dataset.cat);
    const min = +minPriceInput.value || 0;
    const max = +maxPriceInput.value || 10000;
    const hits = hitsCheck.checked;
    const newFlag = newCheck.checked;
    return { categories, minPrice: min, maxPrice: max, hits, new: newFlag };
}

function applyFiltersAndRender() {
    activeFilters = collectFiltersFromUI();
    updateActiveFiltersChips();
    filterAndRenderProducts();
    closeDrawer();
}

function updateActiveFiltersChips() {
    let count = 0;
    let html = '';
    if (activeFilters.categories.length) {
        count += activeFilters.categories.length;
        html += `<div class="filter-chip">Категории: ${activeFilters.categories.join(', ')} <i class="fas fa-times" data-type="clear-cats"></i></div>`;
    }
    if (activeFilters.minPrice > 0 || activeFilters.maxPrice < 10000) {
        count++;
        html += `<div class="filter-chip">Цена: ${activeFilters.minPrice}₽ — ${activeFilters.maxPrice}₽ <i class="fas fa-times" data-type="clear-price"></i></div>`;
    }
    if (activeFilters.hits) {
        count++;
        html += `<div class="filter-chip">Хиты продаж <i class="fas fa-times" data-type="clear-hits"></i></div>`;
    }
    if (activeFilters.new) {
        count++;
        html += `<div class="filter-chip">Новинки <i class="fas fa-times" data-type="clear-new"></i></div>`;
    }
    activeFiltersContainer.innerHTML = html;
    filterCountSpan.textContent = count;
    
    document.querySelectorAll('.filter-chip i').forEach(icon => {
        icon.addEventListener('click', (e) => {
            const type = icon.dataset.type;
            if (type === 'clear-cats') {
                activeFilters.categories = [];
                categoryChips.forEach(chip => chip.classList.remove('active'));
            } else if (type === 'clear-price') {
                activeFilters.minPrice = 0;
                activeFilters.maxPrice = Math.max(...products.map(p => p.price), 10000);
                if (priceSlider) priceSlider.set([0, activeFilters.maxPrice]);
                minPriceInput.value = 0;
                maxPriceInput.value = activeFilters.maxPrice;
            } else if (type === 'clear-hits') {
                activeFilters.hits = false;
                hitsCheck.checked = false;
            } else if (type === 'clear-new') {
                activeFilters.new = false;
                newCheck.checked = false;
            }
            updateActiveFiltersChips();
            filterAndRenderProducts();
        });
    });
}

function resetAllFilters() {
    const maxPrice = Math.max(...products.map(p => p.price), 10000);
    activeFilters = { categories: [], minPrice: 0, maxPrice: maxPrice, hits: false, new: false };
    categoryChips.forEach(chip => chip.classList.remove('active'));
    if (priceSlider) priceSlider.set([0, maxPrice]);
    minPriceInput.value = 0;
    maxPriceInput.value = maxPrice;
    hitsCheck.checked = false;
    newCheck.checked = false;
    updateActiveFiltersChips();
    filterAndRenderProducts();
    closeDrawer();
}


// Добавьте эти функции в конец файла catalog.js

// ========== МОДАЛЬНОЕ ОКНО БЫСТРОГО ПРОСМОТРА ==========

// Открыть модальное окно
// ========== МОДАЛЬНОЕ ОКНО БЫСТРОГО ПРОСМОТРА ==========

// Открыть модальное окно
function openQuickView(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) {
        console.error('Товар не найден', productId);
        return;
    }
    
    const modal = document.getElementById('quickViewModal');
    const content = document.getElementById('quickModalContent');
    
    if (!modal || !content) {
        console.error('Модальное окно не найдено');
        return;
    }
    
    modal.classList.add('active');
    
    // Получаем рекомендации для этого товара
    let recommendationsHtml = '<div style="font-size:13px; color:#888; padding:10px;">Нет рекомендаций</div>';
    
    // Пробуем получить рекомендации из localStorage (загруженные из админки)
    const recsMap = JSON.parse(localStorage.getItem('recommendations_map') || '{}');
    if (recsMap[productId] && recsMap[productId].length) {
        const recommendedProducts = products.filter(p => recsMap[productId].includes(p.id));
        if (recommendedProducts.length > 0) {
            recommendationsHtml = recommendedProducts.map(rec => `
                <div class="quick-product__rec-item" data-id="${rec.id}">
                    <div class="quick-product__rec-img" style="background-image: url('${rec.image || '/images/placeholder.webp'}');"></div>
                    <div class="quick-product__rec-name">${escapeHtml(rec.name.length > 15 ? rec.name.substring(0, 12) + '...' : rec.name)}</div>
                    <div class="quick-product__rec-price">${rec.price.toLocaleString()} ₽</div>
                </div>
            `).join('');
        }
    }
    
    // Статус наличия
    const stockStatus = product.stock > 5 ? 'В наличии' : (product.stock > 0 ? 'Скоро закончится' : 'Нет в наличии');
    const stockClass = product.stock > 5 ? 'quick-product__stock--in' : 'quick-product__stock--low';
    
    // Получаем описание товара (из БД, которое ввёл админ)
    const productDescription = product.description && product.description.trim() !== '' 
        ? product.description 
        : 'Красивый букет из свежих цветов. Ручная работа, бережная упаковка.';
    
    // Рендерим содержимое
    content.innerHTML = `
        <div class="quick-product">
            <div class="quick-product__gallery">
                <div class="quick-product__image" style="background-image: url('${product.image || '/images/placeholder.webp'}');"></div>
            </div>
            <div class="quick-product__info">
                <h2 class="quick-product__title">${escapeHtml(product.name)}</h2>
                <div class="quick-product__price">
                    <span class="quick-product__current">${product.price.toLocaleString()} ₽</span>
                    ${product.old_price ? `<span class="quick-product__old">${product.old_price.toLocaleString()} ₽</span>` : ''}
                </div>
                <div class="quick-product__stock ${stockClass}">
                    <i class="fas ${product.stock > 0 ? 'fa-check-circle' : 'fa-times-circle'}"></i> ${stockStatus}
                </div>
                <div class="quick-product__description">${escapeHtml(productDescription)}</div>
                <div class="quick-product__actions">
                    <button class="quick-product__btn" id="quickAddToCart">
                        <i class="fas fa-shopping-bag"></i> В корзину
                    </button>
                    <button class="quick-product__btn quick-product__btn--fav" id="quickAddToFav">
                        <i class="far fa-heart"></i>
                    </button>
                </div>
                
                <div class="quick-product__recommendations">
                    <div class="quick-product__rec-title">
                        <i class="fas fa-gem"></i> С этим букетом покупают
                    </div>
                    <div class="quick-product__rec-list" id="quickRecList">
                        ${recommendationsHtml}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Обработчик для кнопки "В корзину"
    const addToCartBtn = document.getElementById('quickAddToCart');
    if (addToCartBtn) {
        const newBtn = addToCartBtn.cloneNode(true);
        addToCartBtn.parentNode.replaceChild(newBtn, addToCartBtn);
        newBtn.addEventListener('click', (e) => {
            e.preventDefault();
            addToCart({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                quantity: 1
            });
            showToast('Добавлено в корзину', '#9b4d96');
        });
    }
    
    // Обработчик для кнопки "В избранное"
    const addToFavBtn = document.getElementById('quickAddToFav');
    if (addToFavBtn) {
        const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
        const isFav = favs.some(f => f.id === product.id);
        addToFavBtn.innerHTML = isFav ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
        
        const newFavBtn = addToFavBtn.cloneNode(true);
        addToFavBtn.parentNode.replaceChild(newFavBtn, addToFavBtn);
        newFavBtn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleFavorite({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image
            });
            const newFavs = JSON.parse(localStorage.getItem('favorites') || '[]');
            const newIsFav = newFavs.some(f => f.id === product.id);
            newFavBtn.innerHTML = newIsFav ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
        });
    }
    
    // Обработчики для рекомендаций
    document.querySelectorAll('#quickRecList .quick-product__rec-item').forEach(item => {
        const newItem = item.cloneNode(true);
        item.parentNode.replaceChild(newItem, item);
        newItem.addEventListener('click', () => {
            const recId = parseInt(newItem.dataset.id);
            closeQuickView();
            setTimeout(() => openQuickView(recId), 200);
        });
    });
}

// Закрыть модальное окно
function closeQuickView() {
    const modal = document.getElementById('quickViewModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Инициализация модального окна
function initQuickView() {
    const modal = document.getElementById('quickViewModal');
    if (!modal) return;
    
    const closeBtn = modal.querySelector('.quick-modal__close');
    const overlay = modal.querySelector('.quick-modal__overlay');
    
    if (closeBtn) {
        const newClose = closeBtn.cloneNode(true);
        closeBtn.parentNode.replaceChild(newClose, closeBtn);
        newClose.addEventListener('click', closeQuickView);
    }
    if (overlay) {
        const newOverlay = overlay.cloneNode(true);
        overlay.parentNode.replaceChild(newOverlay, overlay);
        newOverlay.addEventListener('click', closeQuickView);
    }
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeQuickView();
        }
    });
}

// Добавляем кнопки быстрого просмотра на карточки товаров
function addQuickViewButtons() {
    document.querySelectorAll('.product-card').forEach(card => {
        if (card.querySelector('.quick-view-btn')) return;
        const productId = card.dataset.id;
        if (!productId) return;
        
        const btn = document.createElement('button');
        btn.className = 'quick-view-btn';
        btn.innerHTML = '<i class="fas fa-eye"></i>';
        btn.title = 'Быстрый просмотр';
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openQuickView(parseInt(productId));
        });
        card.style.position = 'relative';
        card.appendChild(btn);
    });
}

// Переопределяем renderProductsAndPagination
const originalRender = renderProductsAndPagination;
window.renderProductsAndPagination = function() {
    originalRender();
    setTimeout(addQuickViewButtons, 100);
};
renderProductsAndPagination = window.renderProductsAndPagination;


//СЛУШАЕМ ИЗМЕНЕНИЯ В ДРУГИХ ВКЛАДКАХ 
window.addEventListener('storage', (e) => {
    if (e.key === 'cart') updateCartCount();
    if (e.key === 'favorites') updateFavCount();
});

// ИНИЦИАЛИЗАЦИЯ 
document.addEventListener('DOMContentLoaded', async () => {
    await loadProductsFromDB();
    initPriceSlider();
    
    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    overlay.addEventListener('click', closeDrawer);
    applyBtn.addEventListener('click', applyFiltersAndRender);
    resetBtn.addEventListener('click', resetAllFilters);
    sortSelect.addEventListener('change', filterAndRenderProducts);
    categoryChips.forEach(chip => {
        chip.addEventListener('click', () => chip.classList.toggle('active'));
    });
    
    updateCartCount();
    updateFavCount();
});

// Добавляем анимацию для тостов
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
setTimeout(() => {
    initQuickView();
    addQuickViewButtons();
}, 1000);

document.head.appendChild(style);