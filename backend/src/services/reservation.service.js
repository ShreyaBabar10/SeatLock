import mongoose from 'mongoose';

import Event from '../models/Event.js';
import Seat from '../models/Seat.js';
import Reservation from '../models/Reservation.js';

const HOLD_DURATION_MS = 5 * 60 * 1000;

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Verify that an idempotency key is being
// reused for the original request only.
const validateReplay = (
    reservation,
    eventId,
    seatIds
) => {
    const originalSeats = reservation.seats
        .map(id => id.toString())
        .sort();

    const requestedSeats = [...seatIds].sort();

    const sameEvent =
        reservation.event.toString() === eventId;

    const sameSeats =
        JSON.stringify(originalSeats) ===
        JSON.stringify(requestedSeats);

    if (!sameEvent || !sameSeats) {
        throw createError(
            'Idempotency key already used for a different request',
            409
        );
    }

    if (
        reservation.status === 'EXPIRED' ||
        reservation.status === 'CANCELLED' ||
        (
            reservation.status === 'PENDING' &&
            reservation.expiresAt <= new Date()
        )
    ) {
        throw createError(
            'Previous reservation expired or was cancelled',
            409
        );
    }

    return reservation;
};

// Atomic seat reservation
export const reserveSeats = async ({
    userId,
    eventId,
    seatIds,
    idempotencyKey
}) => {

    const session = await mongoose.startSession();

    try {

        const result = await session.withTransaction(
            async () => {

                const now = new Date();

                // 1. Check idempotency before availability
                const existing = await Reservation.findOne({
                    user: userId,
                    idempotencyKey
                }).session(session);

                if (existing) {
                    return {
                        reservation: validateReplay(
                            existing,
                            eventId,
                            seatIds
                        ),
                        reused: true
                    };
                }

                // 2. Validate event
                const event = await Event.findOne({
                    _id: eventId,
                    isActive: true
                }).session(session);

                if (!event) {
                    throw createError(
                        'Event not found',
                        404
                    );
                }

                if (event.eventDate <= now) {
                    throw createError(
                        'Event has already started',
                        409
                    );
                }

                // 3. Validate requested seats
                const seats = await Seat.find({
                    _id: { $in: seatIds },
                    event: eventId
                }).session(session);

                if (seats.length !== seatIds.length) {
                    throw createError(
                        'One or more seats are invalid',
                        404
                    );
                }

                // 4. Validate current availability
                const allAvailable = seats.every(seat =>
                    seat.status === 'AVAILABLE' ||
                    (
                        seat.status === 'HELD' &&
                        seat.lockExpiresAt &&
                        seat.lockExpiresAt <= now
                    )
                );

                if (!allAvailable) {
                    throw createError(
                        'One or more seats are unavailable',
                        409
                    );
                }

                // 5. Calculate price on server
                const totalPrice = seats.reduce(
                    (sum, seat) => sum + seat.price,
                    0
                );

                const reservationId =
                    new mongoose.Types.ObjectId();

                const expiresAt = new Date(
                    now.getTime() + HOLD_DURATION_MS
                );

                // 6. Identify expired reservations
                const expiredReservationIds = [
                    ...new Set(
                        seats
                            .filter(seat =>
                                seat.status === 'HELD' &&
                                seat.reservationId &&
                                seat.lockExpiresAt <= now
                            )
                            .map(seat =>
                                seat.reservationId.toString()
                            )
                    )
                ];

                // 7. Atomically reclaim expired reservations
                for (const expiredId of expiredReservationIds) {

                    const expiredReservation =
                        await Reservation.updateOne(
                            {
                                _id: expiredId,
                                status: 'PENDING',
                                expiresAt: { $lte: now }
                            },
                            {
                                $set: {
                                    status: 'EXPIRED',
                                    expiredAt: now
                                }
                            },
                            { session }
                        );

                    if (expiredReservation.modifiedCount === 1) {

                        await Seat.updateMany(
                            {
                                reservationId: expiredId,
                                status: 'HELD',
                                lockExpiresAt: { $lte: now }
                            },
                            {
                                $set: {
                                    status: 'AVAILABLE',
                                    reservationId: null,
                                    lockedBy: null,
                                    lockCreatedAt: null,
                                    lockExpiresAt: null
                                }
                            },
                            { session }
                        );
                    }
                }

                // 8. Atomic conditional seat locking
                const lockResult = await Seat.updateMany(
                    {
                        _id: { $in: seatIds },
                        event: eventId,

                        $or: [
                            { status: 'AVAILABLE' },
                            {
                                status: 'HELD',
                                lockExpiresAt: { $lte: now }
                            }
                        ]
                    },
                    {
                        $set: {
                            status: 'HELD',
                            reservationId,
                            lockedBy: userId,
                            lockCreatedAt: now,
                            lockExpiresAt: expiresAt
                        }
                    },
                    { session }
                );

                // 9. All-or-nothing guarantee
                if (
                    lockResult.modifiedCount !==
                    seatIds.length
                ) {
                    throw createError(
                        'Seats were reserved by another user',
                        409
                    );
                }

                // 10. Create reservation record
                const [reservation] =
                    await Reservation.create(
                        [{
                            _id: reservationId,
                            user: userId,
                            event: eventId,
                            seats: seatIds,
                            totalPrice,
                            status: 'PENDING',
                            expiresAt,
                            idempotencyKey
                        }],
                        { session }
                    );

                return {
                    reservation,
                    reused: false
                };

            },
            {
                readPreference: 'primary',
                readConcern: {
                    level: 'snapshot'
                },
                writeConcern: {
                    w: 'majority'
                }
            }
        );

        return result;

    } catch (error) {

        // Handle concurrent requests using the same key
        if (error.code === 11000) {

            const existing = await Reservation.findOne({
                user: userId,
                idempotencyKey
            }).read('primary');

            if (existing) {
                return {
                    reservation: validateReplay(
                        existing,
                        eventId,
                        seatIds
                    ),
                    reused: true
                };
            }
        }

        throw error;

    } finally {
        await session.endSession();
    }
};

