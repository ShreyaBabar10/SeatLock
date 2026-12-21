import mongoose from 'mongoose';
import Booking from '../models/Booking.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Get all bookings belonging to the authenticated user
export const getUserBookings = async (userId) => {

    const bookings = await Booking.find({
        user: userId
    })
        .populate(
            'event',
            'title category venue city eventDate imageUrl'
        )
        .populate(
            'seats',
            'seatNumber row column section price'
        )
        .populate(
            'paymentId',
            'paymentReference amount currency status paidAt'
        )
        .sort({ bookedAt: -1 })
        .lean();

    return bookings;
};

// Get a specific booking belonging to the authenticated user
export const getBookingById = async (bookingId, userId) => {

    if (!mongoose.isValidObjectId(bookingId)) {
        throw createError('Invalid booking ID', 400);
    }

    const booking = await Booking.findOne({
        _id: bookingId,
        user: userId
    })
        .populate(
            'event',
            'title description category venue city eventDate imageUrl bannerUrl'
        )
        .populate(
            'seats',
            'seatNumber row column section price'
        )
        .populate(
            'paymentId',
            'paymentReference amount currency provider status paidAt'
        )
        .lean();

    if (!booking) {
        throw createError('Booking not found', 404);
    }

    return booking;
};