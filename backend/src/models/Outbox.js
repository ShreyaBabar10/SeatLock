import mongoose from 'mongoose';

const outboxSchema = new mongoose.Schema(
    {
        eventId: {
            type: String,
            required: true,
            unique: true
        },

        eventType: {
            type: String,
            enum: ['BOOKING_CONFIRMED'],
            required: true
        },

        aggregateId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        payload: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },

        status: {
            type: String,
            enum: [
                'PENDING',
                'PROCESSING',
                'PUBLISHED',
                'FAILED'
            ],
            default: 'PENDING'
        },

        attempts: {
            type: Number,
            default: 0,
            min: 0
        },

        nextAttemptAt: {
            type: Date,
            default: Date.now
        },

        processingUntil: {
            type: Date,
            default: null
        },

        processingToken: {
            type: String,
            default: null
        },

        publishedAt: {
            type: Date,
            default: null
        },

        lastError: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

outboxSchema.index({
    status: 1,
    nextAttemptAt: 1
});

outboxSchema.index({
    status: 1,
    processingUntil: 1
});

const Outbox = mongoose.model('Outbox', outboxSchema);

export default Outbox;