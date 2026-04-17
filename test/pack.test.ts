import { executeFormulaFromPackDef } from '@codahq/packs-sdk/dist/development';
import { request } from '@esri/arcgis-rest-request';
import { pack } from '../src/pack';

jest.mock('@esri/arcgis-rest-request', () => ({
  request: jest.fn(),
}));

const requestMock = request as jest.MockedFunction<typeof request>;

describe('Pack structure validation', () => {
  it('should have ArcGIS network access configured', () => {
    expect(pack.networkDomains).toContain('arcgis.com');
  });

  it('should expose the expected formulas', () => {
    const formulaNames = pack.formulas.map((formula) => formula.name);
    expect(formulaNames).toEqual(
      expect.arrayContaining([
        'QueryFeatures',
        'OwnershipLookup',
        'RangeAnalysis',
        'CalculateDistance',
        'ListAllArcGISServices',
      ]),
    );
  });

  it('should expose the AvailableServices sync table', () => {
    expect(pack.syncTables.map((table) => table.name)).toContain(
      'AvailableServices',
    );
  });
});

describe('QueryFeatures formula', () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it('returns normalized features with serialized properties', async () => {
    requestMock.mockResolvedValueOnce({
      features: [
        {
          attributes: {
            OBJECTID: 101,
            NAME: 'Parcel 101',
            DESCRIPTION: 'Corner lot',
            ZONE: 'R1',
          },
          geometry: {
            type: 'Point',
            coordinates: [-122.3321, 47.6062],
          },
        },
      ],
    } as never);

    const result = await executeFormulaFromPackDef(pack, 'QueryFeatures', [
      'https://services6.arcgis.com/example/FeatureServer/0',
      'OBJECTID,NAME,DESCRIPTION,ZONE',
      'OBJECTID > 100',
    ]);

    expect(result).toEqual([
      {
        ObjectID: 101,
        Name: 'Parcel 101',
        Description: 'Corner lot',
        Latitude: 47.6062,
        Longitude: -122.3321,
        Properties:
          '{"OBJECTID":101,"NAME":"Parcel 101","DESCRIPTION":"Corner lot","ZONE":"R1"}',
      },
    ]);
  });

  it('rejects a blank service URL before making a request', async () => {
    await expect(
      executeFormulaFromPackDef(pack, 'QueryFeatures', ['   ', '*', '1=1']),
    ).rejects.toThrow('Service URL is required.');

    expect(requestMock).not.toHaveBeenCalled();
  });
});

describe('OwnershipLookup formula', () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it('escapes apostrophes in owner names before querying', async () => {
    requestMock.mockResolvedValueOnce({
      features: [],
    } as never);

    await executeFormulaFromPackDef(pack, 'OwnershipLookup', [
      "O'Brien",
      'https://services6.arcgis.com/example/FeatureServer/0',
    ]);

    expect(requestMock).toHaveBeenCalledWith(
      'https://services6.arcgis.com/example/FeatureServer/0/query',
      expect.objectContaining({
        params: expect.objectContaining({
          where: "OWNER_NAME LIKE '%O''Brien%'",
        }),
      }),
    );
  });
});

describe('RangeAnalysis formula', () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it('rejects an inverted range before making requests', async () => {
    await expect(
      executeFormulaFromPackDef(pack, 'RangeAnalysis', [
        'https://services6.arcgis.com/example/FeatureServer/0',
        'AREA',
        10,
        5,
      ]),
    ).rejects.toThrow('Minimum value cannot be greater than maximum value.');

    expect(requestMock).not.toHaveBeenCalled();
  });
});

describe('CalculateDistance formula', () => {
  it('returns 0 for identical points', async () => {
    const result = await executeFormulaFromPackDef(pack, 'CalculateDistance', [
      47.6062,
      -122.3321,
      47.6062,
      -122.3321,
    ]);
    expect(result).toBeCloseTo(0, 5);
  });

  it('calculates distance between New York and Los Angeles', async () => {
    const result = await executeFormulaFromPackDef(pack, 'CalculateDistance', [
      40.7128,
      -74.006,
      34.0522,
      -118.2437,
    ]);
    expect(result).toBeGreaterThan(2400);
    expect(result).toBeLessThan(2500);
  });

  it('rejects invalid coordinates', async () => {
    await expect(
      executeFormulaFromPackDef(pack, 'CalculateDistance', [
        95,
        -122.3321,
        47.6062,
        -122.3321,
      ]),
    ).rejects.toThrow('Latitude 1 must be between -90 and 90.');
  });
});
