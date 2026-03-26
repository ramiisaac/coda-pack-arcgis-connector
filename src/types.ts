import { Feature, Geometry, GeoJsonProperties } from 'geojson';

/**
 * Represents an ArcGIS Service
 */
export interface Service {
  serviceId: string;
  name: string;
  type: string;
  url: string;
}

/**
 * Represents a Feature within a Service
 */
export interface ServiceFeature {
  ObjectID: number;
  Name: string;
  Description: string;
  Latitude: number | null;
  Longitude: number | null;
  Properties: string;
}

/**
 * Raw Service Data from ArcGIS
 */
export interface RawService {
  name?: string;
  type?: string;
  url?: string;
}

/**
 * Represents a Feature from ArcGIS
 */
export interface ArcGISFeature
  extends Omit<Feature<Geometry | null, GeoJsonProperties>, 'properties'> {
  attributes: Record<string, unknown>;
  geometry: Geometry | null;
}

export interface ArcGISField {
  name: string;
  type: string;
  alias?: string;
}

export interface ArcGISErrorResponse {
  error?: {
    message?: string;
  };
}

export interface ArcGISQueryResponse extends ArcGISErrorResponse {
  features?: ArcGISFeature[];
  fields?: ArcGISField[];
  displayField?: string;
  count?: number;
}

export interface ArcGISServicesResponse extends ArcGISErrorResponse {
  services?: RawService[];
}

/**
 * Represents the result of Range Analysis
 */
export interface RangeAnalysis {
  rangeMin: number;
  rangeMax: number;
  count: number;
  percentage: number;
}

/**
 * Represents the result of Statistics Analysis
 */
export interface StatisticsResult {
  category: string;
  count: number;
  sum: number;
  avg: number;
  percentage: number;
}
