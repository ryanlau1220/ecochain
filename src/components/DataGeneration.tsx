import React, { useState, useEffect } from 'react'
import { 
  FaThermometerHalf, 
  FaTint, 
  FaWind, 
  FaLeaf, 
  FaMapMarkerAlt, 
  FaCalendarAlt, 
  FaBolt, 
  FaRedo,
  FaCog,
  FaChartLine,
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimes,
  FaDownload,
  FaUpload,
  FaEye,
  FaEyeSlash,
  FaFilter,
  FaSync,

  FaDatabase,
  FaCloud,
  FaSatellite,
  FaBroadcastTower,
  FaThermometerEmpty
} from 'react-icons/fa'
import { environmentalDataService, EnvironmentalData } from '../services/environmentalDataService'
// Import enhanced data platform services
import { realTimeDataService, EnvironmentalDataPoint, DataStream } from '../services/realTimeDataService'
import { dataQualityService, QualityScore, ValidationResult } from '../services/dataQualityService'

interface SensorConfig {
  id: string
  name: string
  type: string
  location: string
  accuracy: number
  calibrationDate: string
  status: 'active' | 'maintenance' | 'offline'
  lastReading: number
  dataSource: 'sensor' | 'api' | 'satellite' | 'weather_station'
  qualityThreshold: number
  updateInterval: number
}

interface GeneratedDataPoint {
  id: string
  timestamp: number
  sensorId: string
  temperature: number
  humidity: number
  airQuality: number
  pressure: number
  co2: number
  tvoc: number
  location: string
  quality: number
  source: string
  verified: boolean
}

interface DataSourceConfig {
  id: string
  name: string
  type: 'OPENWEATHERMAP' | 'IQAIR' | 'SATELLITE' | 'WEATHER_STATION'
  location: string
  parameters: string[]
  status: 'active' | 'inactive' | 'error'
  lastUpdate: number
  qualityScore: number
  apiKey?: string
  endpoint?: string
}

