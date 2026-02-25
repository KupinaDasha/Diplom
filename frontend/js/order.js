const API_BASE = '/api';

function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
function formatPrice(p) { return p.toLocaleString() + ' ₽'; }
function escapeHtml(s) { return s ? s.replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[m])) : ''; }

function showToast(msg, isError) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${isError ? '#c2185b' : '#4caf50'}; color:white; padding:12px 24px; border-radius:40px; z-index:10000;`;
    toast.innerHTML = `<i class="fas ${isError ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i> ${msg}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function renderOrderSummary() {
    const cart = getCart();
    const container = document.getElementById('orderItemsList');
    
    if (!cart.length) return window.location.href = '/cart.html';
    
    let subtotal = 0, itemsCount = 0;
    container.innerHTML = cart.map(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        itemsCount += item.quantity;
        return `
            <div class="order-item">
                <img src="${item.image || '/images/placeholder.webp'}" alt="${escapeHtml(item.name)}" loading="lazy">
                <div class="order-item-info">
                    <div class="order-item-name">${escapeHtml(item.name)}</div>
                    <div class="order-item-price">${formatPrice(item.price)}</div>
                </div>
                <div class="order-item-quantity">x${item.quantity}</div>
                <div class="order-item-total">${formatPrice(itemTotal)}</div>
            </div>
        `;
    }).join('');
    
    const delivery = subtotal > 2000 ? 0 : 300;
    const total = subtotal + delivery;
    
    document.getElementById('itemsCountSpan').innerHTML = itemsCount;
    document.getElementById('subtotalSpan').innerHTML = formatPrice(subtotal);
    document.getElementById('deliveryCostSpan').innerHTML = delivery === 0 ? 'Бесплатно' : formatPrice(delivery);
    document.getElementById('totalSpan').innerHTML = formatPrice(total);
    return { subtotal, delivery, total, cart };
}

async function createPaymentAndOrder() {
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const address = document.getElementById('address').value.trim();
    const deliveryDate = document.getElementById('deliveryDate').value;
    const deliveryInterval = document.getElementById('deliveryInterval').value;
    const comment = document.getElementById('comment').value;
    const consent = document.getElementById('consentCheckbox').checked;
    
    if (!name || !phone || !email?.includes('@') || !address) {
        showToast('Заполните все обязательные поля', true);
        return;
    }
    if (!consent) {
        showToast('Необходимо согласие на обработку данных', true);
        return;
    }
    
    const cart = getCart();
    if (!cart.length) return window.location.href = '/catalog.html';
    
    const { total } = renderOrderSummary();
    const submitBtn = document.getElementById('submitOrderBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Создание платежа...';
    
    try {
        // Создаем заказ
        const orderRes = await fetch(`${API_BASE}/orders`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customer_name: name, phone, email, address, delivery_date: deliveryDate, delivery_interval: deliveryInterval, comment, items: cart, total })
        });
        const orderData = await orderRes.json();
        if (!orderData.success) throw new Error(orderData.error);
        
        // Создаем платеж
        const paymentRes = await fetch(`${API_BASE}/create-payment`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderData.order_id, amount: total, description: `Заказ #${orderData.order_id}`, return_url: window.location.origin + '/order-success.html', customer_name: name, customer_email: email })
        });
        const paymentData = await paymentRes.json();
        if (!paymentData.success) throw new Error(paymentData.error);
        
        window.location.href = paymentData.confirmation_url;
    } catch (err) {
        showToast(err.message || 'Ошибка при оформлении', true);
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Перейти к оплате <i class="fas fa-arrow-right"></i>';
    }
}

// Установка минимальной даты (сегодня + 1)
document.getElementById('deliveryDate').min = new Date(Date.now() + 86400000).toISOString().split('T')[0];

document.addEventListener('DOMContentLoaded', () => {
    renderOrderSummary();
    document.getElementById('submitOrderBtn').addEventListener('click', createPaymentAndOrder);
});