import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
    {
        bookingReference: {
            type: String,
            required: true,
            unique: true
        },

        reservation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Reservation',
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

        paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Payment',
            required: true,
            unique: true
        },

        status: {
            type: String,
            enum: ['CONFIRMED', 'CANCELLED', 'REFUNDED'],
            default: 'CONFIRMED'
        },

        bookedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// User booking history
bookingSchema.index({
    user: 1,
    bookedAt: -1
});

// Event sales analytics
bookingSchema.index({
    event: 1,
    status: 1,
    bookedAt: -1
});

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;