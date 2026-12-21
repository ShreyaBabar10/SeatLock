import {
    getAllBookings
} from '../services/admin.service.js';

export async function getBookings(req, res, next) {
    try {
        const result = await getAllBookings(req.query);

        return res.status(200).json({
            success: true,
            message: 'Bookings retrieved successfully',
            data: result.bookings,
            pagination: result.pagination
        });

    } catch (error) {
        next(error);
    }
}