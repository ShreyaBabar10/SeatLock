import express from 'express';

import {
    create,
    getDetails,
    cancel
} from '../controllers/reservation.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = express.Router();

// All reservation routes require authentication
router.use(authenticate);

// Only customers can access reservation routes
router.use(authorize('user'));

// Create reservation
router.post('/', create);

// Retrieve reservation
router.get('/:id', getDetails);

// Cancel reservation
router.delete('/:id', cancel);

export default router;