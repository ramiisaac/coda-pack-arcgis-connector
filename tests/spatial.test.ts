import { SpatialOperations, SpatialPoint } from '../src/spatial';

describe('SpatialOperations', () => {
  describe('calculateDistance', () => {
    it('should calculate distance between two points', () => {
      const point1: SpatialPoint = { latitude: 40, longitude: -74 };
      const point2: SpatialPoint = { latitude: 34, longitude: -118 };
      const distance = SpatialOperations.calculateDistance(point1, point2);
      expect(distance).toBeCloseTo(2435.9, 1); // Approximate distance in miles
    });
  });

  describe('createBuffer', () => {
    it('should create a buffer polygon around a point', () => {
      const point: SpatialPoint = { latitude: 40, longitude: -74 };
      const radius = 10; // miles
      const buffer = SpatialOperations.createBuffer(point, radius);
      expect(buffer.type).toBe('Feature');
      expect(buffer.geometry.type).toBe('Polygon');
    });
  });

  describe('isPointInPolygon', () => {
    it('should return true if point is inside polygon', () => {
      const point: SpatialPoint = { latitude: 40, longitude: -74 };
      const polygon = SpatialOperations.createBuffer(point, 10);
      const result = SpatialOperations.isPointInPolygon(point, polygon);
      expect(result).toBe(true);
    });

    it('should return false if point is outside polygon', () => {
      const point: SpatialPoint = { latitude: 50, longitude: -80 };
      const polygon = SpatialOperations.createBuffer(
        { latitude: 40, longitude: -74 },
        10,
      );
      const result = SpatialOperations.isPointInPolygon(point, polygon);
      expect(result).toBe(false);
    });
  });
});
