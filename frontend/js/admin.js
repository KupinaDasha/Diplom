// admin.js — полная логика админ-панели

const API_BASE = '/api';
let currentConfirmCallback = null;
let products = [];
let orders = [];
let reviews = [];

// Проверка авторизации
if (!sessionStorage.getItem('admin_authenticated')) {
    window.location.href = '/admin-login.html';
}

// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;');
}

function formatPrice(price) {
    return Number(price).toLocaleString() + ' ₽';
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('ru-RU');
}

// ========== ЗАГРУЗКА ДАННЫХ ==========
async function loadProducts() {
    try {
        const res = await fetch(`${API_BASE}/admin/products`);
        const data = await res.json();
        if (data.success) {
            products = data.products;
            renderProducts();
            updateRecommendationsSelect();
        }
    } catch (e) { console.error(e); }
}

async function loadOrders() {
    try {
        const res = await fetch(`${API_BASE}/admin/orders`);
        const data = await res.json();
        if (data.success) {
            orders = data.orders;
            renderOrders();
        }
    } catch (e) { console.error(e); }
}

async function loadReviews() {
    try {
        const res = await fetch(`${API_BASE}/admin/reviews`);
        const data = await res.json();
        if (data.success) {
            reviews = data.reviews;
            renderReviews();
        }
    } catch (e) { console.error(e); }
}

async function loadStats() {
    try {
        const res = await fetch(`${API_BASE}/admin/stats`);
        const data = await res.json();
        if (data.success) {
            renderStats(data.stats);
        }
    } catch (e) { console.error(e); }
}

// ========== РЕНДЕР ТОВАРОВ ==========
let productsPage = 1;
const productsPerPage = 10;

function renderProducts() {
    const start = (productsPage - 1) * productsPerPage;
    const pageProducts = products.slice(start, start + productsPerPage);
    const tbody = document.getElementById('productsList');
    
    tbody.innerHTML = pageProducts.map(p => `
        <tr data-id="${p.id}">
            <td>${p.id}</td>
            <td><img src="${p.image || '/images/placeholder.webp'}" alt="${escapeHtml(p.name)}" onerror="this.src='/images/placeholder.webp'"></td>
            <td>${escapeHtml(p.name)}</td>
            <td>${formatPrice(p.price)}</td>
            <td>${p.category}</td>
            <td>${p.stock ?? '∞'}</td>
            <td>${p.is_hit ? '🔥' : '—'}</td>
            <td>${p.is_new ? '✨' : '—'}</td>
            <td>
                <button class="admin__btn admin__btn--edit" onclick="editProduct(${p.id})"><i class="fas fa-edit"></i> Редактировать</button>
                <button class="admin__btn admin__btn--delete" onclick="deleteProductConfirm(${p.id})"><i class="fas fa-trash"></i> Удалить</button>
            </td>
        </tr>
    `).join('');
    
    const totalPages = Math.ceil(products.length / productsPerPage);
    const pagination = document.getElementById('productsPagination');
    if (totalPages > 1) {
        pagination.innerHTML = Array.from({length: totalPages}, (_, i) => 
            `<button class="${i+1 === productsPage ? 'active' : ''}" onclick="productsPage=${i+1};renderProducts()">${i+1}</button>`
        ).join('');
    } else {
        pagination.innerHTML = '';
    }
}

