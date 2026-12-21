import Booking from '../models/Booking.js';

const allowedStatuses = [
    'CONFIRMED',
    'CANCELLED',
    'REFUNDED'
];

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getAllBookings(query = {}) {
    const page = Math.max(
        1,
        parseInt(query.page, 10) || 1
    );

    const limit = Math.min(
        50,
        Math.max(1, parseInt(query.limit, 10) || 10)
    );

    const search = String(query.search || '')
        .trim()
        .slice(0, 100);

    const status = String(query.status || '')
        .trim()
        .toUpperCase();

    const match = {};

    if (status && status !== 'ALL') {
        if (!allowedStatuses.includes(status)) {
            const error = new Error('Invalid booking status');
            error.statusCode = 400;
            throw error;
        }

        match.status = status;
    }

    const pipeline = [
        {
            $match: match
        },

        // Retrieve customer information
        {
            $lookup: {
                from: 'users',
                localField: 'user',
                foreignField: '_id',
                pipeline: [
                    {
                        $project: {
                            name: 1,
                            email: 1
                        }
                    }
                ],
                as: 'customer'
            }
        },
        {
            $unwind: {
                path: '$customer',
                preserveNullAndEmptyArrays: true
            }
        },

        // Retrieve event information
        {
            $lookup: {
                from: 'events',
                localField: 'event',
                foreignField: '_id',
                pipeline: [
                    {
                        $project: {
                            title: 1,
                            category: 1,
                            venue: 1,
                            city: 1,
                            eventDate: 1
                        }
                    }
                ],
                as: 'eventDetails'
            }
        },
        {
            $unwind: {
                path: '$eventDetails',
                preserveNullAndEmptyArrays: true
            }
        }
    ];

    // Search by reference, customer or event
    if (search) {
        const regex = new RegExp(
            escapeRegex(search),
            'i'
        );

        pipeline.push({
            $match: {
                $or: [
                    { bookingReference: regex },
                    { 'customer.name': regex },
                    { 'customer.email': regex },
                    { 'eventDetails.title': regex }
                ]
            }
        });
    }

    pipeline.push({
        $facet: {
            bookings: [
                {
                    $sort: {
                        bookedAt: -1,
                        _id: -1
                    }
                },
                {
                    $skip: (page - 1) * limit
                },
                {
                    $limit: limit
                },

                // Retrieve booked seat information
                {
                    $lookup: {
                        from: 'seats',
                        localField: 'seats',
                        foreignField: '_id',
                        pipeline: [
                            {
                                $project: {
                                    seatNumber: 1,
                                    section: 1,
                                    price: 1
                                }
                            }
                        ],
                        as: 'seatDetails'
                    }
                },

                // Retrieve payment information
                {
                    $lookup: {
                        from: 'payments',
                        localField: 'paymentId',
                        foreignField: '_id',
                        pipeline: [
                            {
                                $project: {
                                    paymentReference: 1,
                                    amount: 1,
                                    currency: 1,
                                    status: 1,
                                    provider: 1,
                                    paidAt: 1
                                }
                            }
                        ],
                        as: 'payment'
                    }
                },
                {
                    $unwind: {
                        path: '$payment',
                        preserveNullAndEmptyArrays: true
                    }
                },

                // Retrieve safe ticket information
                {
                    $lookup: {
                        from: 'tickets',
                        localField: '_id',
                        foreignField: 'booking',
                        pipeline: [
                            {
                                $project: {
                                    ticketReference: 1,
                                    status: 1,
                                    issuedAt: 1,
                                    usedAt: 1
                                }
                            }
                        ],
                        as: 'ticket'
                    }
                },
                {
                    $unwind: {
                        path: '$ticket',
                        preserveNullAndEmptyArrays: true
                    }
                },

                // Return only required fields
                {
                    $project: {
                        bookingReference: 1,
                        customer: 1,
                        event: '$eventDetails',
                        seats: '$seatDetails',
                        totalPrice: 1,
                        status: 1,
                        payment: 1,
                        ticket: 1,
                        bookedAt: 1
                    }
                }
            ],

            metadata: [
                {
                    $count: 'total'
                }
            ]
        }
    });

    const [result] = await Booking.aggregate(pipeline);

    const total = result?.metadata?.[0]?.total || 0;

    return {
        bookings: result?.bookings || [],
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}