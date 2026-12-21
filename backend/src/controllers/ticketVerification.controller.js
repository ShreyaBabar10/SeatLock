import {
    inspectTicket,
    confirmTicketEntry
} from '../services/ticketVerification.service.js';

// Validate QR without consuming the ticket
export async function inspect(req, res, next) {

    try {

        const { qrToken, eventId } = req.body || {};

        const result = await inspectTicket({
            qrToken,
            eventId
        });

        return res.status(200).json({
            success: true,
            message: 'Ticket is valid and eligible for entry',
            data: result
        });

    } catch (error) {
        next(error);
    }
}

// Confirm entry and mark ticket as used
export async function confirmEntry(req, res, next) {

    try {

        const { qrToken, eventId } = req.body || {};

        const result = await confirmTicketEntry({
            qrToken,
            eventId
        });

        return res.status(200).json({
            success: true,
            message: 'Entry verified successfully',
            data: result
        });

    } catch (error) {
        next(error);
    }
}