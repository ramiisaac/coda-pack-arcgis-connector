// Mock for @codahq/packs-sdk
jest.mock('@codahq/packs-sdk', () => ({
  UserVisibleError: class UserVisibleError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'UserVisibleError';
    }
  },
}));

// Mock for @turf/turf
jest.mock('@turf/turf', () => ({
  point: jest.fn(),
  distance: jest.fn(),
  buffer: jest.fn(),
  booleanPointInPolygon: jest.fn(),
}));
