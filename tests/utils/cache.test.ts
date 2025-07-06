import { Cache } from '../../src/utils/cache';

describe('Cache', () => {
  let cache: Cache<string>;

  beforeEach(() => {
    cache = new Cache<string>(1000); // 1 second cache for testing
  });

  it('should retrieve cached data before expiration', () => {
    cache.set('key1', 'value1');
    const value = cache.get('key1');
    expect(value).toBe('value1');
  });

  it('should return null after expiration', (done) => {
    cache.set('key2', 'value2');
    setTimeout(() => {
      const value = cache.get('key2');
      expect(value).toBeNull();
      done();
    }, 1100);
  });

  it('should clear all cached data', () => {
    cache.set('key3', 'value3');
    cache.set('key4', 'value4');
    cache.clear();
    expect(cache.get('key3')).toBeNull();
    expect(cache.get('key4')).toBeNull();
  });
});
