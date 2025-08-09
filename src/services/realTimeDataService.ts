export interface EnvironmentalDataPoint {
  id: string;
  timestamp: number;
  location: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  parameters: {
    temperature?: number;
    humidity?: number;
    pressure?: number;
    airQuality?: number;
    pm25?: number;
    pm10?: number;
    co2?: number;
    tvoc?: number;
    noise?: number;
    uv?: number;
    windSpeed?: number;
    windDirection?: number;
    rainfall?: number;
  };
  source: 'sensor' | 'api' | 'satellite' | 'weather_station';
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  confidence: number;
  metadata?: Record<string, any>;
}

export interface DataStream {
  id: string;
  name: string;
  source: string;
  location: string;
  parameters: string[];
  status: 'active' | 'inactive' | 'error';
  lastUpdate: number;
  updateFrequency: number; // seconds
  dataPoints: EnvironmentalDataPoint[];
}

export interface APIConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey?: string;
  endpoints: {
    current: string;
    forecast?: string;
    historical?: string;
  };
  parameters: string[];
  rateLimit: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
  authentication: 'none' | 'api_key' | 'oauth' | 'basic';
}

export interface DataSource {
  id: string;
  name: string;
  type: 'openweathermap' | 'iqair' | 'epa' | 'custom';
  config: APIConfig;
  status: 'active' | 'inactive' | 'error';
  lastSync: number;
  syncInterval: number; // minutes
  dataQuality: number;
}

class RealTimeDataService {
  private dataSources: Map<string, DataSource> = new Map();
  private activeStreams: Map<string, DataStream> = new Map();
  private dataHandlers: ((data: EnvironmentalDataPoint) => void)[] = [];
  private errorHandlers: ((error: Error) => void)[] = [];
  private syncIntervals: Map<string, NodeJS.Timeout> = new Map();
  private isInitialized = false;

  constructor() {
    // Initialize sources synchronously to avoid async issues
    this.initializeDefaultSourcesSync();
  }

  // Initialize default data sources synchronously
  private initializeDefaultSourcesSync(): void {
    const defaultSources: DataSource[] = [
      {
        id: 'OPENWEATHERMAP',
        name: 'OpenWeatherMap',
        type: 'openweathermap',
        config: {
          id: 'openweathermap_config',
          name: 'OpenWeatherMap API',
          baseUrl: 'https://api.openweathermap.org/data/2.5',
          apiKey: import.meta.env.VITE_OPENWEATHER_API_KEY || '',
          endpoints: {
            current: '/weather',
            forecast: '/forecast'
          },
          parameters: ['temperature', 'humidity', 'pressure', 'windSpeed', 'windDirection'],
          rateLimit: {
            requestsPerMinute: 60,
            requestsPerHour: 1000
          },
          authentication: 'api_key'
        },
        status: 'inactive',
        lastSync: 0,
        syncInterval: 15,
        dataQuality: 95
      },
      {
        id: 'IQAIR',
        name: 'IQAir',
        type: 'iqair',
        config: {
          id: 'iqair_config',
          name: 'IQAir API',
          baseUrl: 'http://api.waqi.info/feed',
          apiKey: import.meta.env.VITE_IQAIR_API_KEY || '',
          endpoints: {
            current: '/',
            historical: '/'
          },
          parameters: ['airQuality', 'pm25', 'pm10', 'co2', 'tvoc'],
          rateLimit: {
            requestsPerMinute: 30,
            requestsPerHour: 500
          },
          authentication: 'api_key'
        },
        status: 'inactive',
        lastSync: 0,
        syncInterval: 10,
        dataQuality: 92
      },
      {
        id: 'EPA',
        name: 'EPA Air Quality',
        type: 'epa',
        config: {
          id: 'epa_config',
          name: 'EPA Air Quality API',
          baseUrl: 'https://www.airnowapi.org/aq/observation',
          endpoints: {
            current: '/byZipCode/query'
          },
          parameters: ['airQuality', 'pm25', 'pm10', 'ozone'],
          rateLimit: {
            requestsPerMinute: 100,
            requestsPerHour: 1000
          },
          authentication: 'none'
        },
        status: 'inactive',
        lastSync: 0,
        syncInterval: 30,
        dataQuality: 98
      }
    ];

    defaultSources.forEach(source => {
      this.dataSources.set(source.id, source);
    });

    this.isInitialized = true;
  }

  // Initialize default data sources (kept for backward compatibility)
  private async initializeDefaultSources(): Promise<void> {
    // This method is now deprecated, use initializeDefaultSourcesSync instead
    if (!this.isInitialized) {
      this.initializeDefaultSourcesSync();
    }
  }

  // Initialize a data source
  async initializeSource(sourceId: string): Promise<boolean> {
    const source = this.dataSources.get(sourceId);
    if (!source) return false;

    try {
      // Test API connectivity
      const isConnected = await this.testAPIConnection(source);
      if (isConnected) {
        source.status = 'active';
        this.startDataSync(source);
        return true;
      } else {
        source.status = 'error';
        return false;
      }
    } catch (error) {
      source.status = 'error';
      this.handleError(error as Error);
      return false;
    }
  }

