import { getQueue } from './queue.service.js';
import { steel_attestation_pending_total } from '../telemetry/prometheus.js';
import { Job } from 'bull';

const ATTESTATION_QUEUE_NAME = 'attestation';

export const attestationQueue = getQueue(ATTESTATION_QUEUE_NAME);

interface AttestationJobData {
  sessionId: string;
  // Other relevant data for attestation
  someData: any;
}

/**
 * The processor for attestation jobs. This is where the actual work of attestation would happen.
 * For now, it simulates a process that can fail.
 * @param job - The Bull job object.
 */
const attestationProcessor = async (job: Job<AttestationJobData>) => {
  console.log(`Processing attestation for session: ${job.data.sessionId}`);

  // Simulate a task that takes some time and might fail
  await new Promise(resolve => setTimeout(resolve, 1000));

  if (Math.random() < 0.3) { // 30% chance of failure
    throw new Error('Attestation provider failed');
  }

  console.log(`Attestation successful for session: ${job.data.sessionId}`);
  return { status: 'completed' };
};

// Attach the processor to the queue
attestationQueue.process(attestationProcessor);

/**
 * Adds a new attestation job to the queue.
 * @param data - The data required for the attestation job.
 * @returns The created job.
 */
export async function addAttestationJob(data: AttestationJobData) {
  // Bull's default retry strategy can be configured here if needed
  const job = await attestationQueue.add(data, { attempts: 3, backoff: 5000 });
  return job;
}

// Periodically update the Prometheus gauge with the number of pending jobs.
setInterval(async () => {
    try {
        const counts = await attestationQueue.getJobCounts();
        const pendingCount = counts.waiting + counts.active;
        steel_attestation_pending_total.set(pendingCount);
    } catch (error) {
        console.error("Failed to update attestation pending metrics:", error);
    }
}, 10000); // Update every 10 seconds

console.log('Attestation service initialized and processor attached.');
