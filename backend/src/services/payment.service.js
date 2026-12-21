import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { generateReference } from '../utils/generateReference.js';

import Reservation from '../models/Reservation.js';
import Seat from '../models/Seat.js';
import Payment from '../models/Payment.js';
import Booking from '../models/Booking.js';
import Outbox from '../models/Outbox.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Validate repeated payment requests
const replayPayment = async (
    payment,
    reservationId,
    simulateFailure,
    session = null
) => {
    if (
        String(payment.reservation) !== reservationId ||
        (payment.status === 'FAILED') !== simulateFailure
    ) {
        throw createError(
            'Idempotency key already used for a different request',
            409
        );
    }

    const query = Booking.findOne({
        paymentId: payment._id
    });

    if (session) {
        query.session(session);
    }

    const booking = await query;

    return {
        payment,
        booking,
        reused: true
    };
};

export const processPayment = async ({
    userId,
    reservationId,
    idempotencyKey,
    simulateFailure = false
}) => {

    const session = await mongoose.startSession();

    // Generate stable identifiers before transaction retries
    const paymentId = new mongoose.Types.ObjectId();
    const bookingId = new mongoose.Types.ObjectId();

    const bookingReference = generateReference('SL');
    const paymentReference = generateReference('PAY');
    const eventId = randomUUID();

    try {

        return await session.withTransaction(
            async () => {

                const now = new Date();

                // 1. Check for duplicate payment requests
                const existingPayment =
                    await Payment.findOne({
                        user: userId,
                        idempotencyKey
                    }).session(session);

                if (existingPayment) {
                    return replayPayment(
                        existingPayment,
                        reservationId,
                        simulateFailure,
                        session
                    );
                }

                // 2. Validate reservation ownership
                const reservation =
                    await Reservation.findOne({
                        _id: reservationId,
                        user: userId
                    }).session(session);

                if (!reservation) {
                    throw createError(
                        'Reservation not found',
                        404
                    );
                }

                // 3. Validate reservation status
                if (reservation.status !== 'PENDING') {
                    throw createError(
                        'Reservation is no longer active',
                        409
                    );
                }

                // 4. Validate expiry
                if (reservation.expiresAt <= now) {
                    throw createError(
                        'Reservation has expired',
                        409
                    );
                }

                // 5. Validate all seat locks
                const lockedSeats = await Seat.countDocuments({
                    _id: { $in: reservation.seats },
                    event: reservation.event,
                    reservationId: reservation._id,
                    lockedBy: userId,
                    status: 'HELD',
                    lockExpiresAt: { $gt: now }
                }).session(session);

                if (lockedSeats !== reservation.seats.length) {
                    throw createError(
                        'One or more seat locks are invalid',
                        409
                    );
                }

                // 6. Atomically update reservation
                const updatedReservation =
                    await Reservation.updateOne(
                        {
                            _id: reservation._id,
                            user: userId,
                            status: 'PENDING',
                            expiresAt: { $gt: now }
                        },
                        {
                            $set: simulateFailure
                                ? {
                                    status: 'CANCELLED',
                                    cancelledAt: now
                                }
                                : {
                                    status: 'CONFIRMED',
                                    confirmedAt: now
                                }
                        },
                        { session }
                    );

                if (updatedReservation.modifiedCount !== 1) {
                    throw createError(
                        'Reservation state has changed',
                        409
                    );
                }

                // 7. Create simulated payment record
                const [payment] = await Payment.create(
                    [{
                        _id: paymentId,
                        paymentReference,
                        reservation: reservation._id,
                        user: userId,
                        amount: reservation.totalPrice,
                        currency: 'INR',
                        provider: 'SIMULATED',
                        status: simulateFailure
                            ? 'FAILED'
                            : 'SUCCESS',
                        idempotencyKey,
                        failureReason: simulateFailure
                            ? 'Simulated payment failure'
                            : null,
                        paidAt: simulateFailure
                            ? null
                            : now
                    }],
                    { session }
                );

                // 8. Update seat inventory
                const seatResult = await Seat.updateMany(
                    {
                        _id: { $in: reservation.seats },
                        event: reservation.event,
                        reservationId: reservation._id,
                        lockedBy: userId,
                        status: 'HELD',
                        lockExpiresAt: { $gt: now }
                    },
                    {
                        $set: {
                            status: simulateFailure
                                ? 'AVAILABLE'
                                : 'BOOKED',

                            reservationId: simulateFailure
                                ? null
                                : reservation._id,

                            bookingId: simulateFailure
                                ? null
                                : bookingId,

                            lockedBy: null,
                            lockCreatedAt: null,
                            lockExpiresAt: null
                        }
                    },
                    { session }
                );

                if (
                    seatResult.modifiedCount !==
                    reservation.seats.length
                ) {
                    throw createError(
                        'Seat confirmation failed',
                        409
                    );
                }

                // 9. Failed payment: no booking
                if (simulateFailure) {
                    return {
                        payment,
                        booking: null,
                        reused: false
                    };
                }

                // 10. Create confirmed booking
                const [booking] = await Booking.create(
                    [{
                        _id: bookingId,
                        bookingReference,
                        reservation: reservation._id,
                        user: userId,
                        event: reservation.event,
                        seats: reservation.seats,
                        totalPrice: reservation.totalPrice,
                        paymentId: payment._id,
                        status: 'CONFIRMED',
                        bookedAt: now
                    }],
                    { session }
                );

                // 11. Create transactional outbox event
                await Outbox.create(
                    [{
                        eventId,
                        eventType: 'BOOKING_CONFIRMED',
                        aggregateId: booking._id,
                        payload: {
                            bookingId: String(booking._id),
                            userId: String(userId),
                            eventId: String(reservation.event),
                            bookingReference
                        },
                        status: 'PENDING',
                        attempts: 0,
                        nextAttemptAt: now
                    }],
                    { session }
                );

                return {
                    payment,
                    booking,
                    reused: false
                };

            },
            {
                readPreference: 'primary',
                readConcern: { level: 'snapshot' },
                writeConcern: { w: 'majority' }
            }
        );

    } catch (error) {

        // Handle simultaneous requests using the same key
        if (error.code === 11000) {

            const existingPayment = await Payment.findOne({
                user: userId,
                idempotencyKey
            }).read('primary');

            if (existingPayment) {
                return replayPayment(
                    existingPayment,
                    reservationId,
                    simulateFailure
                );
            }

            throw createError(
                'Duplicate payment or booking detected',
                409
            );
        }

        throw error;

    } finally {
        await session.endSession();
    }
};