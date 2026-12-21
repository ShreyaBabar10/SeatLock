import { createClient } from 'redis';

import { createAdapter } from '@socket.io/redis-adapter';

let pubClient = null;
let subClient = null;

// Configure Redis adapter for Socket.IO
export const initializeRedisAdapter = async (io) => {

    const redisUrl =
        process.env.REDIS_URL || 'redis://localhost:6379';

    pubClient = createClient({
        url: redisUrl,
        socket: {
            connectTimeout: 5000
        }
    });

    subClient = pubClient.duplicate();

    pubClient.on('error', (error) => {

        console.error(
            '[Redis Publisher] Error:',
            error.message
        );
    });

    subClient.on('error', (error) => {

        console.error(
            '[Redis Subscriber] Error:',
            error.message
        );
    });

    await Promise.all([
        pubClient.connect(),
        subClient.connect()
    ]);

    io.adapter(
        createAdapter(pubClient, subClient)
    );

    console.log('[Redis] Publisher connected');
    console.log('[Redis] Subscriber connected');
    console.log('[Socket.IO] Redis adapter initialized');
};