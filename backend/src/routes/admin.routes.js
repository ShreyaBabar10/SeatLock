import express from 'express';

import {
    getBookings
} from '../controllers/admin.controller.js';

import {
    inspect,
    confirmEntry
} from '../controllers/ticketVerification.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = express.Router();

// Authentication required for all admin routes
router.use(authenticate);

// Only administrators can access these routes
router.use(authorize('admin'));

// Bookings Management
router.get('/bookings', getBookings);

// QR Ticket Verification
router.post('/tickets/inspect', inspect);

router.post('/tickets/confirm-entry', confirmEntry);

export default router;