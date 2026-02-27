// contacts.js — логика страницы контактов

const API_BASE = '/api';

async function sendContactMessage(event) {
    event.preventDefault();
    
    const name = document.getElementById('fbName').value.trim();
    const email = document.getElementById('fbEmail').value.trim();
    const message = document.getElementById('fbMessage').value.trim();
    const submitBtn = document.querySelector('#feedbackForm button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;
    
    // Валидация
    if (!name || name.length < 2) {
        showToast('Пожалуйста, введите корректное имя', 'error');
        return;
    }
    
    if (!email || !email.includes('@') || !email.includes('.')) {
        showToast('Пожалуйста, введите корректный email', 'error');
        return;
    }
    
    if (!message || message.length < 10) {
        showToast('Сообщение должно содержать минимум 10 символов', 'error');
        return;
    }
    
    // Блокируем кнопку и показываем загрузку
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Отправка...';
    
    try {
        const response = await fetch(`${API_BASE}/contact`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, message })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message, 'success');
            document.getElementById('feedbackForm').reset();
        } else {
            showToast(data.error || 'Ошибка при отправке', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showToast('Ошибка соединения с сервером. Попробуйте позже.', 'error');
    } finally {
        // Разблокируем кнопку
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
    }
}

function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: ${type === 'success' ? '#4caf50' : '#c2185b'};
        color: white;
        padding: 14px 24px;
        border-radius: 50px;
        z-index: 10000;
        font-weight: 500;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease;
    `;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Добавляем анимации
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('feedbackForm');
    if (form) {
        form.addEventListener('submit', sendContactMessage);
    }
});