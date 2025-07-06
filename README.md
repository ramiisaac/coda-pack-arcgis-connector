# ArcGIS Services Directory Pack for Coda

A comprehensive Coda Pack that provides access to Washington State county's GIS services through ArcGIS REST APIs. This pack enables users to query, analyze, and visualize geographic data directly within their Coda documents.

## Features

### Sync Tables

- **AvailableServices**
  - Lists all available ArcGIS services in the specified GIS directory.
- **ServiceFeatures**
  - Lists features from a specific ArcGIS service with detailed attributes.
- **IncrementalServiceFeatures**
  - Incrementally syncs new or updated features from ArcGIS services.

### Formulas

- **QueryFeatures**
  - Query features with custom field selection and filtering.
- **OwnershipLookup**
  - List all properties owned by an individual.
- **RangeAnalysis**
  - Analyze the range of a numeric field.
- **TemporalAnalysis**
  - Analyze data over a specified time unit (YEAR, MONTH, DOW).
- **FindNearest**
  - Find nearest features from another service.
- **GetParcelInfo**
  - Retrieve parcel information by PIN or address.
- **CalculateDistance**
  - Calculate distance between two geographic points.
- **ListFeatureLayers**
  - List all layers within a specified Feature Service.
- **ListAllArcGISServices**
  - List all discovered ArcGIS services from the base URL.

### Utilities

- **Rate Limiter**
  - Controls the rate of API requests to adhere to rate limits.
- **Cache**
  - Caches responses to minimize redundant API calls.
- **Spatial Operations**
  - Provides spatial calculations and analyses using Turf.js and RBush.

## Data Source

All data is provided by the respective county through their ArcGIS REST Services:

- **Base URL:** `https://services6.arcgis.com/z6WYi9VRHfgwgtyW/ArcGIS/rest/services`
- **Data updates** follow county schedules.
- **Usage** is subject to county terms of service.

## Installation

1. Clone the repository: `bash
git clone https://github.com/your-username/arcgis_services_directory.git`
2. Navigate to the project directory: `bash
cd arcgis_services_directory`
3. Install dependencies: `bash
yarn install`
4. Build the project: `bash
yarn build`
5. Run tests: `bash
yarn test`
6. Deploy the pack to Coda: `bash
coda deploy`

## Contributing

Contributions are welcome! Please fork the repository and submit a pull request for any enhancements or bug fixes.

## License

This pack is provided as-is under standard Coda Pack terms. Data usage is subject to Snohomish County and King County terms and conditions.
