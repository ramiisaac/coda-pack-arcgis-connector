import { Point } from 'geojson';
import { ArcGISFeature, RawService, Service, ServiceFeature } from './types';

/**
 * Maps raw service data to the Service interface.
 * @param service - The raw service data.
 * @returns A Service object.
 */
export function mapServiceData(service: RawService): Service {
  return {
    serviceId: `${service.name || ''}_${service.type || ''}`.replace(
      /\s+/g,
      '_',
    ),
    name: service.name || '',
    type: service.type || '',
    url: service.url || '',
  };
}

/**
 * Maps raw feature data to the ServiceFeature interface.
 * @param feature - The raw feature data.
 * @returns A ServiceFeature object.
 */
export function mapFeatureData(feature: ArcGISFeature): ServiceFeature {
  const attrs = feature.attributes;
  let latitude = null;
  let longitude = null;

  if (feature.geometry?.type === 'Point') {
    latitude = (feature.geometry as Point).coordinates[1];
    longitude = (feature.geometry as Point).coordinates[0];
  }

  return {
    ObjectID: attrs.OBJECTID || attrs.ObjectID || null,
    Name: attrs.NAME || attrs.Name || attrs.name || '',
    Description:
      attrs.DESCRIPTION || attrs.Description || attrs.description || '',
    Latitude: latitude,
    Longitude: longitude,
    Properties: JSON.stringify(attrs),
  };
}
