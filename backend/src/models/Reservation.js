import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema(
    {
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

        seats: {
            type: [{
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Seat'
            }],
            required: true,
            validate: {
                validator: seats => seats.length > 0,
                message: 'At least one seat is required'
            }
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: [
                'PENDING',
                'CONFIRMED',
                'EXPIRED',
                'CANCELLED'
            ],
            default: 'PENDING'
        },

        expiresAt: {
            type: Date,
            required: true
        },

        confirmedAt: {
            type: Date,
            default: null
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        expiredAt: {
            type: Date,
            default: null
        },

        idempotencyKey: {
            type: String,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Efficient expired reservation lookup
reservationSchema.index({
    status: 1,
    expiresAt: 1
});

// User reservation history
reservationSchema.index({
    user: 1,
    createdAt: -1
});

// Prevent duplicate reservation requests
reservationSchema.index(
    { user: 1, idempotencyKey: 1 },
    { unique: true }
);

const Reservation = mongoose.model(
    'Reservation',
    reservationSchema
);

export default Reservation;