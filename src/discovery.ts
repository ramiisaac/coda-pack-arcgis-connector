import * as coda from '@codahq/packs-sdk';
import { PackDefinitionBuilder } from '@codahq/packs-sdk';
import { IRequestOptions, request } from '@esri/arcgis-rest-request';
import { GenericServiceFeatureSchema } from './schema';
import { ArcGISFeature, RawService, Service, ServiceFeature } from './types';
import { Cache } from './utils/cache';

const cache = new Cache<Service[]>();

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
  const cachedServices = cache.get(cacheKey);

  if (cachedServices) {
    return cachedServices;
  }

  try {
    const options: IRequestOptions = {
      httpMethod: 'GET',
      url,
      headers: {
        'User-Agent': 'CodaPack/1.0',
      },
    };

    const response = await request(url, options);

    if (!response.services) {
      throw new coda.UserVisibleError('No services found in the response.');
    }

    const services: Service[] = response.services.map(
      (service: RawService) => ({
        serviceId: `${service.name}_${service.type}`.replace(/\s+/g, '_'),
        name: service.name,
        type: service.type,
        url: `${baseUrl}/${service.name}/${service.type}`,
      }),
    );

    cache.set(cacheKey, services);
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
  const cachedFeatures = cache.get(cacheKey);

  if (cachedFeatures) {
    return cachedFeatures;
  }

  const options: IRequestOptions = {
    httpMethod: 'GET',
    url,
    params: {
      f: 'json',
      where: '1=1',
      outFields: '*',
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
        let latitude = null;
        let longitude = null;

        if (feature.geometry.type === 'Point') {
          longitude = feature.geometry.coordinates[0];
          latitude = feature.geometry.coordinates[1];
        }

        return {
          ObjectID: feature.attributes.OBJECTID,
          Name: feature.attributes.NAME,
          Description: feature.attributes.DESCRIPTION,
          Latitude: latitude,
          Longitude: longitude,
          Properties: JSON.stringify(feature.attributes),
        };
      },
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
        `Error fetching features: ${err.message || String(error)}`,
      );
    }
  }
}

/**
 * Creates dynamic sync tables for each discovered ArcGIS service.
 * @param pack - Coda Pack Definition Builder.
 * @param context - Coda Execution Context.
 * @param baseUrl - Base URL of the ArcGIS REST Services Directory.
 */
export async function createDynamicSyncTables(
  pack: PackDefinitionBuilder,
  context: coda.ExecutionContext,
  baseUrl: string,
): Promise<void> {
  const services = await discoverServices(context, baseUrl);

  for (const service of services) {
    const syncTableName = `${service.name.replace(/\s+/g, '')}Features`;
    const syncTableDescription = `Syncs features from the ${service.name} service.`;

    pack.addDynamicSyncTable({
      name: syncTableName,
      description: syncTableDescription,
      identityName: 'ServiceFeature',
      schema: GenericServiceFeatureSchema,
      formula: {
        name: `Sync${syncTableName}`,
        description: syncTableDescription,
        parameters: [
          coda.makeParameter({
            type: coda.ParameterType.String,
            name: 'serviceUrl',
            description: 'URL of the ArcGIS service.',
          }),
        ],
        execute: async function (
          [serviceUrl],
          context,
        ): Promise<{ result: ServiceFeature[] }> {
          const features = await fetchFeatures(context, serviceUrl);
          return { result: features };
        },
        listDynamicUrls: async function (
          context: coda.ExecutionContext,
          search: string,
        ) {
          const services = await discoverServices(context, baseUrl);
          return services
            .filter((service) =>
              service.name.toLowerCase().includes(search.toLowerCase()),
            )
            .map((service) => ({
              display: service.name,
              value: service.url,
            }));
        },
        getSchema: async function (
          context: coda.ExecutionContext,
          formulaContext: { sync: { serviceUrl: string } },
        ) {
          const serviceUrl = formulaContext.sync.serviceUrl;
          const metadataUrl = `${serviceUrl}?f=json`;

          const options: IRequestOptions = {
            httpMethod: 'GET',
            url: metadataUrl,
            headers: {
              'User-Agent': 'CodaPack/1.0',
            },
          };

          try {
            const response = await request(metadataUrl, options);
            if (!response.fields) {
              throw new coda.UserVisibleError(
                'No fields found in the service metadata.',
              );
            }

            interface FieldDefinition {
              type: string;
              name: string;
              alias?: string;
            }

            const properties: { [key: string]: coda.Schema } = {};
            response.fields.forEach((field: FieldDefinition) => {
              let fieldType: coda.ValueType;
              switch (field.type) {
                case 'esriFieldTypeOID':
                case 'esriFieldTypeInteger':
                case 'esriFieldTypeSmallInteger':
                case 'esriFieldTypeDouble':
                case 'esriFieldTypeSingle':
                  fieldType = coda.ValueType.Number;
                  break;
                case 'esriFieldTypeString':
                case 'esriFieldTypeDate':
                  fieldType = coda.ValueType.String;
                  break;
                case 'esriFieldTypeGeometry':
                  fieldType = coda.ValueType.Object;
                  break;
                default:
                  fieldType = coda.ValueType.String;
              }

              properties[field.name] = {
                type: fieldType,
                description: field.alias || field.name,
              };
            });

            return coda.makeObjectSchema({
              properties,
              displayProperty: response.displayField || 'OBJECTID',
              idProperty: 'OBJECTID',
            });
          } catch (error: unknown) {
            const err = error as Error;
            throw new coda.UserVisibleError(
              `Error fetching service metadata: ${err.message || String(error)}`,
            );
          }
        },
      },
    });
  }
}
