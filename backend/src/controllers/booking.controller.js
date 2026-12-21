import {
    getUserBookings,
    getBookingById
} from '../services/booking.service.js';

// Get authenticated user's bookings
export const getAll = async (req, res, next) => {
    try {
        const bookings = await getUserBookings(req.user.id);

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });

    } catch (error) {
        next(error);
    }
};

// Get individual booking details
export const getDetails = async (req, res, next) => {
    try {
        const booking = await getBookingById(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: booking
        });

    } catch (error) {
        next(error);
    }
};