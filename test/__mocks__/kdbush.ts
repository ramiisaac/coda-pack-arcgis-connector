// Mock for the `kdbush` package used by @turf/clusters-dbscan.
//
// `kdbush` ships as ESM-only (`export default class KDBush`), which Jest's
// default CJS loader cannot parse. This pack's test suite does not exercise
// any dbscan-clustering code paths, so replacing the class with an inert
// stub keeps the import graph loadable without affecting test fidelity.
//
// If a future test needs real clustering, replace this mock with a proper
// ESM-aware Jest configuration (for example `@swc/jest` or an explicit
// `extensionsToTreatAsEsm` + `--experimental-vm-modules` setup).

export default class KDBush {
  constructor(
    _numItems: number,
    _nodeSize?: number,
    _ArrayType?: unknown,
  ) {}

  add(_x: number, _y: number): number {
    return 0;
  }

  finish(): this {
    return this;
  }

  range(
    _minX: number,
    _minY: number,
    _maxX: number,
    _maxY: number,
  ): number[] {
    return [];
  }

  within(_x: number, _y: number, _radius: number): number[] {
    return [];
  }
}
