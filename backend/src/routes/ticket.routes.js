import express from 'express';

import {
    getAll,
    getByBooking
} from '../controllers/ticket.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = express.Router();

// All ticket routes require authentication
router.use(authenticate);

// Only customers can access their personal tickets
router.use(authorize('user'));

// Retrieve customer's tickets
router.get('/', getAll);

// Retrieve ticket by booking ID
router.get('/booking/:bookingId', getByBooking);

export default router;