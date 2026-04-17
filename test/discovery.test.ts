import * as coda from '@codahq/packs-sdk';
import { discoverServices } from '../src/discovery';

const mockFetch = jest.fn();

const mockContext = {
  fetcher: {
    fetch: mockFetch,
  },
} as unknown as coda.ExecutionContext;

describe('discoverServices', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('discovers services successfully', async () => {
    mockFetch.mockResolvedValueOnce({
      body: {
        services: [
          {
            name: 'Service1',
            type: 'FeatureServer',
          },
          {
            name: 'Service2',
            type: 'MapServer',
          },
        ],
        folders: [],
      },
    });

    const services = await discoverServices(
      mockContext,
      'http://example.com/ArcGIS/rest/services',
    );

    expect(mockFetch).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: 'http://example.com/ArcGIS/rest/services?f=json',
      }),
    );
    expect(services).toHaveLength(2);
    expect(services[0]).toEqual({
      serviceId: 'Service1_FeatureServer',
      name: 'Service1',
      type: 'FeatureServer',
      url: 'http://example.com/ArcGIS/rest/services/Service1/FeatureServer',
    });
    expect(services[1]).toEqual({
      serviceId: 'Service2_MapServer',
      name: 'Service2',
      type: 'MapServer',
      url: 'http://example.com/ArcGIS/rest/services/Service2/MapServer',
    });
  });

  it('throws error when no services found', async () => {
    mockFetch.mockResolvedValueOnce({
      body: {
        folders: [],
      },
    });

    // Use a unique URL to avoid hitting the services cache from the previous test
    await expect(
      discoverServices(
        mockContext,
        'http://example.com/ArcGIS/rest/empty-services',
      ),
    ).rejects.toThrow('No services found in the response.');
  });

  it('wraps ArcGIS API errors in a user visible error', async () => {
    mockFetch.mockRejectedValueOnce({
      response: {
        status: 500,
        data: {
          error: {
            message: 'Backend unavailable',
          },
        },
      },
    });

    // Use a unique URL to avoid hitting the services cache from previous tests
    await expect(
      discoverServices(
        mockContext,
        'http://example.com/ArcGIS/rest/error-services',
      ),
    ).rejects.toThrow('ArcGIS API Error: Backend unavailable');
  });
});
