import { Server } from 'socket.io';
import mongoose from 'mongoose';

import {
    initializeRedisAdapter
} from '../config/redis.js';

let io = null;

export const initializeSocket = async (httpServer) => {

    io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            methods: ['GET', 'POST']
        },

        transports: ['websocket']
    });

    // Enable cross-instance synchronization
    await initializeRedisAdapter(io);

    io.on('connection', (socket) => {

        console.log(`[Socket.IO] Connected: ${socket.id}`);

        // Subscribe to a specific event
        socket.on('event:join', async (eventId) => {

            if (
                typeof eventId !== 'string' ||
                !mongoose.isValidObjectId(eventId)
            ) {

                socket.emit('socket:error', {
                    message: 'Invalid event ID'
                });

                return;
            }

            eventId = eventId.toLowerCase();

            await socket.join(`event:${eventId}`);

            socket.emit('event:joined', {
                eventId
            });

            console.log(
                `[Socket.IO] ${socket.id} joined event:${eventId}`
            );
        });

        // Unsubscribe from an event
        socket.on('event:leave', async (eventId) => {

            if (
                typeof eventId !== 'string' ||
                !mongoose.isValidObjectId(eventId)
            ) {
                return;
            }

            await socket.leave(
                `event:${eventId.toLowerCase()}`
            );
        });

        socket.on('disconnect', () => {

            console.log(
                `[Socket.IO] Disconnected: ${socket.id}`
            );
        });
    });

    console.log('[Socket.IO] Initialized');

    return io;
};

// Broadcast committed seat inventory changes
export const emitSeatUpdate = (eventId) => {

    if (!io) {
        return;
    }

    io.to(`event:${String(eventId)}`).emit(
        'seats:updated',
        {
            eventId: String(eventId),
            timestamp: new Date().toISOString()
        }
    );
};

export const getIO = () => io;