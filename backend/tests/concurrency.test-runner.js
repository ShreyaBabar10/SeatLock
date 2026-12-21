import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const BASE_URL = 'http://localhost:8080/api';
const TOTAL_REQUESTS = 100;

const main = async () => {

    const token = process.env.TEST_TOKEN;

    if (!token) {
        throw new Error('TEST_TOKEN is missing');
    }

    // Fetch event
    const eventResponse = await fetch(
        `${BASE_URL}/events?search=After`
    );

    const eventData = await eventResponse.json();

    const event = eventData.data.events[0];

    if (!event) {
        throw new Error('Test event not found');
    }

    const eventId = event._id;

    // Fetch available seats
    const inventoryResponse = await fetch(
        `${BASE_URL}/events/${eventId}/seats`
    );

    const inventory = await inventoryResponse.json();

    const seat = inventory.data.seats.find(
        seat => seat.status === 'AVAILABLE'
    );

    if (!seat) {
        throw new Error('No available seats');
    }

    console.log('\n========== SEATLOCK CONCURRENCY TEST ==========');
    console.log(`Event: ${event.title}`);
    console.log(`Target seat: ${seat.seatNumber}`);
    console.log(`Concurrent requests: ${TOTAL_REQUESTS}`);
    console.log('Starting test...\n');

    const startTime = performance.now();

    // Send concurrent requests
    const requests = Array.from(
        { length: TOTAL_REQUESTS },
        async (_, index) => {

            const requestStart = performance.now();

            try {

                const response = await fetch(
                    `${BASE_URL}/reservations`,
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                        },

                        body: JSON.stringify({
                            eventId,
                            seatIds: [seat.id],
                            idempotencyKey: randomUUID()
                        })
                    }
                );

                const data = await response.json();

                return {
                    request: index + 1,
                    status: response.status,
                    message: data.message,
                    reservationId: data.data?.reservation?._id,
                    duration: performance.now() - requestStart
                };

            } catch (error) {

                return {
                    request: index + 1,
                    status: 0,
                    message: error.message,
                    duration: performance.now() - requestStart
                };
            }
        }
    );

    const results = await Promise.all(requests);

    const totalTime = performance.now() - startTime;

    const successful = results.filter(
        result => result.status === 201
    );

    const conflicts = results.filter(
        result => result.status === 409
    );

    const errors = results.filter(
        result => ![201, 409].includes(result.status)
    );

    const averageLatency = results.reduce(
        (sum, result) => sum + result.duration,
        0
    ) / TOTAL_REQUESTS;

    const durations = results
        .map(result => result.duration)
        .sort((a, b) => a - b);

    const p95Latency = durations[
        Math.ceil(durations.length * 0.95) - 1
    ];

    const extraReservations = Math.max(
        0,
        successful.length - 1
    );

    // Verify final seat status
    const finalResponse = await fetch(
        `${BASE_URL}/events/${eventId}/seats`
    );

    const finalInventory = await finalResponse.json();

    const finalSeat = finalInventory.data.seats.find(
        item => item.id === seat.id
    );

    const passed =
        successful.length === 1 &&
        conflicts.length === TOTAL_REQUESTS - 1 &&
        errors.length === 0 &&
        finalSeat?.status === 'HELD';

    console.log('=============== RESULTS ===============');

    console.table({
        'Total requests': TOTAL_REQUESTS,
        'Successful reservations': successful.length,
        'Conflict responses': conflicts.length,
        'Unexpected errors': errors.length,
        'Extra successful reservations': extraReservations,
        'Final seat status': finalSeat?.status,
        'Total duration (ms)': totalTime.toFixed(2),
        'Average latency (ms)': averageLatency.toFixed(2),
        'P95 latency (ms)': p95Latency.toFixed(2),
        'Requests per second': (
            TOTAL_REQUESTS / (totalTime / 1000)
        ).toFixed(2),
        'Test result': passed ? 'PASS' : 'FAIL'
    });

    if (errors.length > 0) {
        console.log('\nUnexpected errors:');
        console.table(errors);
    }

    if (!passed) {
        process.exitCode = 1;
    }

};

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});

