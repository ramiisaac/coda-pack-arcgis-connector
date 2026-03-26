import * as turf from '@turf/turf';
import { Feature, FeatureCollection, Point, Polygon } from 'geojson';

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
  private static toPoint(point: SpatialPoint): Feature<Point> {
    return turf.point([point.longitude, point.latitude]);
  }

  /**
   * Calculates the distance between two geographic points in miles.
   * @param point1 - First geographic point.
   * @param point2 - Second geographic point.
   * @returns Distance in miles.
   */
  static calculateDistance(point1: SpatialPoint, point2: SpatialPoint): number {
    const from = this.toPoint(point1);
    const to = this.toPoint(point2);
    return turf.distance(from, to, { units: 'miles' });
  }

  /**
   * Calculates the bearing between two geographic points in degrees.
   * @param point1 - First geographic point.
   * @param point2 - Second geographic point.
   * @returns Bearing in degrees.
   */
  static calculateBearing(point1: SpatialPoint, point2: SpatialPoint): number {
    const from = this.toPoint(point1);
    const to = this.toPoint(point2);
    return turf.bearing(from, to);
  }

  /**
   * Creates a buffer polygon around a geographic point.
   * @param point - The center point.
   * @param radius - Radius in miles.
   * @returns A GeoJSON Polygon.
   */
  static createBuffer(point: SpatialPoint, radius: number): Feature<Polygon> {
    const center = this.toPoint(point);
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
    const pt = this.toPoint(point);
    return turf.booleanPointInPolygon(pt, polygon);
  }

  /**
   * Finds features that intersect a radius around a point.
   * Point features are filtered by distance; polygon features are checked by containment.
   * @param point - Center point.
   * @param features - Features to test.
   * @param radiusMiles - Search radius in miles.
   * @returns Matching features.
   */
  static async findIntersectingFeatures(
    point: SpatialPoint,
    features: FeatureCollection,
    radiusMiles: number,
  ): Promise<Feature[]> {
    const results: Feature[] = [];

    for (const feature of features.features) {
      if (feature.geometry.type === 'Point') {
        const [longitude, latitude] = feature.geometry.coordinates;
        const distance = this.calculateDistance(point, { latitude, longitude });
        if (distance <= radiusMiles) {
          results.push(feature);
        }
      } else if (feature.geometry.type === 'Polygon') {
        if (this.isPointInPolygon(point, feature as Feature<Polygon>)) {
          results.push(feature);
        }
      }
    }

    return results;
  }

  /**
   * Calculates distances from a center point to multiple points.
   * @param points - Points to measure.
   * @param center - Center point.
   * @returns Array of distances in miles.
   */
  static batchCalculateDistances(
    points: SpatialPoint[],
    center: SpatialPoint,
  ): number[] {
    return points.map((point) => this.calculateDistance(point, center));
  }
}
