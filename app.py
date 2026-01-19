from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
from flask_mail import Mail, Message
import sqlite3
import hashlib
import json
import os
import bleach
from datetime import datetime
from datetime import datetime, timedelta

app = Flask(__name__, static_folder='frontend', static_url_path='')
app.secret_key = 'glianets-secret-key-2026'
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(hours=1)

# Настройки CORS
CORS(app, origins=['https://glianets-flowers.ru', 'https://www.glianets-flowers.ru'])

# ========== НАСТРОЙКИ ПОЧТЫ ==========
app.config['MAIL_SERVER'] = 'smtp.yandex.ru'
app.config['MAIL_PORT'] = 465
app.config['MAIL_USE_SSL'] = True
app.config['MAIL_USERNAME'] = 'mohlaroi.sabirova@yandex.ru'
app.config['MAIL_PASSWORD'] = 'lcdxulddehnhdajs'
app.config['MAIL_DEFAULT_SENDER'] = 'mohlaroi.sabirova@yandex.ru'

mail = Mail(app)

# Конфигурация загрузки фото
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ========== БАЗА ДАННЫХ ==========
DATABASE = 'database.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    # Таблица товаров (расширенная)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price INTEGER NOT NULL,
            old_price INTEGER,
            image TEXT,
            category TEXT NOT NULL,
            description TEXT,
            stock INTEGER DEFAULT 0,
            is_hit BOOLEAN DEFAULT 0,
            is_new BOOLEAN DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Таблица отзывов
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            author TEXT NOT NULL,
            rating INTEGER NOT NULL,
            text TEXT NOT NULL,
            photo TEXT,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            ip_address TEXT,
            user_agent TEXT
        )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        address TEXT NOT NULL,
        delivery_date TEXT,
        delivery_interval TEXT,
        comment TEXT,
        items TEXT,
        subtotal INTEGER,
        delivery_cost INTEGER,
        total INTEGER,
        status TEXT DEFAULT 'pending',
        payment_id TEXT,
        created_at TIMESTAMP
        )
    ''')
    
    # Таблица сообщений из контактов
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            ip_address TEXT
        )
    ''')
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS recommendations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        recommended_ids TEXT,
        UNIQUE(product_id)
        )
    ''')
    # Таблица администратора
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS admin (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            login_attempts INTEGER DEFAULT 0,
            blocked_until TIMESTAMP
        )
    ''')
    
    
    # Добавляем админа
    cursor.execute('SELECT * FROM admin WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        password_hash = hashlib.sha256('admin123'.encode()).hexdigest()
        cursor.execute('''
            INSERT INTO admin (username, password_hash, login_attempts, blocked_until) 
            VALUES (?, ?, 0, NULL)
        ''', ('admin', password_hash))
        print("✅ Администратор создан (admin / admin)")
    
    # Добавляем тестовые товары, если таблица пуста
    cursor.execute('SELECT COUNT(*) FROM products')
    if cursor.fetchone()[0] == 0:
        test_products = [
            ('Нежный шёпот', 2590, 3290, '/images/rose.webp', 'roses', 'Букет из 51 розы кремового оттенка', 12, 1, 0),
            ('Пурпурное настроение', 1890, None, '/images/bush-roses.webp', 'roses', 'Букет из 25 роз пурпурного цвета', 8, 1, 0),
            ('Весенняя свежесть', 1490, None, '/images/tulip.webp', 'tulips', 'Тюльпаны 15 шт', 20, 0, 1),
            ('Пионовая симфония', 3490, None, '/images/peony.webp', 'peonies', 'Пионы 11 шт', 5, 1, 0),
            ('Золотая осень', 2190, None, '/images/chrysanthemum.webp', 'chrysanthemums', 'Хризантемы 21 шт', 15, 0, 1),
            ('Букет невесты', 4590, None, '/images/bridal.webp', 'bridal', 'Свадебный букет из пионов и роз', 3, 1, 0),
            ('Подарочный набор', 990, None, '/images/gift.webp', 'gifts', 'Открытка + конфеты', 30, 0, 1),
            ('Авторский восторг', 3990, None, '/images/author.webp', 'author', 'Эксклюзивная композиция', 7, 1, 0),
            ('Розовый бриз', 2890, None, '/images/rose.webp', 'roses', 'Розы 35 шт', 10, 0, 1),
            ('Тюльпанное чудо', 1690, None, '/images/tulip.webp', 'tulips', 'Тюльпаны 21 шт', 14, 0, 0),
            ('Ромашковое поле', 1290, None, '/images/chamomile.webp', 'chamomile', 'Ромашки 31 шт', 25, 0, 1),
            ('Лилии Элеганс', 2790, None, '/images/lily.webp', 'lilies', 'Лилии 9 шт', 8, 1, 0),
            ('Орхидея Престиж', 3890, None, '/images/orchid.webp', 'orchids', 'Орхидеи 5 шт', 6, 1, 0),
            ('Горшечная радость', 890, None, '/images/pot.webp', 'potted', 'Цветы в горшке (гиацинт)', 20, 0, 1),
            ('Герберы Санни', 1490, None, '/images/gerbera.webp', 'gerberas', 'Герберы 15 шт', 18, 0, 0),
        ]
        for p in test_products:
            cursor.execute('''
                INSERT INTO products (name, price, old_price, image, category, description, stock, is_hit, is_new)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', p)
        print("✅ Добавлены тестовые товары (15 шт.)")
    
    conn.commit()
    conn.close()

def sanitize_html(text):
    return bleach.clean(text, tags=[], strip=True)

# ========== МАРШРУТЫ ДЛЯ HTML-СТРАНИЦ ==========
@app.route('/')
def index():
    return send_from_directory('frontend', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('frontend', filename)

# ========== API ТОВАРОВ ==========
@app.route('/api/products', methods=['GET'])
def get_products():
    """Получение всех товаров из базы данных"""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, name, price, old_price, image, category, description, stock, is_hit, is_new
        FROM products
        ORDER BY id DESC
    ''')
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({'success': True, 'products': products})

@app.route('/api/products', methods=['POST'])
def add_product():
    """Добавление нового товара (админ-панель)"""
    data = request.get_json()
    name = data.get('name', '').strip()
    price = data.get('price', 0)
    old_price = data.get('old_price')
    image = data.get('image', '/images/placeholder.webp')
    category = data.get('category', '')
    description = data.get('description', '')
    stock = data.get('stock', 0)
    is_hit = 1 if data.get('is_hit') else 0
    is_new = 1 if data.get('is_new') else 0
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO products (name, price, old_price, image, category, description, stock, is_hit, is_new)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (name, price, old_price, image, category, description, stock, is_hit, is_new))
    conn.commit()
    product_id = cursor.lastrowid
    conn.close()
    
    return jsonify({'success': True, 'id': product_id})

