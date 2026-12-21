import express from 'express';
import { rateLimit } from 'express-rate-limit';

import {
    register,
    login,
    getMe
} from '../controllers/auth.controller.js';

import {
    authenticate
} from '../middleware/auth.middleware.js';

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many attempts. Please try again later.'
    }
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', authenticate, getMe);

export default router;