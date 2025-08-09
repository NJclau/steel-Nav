import { FastifyPluginAsync } from 'fastify';
import { getQueue } from '../../services/queue.service.js';

const adminRoutes: FastifyPluginAsync = async (fastify) => {
  const attestationQueue = getQueue('attestation');

  /**
   * A route to manually retry all failed jobs in the attestation queue.
   * This is intended for admin use only.
   */
  fastify.post('/attestations/retry', async (req, reply) => {
    try {
      const failedJobs = await attestationQueue.getFailed();
      let retriedCount = 0;

      for (const job of failedJobs) {
        // You might want to add more checks here, e.g., not retrying jobs that have failed too many times.
        await job.retry();
        retriedCount++;
      }

      reply.send({ message: `Successfully queued ${retriedCount} failed jobs for retry.` });
    } catch (error) {
      fastify.log.error(error, "Failed to retry attestation jobs.");
      reply.status(500).send({ error: 'An error occurred while retrying jobs.' });
    }
  });

  /**
   * A route to view the current job counts for the attestation queue.
   */
  fastify.get('/attestations/stats', async (req, reply) => {
    try {
        const counts = await attestationQueue.getJobCounts();
        reply.send(counts);
    } catch (error) {
        fastify.log.error(error, "Failed to get attestation queue stats.");
        reply.status(500).send({ error: 'An error occurred while fetching queue stats.' });
    }
  });

};

export default adminRoutes;
