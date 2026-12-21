import { z } from 'zod';

export const createPaymentSchema = z.object({

    reservationId: z.string()
        .regex(
            /^[a-fA-F0-9]{24}$/,
            'Invalid reservation ID'
        )
        .transform(value => value.toLowerCase()),

    idempotencyKey: z.string()
        .trim()
        .min(8)
        .max(128),

    simulateFailure: z.boolean()
        .optional()
        .default(false)

}).strict();