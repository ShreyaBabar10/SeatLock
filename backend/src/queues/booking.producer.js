import { SendMessageCommand } from '@aws-sdk/client-sqs';

import {
    sqsClient,
    getQueueUrl
} from '../config/sqs.js';

export const publishBookingEvent = async (outboxEvent) => {

    const queueUrl = await getQueueUrl();

    const message = {
        eventId: outboxEvent.eventId,
        eventType: outboxEvent.eventType,
        aggregateId: String(outboxEvent.aggregateId),
        payload: outboxEvent.payload,
        createdAt: outboxEvent.createdAt
    };

    const response = await sqsClient.send(
        new SendMessageCommand({
            QueueUrl: queueUrl,
            MessageBody: JSON.stringify(message)
        })
    );

    if (!response.MessageId) {
        throw new Error('SQS message publishing failed');
    }

    return response.MessageId;
};