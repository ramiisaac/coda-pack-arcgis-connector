import * as coda from '@codahq/packs-sdk';
import {
  ArcGISFeature,
  ArcGISQueryResponse,
  ArcGISServicesResponse,
  RawService,
  Service,
  ServiceFeature,
} from './types';
import { Cache } from './utils/cache';

const servicesCache = new Cache<Service[]>();
const featuresCache = new Cache<ServiceFeature[]>();

/**
 * Discover all ArcGIS services from the base URL.
 * @param context - Coda Execution Context.
 * @param baseUrl - Base URL of the ArcGIS REST Services Directory.
 * @returns Array of Services.
 */
export async function discoverServices(
  context: coda.ExecutionContext,
  baseUrl: string,
): Promise<Service[]> {
  const url = `${baseUrl}?f=json`;
  const cacheKey = `services:${url}`;
  const cachedServices = servicesCache.get(cacheKey);

  if (cachedServices) {
    return cachedServices;
  }

  try {
    const response = (
      await context.fetcher.fetch({
        method: 'GET',
        url,
        headers: {
          'User-Agent': 'CodaPack/1.0',
        },
        cacheTtlSecs: 300,
      })
    ).body as ArcGISServicesResponse;

    if (!response.services) {
      throw new coda.UserVisibleError('No services found in the response.');
    }

    const services: Service[] = response.services.map((service: RawService) => {
      const name = service.name ?? '';
      const type = service.type ?? '';

      return {
        serviceId: `${name}_${type}`.replace(/\s+/g, '_'),
        name,
        type,
        url: `${baseUrl}/${name}/${type}`,
      };
    });

    servicesCache.set(cacheKey, services);
    return services;
  } catch (error: unknown) {
    const err = error as Error & {
      response?: {
        status?: number;
        data?: {
          error?: {
            message?: string;
          };
        };
      };
    };

    if (err.response?.status && err.response?.data) {
      const errorData = err.response.data;
      if (errorData.error?.message) {
        throw new coda.UserVisibleError(
          `ArcGIS API Error: ${errorData.error.message}`,
        );
      } else {
        throw new coda.UserVisibleError(
          `HTTP Error ${err.response.status}: ${JSON.stringify(errorData)}`,
        );
      }
    } else {
      throw new coda.UserVisibleError(
        `Error discovering services: ${err.message || String(error)}`,
      );
    }
  }
}

/**
 * Fetches features from a given ArcGIS FeatureLayer service URL.
 * @param context - Coda Execution Context.
 * @param serviceUrl - URL of the ArcGIS FeatureLayer service.
 * @returns Array of Service Features.
 */
export async function fetchFeatures(
  context: coda.ExecutionContext,
  serviceUrl: string,
): Promise<ServiceFeature[]> {
  const url = `${serviceUrl}/query`;
  const cacheKey = `features:${url}`;
  const cachedFeatures = featuresCache.get(cacheKey);

  if (cachedFeatures) {
    return cachedFeatures;
  }

  try {
    const response = (
      await context.fetcher.fetch({
        method: 'GET',
        url,
        headers: {
          'User-Agent': 'CodaPack/1.0',
        },
        cacheTtlSecs: 300,
        isBinaryResponse: false,
      })
    ).body as ArcGISQueryResponse;

    if (!response.features) {
      throw new coda.UserVisibleError('No features found in the response.');
    }

    const features: ServiceFeature[] = response.features.map(
      (feature: ArcGISFeature) => {
        let latitude: number | null = null;
        let longitude: number | null = null;

        if (feature.geometry?.type === 'Point') {
          longitude = feature.geometry.coordinates[0];
          latitude = feature.geometry.coordinates[1];
        }

        return {
          ObjectID:
            typeof feature.attributes.OBJECTID === 'number'
              ? feature.attributes.OBJECTID
              : 0,
          Name:
            typeof feature.attributes.NAME === 'string'
              ? feature.attributes.NAME
              : '',
          Description:
            typeof feature.attributes.DESCRIPTION === 'string'
              ? feature.attributes.DESCRIPTION
              : '',
          Latitude: latitude,
          Longitude: longitude,
          Properties: JSON.stringify(feature.attributes),
        };
      },
    );

    featuresCache.set(cacheKey, features);
    return features;
  } catch (error: unknown) {
    const err = error as Error & {
      response?: {
        status?: number;
        data?: {
          error?: {
            message?: string;
          };
        };
      };
    };

    if (err.response?.status && err.response?.data) {
      const errorData = err.response.data;
      if (errorData.error?.message) {
        throw new coda.UserVisibleError(
          `ArcGIS API Error: ${errorData.error.message}`,
        );
      } else {
        throw new coda.UserVisibleError(
          `HTTP Error ${err.response.status}: ${JSON.stringify(errorData)}`,
        );
      }
    } else {
      throw new coda.UserVisibleError(
        `Error fetching features: ${err.message || String(error)}`,
      );
    }
  }
}

/**
 * Placeholder for dynamic sync table creation.
 * Kept exported so existing imports continue to work, but no tables are added.
 */
export async function createDynamicSyncTables(
  _pack: unknown,
  _context: coda.ExecutionContext,
  _baseUrl: string,
): Promise<void> {
  return;
}
