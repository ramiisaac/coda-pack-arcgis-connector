import * as turf from '@turf/turf';
import { Feature, Polygon } from 'geojson';

/**
 * SpatialPoint interface representing a geographic point.
 */
export interface SpatialPoint {
  latitude: number;
  longitude: number;
}

/**
 * SpatialOperations class providing spatial calculation methods.
 */
export class SpatialOperations {
  /**
   * Calculates the distance between two geographic points in miles.
   * @param point1 - First geographic point.
   * @param point2 - Second geographic point.
   * @returns Distance in miles.
   */
  static calculateDistance(point1: SpatialPoint, point2: SpatialPoint): number {
    const from = turf.point([point1.longitude, point1.latitude]);
    const to = turf.point([point2.longitude, point2.latitude]);
    const distance = turf.distance(from, to, { units: 'miles' });
    return distance;
  }

  /**
   * Creates a buffer polygon around a geographic point.
   * @param point - The center point.
   * @param radius - Radius in miles.
   * @returns A GeoJSON Polygon.
   */
  static createBuffer(point: SpatialPoint, radius: number): Feature<Polygon> {
    const center = turf.point([point.longitude, point.latitude]);
    const buffered = turf.buffer(center, radius, { units: 'miles' });
    return buffered as Feature<Polygon>;
  }

  /**
   * Checks if a point is within a polygon.
   * @param point - The point to check.
   * @param polygon - The polygon.
   * @returns Boolean indicating if the point is within the polygon.
   */
  static isPointInPolygon(
    point: SpatialPoint,
    polygon: Feature<Polygon>,
  ): boolean {
    const pt = turf.point([point.longitude, point.latitude]);
    return turf.booleanPointInPolygon(pt, polygon);
  }
}
