import * as coda from '@codahq/packs-sdk';
import { IRequestOptions, request } from '@esri/arcgis-rest-request';
import { Point } from 'geojson';
import { discoverServices } from './discovery';
import {
  FeatureServiceSchema,
  GenericServiceFeatureSchema,
  rangeAnalysisSchema,
} from './schema';
import { Service, ServiceFeature, ArcGISFeature, RangeAnalysis } from './types';
import { Cache } from './utils/cache';
import { RateLimiter } from './utils/rateLimiter';
import { SpatialOperations } from './spatial';

export const pack = coda.newPack();

// Add network domain to allow requests to ArcGIS servers
pack.addNetworkDomain('arcgis.com');

// Set up rate limiting (5 requests per second)
const rateLimiter = new RateLimiter(5);

// Set up caching (5 minutes)
const featureCache = new Cache<ServiceFeature[]>(300000);
const ownershipCache = new Cache<
  Array<{
    PropertyID: string;
    Address: string;
    Owner: string;
    TaxInfo: string;
  }>
>(300000);
const rangeAnalysisCache = new Cache<RangeAnalysis>(300000);

function requireNonEmptyString(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new coda.UserVisibleError(`${label} is required.`);
  }
  return trimmed;
}

function requireCoordinate(
  value: number,
  label: string,
  min: number,
  max: number,
): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new coda.UserVisibleError(
      `${label} must be between ${min} and ${max}.`,
    );
  }
  return value;
}

function serializeAttributes(
  attributes: Record<string, unknown> | null | undefined,
): string {
  if (!attributes || typeof attributes !== 'object') {
    return '{}';
  }
  return JSON.stringify(attributes);
}

function escapeArcGisSqlString(value: string): string {
  return value.replace(/'/g, "''");
}

/**
 * Sync Table: AvailableServices
 * Description: Lists all available ArcGIS services in the specified GIS directory.
 */
pack.addSyncTable({
  name: 'AvailableServices',
  description:
    'Lists all available ArcGIS services in the specified GIS directory.',
  identityName: 'serviceId',
  schema: FeatureServiceSchema,
  formula: {
    name: 'SyncAvailableServices',
    description: 'Syncs the list of available ArcGIS services.',
    parameters: [
      coda.makeParameter({
        type: coda.ParameterType.String,
        name: 'baseUrl',
        description: 'Base URL of the ArcGIS REST Services Directory.',
        optional: true,
        examples: [
          'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services',
        ],
      }),
    ],
    execute: async function (
      [
        baseUrl = 'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services',
      ],
      context: coda.ExecutionContext,
    ): Promise<{ result: Service[] }> {
      const services = await discoverServices(context, baseUrl);
      return { result: services };
    },
  },
});

/**
 * Formula: QueryFeatures
 * Description: Query features with custom field selection and filtering.
 */
pack.addFormula({
  name: 'QueryFeatures',
  description: 'Query features with custom field selection and filtering.',
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'serviceUrl',
      description: 'The REST URL of the ArcGIS service.',
      examples: ['https://.../FeatureServer/0'],
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'fields',
      description: 'Comma-separated list of fields to include.',
      optional: true,
      examples: ['OBJECTID,NAME,DESCRIPTION'],
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'where',
      description: 'SQL WHERE clause to filter features.',
      optional: true,
      examples: ['OBJECTID > 100'],
    }),
  ],
  resultType: coda.ValueType.Array,
  items: GenericServiceFeatureSchema,
  examples: [
    {
      params: [
        'https://services6.arcgis.com/example/ArcGIS/rest/services/Parcels/FeatureServer/0',
        'OBJECTID,NAME,DESCRIPTION',
        'OBJECTID > 100',
      ],
      result: [
        {
          ObjectID: 101,
          Name: 'Example Feature',
          Description: 'Example ArcGIS feature',
          Latitude: 47.6062,
          Longitude: -122.3321,
          Properties:
            '{"OBJECTID":101,"NAME":"Example Feature","DESCRIPTION":"Example ArcGIS feature"}',
        },
      ],
    },
  ],
  execute: async function ([serviceUrl, fields = '*', where = '1=1']): Promise<
    ServiceFeature[]
  > {
    return rateLimiter.add(async () => {
      const normalizedServiceUrl = requireNonEmptyString(
        serviceUrl,
        'Service URL',
      );
      const normalizedFields = fields.trim() || '*';
      const normalizedWhere = where.trim() || '1=1';
      const cacheKey = `query_features:${normalizedServiceUrl}:${normalizedFields}:${normalizedWhere}`;
      const cachedResult = featureCache.get(cacheKey);
      if (cachedResult) {
        return cachedResult;
      }

      const url = `${normalizedServiceUrl}/query`;
      const options: IRequestOptions = {
        httpMethod: 'GET',
        params: {
          f: 'json',
          outFields: normalizedFields,
          where: normalizedWhere,
          returnGeometry: 'true',
        },
        headers: {
          'User-Agent': 'CodaPack/1.0',
        },
      };

      try {
        const response = await request(url, options);
        if (!response.features) {
          throw new coda.UserVisibleError('No features found in the response.');
        }

        const features: ServiceFeature[] = response.features.map(
          (feature: ArcGISFeature) => {
            let latitude: number | undefined;
            let longitude: number | undefined;

            if (feature.geometry?.type === 'Point') {
              const point = feature.geometry as Point;
              longitude = point.coordinates[0];
              latitude = point.coordinates[1];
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
              Properties: serializeAttributes(feature.attributes),
            };
          },
        );

        featureCache.set(cacheKey, features);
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
            `Error querying features: ${err.message || String(error)}`,
          );
        }
      }
    });
  },
});

