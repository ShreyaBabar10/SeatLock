import { ZodError } from 'zod';

export const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
};

export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof ZodError) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: error.issues.map(issue => ({
                field: issue.path.join('.'),
                message: issue.message
            }))
        });
    }

    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: 'Duplicate record already exists'
        });
    }

    if (error.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Invalid resource ID'
        });
    }

    const statusCode = error.statusCode || error.status || 500;

    if (statusCode >= 500) {
        console.error('Server error:', error.name);
    }

    res.status(statusCode).json({
        success: false,
        message: statusCode >= 500
            ? 'Internal server error'
            : error.message
    });
};