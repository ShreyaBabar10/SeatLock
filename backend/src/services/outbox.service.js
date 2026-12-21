import { randomUUID } from 'node:crypto';

import Outbox from '../models/Outbox.js';

import {
    publishBookingEvent
} from '../queues/booking.producer.js';

const MAX_ATTEMPTS = 5;
const PROCESSING_LEASE_MS = 60000;

// Atomically claim one eligible outbox event
export const claimNextEvent = async () => {

    const now = new Date();
    const processingToken = randomUUID();

    return Outbox.findOneAndUpdate(
        {
            attempts: { $lt: MAX_ATTEMPTS },

            $or: [
                {
                    status: 'PENDING',
                    nextAttemptAt: { $lte: now }
                },
                {
                    status: 'PROCESSING',
                    processingUntil: { $lte: now }
                }
            ]
        },
        {
            $set: {
                status: 'PROCESSING',
                processingToken,
                processingUntil: new Date(
                    now.getTime() + PROCESSING_LEASE_MS
                )
            },
            $inc: {
                attempts: 1
            }
        },
        {
            returnDocument: 'after',
            sort: { createdAt: 1 }
        }
    );
};

// Publish one claimed event
export const processOutboxEvent = async (event) => {

    const ownershipFilter = {
        _id: event._id,
        status: 'PROCESSING',
        processingToken: event.processingToken
    };

    try {

        const messageId = await publishBookingEvent(event);

        const result = await Outbox.updateOne(
            ownershipFilter,
            {
                $set: {
                    status: 'PUBLISHED',
                    publishedAt: new Date(),
                    processingUntil: null,
                    processingToken: null,
                    lastError: null
                }
            }
        );

        if (result.modifiedCount === 1) {
            console.log(
                `[Outbox] Published ${event.eventId} | SQS: ${messageId}`
            );
        } else {
            console.warn(
                `[Outbox] Processing ownership lost: ${event.eventId}`
            );
        }

    } catch (error) {

        const exhausted = event.attempts >= MAX_ATTEMPTS;

        const retryDelay = Math.min(
            1000 * (2 ** event.attempts),
            60000
        );

        await Outbox.updateOne(
            ownershipFilter,
            {
                $set: {
                    status: exhausted ? 'FAILED' : 'PENDING',

                    nextAttemptAt: new Date(
                        Date.now() + retryDelay
                    ),

                    processingUntil: null,
                    processingToken: null,
                    lastError: error.message
                }
            }
        );

        console.error(
            `[Outbox] Publish failed: ${event.eventId}`,
            error.message
        );
    }
};

// Recover exhausted events whose processing lease expired
export const recoverExhaustedEvents = async () => {

    return Outbox.updateMany(
        {
            status: 'PROCESSING',
            attempts: { $gte: MAX_ATTEMPTS },
            processingUntil: { $lte: new Date() }
        },
        {
            $set: {
                status: 'FAILED',
                processingUntil: null,
                processingToken: null,
                lastError: 'Processing lease expired after maximum attempts'
            }
        }
    );
};