/**
 * Formula: OwnershipLookup
 * Description: Look up property ownership information.
 */
pack.addFormula({
  name: 'OwnershipLookup',
  description: 'Look up property ownership information.',
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'ownerName',
      description: 'Name of the owner to search for.',
      examples: ['John Doe'],
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'serviceUrl',
      description: 'URL of the ArcGIS property service.',
      optional: true,
      examples: [
        'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services/Parcels_2024_WGS84/FeatureServer/0',
      ],
    }),
  ],
  resultType: coda.ValueType.Array,
  items: {
    type: coda.ValueType.Object,
    properties: {
      PropertyID: { type: coda.ValueType.String },
      Address: { type: coda.ValueType.String },
      Owner: { type: coda.ValueType.String },
      TaxInfo: { type: coda.ValueType.String },
    },
  },
  examples: [
    {
      params: [
        'John Doe',
        'https://services6.arcgis.com/example/ArcGIS/rest/services/Parcels/FeatureServer/0',
      ],
      result: [
        {
          PropertyID: 'P-1001',
          Address: '123 Example St',
          Owner: 'John Doe',
          TaxInfo: '2024 Tax Record',
        },
      ],
    },
  ],
  execute: async function ([
    ownerName,
    serviceUrl = 'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services/Parcels_2024_WGS84/FeatureServer/0',
  ]): Promise<
    Array<{
      PropertyID: string;
      Address: string;
      Owner: string;
      TaxInfo: string;
    }>
  > {
    return rateLimiter.add(async () => {
      const normalizedOwnerName = requireNonEmptyString(ownerName, 'Owner name');
      const normalizedServiceUrl = requireNonEmptyString(
        serviceUrl,
        'Service URL',
      );
      const cacheKey = `ownership_lookup:${normalizedOwnerName}:${normalizedServiceUrl}`;
      const cachedResult = ownershipCache.get(cacheKey);
      if (cachedResult) {
        return cachedResult;
      }

      const url = `${normalizedServiceUrl}/query`;
      const whereClause = `OWNER_NAME LIKE '%${escapeArcGisSqlString(normalizedOwnerName)}%'`;
      const options: IRequestOptions = {
        httpMethod: 'GET',
        params: {
          f: 'json',
          where: whereClause,
          outFields: 'PROPERTY_ID,ADDRESS,OWNER_NAME,TAX_INFO',
          returnGeometry: 'false',
        },
        headers: {
          'User-Agent': 'CodaPack/1.0',
        },
      };

      try {
        const response = await request(url, options);
        if (!response.features) {
          throw new coda.UserVisibleError('No ownership records found.');
        }

        interface OwnershipFeature {
          attributes: {
            PROPERTY_ID: string;
            ADDRESS: string;
            OWNER_NAME: string;
            TAX_INFO: string;
          };
        }

        const result = response.features.map((feature: OwnershipFeature) => ({
          PropertyID: feature.attributes.PROPERTY_ID,
          Address: feature.attributes.ADDRESS,
          Owner: feature.attributes.OWNER_NAME,
          TaxInfo: feature.attributes.TAX_INFO,
        }));

        ownershipCache.set(cacheKey, result);
        return result;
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
            `Error performing ownership lookup: ${err.message || String(error)}`,
          );
        }
      }
    });
  },
});

/**
 * Formula: RangeAnalysis
 * Description: Analyze the range of a numeric field in a service.
 */
