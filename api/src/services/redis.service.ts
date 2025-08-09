import Redis from 'ioredis';
import { env } from '../env.js';

let redisClient: Redis;

try {
  // Create a singleton instance of the Redis client
  redisClient = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null, // Setting to null is recommended for BullMQ/Bull
    lazyConnect: true, // Connect on first command, not immediately
  });

  redisClient.on('error', (err) => {
    console.error('Redis Client Error', err);
  });

  redisClient.on('connect', () => {
    console.log('Successfully connected to Redis.');
  });

} catch (error) {
    console.error('Failed to create Redis client.', error);
    // If Redis is critical, you might want to exit the process
    // process.exit(1);
}

export { redisClient };
