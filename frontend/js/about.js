// about.js — загрузка отзывов из базы данных через API

const API_BASE = '/api';

async function loadReviewsFromServer() {
    const container = document.getElementById('aboutTestimonials');
    if (!container) return;
    
    container.innerHTML = '<div class="about-reviews__loading">Загрузка отзывов...</div>';
    
    try {
        const response = await fetch(`${API_BASE}/reviews`);
        const data = await response.json();
        
        if (data.success && data.reviews && data.reviews.length > 0) {
            const latestReviews = data.reviews.slice(0, 5);
            container.innerHTML = latestReviews.map(rev => `
                <div class="about-reviews__item">
                    <div class="about-reviews__stars">${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)}</div>
                    <p class="about-reviews__text">"${escapeHtml(rev.text.substring(0, 150))}${rev.text.length > 150 ? '...' : ''}"</p>
                    <strong class="about-reviews__author">${escapeHtml(rev.author)}</strong>
                    <div class="about-reviews__date">${formatDate(rev.created_at)}</div>
                </div>
            `).join('');
        } else {
            container.innerHTML = '<div class="about-reviews__empty">Пока нет отзывов. Будьте первым!</div>';
        }
    } catch (error) {
        console.error('Ошибка загрузки отзывов:', error);
        container.innerHTML = '<div class="about-reviews__error">Не удалось загрузить отзывы. Проверьте соединение с сервером.</div>';
    }
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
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
    loadReviewsFromServer();
});