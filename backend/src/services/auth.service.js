import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const generateToken = (user) => {
    return jwt.sign(
        { sub: user._id.toString() },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d',
            algorithm: 'HS256'
        }
    );
};

const sanitizeUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role
});

export const registerUser = async ({ name, email, password }) => {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw createError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let user;

    try {
        user = await User.create({
            name,
            email,
            password: hashedPassword
        });
    } catch (error) {
        if (error.code === 11000) {
            throw createError('Email already registered', 409);
        }

        throw error;
    }

    return {
        user: sanitizeUser(user),
        token: generateToken(user)
    };
};

export const loginUser = async ({ email, password }) => {
    const user = await User.findOne({ email })
        .select('+password');

    if (!user || !user.isActive) {
        throw createError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        throw createError('Invalid email or password', 401);
    }

    return {
        user: sanitizeUser(user),
        token: generateToken(user)
    };
};