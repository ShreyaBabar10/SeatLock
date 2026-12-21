import mongoose from 'mongoose';

import Ticket from '../models/Ticket.js';
import Booking from '../models/Booking.js';

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateInput(qrToken, eventId) {
    if (
        typeof qrToken !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(qrToken.trim())
    ) {
        throw createError('Invalid QR ticket format', 400);
    }

    if (
        typeof eventId !== 'string' ||
        !/^[a-f0-9]{24}$/i.test(eventId)
    ) {
        throw createError('Invalid event ID', 400);
    }
}

function populateTicket(query) {
    return query
        .select('-qrToken')
        .populate('user', 'name email')
        .populate(
            'event',
            'title venue city eventDate'
        )
        .populate({
            path: 'booking',
            select: 'bookingReference seats status totalPrice',
            populate: {
                path: 'seats',
                select: 'seatNumber section'
            }
        });
}

// Inspect ticket without consuming it
export async function inspectTicket({ qrToken, eventId }) {

    validateInput(qrToken, eventId);

    const ticket = await populateTicket(
        Ticket.findOne({
            qrToken: qrToken.trim().toLowerCase()
        })
    ).lean();

    if (!ticket) {
        throw createError('Ticket not found', 404);
    }

    if (String(ticket.event?._id) !== eventId.toLowerCase()) {
        throw createError(
            'This ticket belongs to a different event',
            409
        );
    }

    if (ticket.status === 'USED') {
        throw createError('Ticket has already been used', 409);
    }

    if (ticket.status !== 'VALID') {
        throw createError('Ticket is no longer valid', 409);
    }

    if (ticket.booking?.status !== 'CONFIRMED') {
        throw createError('Booking is not confirmed', 409);
    }

    return {
        eligible: true,
        ticket
    };
}

// Confirm entry using an atomic status transition
export async function confirmTicketEntry({ qrToken, eventId }) {

    validateInput(qrToken, eventId);

    const token = qrToken.trim().toLowerCase();

    const session = await mongoose.startSession();

    let verifiedTicketId;

    try {

        await session.withTransaction(async () => {

            const ticket = await Ticket.findOne({
                qrToken: token
            }).session(session);

            if (!ticket) {
                throw createError('Ticket not found', 404);
            }

            if (
                String(ticket.event) !== eventId.toLowerCase()
            ) {
                throw createError(
                    'This ticket belongs to a different event',
                    409
                );
            }

            if (ticket.status === 'USED') {
                throw createError(
                    'Ticket has already been used',
                    409
                );
            }

            if (ticket.status !== 'VALID') {
                throw createError(
                    'Ticket is no longer valid',
                    409
                );
            }

            const booking = await Booking.findOne({
                _id: ticket.booking,
                event: ticket.event,
                user: ticket.user,
                status: 'CONFIRMED'
            }).session(session);

            if (!booking) {
                throw createError(
                    'Confirmed booking not found',
                    409
                );
            }

            const updatedTicket =
                await Ticket.findOneAndUpdate(
                    {
                        _id: ticket._id,
                        event: eventId,
                        status: 'VALID'
                    },
                    {
                        $set: {
                            status: 'USED',
                            usedAt: new Date()
                        }
                    },
                    {
                        session,
                        returnDocument: 'after'
                    }
                );

            if (!updatedTicket) {
                throw createError(
                    'Ticket has already been used or is invalid',
                    409
                );
            }

            verifiedTicketId = updatedTicket._id;

        }, {
            readPreference: 'primary',
            readConcern: {
                level: 'snapshot'
            },
            writeConcern: {
                w: 'majority'
            }
        });

    } finally {
        await session.endSession();
    }

    const ticket = await populateTicket(
        Ticket.findById(verifiedTicketId)
    ).lean();

    return {
        verified: true,
        ticket
    };
}