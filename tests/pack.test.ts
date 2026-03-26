import { pack } from '../src/pack';
import { executeFormulaFromPackDef } from '@codahq/packs-sdk/dist/development';

describe('Pack structure validation', () => {
  it('should have a network domain configured', () => {
    expect(pack.networkDomains).toBeDefined();
    expect(pack.networkDomains).toContain('arcgis.com');
  });

  it('should have formulas defined', () => {
    expect(pack.formulas).toBeDefined();
    expect(pack.formulas.length).toBeGreaterThan(0);
  });

  it('should have sync tables defined', () => {
    expect(pack.syncTables).toBeDefined();
    expect(pack.syncTables.length).toBeGreaterThan(0);
  });

  it('should have the AvailableServices sync table', () => {
    const syncTableNames = pack.syncTables.map((st) => st.name);
    expect(syncTableNames).toContain('AvailableServices');
  });

  it('should have expected formula names', () => {
    const formulaNames = pack.formulas.map((f) => f.name);
    expect(formulaNames).toContain('QueryFeatures');
    expect(formulaNames).toContain('OwnershipLookup');
    expect(formulaNames).toContain('RangeAnalysis');
    expect(formulaNames).toContain('CalculateDistance');
    expect(formulaNames).toContain('ListAllArcGISServices');
  });

  it('all formulas should have required properties', () => {
    pack.formulas.forEach((formula) => {
      expect(formula.name).toBeDefined();
      expect(typeof formula.name).toBe('string');
      expect(formula.description).toBeDefined();
      expect(typeof formula.description).toBe('string');
      expect(formula.parameters).toBeDefined();
      expect(Array.isArray(formula.parameters)).toBe(true);
      expect(formula.execute).toBeDefined();
      expect(typeof formula.execute).toBe('function');
    });
  });

  it('all sync tables should have required properties', () => {
    pack.syncTables.forEach((syncTable) => {
      expect(syncTable.name).toBeDefined();
      expect(typeof syncTable.name).toBe('string');
      expect(syncTable.description).toBeDefined();
      expect(typeof syncTable.description).toBe('string');
      expect(syncTable.schema).toBeDefined();
    });
  });
});

describe('CalculateDistance formula', () => {
  // Known reference distances (haversine, in miles):
  // New York (40.7128, -74.0060) to Los Angeles (34.0522, -118.2437) ≈ 2,451 miles
  // Seattle (47.6062, -122.3321) to New York (40.7128, -74.0060) ≈ 2,402 miles
  // Same point to same point = 0 miles

  it('should return 0 for identical points', async () => {
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [47.6062, -122.3321, 47.6062, -122.3321],
    );
    expect(result).toBeCloseTo(0, 5);
  });

  it('should calculate distance between New York and Los Angeles', async () => {
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [40.7128, -74.006, 34.0522, -118.2437],
    );
    // Haversine distance ≈ 2,446–2,451 miles depending on implementation
    expect(result).toBeGreaterThan(2400);
    expect(result).toBeLessThan(2500);
  });

  it('should calculate distance between Seattle and New York', async () => {
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [47.6062, -122.3321, 40.7128, -74.006],
    );
    // Haversine distance ≈ 2,402–2,408 miles
    expect(result).toBeGreaterThan(2350);
    expect(result).toBeLessThan(2450);
  });

  it('should be symmetric (A→B equals B→A)', async () => {
    const distAB = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [47.6062, -122.3321, 40.7128, -74.006],
    );
    const distBA = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [40.7128, -74.006, 47.6062, -122.3321],
    );
    expect(distAB).toBeCloseTo(distBA, 5);
  });

  it('should calculate short distances correctly', async () => {
    // Two nearby points in Seattle (~1 mile apart)
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [47.6062, -122.3321, 47.6205, -122.3493],
    );
    expect(result).toBeGreaterThan(0.5);
    expect(result).toBeLessThan(2);
  });

  it('should return a positive number', async () => {
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [0, 0, 1, 1],
    );
    expect(result).toBeGreaterThan(0);
  });

  it('should handle cross-hemisphere distances', async () => {
    // London (51.5074, -0.1278) to Sydney (-33.8688, 151.2093) ≈ 10,553 miles
    const result = await executeFormulaFromPackDef(
      pack,
      'CalculateDistance',
      [51.5074, -0.1278, -33.8688, 151.2093],
    );
    expect(result).toBeGreaterThan(10000);
    expect(result).toBeLessThan(11000);
  });
});
