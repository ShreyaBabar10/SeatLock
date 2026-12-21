import {
    ReceiveMessageCommand,
    DeleteMessageCommand
} from '@aws-sdk/client-sqs';

import {
    sqsClient,
    getQueueUrl
} from '../config/sqs.js';

import {
    generateTicket
} from '../services/ticket.service.js';

// Receive messages from the booking queue
export const receiveBookingMessages = async () => {

    const queueUrl = await getQueueUrl();

    const response = await sqsClient.send(
        new ReceiveMessageCommand({
            QueueUrl: queueUrl,
            MaxNumberOfMessages: 5,
            WaitTimeSeconds: 10,
            VisibilityTimeout: 60
        })
    );

    return response.Messages || [];
};

// Delete a successfully processed message
const deleteBookingMessage = async (receiptHandle) => {

    const queueUrl = await getQueueUrl();

    await sqsClient.send(
        new DeleteMessageCommand({
            QueueUrl: queueUrl,
            ReceiptHandle: receiptHandle
        })
    );
};

// Process an individual booking message
export const processBookingMessage = async (message) => {

    try {

        if (!message.Body || !message.ReceiptHandle) {
            throw new Error('Invalid SQS message');
        }

        const event = JSON.parse(message.Body);

        const result = await generateTicket(event);

        // Acknowledge only after ticket creation succeeds
        await deleteBookingMessage(
            message.ReceiptHandle
        );

        console.log(
            `[Ticket Worker] ${result.reused ? 'Reused' : 'Generated'} ticket: ${result.ticket.ticketReference}`
        );

        return true;

    } catch (error) {

        console.error(
            `[Ticket Worker] Message processing failed: ${message.MessageId}`,
            error.message
        );

        // Do not delete failed messages.
        // SQS will make them available for retry.

        return false;
    }
};