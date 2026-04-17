// Mock for the `geokdbush` package used by @turf/clusters-dbscan.
//
// `geokdbush` ships as ESM-only and depends on the ESM-only `kdbush`
// package. Jest's default CJS loader cannot parse either one. This pack's
// test suite does not exercise any great-circle nearest-neighbour search
// code paths, so exporting inert stubs keeps the import graph loadable
// without affecting test fidelity.
//
// If a future test needs real geokdbush behaviour, replace this mock with a
// proper ESM-aware Jest configuration (for example `@swc/jest` or an
// explicit `extensionsToTreatAsEsm` + `--experimental-vm-modules` setup).

interface GeoKDBushIndex {
  add(x: number, y: number): number;
  finish(): GeoKDBushIndex;
}

export function around(
  _index: GeoKDBushIndex,
  _lng: number,
  _lat: number,
  _maxResults?: number,
  _maxDistance?: number,
  _predicate?: (id: number) => boolean,
): number[] {
  return [];
}

export function distance(
  _lng1: number,
  _lat1: number,
  _lng2: number,
  _lat2: number,
): number {
  return 0;
}

export default {
  around,
  distance,
};
