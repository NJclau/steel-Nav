import { RetryManager, RetryError } from './retry.js';
import { BaseLaunchError, LaunchErrorType } from '../services/cdp/errors/launch-errors.js';
import { jest } from '@jest/globals';

class RetryableError extends BaseLaunchError {
  constructor(message: string) {
    super(LaunchErrorType.BROWSER_PROCESS, message, true);
  }
}

describe('RetryManager', () => {
  let logger: any;
  let retryManager: RetryManager;

  beforeEach(() => {
    logger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };
    retryManager = new RetryManager(logger);
  });

  it('should return the result on the first attempt if the operation succeeds', async () => {
    const operation = jest.fn<() => Promise<string>>().mockResolvedValue('success');
    const result = await retryManager.executeWithRetry(operation, 'test');
    expect(result.result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('should retry the operation if it fails with a retryable error', async () => {
    const operation = jest
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new RetryableError('failure'))
      .mockResolvedValue('success');

    const result = await retryManager.executeWithRetry(operation, 'test');

    expect(result.result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('should throw a RetryError if the operation fails on all attempts', async () => {
    const operation = jest.fn<() => Promise<string>>().mockRejectedValue(new RetryableError('failure'));

    await expect(retryManager.executeWithRetry(operation, 'test')).rejects.toThrow(RetryError);
    expect(operation).toHaveBeenCalledTimes(3);
  });
});
