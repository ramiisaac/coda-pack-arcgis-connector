import * as coda from '@codahq/packs-sdk';

/**
 * Schema for Service Features
 */
export const ServiceFeatureSchema = coda.makeObjectSchema({
  properties: {
    ObjectID: {
      type: coda.ValueType.Number,
      description: 'Unique identifier for the feature.',
      required: true,
    },
    Name: {
      type: coda.ValueType.String,
      description: 'Name of the feature.',
      required: true,
    },
    Description: {
      type: coda.ValueType.String,
      description: 'Description of the feature.',
    },
    Latitude: {
      type: coda.ValueType.Number,
      description: 'Latitude coordinate.',
    },
    Longitude: {
      type: coda.ValueType.Number,
      description: 'Longitude coordinate.',
    },
    Properties: {
      type: coda.ValueType.String,
      description: 'Additional properties serialized as JSON.',
    },
  },
  displayProperty: 'Name',
  idProperty: 'ObjectID',
  featuredProperties: ['ObjectID', 'Name', 'Description'],
});

/**
 * Schema for Available Services
 */
export const FeatureServiceSchema = coda.makeObjectSchema({
  properties: {
    serviceId: {
      type: coda.ValueType.String,
      description: 'Unique identifier for the service.',
      required: true,
    },
    name: {
      type: coda.ValueType.String,
      description: 'Name of the ArcGIS service.',
      required: true,
    },
    type: {
      type: coda.ValueType.String,
      description: 'Type of the service (e.g., FeatureServer).',
    },
    url: {
      type: coda.ValueType.String,
      description: 'The REST URL of the service.',
    },
  },
  displayProperty: 'name',
  idProperty: 'serviceId',
  featuredProperties: ['name', 'type', 'url'],
});

/**
 * Schema for RangeAnalysis Formula
 */
export const rangeAnalysisSchema = coda.makeObjectSchema({
  type: coda.ValueType.Object,
  properties: {
    rangeMin: {
      type: coda.ValueType.Number,
      description: 'Minimum value of the range.',
    },
    rangeMax: {
      type: coda.ValueType.Number,
      description: 'Maximum value of the range.',
    },
    count: {
      type: coda.ValueType.Number,
      description: 'Number of records within the range.',
    },
    percentage: {
      type: coda.ValueType.Number,
      description: 'Percentage of records within the range.',
    },
  },
  displayProperty: 'rangeMin',
  featuredProperties: ['rangeMin', 'rangeMax', 'count', 'percentage'],
});

/**
 * Schema for StatisticsResult Formula
 */
export const statisticsResultSchema = coda.makeObjectSchema({
  type: coda.ValueType.Object,
  properties: {
    category: {
      type: coda.ValueType.String,
      description: 'Category of the statistic.',
    },
    count: {
      type: coda.ValueType.Number,
      description: 'Number of records in the category.',
    },
    sum: {
      type: coda.ValueType.Number,
      description: 'Sum of values in the category.',
    },
    avg: {
      type: coda.ValueType.Number,
      description: 'Average value in the category.',
    },
    percentage: {
      type: coda.ValueType.Number,
      description: 'Percentage of records in the category.',
    },
  },
  displayProperty: 'category',
  featuredProperties: ['category', 'count', 'sum', 'avg', 'percentage'],
});

/**
 * Schema for OwnershipLookup Formula
 */
export const ownershipLookupSchema = coda.makeObjectSchema({
  type: coda.ValueType.Object,
  properties: {
    PropertyID: {
      type: coda.ValueType.String,
      description: 'Unique identifier for the property.',
    },
    Address: {
      type: coda.ValueType.String,
      description: 'Property address.',
    },
    Owner: {
      type: coda.ValueType.String,
      description: 'Name of the owner.',
    },
    TaxInfo: {
      type: coda.ValueType.String,
      description: 'Tax assessment information.',
    },
  },
  displayProperty: 'Address',
  featuredProperties: ['PropertyID', 'Address', 'Owner', 'TaxInfo'],
});

/**
 * Generic Schema for Service Features
 */
export const GenericServiceFeatureSchema = coda.makeObjectSchema({
  properties: {
    ObjectID: {
      type: coda.ValueType.Number,
      description: 'Unique identifier for the feature.',
      required: true,
    },
    Name: {
      type: coda.ValueType.String,
      description: 'Name of the feature.',
    },
    Description: {
      type: coda.ValueType.String,
      description: 'Description of the feature.',
    },
    Latitude: {
      type: coda.ValueType.Number,
      description: 'Latitude coordinate.',
    },
    Longitude: {
      type: coda.ValueType.Number,
      description: 'Longitude coordinate.',
    },
    Properties: {
      type: coda.ValueType.String,
      description: 'Additional properties serialized as JSON.',
    },
  },
  displayProperty: 'Name',
  idProperty: 'ObjectID',
  featuredProperties: ['ObjectID', 'Name', 'Description'],
});
