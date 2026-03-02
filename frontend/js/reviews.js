// reviews.js — клиентская логика страницы отзывов

const API_BASE = '/api';

let allReviews = [];
let currentFilter = 'all';

// Форматирование даты
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU');
}

// Рендер звёзд
function renderStars(rating) {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

// Загрузка отзывов с сервера
async function loadReviews() {
    try {
        const response = await fetch(`${API_BASE}/reviews`);
        const data = await response.json();
        if (data.success) {
            allReviews = data.reviews;
            applyFilter();
        } else {
            showToast('Ошибка загрузки отзывов', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showToast('Сервер недоступен', 'error');
    }
}

// Применение фильтра
function applyFilter() {
    let filtered = [...allReviews];
    if (currentFilter !== 'all') {
        filtered = filtered.filter(r => r.rating === parseInt(currentFilter));
    }
    renderReviews(filtered);
    renderStats();
}

// Рендер списка отзывов
function renderReviews(reviews) {
    const container = document.getElementById('reviewsList');
    if (!container) return;
    
    if (reviews.length === 0) {
        container.innerHTML = '<div class="empty-reviews">Пока нет отзывов. Будьте первым!</div>';
        return;
    }
    
    container.innerHTML = reviews.map(review => `
        <div class="review-card" data-aos="fade-up">
            <div class="review-header">
                <div class="review-author">
                    <i class="fas fa-user-circle"></i> ${escapeHtml(review.author)}
                </div>
                <div class="review-stars">${renderStars(review.rating)}</div>
                <div class="review-date">${formatDate(review.created_at)}</div>
            </div>
            <div class="review-text">${escapeHtml(review.text)}</div>
            ${review.photo ? `<div class="review-photo"><img src="${review.photo}" alt="Фото к отзыву" loading="lazy"></div>` : ''}
        </div>
    `).join('');
}

// Рендер статистики
function renderStats() {
    const stats = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    allReviews.forEach(r => { if (stats[r.rating] !== undefined) stats[r.rating]++; });
    const total = allReviews.length;
    const avg = total > 0 ? (allReviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1) : 0;
    
    const container = document.getElementById('ratingStats');
    if (!container) return;
    
    container.innerHTML = `
        <h3><i class="fas fa-star"></i> Общий рейтинг</h3>
        <div class="avg-rating" style="font-size:48px; font-weight:700; color:#9b4d96;">${avg}</div>
        <div class="stars-big">${renderStars(Math.round(avg))}</div>
        <div class="total-reviews">${total} отзывов</div>
        <div class="stats-bars" style="margin-top:20px">
            ${[5,4,3,2,1].map(star => `
                <div class="stat-item">
                    <div class="stat-stars">${star} ★</div>
                    <div class="stat-bar"><div class="stat-bar-fill" style="width: ${total ? (stats[star]/total*100) : 0}%"></div></div>
                    <div class="stat-count">${stats[star]}</div>
                </div>
            `).join('')}
        </div>
    `;
}

// Отправка отзыва
async function submitReview(event) {
    event.preventDefault();
    
    const author = document.getElementById('authorName').value.trim();
    const rating = document.getElementById('ratingValue').value;
    const text = document.getElementById('reviewText').value.trim();
    const consent = document.getElementById('consentCheckbox').checked;
    const photoFile = document.getElementById('reviewPhoto').files[0];
    
    if (!author || !text) {
        showToast('Заполните имя и текст отзыва', 'error');
        return;
    }
    if (!consent) {
        showToast('Необходимо согласие на обработку данных', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('author', author);
    formData.append('rating', rating);
    formData.append('text', text);
    formData.append('consent', 'on');
    if (photoFile) formData.append('photo', photoFile);
    
    try {
        const response = await fetch(`${API_BASE}/reviews`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showToast('Спасибо! Отзыв отправлен на модерацию', 'success');
            document.getElementById('reviewForm').reset();
            document.getElementById('fileName').textContent = 'Файл не выбран';
            document.querySelectorAll('#ratingStars i').forEach((star, i) => {
                star.className = i < 5 ? 'active' : '';
                star.innerHTML = i < 5 ? '★' : '☆';
            });
        } else {
            const errors = data.errors || [data.error];
            showToast(errors.join(', '), 'error');
        }
    } catch (error) {
        showToast('Ошибка сервера', 'error');
    }
}

// Инициализация звёзд в форме
function initRatingStars() {
    const stars = document.querySelectorAll('#ratingStars i');
    const ratingInput = document.getElementById('ratingValue');
    
    stars.forEach(star => {
        star.addEventListener('mouseenter', () => {
            const rate = parseInt(star.dataset.rate);
            stars.forEach((s, idx) => {
                if (idx < rate) s.innerHTML = '★';
                else s.innerHTML = '☆';
            });
        });
        
        star.addEventListener('mouseleave', () => {
            const current = parseInt(ratingInput.value);
            stars.forEach((s, idx) => {
                if (idx < current) s.innerHTML = '★';
                else s.innerHTML = '☆';
            });
        });
        
        star.addEventListener('click', () => {
            const rate = parseInt(star.dataset.rate);
            ratingInput.value = rate;
            stars.forEach((s, idx) => {
                if (idx < rate) s.innerHTML = '★';
                else s.innerHTML = '☆';
            });
        });
    });
}

// Инициализация фильтров
function initFilters() {
    const btns = document.querySelectorAll('.filter-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            applyFilter();
        });
    });
}

// Показ уведомлений
function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${type === 'error' ? '#c2185b' : '#4caf50'}; color:white; padding:12px 24px; border-radius:40px; z-index:9999;`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Обработка выбора файла
function initFileUpload() {
    const fileInput = document.getElementById('reviewPhoto');
    const fileNameSpan = document.getElementById('fileName');
    if (fileInput) {
        fileInput.addEventListener('change', () => {
            fileNameSpan.textContent = fileInput.files[0]?.name || 'Файл не выбран';
        });
    }
}

// Экранирование HTML
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    loadReviews();
    initRatingStars();
    initFilters();
    initFileUpload();
    document.getElementById('reviewForm')?.addEventListener('submit', submitReview);
});