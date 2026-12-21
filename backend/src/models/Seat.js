import mongoose from 'mongoose';

const seatSchema = new mongoose.Schema(
    {
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Event',
            required: true
        },

        seatNumber: {
            type: String,
            required: true,
            trim: true,
            uppercase: true
        },

        row: {
            type: String,
            required: true
        },

        column: {
            type: Number,
            required: true,
            min: 1,
            validate: Number.isInteger
        },

        section: {
            type: String,
            enum: ['STANDARD', 'PREMIUM', 'VIP'],
            default: 'STANDARD'
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: ['AVAILABLE', 'HELD', 'BOOKED'],
            default: 'AVAILABLE'
        },

        reservationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Reservation',
            default: null
        },

        lockedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
        },

        lockCreatedAt: {
            type: Date,
            default: null
        },

        lockExpiresAt: {
            type: Date,
            default: null
        },

        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking',
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate seat numbers within an event
seatSchema.index(
    { event: 1, seatNumber: 1 },
    { unique: true }
);

// Efficient event availability queries
seatSchema.index({
    event: 1,
    status: 1,
    lockExpiresAt: 1
});

// Efficient expired lock cleanup
seatSchema.index({
    status: 1,
    lockExpiresAt: 1
});

// Reservation ownership lookup
seatSchema.index({
    reservationId: 1,
    status: 1
});

const Seat = mongoose.model('Seat', seatSchema);

export default Seat;