@app.route('/api/products/<int:product_id>', methods=['PUT'])
def update_product(product_id):
    """Обновление товара"""
    data = request.get_json()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE products 
        SET name=?, price=?, old_price=?, image=?, category=?, description=?, stock=?, is_hit=?, is_new=?
        WHERE id=?
    ''', (data.get('name'), data.get('price'), data.get('old_price'), 
          data.get('image'), data.get('category'), data.get('description'),
          data.get('stock'), data.get('is_hit'), data.get('is_new'), product_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/products/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    """Удаление товара"""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM products WHERE id = ?', (product_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ========== API ОТЗЫВОВ ==========
@app.route('/api/reviews', methods=['GET'])
def get_reviews():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT id, author, rating, text, photo, created_at FROM reviews WHERE status = "published" ORDER BY created_at DESC LIMIT 50')
    reviews = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({'success': True, 'reviews': reviews})

@app.route('/api/reviews', methods=['POST'])
def add_review():
    try:
        author = request.form.get('author', '').strip()
        rating = request.form.get('rating', '').strip()
        text = request.form.get('text', '').strip()
        consent = request.form.get('consent', '').strip()
        
        if consent != 'on':
            return jsonify({'success': False, 'error': 'Необходимо согласие на обработку данных'}), 400
        if not author or len(author) < 2:
            return jsonify({'success': False, 'error': 'Имя должно содержать минимум 2 символа'}), 400
        if not rating or not (1 <= int(rating) <= 5):
            return jsonify({'success': False, 'error': 'Оценка должна быть от 1 до 5'}), 400
        if not text or len(text) < 10:
            return jsonify({'success': False, 'error': 'Текст должен содержать минимум 10 символов'}), 400
        
        author = sanitize_html(author)
        text = sanitize_html(text)
        rating = int(rating)
        
        photo_filename = None
        if 'photo' in request.files:
            file = request.files['photo']
            if file and file.filename and allowed_file(file.filename):
                ext = file.filename.rsplit('.', 1)[1].lower()
                safe_filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{hashlib.md5(author.encode()).hexdigest()[:8]}.{ext}"
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
                file.save(filepath)
                photo_filename = f"/uploads/{safe_filename}"
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO reviews (author, rating, text, photo, status, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (author, rating, text, photo_filename, 'pending', request.remote_addr, request.headers.get('User-Agent')))
        conn.commit()
        conn.close()
        
        return jsonify({'success': True, 'message': 'Отзыв отправлен на модерацию'})
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

#API ДЛЯ ФОРМЫ КОНТАКТОВ
@app.route('/api/contact', methods=['POST'])
def send_contact_message():
    try:
        data = request.get_json()
        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        message = data.get('message', '').strip()
        
        if not name or len(name) < 2:
            return jsonify({'success': False, 'error': 'Имя должно содержать минимум 2 символа'}), 400
        if not email or '@' not in email:
            return jsonify({'success': False, 'error': 'Введите корректный email'}), 400
        if not message or len(message) < 10:
            return jsonify({'success': False, 'error': 'Сообщение должно содержать минимум 10 символов'}), 400
        
        name = sanitize_html(name)
        email = sanitize_html(email)
        message = sanitize_html(message)
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO contact_messages (name, email, message, ip_address)
            VALUES (?, ?, ?, ?)
        ''', (name, email, message, request.remote_addr))
        conn.commit()
        conn.close()
        
        try:
            msg = Message(
                subject=f"📧 Новое сообщение с сайта Глянец от {name}",
                recipients=['mohlaroi.sabirova@yandex.ru'],
                body=f"""
📬 НОВОЕ СООБЩЕНИЕ С САЙТА

👤 Отправитель: {name}
📧 Email: {email}
🌐 IP адрес: {request.remote_addr}
📅 Дата и время: {datetime.now().strftime('%d.%m.%Y %H:%M:%S')}

📝 ТЕКСТ СООБЩЕНИЯ:
{message}

Ответьте отправителю по email: {email}
                """
            )
            mail.send(msg)
        except Exception as mail_error:
            print(f"Ошибка отправки письма: {mail_error}")
        
        return jsonify({'success': True, 'message': 'Сообщение успешно отправлено!'})
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


