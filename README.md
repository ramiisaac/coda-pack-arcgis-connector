# Coda ArcGIS Services Directory Pack I

A comprehensive Coda Pack for ArcGIS Services Directory integration with spatial data analysis and discovery capabilities. This pack enables users to query, analyze, and visualize geographic data from ArcGIS REST services directly within their Coda documents.

## Features

- **Service Discovery**: Automatically discover and catalog available ArcGIS services
- **Dynamic Sync Tables**: Create sync tables for any discovered ArcGIS feature service
- **Spatial Analysis**: Perform geographic calculations and spatial queries
- **Property Lookup**: Search properties by ownership, location, or attributes
- **Statistical Analysis**: Calculate ranges, statistics, and temporal patterns
- **Performance Optimization**: Built-in rate limiting and caching for efficient API usage
- **Type Safety**: Full TypeScript implementation with comprehensive error handling

## Installation

1. In your Coda document, click "Packs" in the left sidebar
2. Search for "ArcGIS Services Directory" or install this pack directly
3. Click "Install"
4. No authentication required - uses public ArcGIS REST services

## Sync Tables

### AvailableServices

Discover and catalog all available ArcGIS services from a specified directory.

**Configuration:**

- `baseUrl` (required): Base URL of the ArcGIS services directory
- `maxResults` (optional): Maximum number of services to discover (default: 100)

**Available Columns:**

- **Service Name**: Name of the ArcGIS service
- **Service URL**: Direct URL to the service endpoint
- **Service Type**: Type of service (FeatureServer, MapServer, etc.)
- **Description**: Service description if available
- **Last Modified**: When the service was last updated

### ServiceFeatures

Dynamic sync tables are automatically created for each discovered feature service, allowing you to sync actual geographic data.

**Dynamic Configuration:**

- Service-specific parameters based on the selected feature service
- Field selection and filtering options
- Spatial extent limitations
- Custom WHERE clauses for data filtering

## Formulas

### QueryFeatures

Execute custom queries against ArcGIS feature services with field selection and filtering.

**Syntax:**

```
QueryFeatures(serviceUrl, [whereClause], [outFields], [maxRecords])
```

**Parameters:**

- `serviceUrl` (required): URL of the ArcGIS feature service
- `whereClause` (optional): SQL WHERE clause for filtering (default: "1=1")
- `outFields` (optional): Comma-separated list of fields to return (default: "*")
- `maxRecords` (optional): Maximum number of records to return (default: 1000)

**Example:**

```
QueryFeatures("https://services.arcgis.com/service/FeatureServer/0", "COUNTY='King'", "PARCEL_ID,OWNER_NAME", 500)
```

### OwnershipLookup

Search for all properties owned by a specific individual or entity.

**Syntax:**

```
OwnershipLookup(serviceUrl, ownerName, [exactMatch])
```

**Parameters:**

- `serviceUrl` (required): URL of the parcel or property feature service
- `ownerName` (required): Name of the property owner to search for
- `exactMatch` (optional): Whether to require exact name matching (default: false)

**Example:**

```
OwnershipLookup("https://services.arcgis.com/parcels/FeatureServer/0", "John Smith")
```

### RangeAnalysis

Analyze the range and distribution of numeric fields in a feature service.

**Syntax:**

```
RangeAnalysis(serviceUrl, fieldName, [whereClause])
```

**Parameters:**

- `serviceUrl` (required): URL of the ArcGIS feature service
- `fieldName` (required): Name of the numeric field to analyze
- `whereClause` (optional): SQL WHERE clause for filtering data

**Returns:** Object with min, max, mean, count, and standard deviation

**Example:**

```
RangeAnalysis("https://services.arcgis.com/service/FeatureServer/0", "ASSESSED_VALUE", "COUNTY='King'")
```

### CalculateDistance

Calculate the distance between two geographic points.

**Syntax:**

```
CalculateDistance(lat1, lon1, lat2, lon2, [units])
```

**Parameters:**

- `lat1` (required): Latitude of first point
- `lon1` (required): Longitude of first point
- `lat2` (required): Latitude of second point
- `lon2` (required): Longitude of second point
- `units` (optional): Distance units - "miles" (default), "kilometers", "feet"

**Example:**

```
CalculateDistance(47.6062, -122.3321, 47.6205, -122.3493, "miles")
// Returns distance between Seattle downtown and Space Needle
```

### ListAllArcGISServices

Discover and list all available services from an ArcGIS services directory.

**Syntax:**

```
ListAllArcGISServices(baseUrl, [serviceTypes])
```

**Parameters:**

