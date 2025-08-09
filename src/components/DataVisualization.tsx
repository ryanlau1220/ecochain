import React, { useState, useEffect, useMemo } from 'react'
import { 
  FaChartBar, 
  FaArrowUp, 
  FaMapMarkerAlt, 
  FaCalendarAlt, 
  FaFilter, 
  FaDownload, 
  FaRedo, 
  FaCog, 
  FaEye, 
  FaEyeSlash, 
  FaChartLine, 
  FaChartArea, 
  FaChartPie, 
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimes,
  FaSync,
  FaFileExport,

  FaDatabase
} from 'react-icons/fa'
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts'

// Import enhanced data platform services
import { realTimeDataService, EnvironmentalDataPoint, DataStream } from '../services/realTimeDataService'
import { dataQualityService, QualityScore, ValidationResult } from '../services/dataQualityService'
import { dataExportService, ExportTemplate, ExportJob } from '../services/dataExportService'

interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension: number;
    fill: boolean;
  }[];
}

interface VisualizationConfig {
  type: 'line' | 'bar' | 'area' | 'scatter' | 'radar' | 'gauge' | 'heatmap';
  parameters: string[];
  timeRange: '1h' | '6h' | '24h' | '7d' | '30d' | 'custom';
  aggregation: 'raw' | 'minute' | 'hourly' | 'daily';
  showQuality: boolean;
  showAnomalies: boolean;
  showTrends: boolean;
  refreshInterval: number;
}

