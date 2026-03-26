// Mock for @codahq/packs-sdk — spread real exports so ValueType, ParameterType,
// makeParameter, etc. are available, while allowing specific overrides if needed.
jest.mock('@codahq/packs-sdk', () => ({
  ...jest.requireActual('@codahq/packs-sdk'),
}));
