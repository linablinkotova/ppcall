# Развертывание Signaling сервера на VPS

Пошаговая инструкция для развертывания signaling сервера на виртуальном сервере.

## Шаг 1: Аренда VPS

### Рекомендуемые провайдеры:

1. **Hetzner** (самый дешёвый) - €4/месяц
   - Сайт: https://www.hetzner.com/cloud
   - Выбрать: CX11 (1 vCPU, 2GB RAM) - достаточно для signaling сервера

2. **DigitalOcean** - $6/месяц
   - Сайт: https://www.digitalocean.com
   - Выбрать: Basic plan, $6/месяц

3. **Vultr** - $6/месяц
   - Сайт: https://www.vultr.com

### При создании сервера:
- **ОС:** Ubuntu 22.04 LTS (рекомендуется)
- **Регион:** Выберите ближайший к вашим пользователям
- **Размер:** Самый маленький (1 vCPU, 1-2GB RAM) - достаточно

После создания запишите:
- IP-адрес сервера
- Пароль root (или SSH ключ)

---

## Шаг 2: Подключение к серверу

### Windows (PowerShell или CMD):
```bash
ssh root@ваш-ip-адрес
```

Например:
```bash
ssh root@123.45.67.89
```

При первом подключении подтвердите добавление сервера (введите `yes`).

---

## Шаг 3: Обновление системы

```bash
apt update
apt upgrade -y
```

---

## Шаг 4: Установка Node.js

### Вариант A: Через NodeSource (рекомендуется)

```bash
# Установка Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Проверка установки
node --version
npm --version
```

Должно показать версии (например, v18.x.x и 9.x.x).

### Вариант B: Через nvm (альтернатива)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
```

---

## Шаг 5: Загрузка кода на сервер

### Вариант A: Через Git (если код в репозитории)

```bash
# Установка Git
apt install -y git

# Клонирование репозитория
git clone ваш-репозиторий-url
cd PPCall

# Или если код уже есть локально, используйте SCP:
```

### Вариант B: Через SCP (с локального компьютера)

На вашем компьютере (Windows PowerShell):

```powershell
# Перейти в папку проекта
cd C:\Users\lierro\Desktop\PPCall

# Загрузить файлы на сервер
scp -r signaling-server.js package.json node_modules root@ваш-ip:/root/ppcall-signaling
```

Или загрузить все необходимые файлы:

```powershell
# Создать архив на локальной машине
Compress-Archive -Path signaling-server.js,package.json -DestinationPath signaling.zip

# Загрузить архив
scp signaling.zip root@ваш-ip:/root/

# На сервере распаковать
ssh root@ваш-ip
cd /root
apt install -y unzip
unzip signaling.zip
```

### Вариант C: Создать файлы напрямую на сервере

```bash
# Создать директорию
mkdir -p /root/ppcall-signaling
cd /root/ppcall-signaling

# Создать package.json
nano package.json
```

Вставьте содержимое вашего `package.json` (только нужные зависимости для signaling сервера):

```json
{
  "name": "ppcall-signaling",
  "version": "1.0.0",
  "main": "signaling-server.js",
  "scripts": {
    "start": "node signaling-server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.6.1"
  }
}
```

Сохраните (Ctrl+O, Enter, Ctrl+X).

Затем создайте `signaling-server.js`:

```bash
nano signaling-server.js
```

Вставьте содержимое вашего `signaling-server.js` и сохраните.

---

## Шаг 6: Установка зависимостей

```bash
cd /root/ppcall-signaling
npm install
```

---

## Шаг 7: Настройка firewall

```bash
# Установка UFW (если не установлен)
apt install -y ufw

# Разрешить SSH (важно сделать первым!)
ufw allow 22/tcp

# Разрешить порт signaling сервера
ufw allow 3000/tcp

# Включить firewall
ufw enable

# Проверить статус
ufw status
```

---

## Шаг 8: Запуск сервера

### Вариант A: С PM2 (рекомендуется - автозапуск)

```bash
# Установка PM2
npm install -g pm2

# Запуск сервера
pm2 start signaling-server.js --name signaling

# Сохранить конфигурацию
pm2 save

# Настроить автозапуск при перезагрузке
pm2 startup
# Выполните команду, которую покажет PM2 (обычно что-то вроде: sudo env PATH=... pm2 startup systemd -u root --hp /root)

# Полезные команды PM2:
pm2 list          # Список процессов
pm2 logs signaling # Просмотр логов
pm2 restart signaling # Перезапуск
pm2 stop signaling   # Остановка
pm2 delete signaling # Удаление
```

### Вариант B: С systemd (альтернатива)

```bash
# Создать service файл
nano /etc/systemd/system/signaling.service
```

Вставьте:

```ini
[Unit]
Description=PPCall Signaling Server
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/root/ppcall-signaling
ExecStart=/usr/bin/node /root/ppcall-signaling/signaling-server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Сохраните и запустите:

