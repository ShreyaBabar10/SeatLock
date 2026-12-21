import mongoose from 'mongoose';

import Reservation from '../models/Reservation.js';
import Seat from '../models/Seat.js';

import {
    emitSeatUpdate
} from '../sockets/socket.js';

const INTERVAL_MS = 15000;
const BATCH_SIZE = 50;

let isRunning = false;

// Expire reservations and release locked seats
export const expireReservations = async () => {

    if (isRunning) {
        return;
    }

    isRunning = true;

    try {

        const now = new Date();

        const expiredReservations = await Reservation.find({
            status: 'PENDING',
            expiresAt: { $lte: now }
        })
            .select('_id event')
            .sort({ expiresAt: 1 })
            .limit(BATCH_SIZE)
            .lean();

        let expiredCount = 0;
        let releasedCount = 0;

        const affectedEvents = new Set();

        for (const reservation of expiredReservations) {

            const session = await mongoose.startSession();

            try {

                const result = await session.withTransaction(
                    async () => {

                        const updatedReservation =
                            await Reservation.updateOne(
                                {
                                    _id: reservation._id,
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

                        if (updatedReservation.modifiedCount !== 1) {

                            return {
                                expired: 0,
                                released: 0
                            };
                        }

                        const releasedSeats = await Seat.updateMany(
                            {
                                reservationId: reservation._id,
                                status: 'HELD',
                                lockExpiresAt: { $lte: now }
                            },
                            {
                                $set: {
                                    status: 'AVAILABLE',
                                    reservationId: null,
                                    lockedBy: null,
                                    lockCreatedAt: null,
                                    lockExpiresAt: null,
                                    bookingId: null
                                }
                            },
                            { session }
                        );

                        return {
                            expired: 1,
                            released: releasedSeats.modifiedCount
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

                // Count results only after transaction commits
                expiredCount += result.expired;
                releasedCount += result.released;

                if (result.released > 0) {
                    affectedEvents.add(
                        String(reservation.event)
                    );
                }

            } catch (error) {

                console.error(
                    `[Expiry Worker] Reservation failed: ${reservation._id}`,
                    error.message
                );

            } finally {

                await session.endSession();
            }
        }

        // Broadcast committed seat changes
        for (const eventId of affectedEvents) {

            try {

                emitSeatUpdate(eventId);

            } catch (error) {

                console.error(
                    '[Expiry Worker] Socket notification failed:',
                    error.message
                );
            }
        }

        if (expiredCount > 0) {

            console.log(
                `[Expiry Worker] Expired: ${expiredCount} | Released seats: ${releasedCount}`
            );
        }

    } catch (error) {

        console.error(
            '[Expiry Worker] Error:',
            error.message
        );

    } finally {

        isRunning = false;
    }
};

// Start automatic reservation expiry
export const startReservationExpiryJob = () => {

    console.log(
        '[Expiry Worker] Started — interval: 15 seconds'
    );

    void expireReservations();

    setInterval(
        expireReservations,
        INTERVAL_MS
    );
};