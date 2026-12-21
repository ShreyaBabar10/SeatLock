import {
    getUserTickets,
    getTicketByBooking
} from '../services/ticket.service.js';

export const getAll = async (req, res, next) => {

    try {

        const tickets = await getUserTickets(req.user.id);

        return res.status(200).json({
            success: true,
            count: tickets.length,
            data: tickets
        });

    } catch (error) {
        next(error);
    }
};

export const getByBooking = async (req, res, next) => {

    try {

        const result = await getTicketByBooking(
            req.params.bookingId,
            req.user.id
        );

        const isPending = result.status === 'PENDING';

        return res.status(isPending ? 202 : 200).json({
            success: true,

            message: isPending
                ? 'Ticket generation is in progress'
                : 'Ticket retrieved successfully',

            status: result.status,
            data: result.ticket
        });

    } catch (error) {
        next(error);
    }
};