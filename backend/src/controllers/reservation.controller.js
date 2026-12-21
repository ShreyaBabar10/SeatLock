import {
    createReservationSchema
} from '../validators/reservation.validator.js';

import {
    reserveSeats,
    getReservationById,
    cancelReservation
} from '../services/reservation.service.js';

import {
    emitSeatUpdate
} from '../sockets/socket.js';

// Create seat reservation
export const create = async (req, res, next) => {

    try {

        const input = createReservationSchema.parse(req.body);

        const result = await reserveSeats({
            userId: req.user.id,
            ...input
        });

        // Broadcast only after successful transaction
        if (!result.reused) {
            emitSeatUpdate(result.reservation.event);
        }

        return res.status(result.reused ? 200 : 201).json({
            success: true,

            message: result.reused
                ? 'Existing reservation retrieved'
                : 'Seats reserved successfully',

            data: {
                reservation: result.reservation,
                reused: result.reused,
                serverTime: new Date().toISOString()
            }
        });

    } catch (error) {
        next(error);
    }
};

// Retrieve reservation details
export const getDetails = async (req, res, next) => {

    try {

        const reservation = await getReservationById(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: reservation
        });

    } catch (error) {
        next(error);
    }
};

// Cancel reservation and release seats
export const cancel = async (req, res, next) => {

    try {

        const result = await cancelReservation(
            req.params.id,
            req.user.id
        );

        // Notify clients only when seats were released
        if (result.releasedSeats > 0) {
            emitSeatUpdate(result.reservation.event);
        }

        return res.status(200).json({
            success: true,
            message: 'Reservation cancelled successfully',
            data: result
        });

    } catch (error) {
        next(error);
    }
};