const DataGeneration: React.FC = () => {
  // Enhanced data platform state
  const [realTimeData, setRealTimeData] = useState<EnvironmentalDataPoint[]>([])
  const [dataStreams, setDataStreams] = useState<DataStream[]>([])
  const [qualityMetrics, setQualityMetrics] = useState<QualityScore | null>(null)
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([])
  const [dataSources, setDataSources] = useState<DataSourceConfig[]>([])
  
  // Data generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedData, setGeneratedData] = useState<GeneratedDataPoint[]>([])
  const [sensorConfigs, setSensorConfigs] = useState<SensorConfig[]>([])
  const [isRealDataMode, setIsRealDataMode] = useState(false)
  const [realData, setRealData] = useState<EnvironmentalData | null>(null)
  const [dataQuality, setDataQuality] = useState<{[key: string]: number}>({})
  const [showAdvancedConfig, setShowAdvancedConfig] = useState(false)
  const [generationInterval, setGenerationInterval] = useState(5000)
  const [isAutoGenerating, setIsAutoGenerating] = useState(false)
  const [autoGenerationInterval, setAutoGenerationInterval] = useState<NodeJS.Timeout | null>(null)
  
  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showQualityModal, setShowQualityModal] = useState(false)
  const [selectedDataSource, setSelectedDataSource] = useState<string>('')

  // Initialize services
  const realTimeService = realTimeDataService
  const qualityService = dataQualityService

  const sensorTypes = [
    { id: 'temperature', name: 'Temperature', icon: FaThermometerHalf, unit: '°C', range: [15, 35], accuracy: 0.1 },
    { id: 'humidity', name: 'Humidity', icon: FaTint, unit: '%', range: [30, 90], accuracy: 0.5 },
    { id: 'airQuality', name: 'Air Quality', icon: FaWind, unit: 'AQI', range: [20, 150], accuracy: 1.0 },
    { id: 'co2', name: 'CO2 Levels', icon: FaLeaf, unit: 'ppm', range: [350, 450], accuracy: 2.0 },
    { id: 'pressure', name: 'Atmospheric Pressure', icon: FaWind, unit: 'hPa', range: [980, 1030], accuracy: 0.5 },
    { id: 'tvoc', name: 'TVOC', icon: FaLeaf, unit: 'ppb', range: [0, 100], accuracy: 0.1 }
  ]

  const dataSourceTypes = [
    { id: 'OPENWEATHERMAP', name: 'OpenWeatherMap API', icon: FaCloud, description: 'Weather and atmospheric data' },
    { id: 'IQAIR', name: 'IQAir API', icon: FaWind, description: 'Air quality and pollution data' },
    { id: 'SATELLITE', name: 'Satellite Data', icon: FaSatellite, description: 'Remote sensing environmental data' },
    { id: 'WEATHER_STATION', name: 'Weather Station', icon: FaBroadcastTower, description: 'Local weather station data' }
  ]

  // Initialize enhanced data platform
  useEffect(() => {
    const initializeServices = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Initialize real-time data service
        await realTimeService.initializeSource('OPENWEATHERMAP')
        await realTimeService.initializeSource('IQAIR')
        
        // Get available data streams
        const streams = realTimeService.getAllStreams()
        setDataStreams(streams)

        // Set up real-time data listeners
        const unsubscribeData = realTimeService.onData((data) => {
          setRealTimeData(prev => [data, ...prev.slice(0, 999)]) // Keep last 1000 points
        })

        const unsubscribeError = realTimeService.onError((error) => {
          setError(error.message)
        })

        // Data sync is handled automatically by initializeSource

        // Initialize default data sources
        const defaultSources: DataSourceConfig[] = [
          {
            id: 'openweathermap',
            name: 'OpenWeatherMap',
            type: 'OPENWEATHERMAP',
            location: 'Global',
            parameters: ['temperature', 'humidity', 'pressure'],
            status: 'active',
            lastUpdate: Date.now(),
            qualityScore: 95,
            apiKey: import.meta.env.VITE_OPENWEATHER_API_KEY,
            endpoint: 'https://api.openweathermap.org/data/2.5/weather'
          },
          {
            id: 'iqair',
            name: 'IQAir',
            type: 'IQAIR',
            location: 'Global',
            parameters: ['airQuality', 'co2', 'tvoc'],
            status: 'active',
            lastUpdate: Date.now(),
            qualityScore: 92,
            apiKey: import.meta.env.VITE_IQAIR_API_KEY,
            endpoint: 'http://api.waqi.info/feed'
          }
        ]
        setDataSources(defaultSources)

        return () => {
          unsubscribeData()
          unsubscribeError()
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize services')
      } finally {
        setIsLoading(false)
      }
    }

    initializeServices()
  }, [])

  // Initialize sensor configurations
  useEffect(() => {
    const defaultSensors: SensorConfig[] = [
      {
        id: 'sensor-001',
        name: 'Environmental Sensor Alpha',
        type: 'multi-parameter',
        location: 'New York, NY',
        accuracy: 0.95,
        calibrationDate: '2024-01-15',
        status: 'active',
        lastReading: Date.now(),
        dataSource: 'sensor',
        qualityThreshold: 0.8,
        updateInterval: 5000
      },
      {
        id: 'sensor-002',
        name: 'Air Quality Monitor Beta',
        type: 'air-quality',
        location: 'Los Angeles, CA',
        accuracy: 0.92,
        calibrationDate: '2024-01-10',
        status: 'active',
        lastReading: Date.now(),
        dataSource: 'sensor',
        qualityThreshold: 0.85,
        updateInterval: 3000
      }
    ]
    setSensorConfigs(defaultSensors)
  }, [])

  // Calculate quality metrics
  useEffect(() => {
    if (realTimeData.length > 0) {
      const qualityScore = qualityService.calculateQualityScore(realTimeData)
      setQualityMetrics(qualityScore)
      
      // Calculate individual parameter quality
      const parameterQuality: {[key: string]: number} = {}
      sensorTypes.forEach(sensor => {
        const values = realTimeData.map(d => d.parameters[sensor.id]).filter(v => v !== undefined)
        if (values.length > 0) {
          const avg = values.reduce((sum, v) => sum + v, 0) / values.length
          const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length
          const quality = Math.max(0, 100 - Math.sqrt(variance) / avg * 100)
          parameterQuality[sensor.id] = Math.round(quality)
        }
      })
      setDataQuality(parameterQuality)
    }
  }, [realTimeData, qualityService])

  const generateDataPoint = (): GeneratedDataPoint => {
    const timestamp = Date.now()
    const sensor = sensorConfigs[Math.floor(Math.random() * sensorConfigs.length)]
    
    return {
      id: `data-${timestamp}`,
      timestamp,
      sensorId: sensor.id,
      temperature: Math.random() * 20 + 15,
      humidity: Math.random() * 40 + 40,
      airQuality: Math.floor(Math.random() * 100) + 20,
      pressure: Math.random() * 50 + 980,
      co2: Math.random() * 100 + 350,
      tvoc: Math.random() * 100,
      location: sensor.location,
      quality: sensor.accuracy,
      source: sensor.dataSource,
      verified: Math.random() > 0.1
    }
  }

  const generateData = async () => {
    try {
    setIsGenerating(true)
      setError(null)

      if (isRealDataMode) {
        // Use real-time data from APIs
        const latestData = realTimeData[0]
        if (latestData) {
          const realDataPoint: GeneratedDataPoint = {
            id: `real-${Date.now()}`,
            timestamp: latestData.timestamp,
            sensorId: 'real-time-api',
            temperature: latestData.parameters.temperature || 20,
            humidity: latestData.parameters.humidity || 50,
            airQuality: latestData.parameters.airQuality || 50,
            pressure: latestData.parameters.pressure || 1013,
            co2: latestData.parameters.co2 || 400,
            tvoc: latestData.parameters.tvoc || 50,
            location: latestData.location.city || 'Unknown',
            quality: latestData.confidence * 100 || 95,
            source: 'api',
            verified: true
          }
          setGeneratedData(prev => [realDataPoint, ...prev.slice(0, 99)])
        }
      } else {
        // Generate simulated data
        const newDataPoint = generateDataPoint()
        setGeneratedData(prev => [newDataPoint, ...prev.slice(0, 99)])
      }

      // Update sensor last reading
      setSensorConfigs(prev => prev.map(sensor => ({
        ...sensor,
        lastReading: Date.now()
      })))

    } catch (err) {
      console.error('Error generating data:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate data')
    } finally {
      setIsGenerating(false)
    }
  }

  const startAutoGeneration = () => {
    if (autoGenerationInterval) {
      clearInterval(autoGenerationInterval)
    }
    
    const interval = setInterval(generateData, generationInterval)
    setAutoGenerationInterval(interval)
    setIsAutoGenerating(true)
  }

  const stopAutoGeneration = () => {
    if (autoGenerationInterval) {
      clearInterval(autoGenerationInterval)
      setAutoGenerationInterval(null)
    }
    setIsAutoGenerating(false)
  }

  const addDataSource = () => {
    const newSource: DataSourceConfig = {
      id: `source-${Date.now()}`,
      name: 'New Data Source',
      type: 'OPENWEATHERMAP',
      location: 'Unknown',
      parameters: ['temperature'],
      status: 'inactive',
      lastUpdate: Date.now(),
      qualityScore: 0
    }
    setDataSources(prev => [...prev, newSource])
  }

  const updateDataSource = (id: string, updates: Partial<DataSourceConfig>) => {
    setDataSources(prev => prev.map(source => 
      source.id === id ? { ...source, ...updates } : source
    ))
  }

  const removeDataSource = (id: string) => {
    setDataSources(prev => prev.filter(source => source.id !== id))
  }

  const validateData = async () => {
    try {
      setIsLoading(true)
      
      if (generatedData.length === 0) {
        setError('No data to validate')
        return
      }

      // Validate generated data
      const validationResults = generatedData.map(dataPoint => {
        // Convert GeneratedDataPoint to EnvironmentalDataPoint format
        const envDataPoint: EnvironmentalDataPoint = {
          id: dataPoint.id,
          timestamp: dataPoint.timestamp,
          location: {
            latitude: 0, // Default values - you might want to get these from sensor config
            longitude: 0,
            city: dataPoint.location,
            country: 'Unknown'
          },
          parameters: {
            temperature: dataPoint.temperature,
            humidity: dataPoint.humidity,
            airQuality: dataPoint.airQuality,
            pressure: dataPoint.pressure,
            co2: dataPoint.co2,
            tvoc: dataPoint.tvoc
          },
          source: dataPoint.source as 'sensor' | 'api' | 'satellite' | 'weather_station',
          quality: dataPoint.quality > 90 ? 'excellent' : dataPoint.quality > 80 ? 'good' : dataPoint.quality > 70 ? 'fair' : 'poor',
          confidence: dataPoint.quality / 100
        }
        return qualityService.validateDataPoint(envDataPoint)
      })
      setValidationResults(validationResults)

      // Calculate overall quality score
      const qualityScore = qualityService.calculateQualityScore(realTimeData)
      setQualityMetrics(qualityScore)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed')
    } finally {
      setIsLoading(false)
    }
  }

  const exportData = (format: 'csv' | 'json') => {
    if (generatedData.length === 0) {
      setError('No data to export')
      return
    }

    let content = ''
    let filename = `environmental-data-${Date.now()}`

    if (format === 'csv') {
      const headers = ['Timestamp', 'Sensor ID', 'Temperature', 'Humidity', 'Air Quality', 'Pressure', 'CO2', 'TVOC', 'Location', 'Quality', 'Source', 'Verified']
      const rows = generatedData.map(d => [
        new Date(d.timestamp).toISOString(),
      d.sensorId,
        d.temperature,
        d.humidity,
        d.airQuality,
        d.pressure,
        d.co2,
        d.tvoc,
      d.location,
      d.quality,
        d.source,
        d.verified
      ])
      
      content = [headers, ...rows].map(row => row.join(',')).join('\n')
      filename += '.csv'
    } else {
      content = JSON.stringify(generatedData, null, 2)
      filename += '.json'
    }

    const blob = new Blob([content], { type: format === 'csv' ? 'text/csv' : 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading && !generatedData.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-700 mb-2">Initializing Enhanced Data Platform</h2>
          <p className="text-gray-500">Setting up data sources and sensor configurations...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Enhanced Environmental Data Generation</h2>
            <p className="text-gray-600">Generate and manage environmental data with real-time integration and quality control</p>
            {error && (
              <div className="flex items-center space-x-2 mt-2 text-red-600">
                <FaExclamationTriangle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowQualityModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg hover:bg-white/20 transition-all duration-200"
            >
                              <FaCheckCircle className="h-4 w-4 text-gray-600" />
              <span className="text-sm text-gray-600">Quality</span>
            </button>
            <button
              onClick={validateData}
              className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg hover:bg-white/20 transition-all duration-200"
            >
              <FaCheckCircle className="h-4 w-4 text-gray-600" />
              <span className="text-sm text-gray-600">Validate</span>
            </button>
            <button
              onClick={generateData}
              disabled={isGenerating}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-400 to-purple-500 text-white rounded-lg hover:from-blue-500 hover:to-purple-600 transition-all duration-200 shadow-lg disabled:opacity-50"
            >
              <FaBolt className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span className="text-sm">{isGenerating ? 'Generating...' : 'Generate Data'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Data Source Management */}
        <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-800">Data Sources & APIs</h3>
          <button
            onClick={addDataSource}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200"
          >
            Add Source
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dataSources.map((source) => (
            <div key={source.id} className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    source.status === 'active' ? 'bg-green-500' : 
                    source.status === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                  }`}></div>
                  <span className="font-medium text-gray-800">{source.name}</span>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  source.status === 'active' ? 'bg-green-100 text-green-800' :
                  source.status === 'error' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {source.status}
                </span>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span>{dataSourceTypes.find(t => t.id === source.type)?.name}</span>
            </div>
                <div className="flex justify-between">
                  <span>Location:</span>
                  <span>{source.location}</span>
            </div>
                <div className="flex justify-between">
                  <span>Parameters:</span>
                  <span>{source.parameters.length}</span>
              </div>
                <div className="flex justify-between">
                  <span>Quality Score:</span>
                  <span>{source.qualityScore}%</span>
            </div>
                <div className="flex justify-between">
                  <span>Last Update:</span>
                  <span>{new Date(source.lastUpdate).toLocaleTimeString()}</span>
          </div>
        </div>

              <div className="flex space-x-2 mt-3">
                <button
                  onClick={() => updateDataSource(source.id, { status: source.status === 'active' ? 'inactive' : 'active' })}
                  className={`flex-1 px-2 py-1 text-xs rounded ${
                    source.status === 'active' 
                      ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                >
                  {source.status === 'active' ? 'Disable' : 'Enable'}
                </button>
                <button
                  onClick={() => removeDataSource(source.id)}
                  className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Remove
                </button>
            </div>
          </div>
        ))}
        </div>
      </div>

      {/* Sensor Configuration */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-800">Sensor Configuration</h3>
          <button
            onClick={() => setShowAdvancedConfig(!showAdvancedConfig)}
            className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg hover:bg-white/20 transition-all duration-200"
          >
            <FaCog className="h-4 w-4" />
            <span className="text-sm">{showAdvancedConfig ? 'Hide' : 'Show'} Advanced</span>
          </button>
                </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sensorConfigs.map((sensor) => (
            <div key={sensor.id} className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    sensor.status === 'active' ? 'bg-green-500' : 
                    sensor.status === 'maintenance' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <span className="font-medium text-gray-800">{sensor.name}</span>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  sensor.status === 'active' ? 'bg-green-100 text-green-800' :
                  sensor.status === 'maintenance' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {sensor.status}
                  </span>
                </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span>{sensor.type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Location:</span>
                  <span>{sensor.location}</span>
                </div>
                <div className="flex justify-between">
                  <span>Accuracy:</span>
                  <span>{(sensor.accuracy * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Data Source:</span>
                  <span>{sensor.dataSource}</span>
                </div>
                {showAdvancedConfig && (
                  <>
                    <div className="flex justify-between">
                      <span>Quality Threshold:</span>
                      <span>{(sensor.qualityThreshold * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Update Interval:</span>
                      <span>{sensor.updateInterval}ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Last Reading:</span>
                      <span>{new Date(sensor.lastReading).toLocaleTimeString()}</span>
                </div>
                  </>
                )}
                </div>
              </div>
          ))}
            </div>
      </div>

      {/* Data Generation Controls */}
        <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
          <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-800">Data Generation Controls</h3>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={isRealDataMode}
                onChange={(e) => setIsRealDataMode(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span className="text-sm text-gray-700">Real-time API Mode</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Generation Interval (ms)
              </label>
              <input
                type="number"
                value={generationInterval}
                onChange={(e) => setGenerationInterval(parseInt(e.target.value))}
                min="1000"
                max="60000"
                step="1000"
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
            </div>
            
            <div className="flex space-x-2">
              {!isAutoGenerating ? (
                <button
                  onClick={startAutoGeneration}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all duration-200"
                >
                  Start Auto
                </button>
              ) : (
                <button
                  onClick={stopAutoGeneration}
                  className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all duration-200"
                >
                  Stop Auto
                </button>
              )}
            </div>
              </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Data Export
              </label>
              <div className="flex space-x-2">
                <button
                  onClick={() => exportData('csv')}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200"
                >
                  CSV
                </button>
                <button
                  onClick={() => exportData('json')}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all duration-200"
                >
                  JSON
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statistics
              </label>
              <div className="text-sm text-gray-600 space-y-1">
                <div>Generated: {generatedData.length}</div>
                <div>Real-time: {realTimeData.length}</div>
                <div>Active Sensors: {sensorConfigs.filter(s => s.status === 'active').length}</div>
                <div>Data Sources: {dataSources.filter(s => s.status === 'active').length}</div>
                      </div>
                      </div>
                    </div>
                    </div>
                  </div>
                  
      {/* Generated Data Display */}
      {generatedData.length > 0 && (
        <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-800">Generated Data</h3>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <FaDatabase className="h-4 w-4" />
              <span>{generatedData.length} data points</span>
                    </div>
                  </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sensor ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Temperature</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Humidity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">AQI</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quality</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Verified</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {generatedData.slice(0, 20).map((data) => (
                  <tr key={data.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(data.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.sensorId}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.temperature.toFixed(1)}°C</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.humidity.toFixed(1)}%</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.airQuality}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.quality}%</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{data.source}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        data.verified 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {data.verified ? 'Yes' : 'No'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quality Modal */}
      {showQualityModal && qualityMetrics && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 max-w-full mx-4 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Data Quality Report</h3>
              <button
                onClick={() => setShowQualityModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
          <div className="text-center">
                <div className="text-3xl font-bold text-gray-800 mb-2">{qualityMetrics.overall}%</div>
                <div className="text-sm text-gray-600">Overall Quality Score</div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Completeness</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 transition-all duration-300"
                        style={{ width: `${qualityMetrics.completeness}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityMetrics.completeness}%</span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Accuracy</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${qualityMetrics.accuracy}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityMetrics.accuracy}%</span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Consistency</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-500 transition-all duration-300"
                        style={{ width: `${qualityMetrics.consistency}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityMetrics.consistency}%</span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Timeliness</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 transition-all duration-300"
                        style={{ width: `${qualityMetrics.timeliness}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityMetrics.timeliness}%</span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Validity</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 transition-all duration-300"
                        style={{ width: `${qualityMetrics.validity}%` }}
                      ></div>
            </div>
                    <span className="text-sm font-medium">{qualityMetrics.validity}%</span>
          </div>
            </div>
          </div>

              {qualityMetrics.details && (
                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-800 mb-2">Details</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>Passed Rules: {qualityMetrics.details.passedRules}/{qualityMetrics.details.totalRules}</div>
                    {qualityMetrics.details.warnings.length > 0 && (
                      <div className="text-yellow-600">
                        Warnings: {qualityMetrics.details.warnings.join(', ')}
            </div>
                    )}
          </div>
            </div>
              )}
          </div>
        </div>
      </div>
      )}
    </div>
  )
}

export default DataGeneration