#  АДМИН-ПАНЕЛЬ API 

@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    """Авторизация администратора с блокировкой после 5 неудачных попыток"""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'error': 'Введите логин и пароль'}), 401
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM admin WHERE username = ?', (username,))
    row = cursor.fetchone()
    
    if not row:
        conn.close()
        return jsonify({'success': False, 'error': 'Неверный логин или пароль'}), 401
    
    # === ПРОВЕРКА БЛОКИРОВКИ ===
    if row['blocked_until']:
        try:
            blocked_until = datetime.strptime(row['blocked_until'], '%Y-%m-%d %H:%M:%S')
            if datetime.now() < blocked_until:
                remaining = int((blocked_until - datetime.now()).total_seconds() / 60)
                conn.close()
                return jsonify({
                    'success': False, 
                    'error': f'Слишком много попыток. Доступ заблокирован на {remaining} минут'
                }), 401
            else:
                # Сброс блокировки, если время истекло
                cursor.execute('UPDATE admin SET login_attempts = 0, blocked_until = NULL WHERE username = ?', (username,))
                conn.commit()
        except:
            pass
    
    # Проверка пароля (SHA-256)
    input_hash = hashlib.sha256(password.encode()).hexdigest()
    
    if row['password_hash'] == input_hash:
        # === УСПЕШНЫЙ ВХОД — сбрасываем счётчик попыток ===
        cursor.execute('UPDATE admin SET login_attempts = 0, blocked_until = NULL WHERE username = ?', (username,))
        conn.commit()
        conn.close()
        
        session['admin_logged_in'] = True
        session.permanent = True
        return jsonify({'success': True})
    else:
        # === НЕУДАЧНЫЙ ВХОД — увеличиваем счётчик ===
        attempts = (row['login_attempts'] or 0) + 1
        blocked_until = None
        
        if attempts >= 5:
            # Блокируем на 15 минут
            blocked_until = (datetime.now() + timedelta(minutes=15)).strftime('%Y-%m-%d %H:%M:%S')
            cursor.execute('''
                UPDATE admin SET login_attempts = ?, blocked_until = ? WHERE username = ?
            ''', (attempts, blocked_until, username))
            error_msg = 'Превышено количество попыток. Доступ заблокирован на 15 минут'
        else:
            cursor.execute('''
                UPDATE admin SET login_attempts = ? WHERE username = ?
            ''', (attempts, username))
            error_msg = f'Неверный логин или пароль. Осталось попыток: {5 - attempts}'
        
        conn.commit()
        conn.close()
        return jsonify({'success': False, 'error': error_msg}), 401

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    session.pop('admin_logged_in', None)
    return jsonify({'success': True})