  // Test API connection
  private async testAPIConnection(source: DataSource): Promise<boolean> {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.config) {
      console.error('Invalid source parameter passed to testAPIConnection:', source);
      return false;
    }

    try {
      const testUrl = this.buildAPIUrl(source, 'current', { lat: 3.1390, lon: 101.6869 });
      const response = await fetch(testUrl);
      return response.ok;
    } catch (error) {
      console.error(`Failed to test API connection for ${source.name}:`, error);
      return false;
    }
  }

  // Start data synchronization for a source
  private startDataSync(source: DataSource): void {
    if (this.syncIntervals.has(source.id)) {
      clearInterval(this.syncIntervals.get(source.id)!);
    }

    // Capture the source in a closure to avoid parameter corruption
    const sourceId = source.id;
    const interval = setInterval(async () => {
      const currentSource = this.dataSources.get(sourceId);
      if (currentSource) {
        await this.syncDataFromSource(currentSource);
      }
    }, source.syncInterval * 60 * 1000);

    this.syncIntervals.set(source.id, interval);
    
    // Initial sync
    this.syncDataFromSource(source);
  }

  // Sync data from a specific source
  private async syncDataFromSource(source: DataSource): Promise<void> {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.id || !source.config) {
      console.error('Invalid source parameter passed to syncDataFromSource:', source);
      return;
    }

    try {
      const data = await this.fetchDataFromSource(source);
      if (data) {
        this.processIncomingData(source, data);
        source.lastSync = Date.now();
        source.status = 'active';
      }
    } catch (error) {
      source.status = 'error';
      this.handleError(error as Error);
    }
  }

  // Fetch data from a specific source
  private async fetchDataFromSource(source: DataSource): Promise<any> {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.config) {
      throw new Error('Invalid source parameter passed to fetchDataFromSource');
    }

    const { config } = source;
    
    try {
      let url: string;
      let options: RequestInit = {};

      switch (source.type) {
        case 'openweathermap':
          url = this.buildAPIUrl(source, 'current', { lat: 3.1390, lon: 101.6869 });
          break;
        case 'iqair':
          url = this.buildAPIUrl(source, 'current', { lat: 3.1390, lon: 101.6869 });
          break;
        case 'epa':
          url = this.buildAPIUrl(source, 'current', { zipCode: '10001' });
          break;
        default:
          throw new Error(`Unsupported source type: ${source.type}`);
      }

      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`Failed to fetch data from ${source.name}: ${error}`);
    }
  }

  // Build API URL
  private buildAPIUrl(source: DataSource, endpoint: string, params: Record<string, any>): string {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.config) {
      throw new Error('Invalid source parameter passed to buildAPIUrl');
    }

    const { config } = source;
    let url = `${config.baseUrl}${config.endpoints[endpoint as keyof typeof config.endpoints]}`;
    
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      queryParams.append(key, value.toString());
    });
    
    // Add API key based on service type
    if (config.authentication === 'api_key' && config.apiKey) {
      switch (source.type) {
        case 'openweathermap':
          queryParams.append('appid', config.apiKey);
          break;
        case 'iqair':
          queryParams.append('token', config.apiKey);
          break;
        default:
          queryParams.append('api_key', config.apiKey);
      }
    }
    
    if (queryParams.toString()) {
      url += `?${queryParams.toString()}`;
    }
    
    return url;
  }

  // Process incoming data from sources
  private processIncomingData(source: DataSource, rawData: any): void {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.id) {
      console.error('Invalid source parameter passed to processIncomingData:', source);
      return;
    }

    try {
      const dataPoint = this.transformRawData(source, rawData);
      if (dataPoint) {
        // Add to active streams
        this.activeStreams.forEach(stream => {
          if (stream.source === source.id && stream.status === 'active') {
            stream.dataPoints.push(dataPoint);
            stream.lastUpdate = Date.now();
            
            // Keep only last 1000 data points
            if (stream.dataPoints.length > 1000) {
              stream.dataPoints = stream.dataPoints.slice(-1000);
            }
          }
        });

        // Notify data handlers
        this.dataHandlers.forEach(handler => handler(dataPoint));
      }
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  // Transform raw API data to standardized format
  private transformRawData(source: DataSource, rawData: any): EnvironmentalDataPoint | null {
    // Safety check to ensure source is a valid DataSource object
    if (!source || typeof source !== 'object' || !source.type) {
      console.error('Invalid source parameter passed to transformRawData:', source);
      return null;
    }

    try {
      let dataPoint: Partial<EnvironmentalDataPoint> = {
        id: `DATA_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        source: 'api',
        quality: 'good',
        confidence: 85,
        metadata: { source: source.name, rawData }
      };

      switch (source.type) {
        case 'openweathermap':
          if (rawData.main && rawData.weather) {
            dataPoint.parameters = {
              temperature: rawData.main.temp ? rawData.main.temp - 273.15 : undefined, // Convert K to °C
              humidity: rawData.main.humidity,
              pressure: rawData.main.pressure,
              windSpeed: rawData.wind?.speed,
              windDirection: rawData.wind?.deg
            };
            dataPoint.location = {
              latitude: rawData.coord?.lat,
              longitude: rawData.coord?.lon,
              city: rawData.name,
              country: rawData.sys?.country
            };
          }
          break;

        case 'iqair':
          if (rawData.data) {
            dataPoint.parameters = {
              airQuality: rawData.data.current?.pollution?.aqius,
              pm25: rawData.data.current?.pollution?.pm25,
              pm10: rawData.data.current?.pollution?.pm10,
              co2: rawData.data.current?.pollution?.co,
              tvoc: rawData.data.current?.pollution?.tvoc
            };
            dataPoint.location = {
              latitude: rawData.data.location?.coordinates?.[1],
              longitude: rawData.data.location?.coordinates?.[0],
              city: rawData.data.city,
              country: rawData.data.country
            };
          }
          break;

        case 'epa':
          if (rawData[0]) {
            const record = rawData[0];
            dataPoint.parameters = {
              airQuality: record.AQI,
              pm25: record.PM25,
              pm10: record.PM10,
              ozone: record.O3
            };
            dataPoint.location = {
              latitude: record.Latitude,
              longitude: record.Longitude,
              city: record.CityName,
              country: 'USA'
            };
          }
          break;
      }

      // Validate required fields
      if (!dataPoint.parameters || !dataPoint.location?.latitude || !dataPoint.location?.longitude) {
        return null;
      }

      return dataPoint as EnvironmentalDataPoint;
    } catch (error) {
      console.error('Error transforming raw data:', error);
      return null;
    }
  }

  // Create a new data stream
  createDataStream(name: string, source: string, location: string, parameters: string[]): string {
    const streamId = `STREAM_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const stream: DataStream = {
      id: streamId,
      name,
      source,
      location,
      parameters,
      status: 'active',
      lastUpdate: 0,
      updateFrequency: 60,
      dataPoints: []
    };

    this.activeStreams.set(streamId, stream);
    return streamId;
  }

  // Get data stream by ID
  getDataStream(streamId: string): DataStream | undefined {
    return this.activeStreams.get(streamId);
  }

  // Get all active streams
  getAllStreams(): DataStream[] {
    return Array.from(this.activeStreams.values());
  }

  // Get latest data points from a stream
  getLatestData(streamId: string, count: number = 100): EnvironmentalDataPoint[] {
    const stream = this.activeStreams.get(streamId);
    if (!stream) return [];
    
    return stream.dataPoints.slice(-count);
  }

  // Get data points by time range
  getDataByTimeRange(streamId: string, startTime: number, endTime: number): EnvironmentalDataPoint[] {
    const stream = this.activeStreams.get(streamId);
    if (!stream) return [];
    
    return stream.dataPoints.filter(point => 
      point.timestamp >= startTime && point.timestamp <= endTime
    );
  }

  // Get data sources
  getDataSources(): DataSource[] {
    return Array.from(this.dataSources.values());
  }

  // Get source by ID
  getDataSource(sourceId: string): DataSource | undefined {
    return this.dataSources.get(sourceId);
  }

  // Update source configuration
  updateSourceConfig(sourceId: string, config: Partial<APIConfig>): boolean {
    const source = this.dataSources.get(sourceId);
    if (!source) return false;
    
    Object.assign(source.config, config);
    return true;
  }

  // Register data handler
  onData(handler: (data: EnvironmentalDataPoint) => void): () => void {
    this.dataHandlers.push(handler);
    
    return () => {
      const index = this.dataHandlers.indexOf(handler);
      if (index > -1) {
        this.dataHandlers.splice(index, 1);
      }
    };
  }

  // Register error handler
  onError(handler: (error: Error) => void): () => void {
    this.errorHandlers.push(handler);
    
    return () => {
      const index = this.errorHandlers.indexOf(handler);
      if (index > -1) {
        this.errorHandlers.splice(index, 1);
      }
    };
  }

  // Handle errors
  private handleError(error: Error): void {
    console.error('Real-time data service error:', error);
    this.errorHandlers.forEach(handler => handler(error));
  }

  // Get service status
  getServiceStatus(): { initialized: boolean; activeSources: number; activeStreams: number } {
    const activeSources = Array.from(this.dataSources.values()).filter(s => s.status === 'active').length;
    const activeStreams = Array.from(this.activeStreams.values()).filter(s => s.status === 'active').length;
    
    return {
      initialized: this.isInitialized,
      activeSources,
      activeStreams
    };
  }

  // Cleanup
  destroy(): void {
    this.syncIntervals.forEach(interval => clearInterval(interval));
    this.syncIntervals.clear();
    this.dataHandlers = [];
    this.errorHandlers = [];
  }
}

export const realTimeDataService = new RealTimeDataService();
