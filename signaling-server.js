const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const rooms = new Map();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', ({ roomId, isHost }) => {
        if (!roomId) {
            console.error('No roomId provided');
            socket.emit('error', { message: 'Room ID is required' });
            return;
        }

        socket.join(roomId);
        console.log(`User ${socket.id} joined room ${roomId} as ${isHost ? 'host' : 'participant'}`);

        let room = rooms.get(roomId);
        
        if (!room) {
            // Создаём новую комнату
            if (isHost) {
                room = { host: socket.id, participants: [] };
                rooms.set(roomId, room);
                console.log(`Room ${roomId} created by ${socket.id}`);
                // Небольшая задержка для гарантии, что клиент готов
                setTimeout(() => {
                    socket.emit('room-created', { roomId });
                }, 100);
            } else {
                // Участник пытается подключиться к несуществующей комнате
                console.log(`Room ${roomId} not found for participant ${socket.id}`);
                socket.emit('room-not-found');
                return;
            }
        } else {
            // Комната существует
            if (isHost) {
                // Хост пытается создать уже существующую комнату
                console.log(`Room ${roomId} already exists`);
                socket.emit('room-exists', { roomId });
                return;
            } else {
                // Участник подключается к существующей комнате
                if (room.participants.length >= 1) {
                    // Комната уже полная (хост + 1 участник)
                    console.log(`Room ${roomId} is full`);
                    socket.emit('room-full');
                    return;
                }
                room.participants.push(socket.id);
                
                console.log(`Participant ${socket.id} joined room ${roomId}`);
                
                // Уведомляем хоста о новом участнике
                io.to(room.host).emit('participant-joined', { participantId: socket.id });
                
                // Уведомляем участника, что хост готов
                socket.emit('host-ready', { hostId: room.host });
            }
        }
    });

    socket.on('leave-room', ({ roomId }) => {
        const room = rooms.get(roomId);
        if (room) {
            if (room.host === socket.id) {
                // Хост покинул комнату
                console.log(`Host ${socket.id} left room ${roomId}`);
                // Уведомляем участников
                room.participants.forEach(participantId => {
                    io.to(participantId).emit('user-left', { userId: socket.id });
                });
                rooms.delete(roomId);
            } else {
                // Участник покинул комнату
                const index = room.participants.indexOf(socket.id);
                if (index > -1) {
                    room.participants.splice(index, 1);
                    io.to(room.host).emit('user-left', { userId: socket.id });
                    console.log(`Participant ${socket.id} left room ${roomId}`);
                }
            }
        }
    });

    socket.on('offer', (data) => {
        console.log(`Offer from ${socket.id} in room ${data.roomId}`);
        socket.to(data.roomId).emit('offer', { offer: data.offer, from: socket.id });
    });

    socket.on('answer', (data) => {
        console.log(`Answer from ${socket.id} in room ${data.roomId}`);
        socket.to(data.roomId).emit('answer', { answer: data.answer, from: socket.id });
    });

    socket.on('ice-candidate', (data) => {
        socket.to(data.roomId).emit('ice-candidate', { candidate: data.candidate, from: socket.id });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);

        // Remove user from all rooms
        for (const [roomId, room] of rooms.entries()) {
            if (room.host === socket.id) {
                // Хост отключился
                room.participants.forEach(participantId => {
                    io.to(participantId).emit('user-left', { userId: socket.id });
                });
                rooms.delete(roomId);
                console.log(`Room ${roomId} deleted (host disconnected)`);
                break;
            } else {
                const index = room.participants.indexOf(socket.id);
                if (index > -1) {
                    room.participants.splice(index, 1);
                    io.to(room.host).emit('user-left', { userId: socket.id });
                    console.log(`Participant ${socket.id} removed from room ${roomId}`);
                    break;
                }
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Signaling server running on port ${PORT}`);
    console.log(`Connect to: http://localhost:${PORT}`);
});