const DataVisualization: React.FC = () => {
  // Hardcoded sample data for immediate chart display
  const sampleData: EnvironmentalDataPoint[] = [
    {
      id: 'sample_1',
      timestamp: Date.now() - 23 * 60 * 60 * 1000, // 23 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 45, temperature: 28, humidity: 75, pressure: 1013, co2: 420, tvoc: 120 },
      source: 'api',
      quality: 'good',
      confidence: 95
    },
    {
      id: 'sample_2',
      timestamp: Date.now() - 22 * 60 * 60 * 1000, // 22 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 52, temperature: 29, humidity: 72, pressure: 1012, co2: 425, tvoc: 125 },
      source: 'api',
      quality: 'good',
      confidence: 94
    },
    {
      id: 'sample_3',
      timestamp: Date.now() - 21 * 60 * 60 * 1000, // 21 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 48, temperature: 30, humidity: 70, pressure: 1011, co2: 430, tvoc: 130 },
      source: 'api',
      quality: 'good',
      confidence: 93
    },
    {
      id: 'sample_4',
      timestamp: Date.now() - 20 * 60 * 60 * 1000, // 20 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 55, temperature: 31, humidity: 68, pressure: 1010, co2: 435, tvoc: 135 },
      source: 'api',
      quality: 'fair',
      confidence: 92
    },
    {
      id: 'sample_5',
      timestamp: Date.now() - 19 * 60 * 60 * 1000, // 19 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 58, temperature: 32, humidity: 65, pressure: 1009, co2: 440, tvoc: 140 },
      source: 'api',
      quality: 'fair',
      confidence: 91
    },
    {
      id: 'sample_6',
      timestamp: Date.now() - 18 * 60 * 60 * 1000, // 18 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 62, temperature: 33, humidity: 62, pressure: 1008, co2: 445, tvoc: 145 },
      source: 'api',
      quality: 'fair',
      confidence: 90
    },
    {
      id: 'sample_7',
      timestamp: Date.now() - 17 * 60 * 60 * 1000, // 17 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 65, temperature: 34, humidity: 60, pressure: 1007, co2: 450, tvoc: 150 },
      source: 'api',
      quality: 'fair',
      confidence: 89
    },
    {
      id: 'sample_8',
      timestamp: Date.now() - 16 * 60 * 60 * 1000, // 16 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 68, temperature: 35, humidity: 58, pressure: 1006, co2: 455, tvoc: 155 },
      source: 'api',
      quality: 'fair',
      confidence: 88
    },
    {
      id: 'sample_9',
      timestamp: Date.now() - 15 * 60 * 60 * 1000, // 15 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 72, temperature: 36, humidity: 55, pressure: 1005, co2: 460, tvoc: 160 },
      source: 'api',
      quality: 'poor',
      confidence: 87
    },
    {
      id: 'sample_10',
      timestamp: Date.now() - 14 * 60 * 60 * 1000, // 14 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 75, temperature: 37, humidity: 52, pressure: 1004, co2: 465, tvoc: 165 },
      source: 'api',
      quality: 'poor',
      confidence: 86
    },
    {
      id: 'sample_11',
      timestamp: Date.now() - 13 * 60 * 60 * 1000, // 13 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 78, temperature: 38, humidity: 50, pressure: 1003, co2: 470, tvoc: 170 },
      source: 'api',
      quality: 'poor',
      confidence: 85
    },
    {
      id: 'sample_12',
      timestamp: Date.now() - 12 * 60 * 60 * 1000, // 12 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 82, temperature: 39, humidity: 48, pressure: 1002, co2: 475, tvoc: 175 },
      source: 'api',
      quality: 'poor',
      confidence: 84
    },
    {
      id: 'sample_13',
      timestamp: Date.now() - 11 * 60 * 60 * 1000, // 11 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 85, temperature: 40, humidity: 45, pressure: 1001, co2: 480, tvoc: 180 },
      source: 'api',
      quality: 'poor',
      confidence: 83
    },
    {
      id: 'sample_14',
      timestamp: Date.now() - 10 * 60 * 60 * 1000, // 10 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 88, temperature: 41, humidity: 42, pressure: 1000, co2: 485, tvoc: 185 },
      source: 'api',
      quality: 'poor',
      confidence: 82
    },
    {
      id: 'sample_15',
      timestamp: Date.now() - 9 * 60 * 60 * 1000, // 9 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 92, temperature: 42, humidity: 40, pressure: 999, co2: 490, tvoc: 190 },
      source: 'api',
      quality: 'poor',
      confidence: 81
    },
    {
      id: 'sample_16',
      timestamp: Date.now() - 8 * 60 * 60 * 1000, // 8 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 95, temperature: 43, humidity: 38, pressure: 998, co2: 495, tvoc: 195 },
      source: 'api',
      quality: 'poor',
      confidence: 80
    },
    {
      id: 'sample_17',
      timestamp: Date.now() - 7 * 60 * 60 * 1000, // 7 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 98, temperature: 44, humidity: 35, pressure: 997, co2: 500, tvoc: 200 },
      source: 'api',
      quality: 'poor',
      confidence: 79
    },
    {
      id: 'sample_18',
      timestamp: Date.now() - 6 * 60 * 60 * 1000, // 6 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 102, temperature: 45, humidity: 32, pressure: 996, co2: 505, tvoc: 205 },
      source: 'api',
      quality: 'poor',
      confidence: 78
    },
    {
      id: 'sample_19',
      timestamp: Date.now() - 5 * 60 * 60 * 1000, // 5 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 105, temperature: 46, humidity: 30, pressure: 995, co2: 510, tvoc: 210 },
      source: 'api',
      quality: 'poor',
      confidence: 77
    },
    {
      id: 'sample_20',
      timestamp: Date.now() - 4 * 60 * 60 * 1000, // 4 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 108, temperature: 47, humidity: 28, pressure: 994, co2: 515, tvoc: 215 },
      source: 'api',
      quality: 'poor',
      confidence: 76
    },
    {
      id: 'sample_21',
      timestamp: Date.now() - 3 * 60 * 60 * 1000, // 3 hours ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 112, temperature: 48, humidity: 25, pressure: 993, co2: 520, tvoc: 220 },
      source: 'api',
      quality: 'poor',
      confidence: 75
    },
    {
      id: 'sample_22',
      timestamp: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
      location: { latitude: 3.1360, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 115, temperature: 49, humidity: 22, pressure: 992, co2: 525, tvoc: 225 },
      source: 'api',
      quality: 'poor',
      confidence: 74
    },
    {
      id: 'sample_23',
      timestamp: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 118, temperature: 50, humidity: 20, pressure: 991, co2: 530, tvoc: 230 },
      source: 'api',
      quality: 'poor',
      confidence: 73
    },
    {
      id: 'sample_24',
      timestamp: Date.now(), // Current time
      location: { latitude: 3.1390, longitude: 101.6869, city: 'Kuala Lumpur', country: 'MY' },
      parameters: { airQuality: 120, temperature: 51, humidity: 18, pressure: 990, co2: 535, tvoc: 235 },
      source: 'api',
      quality: 'poor',
      confidence: 72
    }
  ]

  // Enhanced data platform state
  const [realTimeData, setRealTimeData] = useState<EnvironmentalDataPoint[]>(sampleData)
  const [dataStreams, setDataStreams] = useState<DataStream[]>([])
  const [qualityMetrics, setQualityMetrics] = useState<QualityScore | null>(null)
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([])
  const [exportTemplates, setExportTemplates] = useState<ExportTemplate[]>([])
  const [exportJobs, setExportJobs] = useState<ExportJob[]>([])
  
  // Visualization state
  const [selectedMetric, setSelectedMetric] = useState('airQuality')
  const [timeRange, setTimeRange] = useState('24h')
  const [chartType, setChartType] = useState<'line' | 'bar' | 'area' | 'radar'>('line')
  const [selectedParameters, setSelectedParameters] = useState<string[]>(['airQuality'])
  const [showQualityMetrics, setShowQualityMetrics] = useState(true)
  const [showAnomalies, setShowAnomalies] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(30000)
  
  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showQualityModal, setShowQualityModal] = useState(false)
  const [selectedExportTemplate, setSelectedExportTemplate] = useState<string>('')

  // Initialize services
  const realTimeService = useMemo(() => realTimeDataService, [])
  const qualityService = useMemo(() => dataQualityService, [])
  const exportService = useMemo(() => dataExportService, [])

  const metrics = [
    { id: 'airQuality', name: 'Air Quality Index', unit: 'AQI', color: 'from-blue-400 to-blue-600' },
    { id: 'temperature', name: 'Temperature', unit: '°C', color: 'from-red-400 to-red-600' },
    { id: 'humidity', name: 'Humidity', unit: '%', color: 'from-cyan-400 to-cyan-600' },
    { id: 'co2', name: 'CO2 Levels', unit: 'ppm', color: 'from-green-400 to-green-600' },
    { id: 'pressure', name: 'Pressure', unit: 'hPa', color: 'from-purple-400 to-purple-600' },
    { id: 'tvoc', name: 'TVOC', unit: 'ppb', color: 'from-orange-400 to-orange-600' },
  ]

  const timeRanges = [
    { id: '1h', name: '1 Hour' },
    { id: '6h', name: '6 Hours' },
    { id: '24h', name: '24 Hours' },
    { id: '7d', name: '7 Days' },
    { id: '30d', name: '30 Days' },
  ]

  const chartTypes = [
    { id: 'line', name: 'Line Chart', icon: FaChartLine },
    { id: 'bar', name: 'Bar Chart', icon: FaChartBar },
    { id: 'area', name: 'Area Chart', icon: FaChartArea },
    { id: 'radar', name: 'Radar Chart', icon: FaChartPie },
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

        // Get export templates
        const templates = exportService.getExportTemplates()
        setExportTemplates(templates)

        // Set up real-time data listeners
        const unsubscribeData = realTimeService.onData((data) => {
          setRealTimeData(prev => [data, ...prev.slice(0, 999)]) // Keep last 1000 points
        })

        const unsubscribeError = realTimeService.onError((error) => {
          setError(error.message)
        })

        // Start data sync
        // Data sync is handled automatically by initializeSource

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
  }, [realTimeService, exportService])

  // Auto-refresh data
  useEffect(() => {
    const interval = setInterval(() => {
      if (refreshInterval > 0) {
        // Data refresh is handled automatically by the service
        // No need to manually trigger sync
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [refreshInterval, realTimeService])

  // Process data for visualization
  const processedData = useMemo(() => {
    console.log('Processing data:', { realTimeDataLength: realTimeData.length, timeRange })
    if (!realTimeData.length) return []

    const now = Date.now()
    const timeRangeMs = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    }[timeRange] || 24 * 60 * 60 * 1000

    const filteredData = realTimeData.filter(data => 
      data.timestamp >= now - timeRangeMs
    )

    console.log('Filtered data:', { filteredDataLength: filteredData.length, timeRangeMs })

    // Aggregate data based on time range
    if (timeRange === '1h' || timeRange === '6h') {
      return filteredData.map(data => ({
        time: new Date(data.timestamp).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        timestamp: data.timestamp,
        ...data.parameters
      }))
    } else {
      // Daily aggregation for longer periods
      const dailyData = new Map()
      filteredData.forEach(data => {
        const date = new Date(data.timestamp).toLocaleDateString()
        if (!dailyData.has(date)) {
          dailyData.set(date, { count: 0, sum: {}, min: {}, max: {} })
        }
        const dayData = dailyData.get(date)
        dayData.count++
        
        Object.entries(data.parameters).forEach(([key, value]) => {
          if (typeof value === 'number') {
            if (!dayData.sum[key]) dayData.sum[key] = 0
            if (!dayData.min[key]) dayData.min[key] = value
            if (!dayData.max[key]) dayData.max[key] = value
            
            dayData.sum[key] += value
            dayData.min[key] = Math.min(dayData.min[key], value)
            dayData.max[key] = Math.max(dayData.max[key], value)
          }
        })
      })

      return Array.from(dailyData.entries()).map(([date, data]) => ({
        time: date,
        timestamp: new Date(date).getTime(),
        ...Object.fromEntries(
          Object.keys(data.sum).map(key => [
            key,
            Math.round(data.sum[key] / data.count)
          ])
        )
      }))
    }
  }, [realTimeData, timeRange])

  // Calculate quality metrics
  const qualityScore = useMemo(() => {
    if (!realTimeData.length) return null
    return qualityService.calculateQualityScore(realTimeData)
  }, [realTimeData, qualityService])

  // Generate chart data for selected parameters
  const chartData = useMemo(() => {
    console.log('Generating chart data:', { processedDataLength: processedData.length, selectedParameters })
    if (!processedData.length) return []
    
    return processedData.map(data => {
      const chartPoint: any = { time: data.time, timestamp: data.timestamp }
      selectedParameters.forEach(param => {
        if (data[param] !== undefined) {
          chartPoint[param] = data[param]
        }
      })
      return chartPoint
    })
  }, [processedData, selectedParameters])

  // Handle export
  const handleExport = async (format: 'csv' | 'json' | 'excel') => {
    try {
      setIsLoading(true)
      
      if (selectedExportTemplate) {
        const jobId = await exportService.createExportJob(selectedExportTemplate, {
          data: chartData,
          parameters: selectedParameters,
          timeRange: timeRange
        })
        
        // Get job status
        const job = exportService.getExportJobStatus(jobId)
        if (job) {
          setExportJobs(prev => [job, ...prev])
        }
      } else {
        // Direct export
        let fileUrl = ''
        switch (format) {
          case 'csv':
            fileUrl = exportService.exportToCSV(chartData, selectedParameters)
          break
          case 'json':
            fileUrl = exportService.exportToJSON(chartData)
          break
          case 'excel':
            fileUrl = exportService.exportToExcel(chartData, selectedParameters)
          break
        }
        
        if (fileUrl) {
          const link = document.createElement('a')
          link.href = fileUrl
          link.download = `environmental-data-${Date.now()}.${format}`
          link.click()
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setIsLoading(false)
    }
  }

  // Render chart based on type
  const renderChart = () => {
    console.log('renderChart called:', { chartDataLength: chartData.length, chartType, selectedParameters })
    
    if (!chartData.length) {
      console.log('No chart data, using fallback sample data')
      // Fallback: show sample data chart when no real-time data
      const fallbackData = sampleData.slice(-24).map((data, index) => ({
        time: new Date(data.timestamp).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        timestamp: data.timestamp,
        airQuality: data.parameters.airQuality,
        temperature: data.parameters.temperature,
        humidity: data.parameters.humidity,
        co2: data.parameters.co2,
        pressure: data.parameters.pressure,
        tvoc: data.parameters.tvoc
      }))

      const commonProps = {
        data: fallbackData,
        margin: { top: 5, right: 30, left: 20, bottom: 5 }
      }

      switch (chartType) {
        case 'line':
          return (
            <LineChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              {selectedParameters.map((param) => (
                <Line
                  key={param}
                  type="monotone"
                  dataKey={param}
                  stroke={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          )
        
        case 'bar':
          return (
            <BarChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              {selectedParameters.map((param) => (
                <Bar
                  key={param}
                  dataKey={param}
                  fill={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                />
              ))}
            </BarChart>
          )
        
        case 'area':
          return (
            <AreaChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              {selectedParameters.map((param) => (
                <Area
                  key={param}
                  type="monotone"
                  dataKey={param}
                  stroke={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                  fill={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                  fillOpacity={0.3}
                />
              ))}
            </AreaChart>
          )
        
        case 'radar':
          const radarData = selectedParameters.map(param => {
            const values = fallbackData.map(d => d[param]).filter(v => v !== undefined)
            const avg = values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0
            return { parameter: param, value: avg, fullMark: Math.max(...values, 100) }
          })
          
          return (
            <RadarChart width={500} height={300} data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="parameter" />
              <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} />
              <Radar
                name="Environmental Data"
                dataKey="value"
                stroke="#8884d8"
                fill="#8884d8"
                fillOpacity={0.6}
              />
              <Tooltip />
            </RadarChart>
          )
        
        default:
          return null
      }
    }

    const commonProps = {
      data: chartData,
      margin: { top: 5, right: 30, left: 20, bottom: 5 }
    }

    switch (chartType) {
      case 'line':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            {selectedParameters.map((param, index) => (
              <Line
                key={param}
                type="monotone"
                dataKey={param}
                stroke={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        )
      
      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            {selectedParameters.map((param, index) => (
              <Bar
                key={param}
                dataKey={param}
                fill={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
              />
            ))}
          </BarChart>
        )
      
      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            {selectedParameters.map((param, index) => (
              <Area
                key={param}
                type="monotone"
                dataKey={param}
                stroke={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                fill={metrics.find(m => m.id === param)?.color.split(' ')[1] || '#8884d8'}
                fillOpacity={0.3}
              />
            ))}
          </AreaChart>
        )
      
      case 'radar':
        // For radar chart, we need to aggregate data differently
        const radarData = selectedParameters.map(param => {
          const values = chartData.map(d => d[param]).filter(v => v !== undefined)
          const avg = values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0
          return { parameter: param, value: avg, fullMark: Math.max(...values, 100) }
        })
        
        return (
          <RadarChart width={500} height={300} data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="parameter" />
            <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} />
            <Radar
              name="Environmental Data"
              dataKey="value"
              stroke="#8884d8"
              fill="#8884d8"
              fillOpacity={0.6}
            />
            <Tooltip />
          </RadarChart>
        )
      
      default:
        return null
    }
  }

  if (isLoading && !realTimeData.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-700 mb-2">Initializing Enhanced Data Platform</h2>
          <p className="text-gray-500">Connecting to real-time data sources and setting up services...</p>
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
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Enhanced Environmental Data Platform</h2>
            <p className="text-gray-600">Real-time analytics with data quality management and advanced visualization</p>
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
              onClick={() => setShowExportModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg hover:bg-white/20 transition-all duration-200"
            >
              <FaFileExport className="h-4 w-4 text-gray-600" />
              <span className="text-sm text-gray-600">Export</span>
            </button>
            <button 
              onClick={() => {
                // Data refresh is handled automatically by the service
                // No need to manually trigger sync
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-400 to-purple-500 text-white rounded-lg hover:from-blue-500 hover:to-purple-600 transition-all duration-200 shadow-lg"
            >
              <FaSync className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="text-sm">Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Metric Selection */}
        <div className="backdrop-blur-md bg-white/10 rounded-xl p-4 border border-white/20 shadow-lg">
          <div className="flex items-center space-x-2 mb-3">
            <FaFilter className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Parameters</span>
          </div>
          <div className="space-y-2">
            {metrics.map((metric) => (
              <label key={metric.id} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={selectedParameters.includes(metric.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedParameters([...selectedParameters, metric.id])
                    } else {
                      setSelectedParameters(selectedParameters.filter(p => p !== metric.id))
                    }
                  }}
                  className="rounded text-blue-600"
                />
                <span className="text-sm text-gray-700">{metric.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Time Range */}
        <div className="backdrop-blur-md bg-white/10 rounded-xl p-4 border border-white/20 shadow-lg">
          <div className="flex items-center space-x-2 mb-3">
            <FaCalendarAlt className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Time Range</span>
          </div>
          <div className="space-y-2">
            {timeRanges.map((range) => (
              <button
                key={range.id}
                onClick={() => setTimeRange(range.id)}
                className={`w-full p-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  timeRange === range.id
                    ? 'bg-white/20 text-gray-800 shadow-lg backdrop-blur-sm border border-white/30'
                    : 'bg-white/5 text-gray-600 hover:bg-white/10 hover:text-gray-800'
                }`}
              >
                {range.name}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Type */}
        <div className="backdrop-blur-md bg-white/10 rounded-xl p-4 border border-white/20 shadow-lg">
          <div className="flex items-center space-x-2 mb-3">
            <FaChartBar className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Chart Type</span>
          </div>
          <div className="space-y-2">
            {chartTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => setChartType(type.id as any)}
                className={`w-full p-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                  chartType === type.id
                    ? 'bg-white/20 text-gray-800 shadow-lg backdrop-blur-sm border border-white/30'
                    : 'bg-white/5 text-gray-600 hover:bg-white/10 hover:text-gray-800'
                }`}
              >
                <type.icon className="h-3 w-3" />
                <span>{type.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Display Options */}
        <div className="backdrop-blur-md bg-white/10 rounded-xl p-4 border border-white/20 shadow-lg">
          <div className="flex items-center space-x-2 mb-3">
            <FaCog className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Display</span>
          </div>
          <div className="space-y-2">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={showQualityMetrics}
                onChange={(e) => setShowQualityMetrics(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span className="text-sm text-gray-700">Quality Metrics</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={showAnomalies}
                onChange={(e) => setShowAnomalies(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span className="text-sm text-gray-700">Anomalies</span>
            </label>
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold text-gray-800">Environmental Data Visualization</h3>
            <p className="text-sm text-gray-600">
              {selectedParameters.join(', ')} - Last {timeRanges.find(r => r.id === timeRange)?.name}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {qualityScore && (
              <div className="text-right">
                <p className="text-sm text-gray-600">Data Quality</p>
                <div className="flex items-center space-x-2">
                  <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-blue-500 transition-all duration-300"
                      style={{ width: `${qualityScore.overall}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-gray-800">{qualityScore.overall}%</span>
                </div>
              </div>
            )}
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-800">
                {realTimeData.length} data points
              </p>
              <p className="text-sm text-gray-600">Real-time updates</p>
            </div>
          </div>
        </div>

        {/* Enhanced Chart */}
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        </div>
            </div>

      {/* Data Quality Metrics */}
      {showQualityMetrics && qualityScore && (
        <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-800">Data Quality Metrics</h3>
            <div className="flex items-center space-x-2">
                              <FaCheckCircle className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-gray-600">Overall Score: {qualityScore.overall}%</span>
        </div>
      </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center space-x-3 mb-2">
                <FaCheckCircle className="h-5 w-5 text-green-500" />
                <span className="font-medium text-gray-800">Completeness</span>
              </div>
              <p className="text-2xl font-bold text-gray-800">{qualityScore.completeness}%</p>
            </div>

            <div className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center space-x-3 mb-2">
                <FaCheckCircle className="h-5 w-5 text-blue-500" />
                <span className="font-medium text-gray-800">Accuracy</span>
              </div>
              <p className="text-2xl font-bold text-gray-800">{qualityScore.accuracy}%</p>
            </div>

            <div className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center space-x-3 mb-2">
                <FaCheckCircle className="h-5 w-5 text-purple-500" />
                <span className="font-medium text-gray-800">Consistency</span>
              </div>
              <p className="text-2xl font-bold text-gray-800">{qualityScore.consistency}%</p>
            </div>

            <div className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center space-x-3 mb-2">
                <FaCheckCircle className="h-5 w-5 text-orange-500" />
                <span className="font-medium text-gray-800">Timeliness</span>
              </div>
              <p className="text-2xl font-bold text-gray-800">{qualityScore.timeliness}%</p>
            </div>

            <div className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center space-x-3 mb-2">
                <FaCheckCircle className="h-5 w-5 text-red-500" />
                <span className="font-medium text-gray-800">Validity</span>
              </div>
              <p className="text-2xl font-bold text-gray-800">{qualityScore.validity}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Data Streams */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-800">Data Sources & Streams</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <FaDatabase className="h-4 w-4" />
            <span>{dataStreams.length} active streams</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dataStreams.map((stream) => (
            <div key={stream.id} className="backdrop-blur-sm bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    stream.status === 'active' ? 'bg-green-500' : 
                    stream.status === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                  }`}></div>
                  <span className="font-medium text-gray-800">{stream.name}</span>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  stream.status === 'active' ? 'bg-green-100 text-green-800' :
                  stream.status === 'error' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {stream.status}
                </span>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Source:</span>
                  <span>{stream.source}</span>
                </div>
                <div className="flex justify-between">
                  <span>Location:</span>
                  <span>{stream.location}</span>
                </div>
                <div className="flex justify-between">
                  <span>Parameters:</span>
                  <span>{stream.parameters.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Last Update:</span>
                  <span>{new Date(stream.lastUpdate).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 max-w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Export Data</h3>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Export Template
                </label>
                <select
                  value={selectedExportTemplate}
                  onChange={(e) => setSelectedExportTemplate(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Direct Export</option>
                  {exportTemplates.map(template => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleExport('csv')}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  CSV
                </button>
                <button
                  onClick={() => handleExport('json')}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                >
                  JSON
                </button>
                <button
                  onClick={() => handleExport('excel')}
                  className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                >
                  Excel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quality Modal */}
      {showQualityModal && qualityScore && (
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
                <div className="text-3xl font-bold text-gray-800 mb-2">{qualityScore.overall}%</div>
                <div className="text-sm text-gray-600">Overall Quality Score</div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Completeness</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 transition-all duration-300"
                        style={{ width: `${qualityScore.completeness}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityScore.completeness}%</span>
            </div>
          </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Accuracy</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${qualityScore.accuracy}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityScore.accuracy}%</span>
                  </div>
        </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Consistency</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-500 transition-all duration-300"
                        style={{ width: `${qualityScore.consistency}%` }}
                      ></div>
            </div>
                    <span className="text-sm font-medium">{qualityScore.consistency}%</span>
            </div>
          </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Timeliness</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 transition-all duration-300"
                        style={{ width: `${qualityScore.timeliness}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{qualityScore.timeliness}%</span>
                  </div>
        </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Validity</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 transition-all duration-300"
                        style={{ width: `${qualityScore.validity}%` }}
                      ></div>
            </div>
                    <span className="text-sm font-medium">{qualityScore.validity}%</span>
            </div>
          </div>
        </div>

              {qualityScore.details && (
                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-800 mb-2">Details</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>Passed Rules: {qualityScore.details.passedRules}/{qualityScore.details.totalRules}</div>
                    {qualityScore.details.warnings.length > 0 && (
                      <div className="text-yellow-600">
                        Warnings: {qualityScore.details.warnings.join(', ')}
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

export default DataVisualization
