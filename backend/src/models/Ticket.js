import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
    {
        ticketReference: {
            type: String,
            required: true,
            unique: true
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking',
            required: true,
            unique: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Event',
            required: true
        },

        qrToken: {
            type: String,
            required: true,
            unique: true,
            select: false
        },

        status: {
            type: String,
            enum: ['VALID', 'USED', 'CANCELLED'],
            default: 'VALID'
        },

        issuedAt: {
            type: Date,
            default: Date.now
        },

        usedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

ticketSchema.index({
    user: 1,
    issuedAt: -1
});

const Ticket = mongoose.model('Ticket', ticketSchema);

export default Ticket;