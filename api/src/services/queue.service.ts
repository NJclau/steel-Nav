import Queue from 'bull';
import { redisClient } from './redis.service.js';

const queues: { [key: string]: Queue.Queue } = {};

/**
 * A factory function to get a Bull queue instance by name.
 * Creates a new queue if it doesn't exist.
 * @param {string} name - The name of the queue.
 * @returns {Queue.Queue} The Bull queue instance.
 */
export function getQueue(name: string): Queue.Queue {
  if (!queues[name]) {
    // Bull requires separate client instances for different roles,
    // so we duplicate the client configuration.
    const subscriber = redisClient.duplicate();
    const client = redisClient.duplicate();

    queues[name] = new Queue(name, {
      createClient: (type) => {
        switch (type) {
          case 'client':
            return client;
          case 'subscriber':
            return subscriber;
          default:
            return redisClient.duplicate();
        }
      },
    });

    queues[name].on('error', (error) => {
      console.error(`Bull queue '${name}' error:`, error);
    });
  }
  return queues[name];
}
