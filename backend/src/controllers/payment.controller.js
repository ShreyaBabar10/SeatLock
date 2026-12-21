import {
    createPaymentSchema
} from '../validators/payment.validator.js';

import {
    processPayment
} from '../services/payment.service.js';

import Reservation from '../models/Reservation.js';

import {
    emitSeatUpdate
} from '../sockets/socket.js';

// Process simulated payment
export const create = async (req, res, next) => {

    try {

        const input = createPaymentSchema.parse(req.body);

        const result = await processPayment({
            userId: req.user.id,
            ...input
        });

        const paymentSuccessful =
            result.payment.status === 'SUCCESS';

        // Notify clients after committed payment
        if (!result.reused) {

            try {

                if (result.booking) {

                    emitSeatUpdate(result.booking.event);

                } else {

                    // Failed payment releases reserved seats
                    const reservation = await Reservation.findById(
                        input.reservationId
                    )
                        .select('event')
                        .lean();

                    if (reservation) {
                        emitSeatUpdate(reservation.event);
                    }
                }

            } catch (notificationError) {

                console.error(
                    '[Socket.IO] Payment notification failed:',
                    notificationError.message
                );
            }
        }

        return res.status(result.reused ? 200 : 201).json({
            success: paymentSuccessful,

            message: paymentSuccessful
                ? 'Payment successful. Booking confirmed.'
                : 'Payment failed. Reserved seats released.',

            data: {
                payment: result.payment,
                booking: result.booking,
                reused: result.reused,
                serverTime: new Date().toISOString()
            }
        });

    } catch (error) {
        next(error);
    }
};