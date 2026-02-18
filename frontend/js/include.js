// include.js — универсальная загрузка header и footer

// Определение корневой папки
function getRootPath() {
    const path = window.location.pathname.replace(/\/[^\/]*$/, '');
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return './';
    if (segments.includes('admin-panel')) return '../';
    return '../'.repeat(segments.length);
}

const ROOT_PATH = getRootPath();

// Загрузка компонента
async function loadComponent(selector, fileName) {
    const element = document.getElementById(selector);
    if (!element) return;
    
    try {
        const response = await fetch(`${ROOT_PATH}components/${fileName}.html`);
        if (response.ok) {
            let html = await response.text();
            html = html.replace(/(href|src)="(?!https?:\/\/)(?!\/)(?!\.\.\/)/g, `$1="${ROOT_PATH}`);
            element.outerHTML = html;
            
            if (selector === 'header-placeholder') {
                setTimeout(() => {
                    updateAllCounters();
                    initMobileMenu();
                }, 100);
            }
        } else {
            element.outerHTML = `<div style="display:none"></div>`;
        }
    } catch (e) {
        console.error(`Ошибка загрузки ${fileName}:`, e);
        element.outerHTML = `<div style="display:none"></div>`;
    }
}

// Обновление счётчиков
function updateAllCounters() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const cartTotal = cart.reduce((s, i) => s + (i.quantity || 1), 0);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = cartTotal);
    
    const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    document.querySelectorAll('.favorites-count').forEach(el => el.textContent = favorites.length);
}

// ИНИЦИАЛИЗАЦИЯ МОБИЛЬНОГО МЕНЮ (создаётся динамически при клике)
function initMobileMenu() {
    const burgerBtn = document.getElementById('mobileMenuToggle');
    
    if (burgerBtn && !window.mobileMenuInitialized) {
        window.mobileMenuInitialized = true;
        
        // Создаём элементы меню динамически
        let overlay = null;
        let mobileMenu = null;
        
        burgerBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Если меню ещё не создано — создаём
            if (!mobileMenu) {
                // Создаём оверлей
                overlay = document.createElement('div');
                overlay.className = 'mobile-menu-overlay';
                document.body.appendChild(overlay);
                
                // Создаём меню
                mobileMenu = document.createElement('div');
                mobileMenu.className = 'mobile-menu';
                mobileMenu.innerHTML = `
                    <button class="mobile-menu__close" id="mobileMenuClose">&times;</button>
                    <ul class="mobile-menu__list">
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}catalog.html">Каталог</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}about.html">О нас</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}blog.html">Блог</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}contacts.html">Контакты</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}delivery.html">Доставка/Оплата</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}favorites.html">Избранное</a></li>
                        <li class="mobile-menu__item"><a href="${ROOT_PATH}cart.html">Корзина</a></li>
                    </ul>
                `;
                document.body.appendChild(mobileMenu);
                
                // Закрытие по крестику
                const closeBtn = mobileMenu.querySelector('#mobileMenuClose');
                closeBtn.addEventListener('click', closeMenu);
                
                // Закрытие по клику на ссылку
                const links = mobileMenu.querySelectorAll('a');
                links.forEach(link => {
                    link.addEventListener('click', closeMenu);
                });
                
                // Закрытие по клику на оверлей
                overlay.addEventListener('click', closeMenu);
                
                // Закрытие по ESC
                document.addEventListener('keydown', function(e) {
                    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
                        closeMenu();
                    }
                });
            }
            
            // Открываем меню
            function openMenu() {
                mobileMenu.classList.add('open');
                overlay.classList.add('active');
                burgerBtn.classList.add('open');
                document.body.style.overflow = 'hidden';
            }
            
            function closeMenu() {
                mobileMenu.classList.remove('open');
                overlay.classList.remove('active');
                burgerBtn.classList.remove('open');
                document.body.style.overflow = '';
            }
            
            // Анимация бургера и открытие
            if (mobileMenu.classList.contains('open')) {
                closeMenu();
            } else {
                openMenu();
            }
        });
    }
}

// Загрузка при старте
document.addEventListener('DOMContentLoaded', () => {
    loadComponent('header-placeholder', 'header');
    loadComponent('footer-placeholder', 'footer');
    setTimeout(updateAllCounters, 200);
});

// Синхронизация счетчиков между вкладками
window.addEventListener('storage', (e) => {
    if (e.key === 'cart' || e.key === 'favorites') updateAllCounters();
});