pack.addFormula({
  name: 'RangeAnalysis',
  description: 'Analyze the range of a numeric field in a service.',
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'serviceUrl',
      description: 'The REST URL of the ArcGIS service.',
      examples: ['https://.../FeatureServer/0'],
    }),
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'fieldName',
      description: 'Name of the numeric field to analyze.',
      examples: ['AREA', 'POPULATION'],
    }),
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'minValue',
      description: 'Minimum value for the range.',
      examples: [0],
    }),
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'maxValue',
      description: 'Maximum value for the range.',
      examples: [1000],
    }),
  ],
  resultType: coda.ValueType.Object,
  schema: rangeAnalysisSchema,
  examples: [
    {
      params: [
        'https://services6.arcgis.com/example/ArcGIS/rest/services/Parcels/FeatureServer/0',
        'AREA',
        0,
        1000,
      ],
      result: {
        rangeMin: 0,
        rangeMax: 1000,
        count: 25,
        percentage: 12.5,
      },
    },
  ],
  execute: async function ([
    serviceUrl,
    fieldName,
    minValue,
    maxValue,
  ]): Promise<{
    rangeMin: number;
    rangeMax: number;
    count: number;
    percentage: number;
  }> {
    return rateLimiter.add(async () => {
      const normalizedServiceUrl = requireNonEmptyString(
        serviceUrl,
        'Service URL',
      );
      const normalizedFieldName = requireNonEmptyString(fieldName, 'Field name');
      if (!Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
        throw new coda.UserVisibleError('Range values must be valid numbers.');
      }
      if (minValue > maxValue) {
        throw new coda.UserVisibleError(
          'Minimum value cannot be greater than maximum value.',
        );
      }

      const cacheKey = `range_analysis:${normalizedServiceUrl}:${normalizedFieldName}:${minValue}:${maxValue}`;
      const cachedResult = rangeAnalysisCache.get(cacheKey);
      if (cachedResult) {
        return cachedResult;
      }

      // Query for features in the range
      const url = `${normalizedServiceUrl}/query`;
      const whereClause = `${normalizedFieldName} >= ${minValue} AND ${normalizedFieldName} <= ${maxValue}`;
      const options: IRequestOptions = {
        httpMethod: 'GET',
        params: {
          f: 'json',
          where: whereClause,
          outFields: normalizedFieldName,
          returnGeometry: 'false',
          returnCountOnly: 'true',
        },
        headers: {
          'User-Agent': 'CodaPack/1.0',
        },
      };

      try {
        const totalOptions = { ...options };
        totalOptions.params = {
          ...totalOptions.params,
          where: '1=1',
        };

        const [rangeResponse, totalResponse] = await Promise.all([
          request(url, options),
          request(url, totalOptions),
        ]);

        const rangeCount = rangeResponse.count || 0;
        const totalCount = totalResponse.count || 1;

        const result = {
          rangeMin: minValue,
          rangeMax: maxValue,
          count: rangeCount,
          percentage: (rangeCount / totalCount) * 100,
        };

        // Cache the result by converting to the expected format
        rangeAnalysisCache.set(cacheKey, result);
        return result;
      } catch (error: unknown) {
        const err = error as Error;
        throw new coda.UserVisibleError(
          `Error performing range analysis: ${err.message || String(error)}`,
        );
      }
    });
  },
});

/**
 * Formula: CalculateDistance
 * Description: Calculate distance between two geographic points.
 */
pack.addFormula({
  name: 'CalculateDistance',
  description: 'Calculate distance between two geographic points in miles.',
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'lat1',
      description: 'Latitude of the first point.',
      examples: [47.6062],
    }),
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'lon1',
      description: 'Longitude of the first point.',
      examples: [-122.3321],
    }),
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'lat2',
      description: 'Latitude of the second point.',
      examples: [40.7128],
    }),
    coda.makeParameter({
      type: coda.ParameterType.Number,
      name: 'lon2',
      description: 'Longitude of the second point.',
      examples: [-74.006],
    }),
  ],
  resultType: coda.ValueType.Number,
  execute: async function ([lat1, lon1, lat2, lon2]): Promise<number> {
    const point1 = {
      latitude: requireCoordinate(lat1, 'Latitude 1', -90, 90),
      longitude: requireCoordinate(lon1, 'Longitude 1', -180, 180),
    };
    const point2 = {
      latitude: requireCoordinate(lat2, 'Latitude 2', -90, 90),
      longitude: requireCoordinate(lon2, 'Longitude 2', -180, 180),
    };
    return SpatialOperations.calculateDistance(point1, point2);
  },
});

/**
 * Formula: ListAllArcGISServices
 * Description: List all discovered ArcGIS services from the base URL.
 */
pack.addFormula({
  name: 'ListAllArcGISServices',
  description: 'List all discovered ArcGIS services from the base URL.',
  parameters: [
    coda.makeParameter({
      type: coda.ParameterType.String,
      name: 'baseUrl',
      description: 'Base URL of the ArcGIS REST Services Directory.',
      optional: true,
      examples: [
        'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services',
      ],
    }),
  ],
  resultType: coda.ValueType.Array,
  items: FeatureServiceSchema,
  execute: async function (
    [
      baseUrl = 'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services',
    ],
    context: coda.ExecutionContext,
  ): Promise<Service[]> {
    return await discoverServices(
      context,
      requireNonEmptyString(baseUrl, 'Base URL'),
    );
  },
});

/**
 * Export the pack
 */
export default pack;
