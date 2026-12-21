import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Seat from '../models/Seat.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Automatic seat inventory generation
const generateSeats = (event) => {
    const seats = [];
    const seatsPerRow = 20;

    for (let i = 0; i < event.totalSeats; i++) {
        const rowIndex = Math.floor(i / seatsPerRow);
        const row = `R${rowIndex + 1}`;
        const column = (i % seatsPerRow) + 1;

        const position = i / event.totalSeats;

        let section = 'STANDARD';
        let multiplier = 1;

        if (position < 0.2) {
            section = 'VIP';
            multiplier = 2;
        } else if (position < 0.5) {
            section = 'PREMIUM';
            multiplier = 1.5;
        }

        seats.push({
            event: event._id,
            seatNumber: `${row}-${column}`,
            row,
            column,
            section,
            price: Math.round(event.price * multiplier),
            status: 'AVAILABLE'
        });
    }

    return seats;
};

// Create event and seats in one transaction
export const createEvent = async (data, userId) => {
    const session = await mongoose.startSession();

    let createdEvent;

    try {
        await session.withTransaction(async () => {
            const [event] = await Event.create(
                [{
                    ...data,
                    createdBy: userId
                }],
                { session }
            );

            const seats = generateSeats(event);

            await Seat.insertMany(seats, { session });

            createdEvent = event;
        });

        return createdEvent;

    } finally {
        await session.endSession();
    }
};

// Browse events with search, filters and pagination
export const getEvents = async (query) => {
    const {
        search,
        category,
        city,
        featured,
        page,
        limit
    } = query;

    const filter = {
        isActive: true,
        eventDate: { $gt: new Date() }
    };

    if (search) {
        const pattern = escapeRegex(search);

        filter.$or = [
            { title: { $regex: pattern, $options: 'i' } },
            { venue: { $regex: pattern, $options: 'i' } },
            { city: { $regex: pattern, $options: 'i' } }
        ];
    }

    if (category) {
        filter.category = category;
    }

    if (city) {
        filter.city = {
            $regex: `^${escapeRegex(city)}$`,
            $options: 'i'
        };
    }

    if (featured !== undefined) {
        filter.isFeatured = featured === 'true';
    }

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
        Event.find(filter)
            .sort({ eventDate: 1, _id: 1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Event.countDocuments(filter)
    ]);

    return {
        events,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
};

// Get individual event details
export const getEventById = async (eventId) => {
    const event = await Event.findOne({
        _id: eventId,
        isActive: true
    }).lean();

    if (!event) {
        throw createError('Event not found', 404);
    }

    return event;
};

// Get current seat inventory
export const getEventSeats = async (eventId) => {
    const event = await getEventById(eventId);

    const now = new Date();

    const seats = await Seat.find({
        event: eventId
    })
        .select(
            'seatNumber row column section price status lockExpiresAt'
        )
        .sort({ row: 1, column: 1 })
        .lean();

    const inventory = seats.map(seat => {
        const isExpired =
            seat.status === 'HELD' &&
            seat.lockExpiresAt &&
            seat.lockExpiresAt <= now;

        return {
            id: seat._id,
            seatNumber: seat.seatNumber,
            row: seat.row,
            column: seat.column,
            section: seat.section,
            price: seat.price,
            status: isExpired ? 'AVAILABLE' : seat.status
        };
    });

    return {
        eventId: event._id,
        totalSeats: inventory.length,

        availableSeats: inventory.filter(
            seat => seat.status === 'AVAILABLE'
        ).length,

        heldSeats: inventory.filter(
            seat => seat.status === 'HELD'
        ).length,

        bookedSeats: inventory.filter(
            seat => seat.status === 'BOOKED'
        ).length,

        seats: inventory
    };
};