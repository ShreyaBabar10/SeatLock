import { Router } from 'express';

import {
    getAll,
    getDetails
} from '../controllers/booking.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = Router();

// All booking routes require authentication
router.use(authenticate);

// Only customers can access their personal bookings
router.use(authorize('user'));

// Retrieve customer's bookings
router.get('/', getAll);

// Retrieve individual booking details
router.get('/:id', getDetails);

export default router;