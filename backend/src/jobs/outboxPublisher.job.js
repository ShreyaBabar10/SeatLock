import {
    claimNextEvent,
    processOutboxEvent,
    recoverExhaustedEvents
} from '../services/outbox.service.js';

const POLL_INTERVAL_MS = 3000;
const BATCH_SIZE = 20;

let isRunning = false;
let intervalId = null;

export const publishPendingEvents = async () => {

    if (isRunning) {
        return;
    }

    isRunning = true;

    try {

        await recoverExhaustedEvents();

        for (let i = 0; i < BATCH_SIZE; i++) {

            const event = await claimNextEvent();

            if (!event) {
                break;
            }

            await processOutboxEvent(event);
        }

    } catch (error) {

        console.error(
            '[Outbox Publisher] Error:',
            error.message
        );

    } finally {

        isRunning = false;
    }
};

export const startOutboxPublisher = () => {

    if (intervalId) {
        return;
    }

    console.log('[Outbox Publisher] Started');

    void publishPendingEvents();

    intervalId = setInterval(
        publishPendingEvents,
        POLL_INTERVAL_MS
    );
};

export const stopOutboxPublisher = () => {

    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
    }

    console.log('[Outbox Publisher] Stopped');
};