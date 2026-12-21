import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
    {
        paymentReference: {
            type: String,
            required: true,
            unique: true
        },

        reservation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Reservation',
            required: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0
        },

        currency: {
            type: String,
            default: 'INR'
        },

        provider: {
            type: String,
            enum: ['SIMULATED'],
            default: 'SIMULATED'
        },

        status: {
            type: String,
            enum: ['PENDING', 'SUCCESS', 'FAILED'],
            default: 'PENDING'
        },

        idempotencyKey: {
            type: String,
            required: true
        },

        failureReason: {
            type: String,
            default: null
        },

        paidAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate payment requests
paymentSchema.index(
    { user: 1, idempotencyKey: 1 },
    { unique: true }
);

// Allow only one successful payment per reservation
paymentSchema.index(
    { reservation: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: 'SUCCESS'
        }
    }
);

// Payment history
paymentSchema.index({
    user: 1,
    createdAt: -1
});

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;