```bash
# Перезагрузить systemd
systemctl daemon-reload

# Включить автозапуск
systemctl enable signaling

# Запустить сервер
systemctl start signaling

# Проверить статус
systemctl status signaling

# Просмотр логов
journalctl -u signaling -f
```

### Вариант C: Простой запуск (для теста)

```bash
node signaling-server.js
```

⚠️ **Внимание:** При закрытии терминала сервер остановится. Используйте PM2 или systemd для постоянной работы.

---

## Шаг 9: Проверка работы

### На сервере:
```bash
# Проверить, что сервер слушает порт 3000
netstat -tulpn | grep 3000
# или
ss -tulpn | grep 3000
```

Должно показать что-то вроде:
```
tcp  0  0  0.0.0.0:3000  0.0.0.0:*  LISTEN  1234/node
```

### С вашего компьютера:
Откройте браузер и перейдите:
```
http://ваш-ip-адрес:3000
```

Если сервер работает, вы увидите ошибку подключения (это нормально, так как это не веб-сервер, а WebSocket сервер).

### Проверка через curl:
```bash
curl http://localhost:3000
```

---

## Шаг 10: Настройка домена (опционально)

### 10.1: Покупка домена
Купите домен (например, на Namecheap, GoDaddy, или у любого регистратора).

### 10.2: Настройка DNS
В панели управления доменом добавьте A-запись:
- **Тип:** A
- **Имя:** @ (или signaling, или subdomain)
- **Значение:** IP-адрес вашего VPS
- **TTL:** 3600

Подождите несколько минут для распространения DNS.

### 10.3: Установка Nginx (reverse proxy)

```bash
# Установка Nginx
apt install -y nginx

# Создать конфигурацию
nano /etc/nginx/sites-available/signaling
```

Вставьте:

```nginx
server {
    listen 80;
    server_name ваш-домен.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Сохраните и активируйте:

```bash
# Создать символическую ссылку
ln -s /etc/nginx/sites-available/signaling /etc/nginx/sites-enabled/

# Проверить конфигурацию
nginx -t

# Перезагрузить Nginx
systemctl reload nginx
```

### 10.4: Установка SSL (Let's Encrypt)

```bash
# Установка Certbot
apt install -y certbot python3-certbot-nginx

# Получить SSL сертификат
certbot --nginx -d ваш-домен.com

# Автоматическое обновление (уже настроено)
```

Теперь сервер будет доступен по HTTPS: `https://ваш-домен.com`

---

## Шаг 11: Обновление приложения

В Electron приложении измените URL signaling сервера:

```javascript
// Вместо http://localhost:3000
signalingUrl: "http://ваш-ip:3000"
// или с доменом:
signalingUrl: "https://ваш-домен.com"
```

---

## Полезные команды для управления

### Просмотр логов:
```bash
# PM2
pm2 logs signaling

# Systemd
journalctl -u signaling -f

# Последние 100 строк
tail -n 100 /var/log/syslog
```

### Перезапуск сервера:
```bash
# PM2
pm2 restart signaling

# Systemd
systemctl restart signaling
```

### Проверка использования ресурсов:
```bash
# CPU и память
htop
# или
top

# Дисковое пространство
df -h

# Сетевая активность
iftop
```

### Обновление кода:
```bash
cd /root/ppcall-signaling
# Если через Git:
git pull
npm install
pm2 restart signaling

# Если через SCP, загрузите новые файлы и:
pm2 restart signaling
```

---

## Безопасность

### 1. Настройка SSH ключей (вместо пароля):
```bash
# На вашем компьютере создайте ключ (если нет)
ssh-keygen -t rsa -b 4096

# Скопируйте на сервер
ssh-copy-id root@ваш-ip

# На сервере отключите вход по паролю
nano /etc/ssh/sshd_config
# Установите: PasswordAuthentication no
systemctl restart sshd
```

### 2. Настройка fail2ban (защита от брутфорса):
```bash
apt install -y fail2ban
systemctl enable fail2ban
systemctl start fail2ban
```

### 3. Регулярные обновления:
```bash
# Добавить в cron
crontab -e
# Добавить строку:
0 3 * * * apt update && apt upgrade -y
```

---

## Устранение проблем

### Сервер не запускается:
```bash
# Проверить логи
pm2 logs signaling
# или
journalctl -u signaling -n 50

# Проверить, занят ли порт
netstat -tulpn | grep 3000
```

### Порт недоступен извне:
```bash
# Проверить firewall
ufw status

# Проверить, что сервер слушает на 0.0.0.0, а не 127.0.0.1
netstat -tulpn | grep 3000
```

### Проблемы с доменом:
```bash
# Проверить DNS
nslookup ваш-домен.com

# Проверить Nginx
nginx -t
systemctl status nginx
```

---

## Готово! 🎉

Ваш signaling сервер теперь работает на VPS и доступен из любой точки мира!

**URL для подключения:**
- По IP: `http://ваш-ip:3000`
- По домену: `https://ваш-домен.com` (если настроили)

**В Electron приложении используйте этот URL вместо `localhost:3000`**

