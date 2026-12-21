import 'dotenv/config';

import { createServer } from 'node:http';

import app from './app.js';
import connectDB from './config/db.js';

import User from './models/User.js';
import Event from './models/Event.js';
import Seat from './models/Seat.js';
import Reservation from './models/Reservation.js';
import Booking from './models/Booking.js';
import Payment from './models/Payment.js';
import Ticket from './models/Ticket.js';
import Outbox from './models/Outbox.js';

import {
    startReservationExpiryJob
} from './jobs/reservationExpiry.job.js';

import {
    startOutboxPublisher
} from './jobs/outboxPublisher.job.js';

import {
    initializeSocket
} from './sockets/socket.js';

const PORT = process.env.PORT || 5000;

// Shared HTTP server for Express and Socket.IO
const httpServer = createServer(app);

// Initialize database models and indexes
const initializeModels = async () => {

    const models = [
        User,
        Event,
        Seat,
        Reservation,
        Booking,
        Payment,
        Ticket,
        Outbox
    ];

    for (const model of models) {

        await model.init();

        console.log(
            `[Database] ${model.modelName} initialized`
        );
    }
};

// Start backend server
const startServer = async () => {

    try {

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is missing');
        }

        await connectDB();

        await initializeModels();

        // Initialize real-time communication
        await initializeSocket(httpServer);

        // Start background jobs
        startReservationExpiryJob();

        startOutboxPublisher();

        // Start shared HTTP server
        httpServer.listen(PORT, () => {

            console.log(
                `SeatLock API running on port ${PORT}`
            );
        });

    } catch (error) {

        console.error(
            'Server startup failed:',
            error.message
        );

        process.exit(1);
    }
};

startServer();