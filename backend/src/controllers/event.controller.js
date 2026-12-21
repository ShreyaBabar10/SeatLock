import {
    createEventSchema,
    eventQuerySchema
} from '../validators/event.validator.js';

import {
    createEvent,
    getEvents,
    getEventById,
    getEventSeats
} from '../services/event.service.js';

export const create = async (req, res, next) => {
    try {
        const data = createEventSchema.parse(req.body);

        const event = await createEvent(data, req.user.id);

        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: event
        });
    } catch (error) {
        next(error);
    }
};

export const list = async (req, res, next) => {
    try {
        const query = eventQuerySchema.parse(req.query);

        const result = await getEvents(query);

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getDetails = async (req, res, next) => {
    try {
        const event = await getEventById(req.params.id);

        res.status(200).json({
            success: true,
            data: event
        });
    } catch (error) {
        next(error);
    }
};

export const getSeats = async (req, res, next) => {
    try {
        const inventory = await getEventSeats(req.params.id);

        res.status(200).json({
            success: true,
            data: inventory
        });
    } catch (error) {
        next(error);
    }
};