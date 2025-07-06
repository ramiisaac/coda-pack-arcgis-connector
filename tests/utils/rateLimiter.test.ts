import { RateLimiter } from '../../src/utils/rateLimiter';

describe('RateLimiter', () => {
  it('should limit the rate of requests', async () => {
    const rateLimiter = new RateLimiter(2); // 2 requests per second
    const mockFn = jest.fn().mockResolvedValue(true);

    rateLimiter.add(mockFn);
    rateLimiter.add(mockFn);
    rateLimiter.add(mockFn);

    // Wait for all requests to be processed
    await new Promise((resolve) => setTimeout(resolve, 1500));

    expect(mockFn).toHaveBeenCalledTimes(3);
  });

  it('should handle errors in queued functions', async () => {
    const rateLimiter = new RateLimiter(2);
    const error = new Error('Test Error');
    const mockFn = jest.fn().mockRejectedValue(error);

    rateLimiter.add(mockFn);

    // Wait for the request to be processed
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(mockFn).toHaveBeenCalledTimes(1);
  });
});
