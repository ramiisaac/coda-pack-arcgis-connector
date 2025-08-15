import { Feature, Geometry } from 'geojson';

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
export interface ArcGISFeature extends Feature {
  attributes: Record<string, unknown>;
  geometry: Geometry;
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
