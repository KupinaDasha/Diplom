
// Инициализация AOS анимаций
AOS.init({
    duration: 800,
    once: true,
    offset: 50
});

// Получаем все ссылки с классом scroll-link
const scrollLinks = document.querySelectorAll('.scroll-link');

scrollLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Получаем id целевой статьи из data-target или href
        const targetId = this.getAttribute('data-target') || this.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);
        
        if (targetElement) {
            // Добавляем класс для анимации подсветки
            targetElement.classList.add('article-highlight');
            
            // Плавный скролл к элементу с учётом фиксированной шапки
            const headerOffset = 120;
            const elementPosition = targetElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
            
            // Убираем подсветку через 1 секунду
            setTimeout(() => {
                targetElement.classList.remove('article-highlight');
            }, 1000);
        }
    });
});

//  КНОПКА "НАВЕРХ" 
const backToTopBtn = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
    if (window.pageYOffset > 300) {
        backToTopBtn.classList.add('show');
    } else {
        backToTopBtn.classList.remove('show');
    }
});

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});

//  ОБНОВЛЕНИЕ СЧЁТЧИКОВ КОРЗИНЫ И ИЗБРАННОГО 
function updateCartCountDisplay() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const total = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const cartSpan = document.getElementById('cartCount');
    if (cartSpan) cartSpan.textContent = total;
}

function updateFavCountDisplay() {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const favSpan = document.getElementById('favoritesCount');
    if (favSpan) favSpan.textContent = favs.length;
}

updateCartCountDisplay();
updateFavCountDisplay();

// Подписка на новости блога
const subscribeForm = document.getElementById('blogSubscribe');
if (subscribeForm) {
    subscribeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = subscribeForm.querySelector('input[type="email"]').value;
        if (email) {
            alert(`Спасибо за подписку, ${email}! Вы будете получать новые статьи и акции.`);
            subscribeForm.reset();
        }
    });
}

// Функция для добавления в избранное (для кнопок в карточках статей)
function toggleFavoriteFromBlog(productId, productName, productPrice) {
    let favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const exists = favs.some(f => f.id === productId);
    if (exists) {
        favs = favs.filter(f => f.id !== productId);
        showToastProduct('Удалено из избранного', '#c2185b');
    } else {
        favs.push({ id: productId, name: productName, price: productPrice, image: 'images/rose.png' });
        showToastProduct('Добавлено в избранное', '#9b4d96');
    }
    localStorage.setItem('favorites', JSON.stringify(favs));
    updateFavCountDisplay();
}

function showToastProduct(message, bgColor) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `position:fixed; bottom:30px; right:30px; background:${bgColor}; color:white; padding:12px 24px; border-radius:40px; z-index:9999; font-weight:500; animation:slideIn 0.3s ease;`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}