@app.route('/api/admin/products', methods=['GET'])
def admin_get_products():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM products ORDER BY id DESC')
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({'success': True, 'products': products})

@app.route('/api/admin/products', methods=['POST'])
def admin_add_product():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    data = request.get_json()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO products (name, price, old_price, image, category, description, stock, is_hit, is_new)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (data.get('name'), data.get('price'), None, data.get('image'), data.get('category'), 
          data.get('description'), data.get('stock'), data.get('is_hit'), data.get('is_new')))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/products/<int:product_id>', methods=['PUT'])
def admin_update_product(product_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    data = request.get_json()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE products SET name=?, price=?, stock=? WHERE id=?
    ''', (data.get('name'), data.get('price'), data.get('stock'), product_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/products/<int:product_id>', methods=['DELETE'])
def admin_delete_product(product_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM products WHERE id = ?', (product_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/orders', methods=['GET'])
def admin_get_orders():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM orders ORDER BY created_at DESC')
    orders = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({'success': True, 'orders': orders})

@app.route('/api/admin/orders/<int:order_id>/status', methods=['PUT'])
def admin_update_order_status(order_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    data = request.get_json()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('UPDATE orders SET status = ? WHERE id = ?', (data.get('status'), order_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/orders/<int:order_id>', methods=['DELETE'])
def admin_delete_order(order_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM orders WHERE id = ?', (order_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/reviews', methods=['GET'])
def admin_get_reviews():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM reviews ORDER BY created_at DESC')
    reviews = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({'success': True, 'reviews': reviews})

@app.route('/api/admin/reviews/<int:review_id>/moderate', methods=['POST'])
def admin_moderate_review(review_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    data = request.get_json()
    action = data.get('action')
    conn = get_db()
    cursor = conn.cursor()
    if action == 'publish':
        cursor.execute('UPDATE reviews SET status = "published" WHERE id = ?', (review_id,))
    elif action == 'reject':
        cursor.execute('UPDATE reviews SET status = "rejected" WHERE id = ?', (review_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/reviews/<int:review_id>', methods=['DELETE'])
def admin_delete_review(review_id):
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM reviews WHERE id = ?', (review_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/recommendations', methods=['GET'])
def admin_get_recommendations():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT product_id, recommended_ids FROM recommendations')
    recs = {row[0]: json.loads(row[1]) for row in cursor.fetchall()}
    conn.close()
    return jsonify({'success': True, 'recommendations': recs})

@app.route('/api/admin/recommendations', methods=['POST'])
def admin_set_recommendations():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    data = request.get_json()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM recommendations WHERE product_id = ?', (data.get('product_id'),))
    if data.get('recommended_ids'):
        cursor.execute('INSERT INTO recommendations (product_id, recommended_ids) VALUES (?, ?)', 
                      (data.get('product_id'), json.dumps(data.get('recommended_ids'))))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/admin/stats', methods=['GET'])
def admin_get_stats():
    if not session.get('admin_logged_in'):
        return jsonify({'success': False, 'error': 'Не авторизован'}), 401
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT strftime("%m", created_at) as month, COUNT(*) as count FROM orders GROUP BY month')
    stats = [0] * 12
    for row in cursor.fetchall():
        stats[int(row[0]) - 1] = row[1]
    conn.close()
    return jsonify({'success': True, 'stats': stats})

@app.route('/api/create-payment', methods=['POST'])
def create_payment():
    """Создание платежа через ЮKassa"""
    try:
        data = request.get_json()
        
        # Импортируем ЮKassa SDK
        from yookassa import Configuration, Payment
        
        # Настройка ЮKassa
        Configuration.account_id = '1355384'
        Configuration.secret_key = 'test_IyxeuGmRRY7XTKqZvezV0wD-PHm_ejhtWfqfmUGiHt8'
        
        # Создаем платеж
        payment = Payment.create({
            "amount": {
                "value": str(data['amount']),
                "currency": "RUB"
            },
            "payment_method_data": {
                "type": "bank_card"
            },
            "confirmation": {
                "type": "redirect",
                "return_url": data['return_url']
            },
            "description": data['description'],
            "metadata": {
                "order_id": str(data['order_id']),
                "customer_name": data['customer_name']
            }
        })
        
        return jsonify({
            'success': True,
            'confirmation_url': payment.confirmation.confirmation_url,
            'payment_id': payment.id
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/product-stats/<int:product_id>', methods=['GET'])
def get_product_stats(product_id):
    """Получение статистики заказов для конкретного товара по месяцам"""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT created_at, items FROM orders')
    orders = cursor.fetchall()
    conn.close()
    
    stats = [0] * 12
    for order in orders:
        try:
            items = json.loads(order['items']) if order['items'] else []
            for item in items:
                if item.get('id') == product_id:
                    month = datetime.strptime(order['created_at'], '%Y-%m-%d %H:%M:%S').month - 1
                    stats[month] += item.get('quantity', 1)
        except:
            pass
    
    return jsonify({'success': True, 'stats': stats})

# ========== API ДЛЯ ЗАКАЗОВ (ОФОРМЛЕНИЕ) ==========

@app.route('/api/orders', methods=['POST'])
def create_order():
    """Создание заказа при оформлении"""
    try:
        data = request.get_json()
        
        # Преобразуем items в JSON строку
        items_json = json.dumps(data.get('items', []))
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO orders (
                customer_name, phone, email, address, delivery_date, 
                delivery_interval, comment, items, total, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('customer_name'),
            data.get('phone'),
            data.get('email'),
            data.get('address'),
            data.get('delivery_date'),
            data.get('delivery_interval'),
            data.get('comment'),
            items_json,
            data.get('total'),
            'новый',
            datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        ))
        order_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return jsonify({'success': True, 'order_id': order_id})
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    init_db()
    app.run(debug=False, host='0.0.0.0', port=5000)
