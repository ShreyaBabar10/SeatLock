import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const BASE_URL = 'http://localhost:8080/api';
const REQUEST_COUNT = 100;
const TOKEN = process.env.TEST_TOKEN;

if (!TOKEN) {
    console.error('TEST_TOKEN is missing');
    process.exit(1);
}

const headers = {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json'
};

const request = async (path, options = {}) => {
    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers
    });

    const body = await response.json();

    return {
        status: response.status,
        body
    };
};

const runTest = async () => {

    console.log('\n=== SeatLock Payment Concurrency Test ===\n');

    // Find event
    const events = await request('/events?search=After');

    const event = events.body.data.events[0];

    if (!event) {
        throw new Error('Test event not found');
    }

    // Find available seat
    const inventory = await request(
        `/events/${event._id}/seats`
    );

    const seat = inventory.body.data.seats.find(
        item => item.status === 'AVAILABLE'
    );

    if (!seat) {
        throw new Error('No available seats');
    }

    // Create reservation
    const reservation = await request('/reservations', {
        method: 'POST',
        body: JSON.stringify({
            eventId: event._id,
            seatIds: [seat.id],
            idempotencyKey: randomUUID()
        })
    });

    if (reservation.status !== 201) {
        throw new Error('Reservation creation failed');
    }

    const reservationId =
        reservation.body.data.reservation._id;

    console.log(`Seat: ${seat.seatNumber}`);
    console.log(`Reservation: ${reservationId}`);
    console.log(`Concurrent payment requests: ${REQUEST_COUNT}`);

    const start = performance.now();

    // Concurrent payments with different idempotency keys
    const results = await Promise.all(
        Array.from({ length: REQUEST_COUNT }, async () => {

            const requestStart = performance.now();

            try {

                const result = await request('/payments', {
                    method: 'POST',
                    body: JSON.stringify({
                        reservationId,
                        idempotencyKey: randomUUID(),
                        simulateFailure: false
                    })
                });

                return {
                    ...result,
                    duration: performance.now() - requestStart
                };

            } catch (error) {

                return {
                    status: 0,
                    error: error.message,
                    duration: performance.now() - requestStart
                };
            }
        })
    );

    const duration = performance.now() - start;

    const successful = results.filter(
        result =>
            result.status === 201 &&
            result.body?.data?.payment?.status === 'SUCCESS' &&
            result.body?.data?.booking?.status === 'CONFIRMED'
    );

    const conflicts = results.filter(
        result => result.status === 409
    );

    const unexpected = results.filter(
        result =>
            !successful.includes(result) &&
            result.status !== 409
    );

    const bookingIds = new Set(
        successful.map(
            result => result.body.data.booking._id
        )
    );

    // Verify final seat status
    const finalInventory = await request(
        `/events/${event._id}/seats`
    );

    const finalSeat = finalInventory.body.data.seats.find(
        item => item.id === seat.id
    );

    // Verify final reservation status
    const finalReservation = await request(
        `/reservations/${reservationId}`
    );

    // Calculate performance metrics
    const latencies = results
        .map(result => result.duration)
        .sort((a, b) => a - b);

    const average =
        latencies.reduce((sum, value) => sum + value, 0) /
        latencies.length;

    const p95 = latencies[
        Math.ceil(latencies.length * 0.95) - 1
    ];

    const passed =
        successful.length === 1 &&
        conflicts.length === REQUEST_COUNT - 1 &&
        unexpected.length === 0 &&
        bookingIds.size === 1 &&
        finalSeat?.status === 'BOOKED' &&
        finalReservation.body?.data?.status === 'CONFIRMED';

    console.log('\n=== TEST RESULTS ===\n');

    console.table({
        totalRequests: REQUEST_COUNT,
        successfulPayments: successful.length,
        rejectedConflicts: conflicts.length,
        unexpectedErrors: unexpected.length,
        uniqueBookingIds: bookingIds.size,
        extraSuccessfulPayments: Math.max(
            0,
            successful.length - 1
        ),
        finalSeatStatus: finalSeat?.status,
        finalReservationStatus:
            finalReservation.body?.data?.status,
        totalDurationMs: duration.toFixed(2),
        averageLatencyMs: average.toFixed(2),
        p95LatencyMs: p95.toFixed(2),
        throughput: (
            REQUEST_COUNT / (duration / 1000)
        ).toFixed(2)
    });

    console.log(
        `\nRESULT: ${passed ? 'PASS' : 'FAIL'}`
    );

    if (unexpected.length > 0) {
        console.log(
            'Unexpected responses:',
            unexpected.slice(0, 5)
        );
    }

    if (!passed) {
        process.exitCode = 1;
    }
};

runTest().catch(error => {
    console.error('Test failed:', error.message);
    process.exitCode = 1;
});

