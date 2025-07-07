import * as coda from '@codahq/packs-sdk';
import { IRequestOptions, request } from '@esri/arcgis-rest-request';
import { discoverServices } from './discovery';
import { FeatureServiceSchema, GenericServiceFeatureSchema } from './schema';
import { Service, ServiceFeature, ArcGISFeature } from './types';
import { Cache } from './utils/cache';
import { RateLimiter } from './utils/rateLimiter';

export const pack = coda.newPack();

// Add network domain to allow requests to ArcGIS servers
pack.addNetworkDomain('arcgis.com');

// Set up rate limiting (5 requests per second)
const rateLimiter = new RateLimiter(5);

// Set up caching (5 minutes)
const cache = new Cache<ServiceFeature[]>(300000);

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
  execute: async function (
    [serviceUrl, fields = '*', where = '1=1'],
    _context: coda.ExecutionContext,
  ): Promise<ServiceFeature[]> {
    return rateLimiter.add(async () => {
      const cacheKey = `query_features:${serviceUrl}:${fields}:${where}`;
      const cachedResult = cache.get(cacheKey);
      if (cachedResult) {
        return cachedResult;
      }

      const url = `${serviceUrl}/query`;
      const options: IRequestOptions = {
        httpMethod: 'GET',
        url,
        params: {
          f: 'json',
          outFields: fields,
          where: where,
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
          (feature: ArcGISFeature) => ({
            ObjectID: feature.attributes.OBJECTID,
            Name: feature.attributes.NAME,
            Description: feature.attributes.DESCRIPTION,
            Latitude: feature.geometry?.y,
            Longitude: feature.geometry?.x,
            Properties: JSON.stringify(feature.attributes),
          }),
        );

        cache.set(cacheKey, features);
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
  execute: async function (
    [
      ownerName,
      serviceUrl = 'https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services/Parcels_2024_WGS84/FeatureServer/0',
    ],
    _context: coda.ExecutionContext,
  ): Promise<
    Array<{
      PropertyID: string;
      Address: string;
      Owner: string;
      TaxInfo: string;
    }>
  > {
    return rateLimiter.add(async () => {
      const cacheKey = `ownership_lookup:${ownerName}:${serviceUrl}`;
      const cachedResult = cache.get(cacheKey);
      if (cachedResult) {
        return cachedResult;
      }

      const url = `${serviceUrl}/query`;
      const whereClause = `OWNER_NAME LIKE '%${ownerName}%'`;
      const options: IRequestOptions = {
        httpMethod: 'GET',
        url,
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

        cache.set(cacheKey, result);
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
 * Export the pack
 */
export default pack;
