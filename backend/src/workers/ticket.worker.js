import 'dotenv/config';

import mongoose from 'mongoose';

import connectDB from '../config/db.js';

import Booking from '../models/Booking.js';
import Ticket from '../models/Ticket.js';

import { sqsClient, getQueueUrl } from '../config/sqs.js';

import {
    receiveBookingMessages,
    processBookingMessage
} from '../queues/booking.consumer.js';

let isRunning = true;

const sleep = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
};

// Continuously consume booking messages
const runWorker = async () => {

    while (isRunning) {

        try {

            const messages = await receiveBookingMessages();

            if (messages.length === 0) {
                continue;
            }

            console.log(
                `[Ticket Worker] Received ${messages.length} message(s)`
            );

            await Promise.all(
                messages.map(message =>
                    processBookingMessage(message)
                )
            );

        } catch (error) {

            console.error(
                '[Ticket Worker] Polling error:',
                error.message
            );

            if (isRunning) {
                await sleep(5000);
            }
        }
    }
};

// Graceful shutdown
const shutdown = () => {

    if (!isRunning) {
        return;
    }

    console.log('[Ticket Worker] Shutting down...');

    isRunning = false;
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start worker
const startWorker = async () => {

    try {

        await connectDB();

        await Booking.init();
        await Ticket.init();

        const queueUrl = await getQueueUrl();

        console.log('[Ticket Worker] Database connected');
        console.log(`[Ticket Worker] Queue: ${queueUrl}`);
        console.log('[Ticket Worker] Started');

        await runWorker();

    } catch (error) {

        console.error(
            '[Ticket Worker] Startup failed:',
            error.message
        );

        process.exitCode = 1;

    } finally {

        sqsClient.destroy();

        await mongoose.disconnect();

        console.log('[Ticket Worker] Stopped');
    }
};

startWorker();