// Retrieve reservation belonging to the authenticated user
export const getReservationById = async (
    reservationId,
    userId
) => {

    if (!mongoose.isValidObjectId(reservationId)) {
        throw createError('Invalid reservation ID', 400);
    }

    const reservation = await Reservation.findOne({
        _id: reservationId,
        user: userId
    })
        .populate('event', 'title venue city eventDate imageUrl')
        .populate('seats', 'seatNumber row column section price')
        .lean();

    if (!reservation) {
        throw createError('Reservation not found', 404);
    }

    // Calculate effective status without resetting the timer
    const now = new Date();

    const isExpired =
        reservation.status === 'PENDING' &&
        reservation.expiresAt <= now;

    const remainingSeconds =
        reservation.status === 'PENDING'
            ? Math.max(
                0,
                Math.ceil(
                    (reservation.expiresAt - now) / 1000
                )
            )
            : 0;

    return {
        ...reservation,
        status: isExpired
            ? 'EXPIRED'
            : reservation.status,
        remainingSeconds,
        serverTime: now.toISOString()
    };
};

// Cancel reservation and release owned seats atomically
export const cancelReservation = async (
    reservationId,
    userId
) => {

    if (!mongoose.isValidObjectId(reservationId)) {
        throw createError('Invalid reservation ID', 400);
    }

    const session = await mongoose.startSession();

    try {

        return await session.withTransaction(
            async () => {

                const now = new Date();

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

                // Repeated cancellation is safe
                if (reservation.status === 'CANCELLED') {
                    return {
                        reservation,
                        releasedSeats: 0
                    };
                }

                if (reservation.status !== 'PENDING') {
                    throw createError(
                        'Reservation cannot be cancelled',
                        409
                    );
                }

                if (reservation.expiresAt <= now) {
                    throw createError(
                        'Reservation has already expired',
                        409
                    );
                }

                const updatedReservation =
                    await Reservation.findOneAndUpdate(
                        {
                            _id: reservationId,
                            user: userId,
                            status: 'PENDING',
                            expiresAt: { $gt: now }
                        },
                        {
                            $set: {
                                status: 'CANCELLED',
                                cancelledAt: now
                            }
                        },
                        {
                            session,
                            new: true
                        }
                    );

                if (!updatedReservation) {
                    throw createError(
                        'Reservation state has changed',
                        409
                    );
                }

                const released = await Seat.updateMany(
                    {
                        reservationId,
                        lockedBy: userId,
                        status: 'HELD'
                    },
                    {
                        $set: {
                            status: 'AVAILABLE',
                            reservationId: null,
                            lockedBy: null,
                            lockCreatedAt: null,
                            lockExpiresAt: null
                        }
                    },
                    { session }
                );

                return {
                    reservation: updatedReservation,
                    releasedSeats: released.modifiedCount
                };

            },
            {
                readPreference: 'primary',
                readConcern: { level: 'snapshot' },
                writeConcern: { w: 'majority' }
            }
        );

    } finally {
        await session.endSession();
    }
};