async function addProduct(e) {
    e.preventDefault();
    const product = {
        name: document.getElementById('prodName').value.trim(),
        price: parseInt(document.getElementById('prodPrice').value),
        image: document.getElementById('prodImage').value || '/images/placeholder.webp',
        category: document.getElementById('prodCategory').value,
        description: document.getElementById('prodDesc').value,
        stock: parseInt(document.getElementById('prodStock').value) || 0,
        is_hit: document.getElementById('prodIsHit').checked ? 1 : 0,
        is_new: document.getElementById('prodIsNew').checked ? 1 : 0
    };
    
    if (!product.name || !product.price) {
        showToast('Заполните название и цену', 'error');
        return;
    }
    
    try {
        const res = await fetch(`${API_BASE}/admin/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(product)
        });
        const data = await res.json();
        if (data.success) {
            showToast('Товар добавлен');
            document.getElementById('addProductForm').reset();
            loadProducts();
        } else {
            showToast(data.error || 'Ошибка', 'error');
        }
    } catch (e) { showToast('Ошибка сервера', 'error'); }
}

async function editProduct(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    const newName = prompt('Новое название:', product.name);
    if (newName && newName.trim()) {
        const newPrice = prompt('Новая цена:', product.price);
        const newStock = prompt('Количество на складе:', product.stock);
        
        try {
            const res = await fetch(`${API_BASE}/admin/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...product,
                    name: newName.trim(),
                    price: parseInt(newPrice) || product.price,
                    stock: parseInt(newStock) || product.stock
                })
            });
            const data = await res.json();
            if (data.success) {
                showToast('Товар обновлён');
                loadProducts();
            }
        } catch (e) { showToast('Ошибка', 'error'); }
    }
}

function deleteProductConfirm(id) {
    currentConfirmCallback = () => deleteProduct(id);
    const modal = document.getElementById('confirmModal');
    document.getElementById('confirmMessage').innerHTML = 'Вы уверены, что хотите удалить этот товар?<br>Это действие нельзя отменить.';
    document.getElementById('confirmOk').className = 'modal__btn modal__btn--danger';
    document.getElementById('confirmOk').innerHTML = 'Удалить';
    modal.classList.add('active');
}

async function deleteProduct(id) {
    try {
        const res = await fetch(`${API_BASE}/admin/products/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
            showToast('Товар удалён');
            loadProducts();
        }
    } catch (e) { showToast('Ошибка', 'error'); }
}

// ========== РЕНДЕР ЗАКАЗОВ ==========
let ordersPage = 1;
const ordersPerPage = 10;

async function updateOrderStatus(orderId, status) {
    try {
        const res = await fetch(`${API_BASE}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Статус обновлён');
            loadOrders();
        }
    } catch (e) { showToast('Ошибка', 'error'); }
}

function renderOrders() {
    const start = (ordersPage - 1) * ordersPerPage;
    const pageOrders = orders.slice(start, start + ordersPerPage);
    const tbody = document.getElementById('ordersList');
    
    tbody.innerHTML = pageOrders.map(o => `
        <tr>
            <td>${o.id}</td>
            <td>${escapeHtml(o.customer_name)}</td>
            <td>${escapeHtml(o.phone)}</td>
            <td>${escapeHtml(o.address)}</td>
            <td>${formatPrice(o.total)}</td>
            <td>${formatDate(o.created_at)}</td>
            <td>
                <select class="status-select" data-id="${o.id}" onchange="updateOrderStatus(${o.id}, this.value)">
                    <option value="новый" ${o.status === 'новый' ? 'selected' : ''}>🟡 новый</option>
                    <option value="подтверждён" ${o.status === 'подтверждён' ? 'selected' : ''}>🟢 подтверждён</option>
                    <option value="доставлен" ${o.status === 'доставлен' ? 'selected' : ''}>✅ доставлен</option>
                </select>
            </td>
            <td><button class="admin__btn admin__btn--delete" onclick="deleteOrderConfirm(${o.id})"><i class="fas fa-trash"></i></button></td>
        </tr>
    `).join('');
    
    const totalPages = Math.ceil(orders.length / ordersPerPage);
    const pagination = document.getElementById('ordersPagination');
    if (totalPages > 1) {
        pagination.innerHTML = Array.from({length: totalPages}, (_, i) => 
            `<button class="${i+1 === ordersPage ? 'active' : ''}" onclick="ordersPage=${i+1};renderOrders()">${i+1}</button>`
        ).join('');
    } else {
        pagination.innerHTML = '';
    }
}

function deleteOrderConfirm(id) {
    currentConfirmCallback = () => deleteOrder(id);
    document.getElementById('confirmMessage').innerHTML = 'Вы уверены, что хотите удалить этот заказ?';
    document.getElementById('confirmOk').className = 'modal__btn modal__btn--danger';
    document.getElementById('confirmOk').innerHTML = 'Удалить';
    document.getElementById('confirmModal').classList.add('active');
}

