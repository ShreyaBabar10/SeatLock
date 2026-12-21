import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

export const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    const token = authHeader.split(' ')[1];

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        });
    }

    if (!mongoose.isValidObjectId(decoded.sub)) {
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }

    try {
        const user = await User.findById(decoded.sub)
            .select('name email role isActive');

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account unavailable'
            });
        }

        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };

        next();
    } catch (error) {
        next(error);
    }
};

export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        next();
    };
};