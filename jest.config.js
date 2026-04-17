module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/test/jest.setup.ts'],
  testMatch: ['<rootDir>/test/**/*.test.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // kdbush ships as ESM-only and is pulled in transitively by
    // @turf/clusters-dbscan. None of this pack's tests exercise dbscan
    // clustering; mock the class to a no-op so Jest's CJS loader does not
    // choke on its ESM `export default class KDBush`.
    '^kdbush$': '<rootDir>/test/__mocks__/kdbush.ts',
    '^geokdbush$': '<rootDir>/test/__mocks__/geokdbush.ts',
  },
  moduleDirectories: ['node_modules', 'src'],
  extensionsToTreatAsEsm: [],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: false,
        diagnostics: false,
        isolatedModules: true,
      },
    ],
  },
  // Transform @turf/* and @esri/* packages so their bundled TypeScript/ESM
  // sources are compiled by ts-jest before Jest's CJS loader sees them.
  // kdbush and geokdbush are ESM-only and are not worth transforming
  // piecemeal; they are stubbed via moduleNameMapper above because no tests
  // exercise the clustering code paths that depend on them.
  transformIgnorePatterns: ['/node_modules/(?!(@turf|@esri)/)'],
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
  testTimeout: 30000,
};
