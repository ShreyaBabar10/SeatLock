import { z } from 'zod';

export const createEventSchema = z.object({
    title: z.string().trim().min(3).max(150),

    description: z.string().trim().min(10).max(5000),

    category: z.enum([
        'Music',
        'Sports',
        'Comedy',
        'Theatre',
        'Festivals'
    ]),

    venue: z.string().trim().min(2).max(200),

    city: z.string().trim().min(2).max(100),

    eventDate: z.coerce.date().refine(
        date => date > new Date(),
        'Event date must be in the future'
    ),

    imageUrl: z.string().url(),

    bannerUrl: z.union([
        z.string().url(),
        z.literal('')
    ]).default(''),

    price: z.number().int().min(1).max(1000000),

    totalSeats: z.number().int().min(10).max(1000),

    isFeatured: z.boolean().default(false)

}).strict();

export const eventQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),

    category: z.enum([
        'Music',
        'Sports',
        'Comedy',
        'Theatre',
        'Festivals'
    ]).optional(),

    city: z.string().trim().max(100).optional(),

    featured: z.enum(['true', 'false']).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(12)

}).strict();