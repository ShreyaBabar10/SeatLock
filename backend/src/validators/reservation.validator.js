import { z } from 'zod';

const objectIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    'Invalid MongoDB ObjectId'
).transform(value => value.toLowerCase());

export const createReservationSchema = z.object({

    eventId: objectIdSchema,

    seatIds: z.array(objectIdSchema)
        .min(1, 'Select at least one seat')
        .max(10, 'Maximum 10 seats per reservation')
        .refine(
            seats => new Set(seats).size === seats.length,
            'Duplicate seats are not allowed'
        ),

    idempotencyKey: z.string()
        .trim()
        .min(8)
        .max(128)

}).strict();