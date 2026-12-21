import express from 'express';

import {
    create
} from '../controllers/payment.controller.js';

import {
    authenticate,
    authorize
} from '../middleware/auth.middleware.js';

const router = express.Router();

// Require authentication
router.use(authenticate);

// Only customers can process payments
router.use(authorize('user'));

// Process simulated payment
router.post('/', create);

export default router;