import {
    SQSClient,
    GetQueueUrlCommand
} from '@aws-sdk/client-sqs';

export const sqsClient = new SQSClient({
    region: process.env.AWS_REGION || 'us-east-1',

    ...(process.env.SQS_ENDPOINT && {
        endpoint: process.env.SQS_ENDPOINT,

        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'local',
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'local'
        }
    })
});

let queueUrl;

export const getQueueUrl = async () => {

    if (queueUrl) {
        return queueUrl;
    }

    const response = await sqsClient.send(
        new GetQueueUrlCommand({
            QueueName: process.env.SQS_QUEUE_NAME
        })
    );

    if (!response.QueueUrl) {
        throw new Error('SQS queue URL not found');
    }

    queueUrl = response.QueueUrl;

    return queueUrl;
};