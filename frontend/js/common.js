// common.js — глобальные функции для всех страниц
// Корзина
function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
function saveCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); updateCartCount(); }
function addToCart(product) {
    let cart = getCart();
    const existing = cart.find(i => i.id === product.id);
    if (existing) existing.quantity += product.quantity || 1;
    else cart.push({ ...product, quantity: product.quantity || 1 });
    saveCart(cart);
    showToast('Товар добавлен в корзину', '#9b4d96');
}
function updateCartCount() {
    const cart = getCart();
    const total = cart.reduce((s,i) => s + (i.quantity||1), 0);
    const span = document.getElementById('cartCount');
    if (span) span.textContent = total;
}
// Избранное
function getFavorites() { return JSON.parse(localStorage.getItem('favorites') || '[]'); }
function saveFavorites(favs) { localStorage.setItem('favorites', JSON.stringify(favs)); updateFavCount(); }
function toggleFavorite(product) {
    let favs = getFavorites();
    const exists = favs.some(f => f.id === product.id);
    if (exists) favs = favs.filter(f => f.id !== product.id);
    else favs.push(product);
    saveFavorites(favs);
    showToast(exists ? 'Удалено из избранного' : 'Добавлено в избранное', '#c2185b');
    return !exists;
}
function updateFavCount() {
    const favs = getFavorites();
    const span = document.getElementById('favoritesCount');
    if (span) span.textContent = favs.length;
}
// Уведомления
function showToast(msg, bg) {
    let toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${bg}; color:white; padding:12px 24px; border-radius:40px; z-index:9999; font-weight:500; animation:slideIn 0.3s ease;`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}
// Мобильное меню
function initMobileMenu() {
    const toggle = document.getElementById('mobileMenuToggle');
    const menu = document.getElementById('mobileMenu');
    if(toggle && menu) toggle.onclick = () => menu.classList.toggle('open');
}
// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    updateFavCount();
    initMobileMenu();
    // стили для анимации тоста
    const style = document.createElement('style');
    style.textContent = `@keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } } .toast-notification { animation: slideIn 0.3s ease; }`;
    document.head.appendChild(style);
});