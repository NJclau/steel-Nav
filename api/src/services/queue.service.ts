import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { FastifyBaseLogger } from 'fastify';

export class QueueService {
  private queue: Queue;
  private worker: Worker;
  private logger: FastifyBaseLogger;

  constructor(logger: FastifyBaseLogger) {
    this.logger = logger;
    const connection = new IORedis({
      maxRetriesPerRequest: null,
    });

    this.queue = new Queue('attestation-queue', { connection });

    this.worker = new Worker(
      'attestation-queue',
      async (job) => {
        this.logger.info(`Processing job ${job.id}`);
        // Simulate attestation processing
        await new Promise((resolve) => setTimeout(resolve, 1000));
        if (Math.random() < 0.2) {
          throw new Error('Attestation failed');
        }
        this.logger.info(`Job ${job.id} completed`);
      },
      { connection }
    );

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Job ${job?.id} failed with error ${err.message}`);
    });
  }

  async addJob(data: any) {
    await this.queue.add('attestation', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
  }
}
