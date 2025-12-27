const io = require('socket.io-client');
const SimplePeer = require('simple-peer');

class P2PCallApp {
    constructor() {
        this.socket = null;
        this.peer = null;
        this.localStream = null;
        this.isInitiator = false;
        this.roomId = null;
        this.isHost = false;
        this.videoEnabled = true;
        this.audioEnabled = true;

        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.elements = {
            signalingUrl: document.getElementById('signaling-url'),
            roomId: document.getElementById('room-id'),
            createRoomBtn: document.getElementById('create-room-btn'),
            joinRoomBtn: document.getElementById('join-room-btn'),
            copyRoomIdBtn: document.getElementById('copy-room-id'),
            disconnectBtn: document.getElementById('disconnect-btn'),
            status: document.getElementById('status'),
            localVideo: document.getElementById('local-video'),
            remoteVideo: document.getElementById('remote-video'),
            toggleVideo: document.getElementById('toggle-video'),
            toggleAudio: document.getElementById('toggle-audio'),
            callBtn: document.getElementById('call-btn'),
            hangupBtn: document.getElementById('hangup-btn'),
            connectionStatus: document.getElementById('connection-status'),
            currentRoom: document.getElementById('current-room'),
            userRole: document.getElementById('user-role')
        };
    }

    attachEventListeners() {
        this.elements.createRoomBtn.addEventListener('click', () => this.createRoom());
        this.elements.joinRoomBtn.addEventListener('click', () => this.joinRoom());
        this.elements.copyRoomIdBtn.addEventListener('click', () => this.copyRoomId());
        this.elements.disconnectBtn.addEventListener('click', () => this.disconnect());
        this.elements.callBtn.addEventListener('click', () => this.startCall());
        this.elements.hangupBtn.addEventListener('click', () => this.hangup());
        this.elements.toggleVideo.addEventListener('click', () => this.toggleVideo());
        this.elements.toggleAudio.addEventListener('click', () => this.toggleAudio());
    }

