import * as coda from '@codahq/packs-sdk';
import { discoverServices, fetchFeatures } from '../src/discovery';
import { Service, ServiceFeature } from '../src/types';

const mockFetcher = {
  fetch: jest.fn(),
} as unknown as coda.Fetcher;

const mockContext = {
  fetcher: mockFetcher,
} as unknown as coda.ExecutionContext;

describe('discoverServices', () => {
  beforeEach(() => {
    mockFetcher.fetch.mockClear();
  });

  it('discovers services successfully', async () => {
    mockFetcher.fetch.mockResolvedValueOnce({
      services: [
        {
          name: 'Service1',
          type: 'FeatureServer',
          url: 'http://example.com/Service1',
        },
        {
          name: 'Service2',
          type: 'MapServer',
          url: 'http://example.com/Service2',
        },
      ],
      folders: [],
    });

    const services = await discoverServices(
      mockContext,
      'http://example.com/ArcGIS/rest/services',
    );
    expect(services).toHaveLength(2);
    expect(services[0].name).toBe('Service1');
    expect(services[1].type).toBe('MapServer');
  });

  it('throws error when no services found', async () => {
    mockFetcher.fetch.mockResolvedValueOnce({
      folders: [],
    });

    await expect(
      discoverServices(mockContext, 'http://example.com/ArcGIS/rest/services'),
    ).rejects.toThrow('No services found in the response.');
  });
});
