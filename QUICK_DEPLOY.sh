#!/bin/bash
# Быстрый скрипт развертывания signaling сервера на VPS
# Использование: скопируйте этот скрипт на сервер и выполните: bash QUICK_DEPLOY.sh

echo "=== Развертывание PPCall Signaling Server ==="

# Обновление системы
echo "Обновление системы..."
apt update && apt upgrade -y

# Установка Node.js
echo "Установка Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Установка PM2
echo "Установка PM2..."
npm install -g pm2

# Создание директории
echo "Создание директории..."
mkdir -p /root/ppcall-signaling
cd /root/ppcall-signaling

# Создание package.json
echo "Создание package.json..."
cat > package.json << 'EOF'
{
  "name": "ppcall-signaling",
  "version": "1.0.0",
  "description": "Signaling server for PPCall",
  "main": "signaling-server.js",
  "scripts": {
    "start": "node signaling-server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.6.1"
  }
}
EOF

echo ""
echo "=== Следующие шаги ==="
echo "1. Загрузите signaling-server.js на сервер:"
echo "   scp signaling-server.js root@ваш-ip:/root/ppcall-signaling/"
echo ""
echo "2. На сервере выполните:"
echo "   cd /root/ppcall-signaling"
echo "   npm install"
echo "   pm2 start signaling-server.js --name signaling"
echo "   pm2 save"
echo "   pm2 startup"
echo ""
echo "3. Настройте firewall:"
echo "   ufw allow 3000/tcp"
echo ""
echo "Готово! Сервер будет доступен по адресу: http://ваш-ip:3000"