    copyRoomId() {
        const roomId = this.elements.roomId.value;
        if (roomId) {
            navigator.clipboard.writeText(roomId).then(() => {
                const btn = this.elements.copyRoomIdBtn;
                const originalText = btn.innerHTML;
                btn.innerHTML = '✓';
                btn.style.background = '#28a745';
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.style.background = '';
                }, 2000);
            }).catch(err => {
                alert('Не удалось скопировать ID комнаты');
            });
        }
    }

    async createRoom() {
        const signalingUrl = this.elements.signalingUrl.value.trim();

        if (!signalingUrl) {
            alert('Введите URL сервера сигнализации');
            return;
        }

        // Генерируем случайный ID комнаты
        const roomId = Math.random().toString(36).substring(2, 9).toUpperCase();
        this.elements.roomId.value = roomId;
        this.elements.roomId.readOnly = true;

        await this.connect(signalingUrl, roomId, true);
    }

    async joinRoom() {
        const signalingUrl = this.elements.signalingUrl.value.trim();
        const roomId = this.elements.roomId.value.trim();

        if (!signalingUrl || !roomId) {
            alert('Введите URL сервера и ID комнаты');
            return;
        }

        await this.connect(signalingUrl, roomId, false);
    }

    async connect(signalingUrl, roomId, isHost) {
        try {
            this.updateStatus('Подключение...', 'connecting');
            this.elements.createRoomBtn.disabled = true;
            this.elements.joinRoomBtn.disabled = true;

            // Connect to signaling server
            this.socket = io(signalingUrl, {
                reconnection: true,
                reconnectionDelay: 1000,
                reconnectionAttempts: 5,
                timeout: 10000
            });
            this.roomId = roomId;
            this.isHost = isHost;

            // Таймаут для подключения
            let connectionTimeout = setTimeout(() => {
                if (!this.socket || !this.socket.connected) {
                    alert('Таймаут подключения. Проверьте, что сервер запущен на ' + signalingUrl + '\n\nЗапустите сервер командой: npm run signaling');
                    this.updateStatus('Таймаут подключения', '');
                    this.elements.createRoomBtn.disabled = false;
                    this.elements.joinRoomBtn.disabled = false;
                }
            }, 10000);

            this.socket.on('connect', () => {
                clearTimeout(connectionTimeout);
                console.log('Socket connected, joining room:', roomId, 'as', isHost ? 'host' : 'participant');
                this.socket.emit('join-room', { roomId, isHost });
                this.elements.disconnectBtn.disabled = false;
                this.elements.connectionStatus.textContent = 'Подключено';
                this.elements.connectionStatus.className = 'connected';
                this.elements.currentRoom.textContent = roomId;
                this.elements.userRole.textContent = isHost ? 'Хост' : 'Участник';
                
                // Таймаут для получения ответа от сервера
                if (isHost) {
                    setTimeout(() => {
                        if (this.socket && this.socket.connected && !this.elements.copyRoomIdBtn.style.display) {
                            // Если событие room-created не пришло, всё равно показываем, что комната создана
                            this.updateStatus('Комната создана! ID: ' + roomId + '. Ожидание подключений...', 'connected');
                            this.elements.copyRoomIdBtn.style.display = 'block';
                        }
                    }, 2000);
                }
            });

            this.socket.on('connect_error', (error) => {
                if (typeof connectionTimeout !== 'undefined') {
                    clearTimeout(connectionTimeout);
                }
                console.error('Connection error:', error);
                alert('Не удалось подключиться к серверу. Убедитесь, что сервер запущен на ' + signalingUrl + '\n\nЗапустите сервер командой: npm run signaling');
                this.updateStatus('Ошибка подключения', '');
                this.elements.createRoomBtn.disabled = false;
                this.elements.joinRoomBtn.disabled = false;
            });

            this.socket.on('room-created', (data) => {
                console.log('Room created event received:', data);
                if (this.isHost) {
                    this.updateStatus('Комната создана! ID: ' + roomId + '. Ожидание подключений...', 'connected');
                    this.elements.copyRoomIdBtn.style.display = 'block';
                }
            });

            this.socket.on('room-exists', () => {
                alert('Комната с таким ID уже существует. Используйте другой ID или подключитесь к существующей комнате.');
                this.updateStatus('Комната уже существует', '');
                this.elements.createRoomBtn.disabled = false;
                this.elements.joinRoomBtn.disabled = false;
            });

            // Хост получает уведомление о подключении участника
            this.socket.on('participant-joined', async (data) => {
                console.log('Participant joined event received:', data);
                if (this.isHost && !this.peer) {
                    this.updateStatus('Участник подключился, инициирование звонка...', 'connecting');
                    try {
                        await this.getUserMedia();
                        this.isInitiator = true;
                        this.createPeer(true);
                    } catch (error) {
                        console.error('Error starting call:', error);
                        alert('Не удалось начать звонок: ' + error.message);
                        this.updateStatus('Ошибка при инициировании звонка', '');
                    }
                }
            });

            // Участник получает уведомление о том, что хост готов
            this.socket.on('host-ready', async (data) => {
                console.log('Host ready event received:', data);
                if (!this.isHost) {
                    this.updateStatus('Хост готов, ожидание звонка...', 'connecting');
                    try {
                        await this.getUserMedia();
                        // Участник ждёт offer от хоста
                    } catch (error) {
                        console.error('Error getting user media:', error);
                        alert('Не удалось получить доступ к камере/микрофону: ' + error.message);
                        this.updateStatus('Ошибка доступа к медиа', '');
                    }
                }
            });

            this.socket.on('user-left', () => {
                this.handleUserLeft();
            });

            // Участник получает offer от хоста
            this.socket.on('offer', async (data) => {
                console.log('Offer received:', data);
                if (!this.isHost) {
                    if (!this.peer) {
                        try {
                            await this.getUserMedia();
                            this.isInitiator = false;
                            this.createPeer(false);
                        } catch (error) {
                            console.error('Error getting user media for offer:', error);
                            alert('Не удалось получить доступ к камере/микрофону: ' + error.message);
                            return;
                        }
                    }
                    this.peer.signal(data.offer);
                }
            });

            this.socket.on('answer', (data) => {
                console.log('Answer received:', data);
                if (this.isHost && this.peer) {
                    this.peer.signal(data.answer);
                }
            });

            this.socket.on('ice-candidate', (data) => {
                console.log('ICE candidate received:', data);
                if (this.peer) {
                    this.peer.signal(data.candidate);
                }
            });

            this.socket.on('room-not-found', () => {
                console.log('Room not found');
                alert('Комната не найдена. Проверьте ID комнаты.');
                this.updateStatus('Комната не найдена', '');
                this.elements.createRoomBtn.disabled = false;
                this.elements.joinRoomBtn.disabled = false;
            });

            this.socket.on('room-full', () => {
                console.log('Room full');
                alert('Комната переполнена (максимум 2 участника)');
                this.updateStatus('Комната переполнена', '');
                this.elements.createRoomBtn.disabled = false;
                this.elements.joinRoomBtn.disabled = false;
            });

            this.socket.on('disconnect', () => {
                this.updateStatus('Отключено от сервера', '');
                this.elements.connectionStatus.textContent = 'Отключено';
                this.elements.connectionStatus.className = '';
            });

            this.socket.on('error', (error) => {
                console.error('Signaling error:', error);
                alert('Ошибка подключения: ' + error);
                this.updateStatus('Ошибка подключения', '');
            });

        } catch (error) {
            console.error('Connection error:', error);
            alert('Не удалось подключиться: ' + error.message);
            this.updateStatus('Ошибка подключения', '');
            this.elements.createRoomBtn.disabled = false;
            this.elements.joinRoomBtn.disabled = false;
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.emit('leave-room', { roomId: this.roomId });
            this.socket.disconnect();
            this.socket = null;
        }

        if (this.peer) {
            this.peer.destroy();
            this.peer = null;
        }

        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        this.elements.localVideo.srcObject = null;
        this.elements.remoteVideo.srcObject = null;

        this.updateStatus('Не подключено', '');
        this.elements.createRoomBtn.disabled = false;
        this.elements.joinRoomBtn.disabled = false;
        this.elements.disconnectBtn.disabled = true;
        this.elements.callBtn.disabled = true;
        this.elements.hangupBtn.disabled = true;
        this.elements.connectionStatus.textContent = 'Отключено';
        this.elements.connectionStatus.className = '';
        this.elements.currentRoom.textContent = '-';
        this.elements.userRole.textContent = '-';
        this.elements.roomId.readOnly = false;
        this.elements.copyRoomIdBtn.style.display = 'none';
        this.isInitiator = false;
        this.isHost = false;
    }

    async getUserMedia() {
        if (this.localStream) {
            return this.localStream;
        }

        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                video: this.videoEnabled,
                audio: this.audioEnabled
            });
            this.elements.localVideo.srcObject = this.localStream;
            return this.localStream;
        } catch (error) {
            console.error('Error accessing media devices:', error);
            alert('Failed to access camera/microphone: ' + error.message);
            throw error;
        }
    }

    createPeer(isInitiator) {
        if (this.peer) {
            this.peer.destroy();
        }

        this.peer = new SimplePeer({
            initiator: isInitiator,
            trickle: false,
            stream: this.localStream
        });

        this.peer.on('signal', (data) => {
            if (this.socket) {
                if (data.type === 'offer') {
                    // Хост отправляет offer участнику
                    this.socket.emit('offer', { offer: data, roomId: this.roomId });
                } else if (data.type === 'answer') {
                    // Участник отправляет answer хосту
                    this.socket.emit('answer', { answer: data, roomId: this.roomId });
                } else {
                    // ICE кандидаты
                    this.socket.emit('ice-candidate', { candidate: data, roomId: this.roomId });
                }
            }
        });

        this.peer.on('stream', (stream) => {
            this.elements.remoteVideo.srcObject = stream;
            this.elements.hangupBtn.disabled = false;
            this.updateStatus('Звонок активен', 'connected');
        });

        this.peer.on('connect', () => {
            console.log('Peer connected');
            this.updateStatus('Звонок установлен', 'connected');
        });

        this.peer.on('close', () => {
            console.log('Peer connection closed');
            this.handleUserLeft();
        });

        this.peer.on('error', (error) => {
            console.error('Peer error:', error);
            alert('Connection error: ' + error.message);
        });
    }

    async startCall() {
        // Эта функция больше не используется, но оставим для совместимости
        if (!this.socket || !this.socket.connected) {
            alert('Сначала подключитесь к серверу');
            return;
        }
    }

    hangup() {
        if (this.peer) {
            this.peer.destroy();
            this.peer = null;
        }

        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        this.elements.localVideo.srcObject = null;
        this.elements.remoteVideo.srcObject = null;
        this.elements.hangupBtn.disabled = true;
        
        if (this.isHost) {
            this.updateStatus('Звонок завершён, ожидание подключений...', '');
        } else {
            this.updateStatus('Звонок завершён', '');
        }
    }

    handleUserLeft() {
        if (this.peer) {
            this.peer.destroy();
            this.peer = null;
        }

        this.elements.remoteVideo.srcObject = null;
        this.elements.hangupBtn.disabled = true;
        
        if (this.isHost) {
            this.updateStatus('Участник отключился, ожидание подключений...', '');
        } else {
            this.updateStatus('Хост отключился', '');
        }
    }

    toggleVideo() {
        if (!this.localStream) return;

        this.videoEnabled = !this.videoEnabled;
        const videoTrack = this.localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = this.videoEnabled;
            this.elements.toggleVideo.style.opacity = this.videoEnabled ? '1' : '0.5';
        }
    }

    toggleAudio() {
        if (!this.localStream) return;

        this.audioEnabled = !this.audioEnabled;
        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = this.audioEnabled;
            this.elements.toggleAudio.style.opacity = this.audioEnabled ? '1' : '0.5';
        }
    }

    updateStatus(message, className) {
        this.elements.status.textContent = message;
        this.elements.status.className = `status ${className}`;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new P2PCallApp();
});

