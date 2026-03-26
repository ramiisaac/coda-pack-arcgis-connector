import { Point } from 'geojson';
import { ArcGISFeature, RawService, Service, ServiceFeature } from './types';

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

/**
 * Maps raw service data to the Service interface.
 * @param service - The raw service data.
 * @returns A Service object.
 */
export function mapServiceData(service: RawService): Service {
  const name = service.name ?? '';
  const type = service.type ?? '';

  return {
    serviceId: `${name}_${type}`.replace(/\s+/g, '_'),
    name,
    type,
    url: service.url ?? '',
  };
}

/**
 * Maps raw feature data to the ServiceFeature interface.
 * @param feature - The raw feature data.
 * @returns A ServiceFeature object.
 */
export function mapFeatureData(feature: ArcGISFeature): ServiceFeature {
  const attrs = feature.attributes;
  let latitude: number | null = null;
  let longitude: number | null = null;

  if (feature.geometry?.type === 'Point') {
    const point = feature.geometry as Point;
    longitude = point.coordinates[0];
    latitude = point.coordinates[1];
  }

  return {
    ObjectID: asNumber(attrs.OBJECTID) ?? asNumber(attrs.ObjectID) ?? 0,
    Name: asString(attrs.NAME) || asString(attrs.Name) || asString(attrs.name),
    Description:
      asString(attrs.DESCRIPTION) ||
      asString(attrs.Description) ||
      asString(attrs.description),
    Latitude: latitude,
    Longitude: longitude,
    Properties: JSON.stringify(attrs),
  };
}