async function deleteOrder(id) {
    try {
        const res = await fetch(`${API_BASE}/admin/orders/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
            showToast('Заказ удалён');
            loadOrders();
        }
    } catch (e) { showToast('Ошибка', 'error'); }
}

// ========== РЕНДЕР ОТЗЫВОВ ==========
async function moderateReview(reviewId, action) {
    try {
        const res = await fetch(`${API_BASE}/admin/reviews/${reviewId}/moderate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action })
        });
        const data = await res.json();
        if (data.success) {
            showToast(action === 'publish' ? 'Отзыв опубликован' : 'Отзыв отклонён');
            loadReviews();
        }
    } catch (e) { showToast('Ошибка', 'error'); }
}

async function deleteReview(id) {
    try {
        const res = await fetch(`${API_BASE}/admin/reviews/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
            showToast('Отзыв удалён');
            loadReviews();
        }
    } catch (e) { showToast('Ошибка', 'error'); }
}

function getStatusBadge(status) {
    const badges = {
        'published': '<span class="status-badge status-published"><i class="fas fa-check-circle"></i> Опубликован</span>',
        'pending': '<span class="status-badge status-pending"><i class="fas fa-clock"></i> На модерации</span>',
        'rejected': '<span class="status-badge status-rejected"><i class="fas fa-times-circle"></i> Отклонён</span>'
    };
    return badges[status] || status;
}

function renderReviews() {
    const tbody = document.getElementById('reviewsList');
    tbody.innerHTML = reviews.map(r => `
        <tr>
            <td>${r.id}</td>
            <td>${escapeHtml(r.author)}</td>
            <td><span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span></td>
            <td style="max-width:300px;">${escapeHtml(r.text.substring(0, 100))}${r.text.length > 100 ? '...' : ''}</td>
            <td>${r.photo ? '<i class="fas fa-image"></i>' : '—'}</td>
            <td>${formatDate(r.created_at)}</td>
            <td>${getStatusBadge(r.status)}</td>
            <td>
                ${r.status !== 'published' ? `<button class="admin__btn admin__btn--publish" onclick="moderateReview(${r.id}, 'publish')"><i class="fas fa-check"></i> Опубликовать</button>` : ''}
                ${r.status !== 'rejected' && r.status !== 'published' ? `<button class="admin__btn admin__btn--reject" onclick="moderateReview(${r.id}, 'reject')"><i class="fas fa-times"></i> Отклонить</button>` : ''}
                <button class="admin__btn admin__btn--delete" onclick="deleteReview(${r.id})"><i class="fas fa-trash"></i> Удалить</button>
            </td>
        </tr>
    `).join('');
}

// ========== РЕКОМЕНДАЦИИ ==========
async function updateRecommendationsSelect() {
    const select = document.getElementById('recProductSelect');
    select.innerHTML = '<option value="">— Выберите товар —</option>' + 
        products.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (ID: ${p.id})</option>`).join('');
    
    // Загружаем текущие рекомендации
    try {
        const res = await fetch(`${API_BASE}/admin/recommendations`);
        const data = await res.json();
        if (data.success && data.recommendations) {
            window.recommendations = data.recommendations;
        }
    } catch(e) {}
}

async function saveRecommendations() {
    const productId = document.getElementById('recProductSelect').value;
    const ids = document.getElementById('recIds').value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    
    if (!productId) {
        showToast('Выберите товар', 'error');
        return;
    }
    
    try {
        const res = await fetch(`${API_BASE}/admin/recommendations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_id: parseInt(productId), recommended_ids: ids })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Рекомендации сохранены');
        }
    } catch(e) { showToast('Ошибка', 'error'); }
}

// ========== СТАТИСТИКА ==========
let statsChart = null;

function renderStats(statsData) {
    const container = document.getElementById('statsContainer');
    const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    const counts = statsData || Array(12).fill(0);
    
    container.innerHTML = `
        <div class="stats__chart-container">
            <canvas id="statsChart"></canvas>
        </div>
        <div class="stats__summary">
            <p><strong>Всего заказов:</strong> ${counts.reduce((a,b) => a + b, 0)}</p>
            <p><strong>Среднее в месяц:</strong> ${Math.round(counts.reduce((a,b) => a + b, 0) / 12)}</p>
        </div>
    `;
    
    const ctx = document.getElementById('statsChart')?.getContext('2d');
    if (ctx) {
        if (statsChart) statsChart.destroy();
        statsChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [{
                    label: 'Количество заказов',
                    data: counts,
                    backgroundColor: 'rgba(155,77,150,0.7)',
                    borderColor: '#9b4d96',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: { legend: { position: 'top' } }
            }
        });
    }
}

// ========== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ==========
function switchTab(tabId) {
    document.querySelectorAll('.admin__tab').forEach(tab => tab.classList.remove('active'));
    document.getElementById(`${tabId}Tab`).classList.add('active');
    
    document.querySelectorAll('.admin__nav-link').forEach(link => link.classList.remove('active'));
    document.querySelector(`.admin__nav-link[data-tab="${tabId}"]`).classList.add('active');
    
    const titles = { products: 'Управление товарами', orders: 'Заказы', reviews: 'Модерация отзывов', recommendations: 'Рекомендации', stats: 'Статистика' };
    document.getElementById('pageTitle').innerText = titles[tabId];
}

// ========== МОДАЛЬНОЕ ОКНО ==========
function initModal() {
    const modal = document.getElementById('confirmModal');
    const closeBtn = modal.querySelector('.modal__close');
    const cancelBtn = document.getElementById('confirmCancel');
    const okBtn = document.getElementById('confirmOk');
    
    closeBtn.onclick = () => modal.classList.remove('active');
    cancelBtn.onclick = () => modal.classList.remove('active');
    okBtn.onclick = () => {
        if (currentConfirmCallback) {
            currentConfirmCallback();
            currentConfirmCallback = null;
        }
        modal.classList.remove('active');
    };
}

// ========== МОБИЛЬНОЕ МЕНЮ ==========
function initMobileMenu() {
    const toggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('adminSidebar');
    if (toggle && sidebar) {
        toggle.onclick = () => sidebar.classList.toggle('open');
    }
}
// После сохранения рекомендаций, обновляем localStorage
async function saveRecommendations() {
    const productId = document.getElementById('recProductSelect').value;
    const ids = document.getElementById('recIds').value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    
    if (!productId) {
        showToast('Выберите товар', 'error');
        return;
    }
    
    try {
        const res = await fetch(`${API_BASE}/admin/recommendations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_id: parseInt(productId), recommended_ids: ids })
        });
        const data = await res.json();
        if (data.success) {
            showToast('Рекомендации сохранены');
            
            // Обновляем localStorage для быстрого доступа на клиенте
            let recsMap = JSON.parse(localStorage.getItem('recommendations_map') || '{}');
            recsMap[productId] = ids;
            localStorage.setItem('recommendations_map', JSON.stringify(recsMap));
        }
    } catch(e) { showToast('Ошибка', 'error'); }
}
// ========== ИНИЦИАЛИЗАЦИЯ ==========
document.addEventListener('DOMContentLoaded', () => {
    initModal();
    initMobileMenu();
    
    document.getElementById('addProductForm').addEventListener('submit', addProduct);
    document.getElementById('saveRecBtn').addEventListener('click', saveRecommendations);
    
    document.getElementById('recProductSelect').addEventListener('change', (e) => {
        const val = e.target.value;
        if (val && window.recommendations && window.recommendations[val]) {
            document.getElementById('recIds').value = window.recommendations[val].join(',');
        } else {
            document.getElementById('recIds').value = '';
        }
    });
    
    document.querySelectorAll('.admin__nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            switchTab(link.dataset.tab);
        });
    });
    
    document.getElementById('logoutBtn').addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch(`${API_BASE}/admin/logout`, { method: 'POST' });
        sessionStorage.removeItem('admin_authenticated');
        window.location.href = '/admin-login.html';
    });
    
    // Загружаем все данные
    loadProducts();
    loadOrders();
    loadReviews();
    loadStats();
});