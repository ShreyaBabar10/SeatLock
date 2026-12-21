import express from 'express';

import {
    create,
    list,
    getDetails,
    getSeats
} from '../controllers/event.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = express.Router();

// Public event routes
router.get('/', list);
router.get('/:id/seats', getSeats);
router.get('/:id', getDetails);

// Admin-only event creation
router.post(
    '/',
    authenticate,
    authorize('admin'),
    create
);

export default router;