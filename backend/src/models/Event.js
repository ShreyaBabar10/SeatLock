import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            enum: [
                'Music',
                'Sports',
                'Comedy',
                'Theatre',
                'Festivals'
            ],
            required: true
        },

        venue: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: String,
            required: true,
            trim: true
        },

        eventDate: {
            type: Date,
            required: true
        },

        imageUrl: {
            type: String,
            required: true
        },

        bannerUrl: {
            type: String,
            default: ''
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        totalSeats: {
            type: Number,
            required: true,
            min: 1,
            validate: Number.isInteger
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        isFeatured: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

eventSchema.index({
    isActive: 1,
    eventDate: 1
});

eventSchema.index({
    category: 1,
    eventDate: 1
});

const Event = mongoose.model('Event', eventSchema);

export default Event;