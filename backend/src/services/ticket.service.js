import mongoose from 'mongoose';
import { randomUUID, randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { generateReference } from '../utils/generateReference.js';

import Booking from '../models/Booking.js';
import Ticket from '../models/Ticket.js';

export const generateTicket = async (message) => {

    if (message.eventType !== 'BOOKING_CONFIRMED') {
        throw new Error('Unsupported event type');
    }

    const bookingId = message.payload?.bookingId;

    if (!bookingId || !mongoose.isValidObjectId(bookingId)) {
        throw new Error('Invalid booking ID in queue message');
    }

    if (String(message.aggregateId) !== String(bookingId)) {
        throw new Error('Booking event identity mismatch');
    }

    // Verify booking using the database
    const booking = await Booking.findOne({
        _id: bookingId,
        status: 'CONFIRMED'
    });

    if (!booking) {
        throw new Error('Confirmed booking not found');
    }

    // Idempotency: return existing ticket if already generated
    const existingTicket = await Ticket.findOne({
        booking: bookingId
    });

    if (existingTicket) {
        return {
            ticket: existingTicket,
            reused: true
        };
    }

    try {

        const ticket = await Ticket.create({
            ticketReference: generateReference('TKT'),
            booking: booking._id,
            user: booking.user,
            event: booking.event,

            qrToken: randomBytes(32).toString('hex'),

            status: 'VALID',
            issuedAt: new Date()
        });

        return {
            ticket,
            reused: false
        };

    } catch (error) {

        // Handle concurrent ticket generation
        if (error.code === 11000) {

            const existingTicket = await Ticket.findOne({
                booking: bookingId
            });

            if (existingTicket) {
                return {
                    ticket: existingTicket,
                    reused: true
                };
            }
        }

        throw error;
    }
};
const createError = (message, statusCode) => {

    const error = new Error(message);
    error.statusCode = statusCode;

    return error;
};

// Retrieve all tickets belonging to the authenticated user
export const getUserTickets = async (userId) => {

    return Ticket.find({
        user: userId
    })
        .select('-qrToken')
        .populate(
            'event',
            'title category venue city eventDate imageUrl'
        )
        .populate(
            'booking',
            'bookingReference totalPrice status bookedAt'
        )
        .sort({ issuedAt: -1 })
        .lean();
};

// Retrieve ticket and generate QR image
export const getTicketByBooking = async (bookingId, userId) => {

    if (!mongoose.isValidObjectId(bookingId)) {
        throw createError('Invalid booking ID', 400);
    }

    // Verify booking ownership
    const booking = await Booking.findOne({
        _id: bookingId,
        user: userId
    }).lean();

    if (!booking) {
        throw createError('Booking not found', 404);
    }

    if (booking.status !== 'CONFIRMED') {
        throw createError('Booking is not confirmed', 409);
    }

    const ticket = await Ticket.findOne({
        booking: bookingId,
        user: userId
    })
        .select('+qrToken')
        .populate(
            'event',
            'title category venue city eventDate imageUrl'
        )
        .populate({
            path: 'booking',
            select: 'bookingReference seats totalPrice status bookedAt',
            populate: {
                path: 'seats',
                select: 'seatNumber row column section price'
            }
        })
        .lean();

    // Background worker has not generated the ticket yet
    if (!ticket) {

        return {
            status: 'PENDING',
            ticket: null
        };
    }

    const { qrToken, ...safeTicket } = ticket;

    if (ticket.status !== 'VALID') {

        return {
            status: 'READY',
            ticket: {
                ...safeTicket,
                qrCode: null
            }
        };
    }

    // Generate QR code as a Base64 image
    const qrCode = await QRCode.toDataURL(qrToken, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'M'
    });

    return {
        status: 'READY',
        ticket: {
            ...safeTicket,
            qrCode
        }
    };
};