- `baseUrl` (required): Base URL of the ArcGIS services directory
- `serviceTypes` (optional): Array of service types to filter by (e.g., ["FeatureServer", "MapServer"])

**Example:**

```
ListAllArcGISServices("https://services.arcgis.com/directory/rest/services", ["FeatureServer"])
```

## Use Cases

### Property Research and Analysis

Build comprehensive property databases by syncing parcel data and analyzing ownership patterns, assessed values, and geographic distributions.

### Geographic Data Integration

Integrate multiple ArcGIS services to create unified geographic datasets for spatial analysis and visualization.

### Real Estate Market Analysis

Analyze property values, ownership changes, and geographic trends using statistical functions and spatial queries.

### Municipal Planning

Access and analyze municipal GIS data for urban planning, zoning analysis, and infrastructure management.

### Emergency Response Planning

Utilize spatial analysis capabilities for emergency response planning and resource allocation based on geographic data.

### Environmental Analysis

Combine multiple environmental datasets to analyze patterns, trends, and spatial relationships.

## Advanced Features

### Performance Optimization

The pack includes built-in performance optimizations:

- **Rate Limiting**: Automatic throttling to respect API limits
- **Intelligent Caching**: Reduces redundant API calls and improves response times
- **Batch Processing**: Efficiently handles large datasets through pagination
- **Error Recovery**: Automatic retry logic for transient failures

### Spatial Operations

Leverages Turf.js and RBush for advanced spatial calculations:

- Distance calculations with multiple unit options
- Spatial indexing for efficient query performance
- Geographic coordinate system support
- Spatial relationship analysis

### Type Safety and Error Handling

- Full TypeScript implementation with comprehensive type definitions
- Detailed error messages with troubleshooting guidance
- Input validation and sanitization
- Graceful handling of API limitations and failures

## Technical Specifications

### Supported ArcGIS Versions

- ArcGIS Server 10.x and later
- ArcGIS Online services
- ArcGIS Enterprise deployments

### Data Format Support

- GeoJSON for geographic data exchange
- Standard ArcGIS REST JSON responses
- Spatial reference system transformation
- Multiple coordinate system support

### Performance Considerations

- Maximum 1000 records per formula execution (configurable)
- Built-in pagination for large datasets
- Efficient memory usage for spatial operations
- Optimized for Coda's execution environment

## Error Handling

### Common Error Scenarios

**"Service URL not accessible"**

- Verify the ArcGIS service URL is correct and publicly accessible
- Check that the service is not behind authentication
- Ensure the service endpoint returns valid JSON responses

**"Invalid WHERE clause"**

- Verify SQL syntax matches ArcGIS standards
- Check field names exist in the target feature service
- Use proper quote syntax for text values

**"Rate limit exceeded"**

- The pack automatically handles rate limiting
- Large queries may take longer due to throttling
- Consider reducing query scope or using filtering

**"Spatial calculation errors"**

- Verify coordinate values are within valid ranges
- Ensure latitude/longitude values are properly formatted
- Check that spatial reference systems are compatible

### Troubleshooting Tips

1. **Service Discovery Issues**: Verify base URLs end with "/rest/services"
2. **Query Timeout**: Use WHERE clauses to limit result sets
3. **Missing Data**: Check service permissions and data availability
4. **Performance Issues**: Implement field selection to reduce payload size

## Best Practices

### Query Optimization

1. **Use Field Selection**: Specify only needed fields with `outFields` parameter
2. **Apply Filters**: Use WHERE clauses to limit data retrieval
3. **Implement Pagination**: Break large queries into smaller chunks
4. **Cache Results**: Store frequently accessed data in Coda tables

### Spatial Analysis

1. **Coordinate Validation**: Always validate lat/lng values before calculations
2. **Unit Consistency**: Use consistent units throughout your analysis
3. **Projection Awareness**: Understand coordinate system implications
4. **Performance Monitoring**: Monitor query performance and optimize as needed

### Data Management

1. **Regular Updates**: Schedule periodic syncs for dynamic data
2. **Data Validation**: Implement checks for data quality and completeness
3. **Error Logging**: Track and analyze query errors for optimization
4. **Documentation**: Document custom queries and analysis workflows

## Limitations

- Public ArcGIS services only (no authentication support)
- Maximum 1000 features per query execution
- Rate limiting may affect large data synchronization
- Limited to read-only operations (no data modification)
- Dependent on ArcGIS service availability and performance

## Version History

- **1.0.0**: Initial release with service discovery, spatial analysis, and comprehensive TypeScript implementation

## Author

Created by **Rami Isaac**  
GitHub: [github.com/ramiisaac](https://github.com/ramiisaac)

## License

ISC License
