import React, { useState, useEffect, useRef, useMemo } from 'react';
import { EnvironmentalDataPoint } from '../services/realTimeDataService';
import { QualityScore } from '../services/dataQualityService';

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

interface ChartConfig {
  id: string;
  name: string;
  config: VisualizationConfig;
  position: { x: number; y: number; width: number; height: number };
  isMinimized: boolean;
  isFullscreen: boolean;
}

const EnhancedDataVisualization: React.FC = () => {
  const [dataPoints, setDataPoints] = useState<EnvironmentalDataPoint[]>([]);
  const [charts, setCharts] = useState<ChartConfig[]>([]);
  const [selectedChart, setSelectedChart] = useState<string | null>(null);
  const [isAddingChart, setIsAddingChart] = useState(false);
  const [availableParameters, setAvailableParameters] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [qualityMetrics, setQualityMetrics] = useState<QualityScore | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRefs = useRef<{ [key: string]: any }>({});

  // Initialize default charts
  useEffect(() => {
    const defaultCharts: ChartConfig[] = [
      {
        id: 'chart_1',
        name: 'Temperature & Humidity Trends',
        config: {
          type: 'line',
          parameters: ['temperature', 'humidity'],
          timeRange: '24h',
          aggregation: 'hourly',
          showQuality: true,
          showAnomalies: true,
          showTrends: true,
          refreshInterval: 30000
        },
        position: { x: 0, y: 0, width: 600, height: 400 },
        isMinimized: false,
        isFullscreen: false
      },
      {
        id: 'chart_2',
        name: 'Air Quality Index',
        config: {
          type: 'area',
          parameters: ['airQuality', 'pm25', 'pm10'],
          timeRange: '6h',
          aggregation: 'minute',
          showQuality: true,
          showAnomalies: true,
          showTrends: false,
          refreshInterval: 15000
        },
        position: { x: 620, y: 0, width: 500, height: 350 },
        isMinimized: false,
        isFullscreen: false
      },
      {
        id: 'chart_3',
        name: 'Environmental Parameters Overview',
        config: {
          type: 'radar',
          parameters: ['temperature', 'humidity', 'airQuality', 'co2', 'tvoc'],
          timeRange: '1h',
          aggregation: 'raw',
          showQuality: false,
          showAnomalies: false,
          showTrends: false,
          refreshInterval: 10000
        },
        position: { x: 0, y: 420, width: 500, height: 350 },
        isMinimized: false,
        isFullscreen: false
      }
    ];

    setCharts(defaultCharts);
    setAvailableParameters(['temperature', 'humidity', 'pressure', 'airQuality', 'pm25', 'pm10', 'co2', 'tvoc', 'noise', 'uv', 'windSpeed', 'windDirection', 'rainfall']);
    setLocations(['New York', 'London', 'Tokyo', 'Sydney', 'Berlin']);
  }, []);

  // Mock data generation for demonstration
  useEffect(() => {
    const generateMockData = () => {
      const now = Date.now();
      const mockData: EnvironmentalDataPoint[] = [];
      
      for (let i = 0; i < 100; i++) {
        const timestamp = now - (100 - i) * 15 * 60 * 1000; // 15-minute intervals
        mockData.push({
          id: `mock_${i}`,
          timestamp,
          location: {
            latitude: 40.7128 + (Math.random() - 0.5) * 0.1,
            longitude: -74.0060 + (Math.random() - 0.5) * 0.1,
            city: locations[Math.floor(Math.random() * locations.length)] || 'New York',
            country: 'USA'
          },
          parameters: {
            temperature: 20 + Math.sin(i * 0.1) * 10 + (Math.random() - 0.5) * 2,
            humidity: 50 + Math.sin(i * 0.15) * 20 + (Math.random() - 0.5) * 5,
            pressure: 1013 + (Math.random() - 0.5) * 10,
            airQuality: 50 + Math.sin(i * 0.2) * 30 + (Math.random() - 0.5) * 10,
            pm25: 10 + Math.sin(i * 0.25) * 15 + (Math.random() - 0.5) * 3,
            pm10: 20 + Math.sin(i * 0.3) * 25 + (Math.random() - 0.5) * 5,
            co2: 400 + Math.sin(i * 0.1) * 100 + (Math.random() - 0.5) * 20,
            tvoc: 100 + Math.sin(i * 0.12) * 50 + (Math.random() - 0.5) * 10
          },
          source: 'sensor',
          quality: ['excellent', 'good', 'fair', 'poor'][Math.floor(Math.random() * 4)] as any,
          confidence: 0.8 + Math.random() * 0.2
        });
      }
      
      setDataPoints(mockData);
    };

    generateMockData();
    const interval = setInterval(generateMockData, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [locations]);

  // Calculate aggregated data for charts
  const getAggregatedData = useMemo(() => {
    return (parameters: string[], timeRange: string, aggregation: string) => {
      const now = Date.now();
      let timeWindow: number;
      
      switch (timeRange) {
        case '1h': timeWindow = 60 * 60 * 1000; break;
        case '6h': timeWindow = 6 * 60 * 60 * 1000; break;
        case '24h': timeWindow = 24 * 60 * 60 * 1000; break;
        case '7d': timeWindow = 7 * 24 * 60 * 60 * 1000; break;
        case '30d': timeWindow = 30 * 24 * 60 * 60 * 1000; break;
        default: timeWindow = 24 * 60 * 60 * 1000;
      }

      const filteredData = dataPoints.filter(dp => dp.timestamp >= now - timeWindow);
      
      if (aggregation === 'raw') {
        return filteredData;
      }

      // Group data by time intervals
      const groupedData = new Map<number, EnvironmentalDataPoint[]>();
      let interval: number;
      
      switch (aggregation) {
        case 'minute': interval = 60 * 1000; break;
        case 'hourly': interval = 60 * 60 * 1000; break;
        case 'daily': interval = 24 * 60 * 60 * 1000; break;
        default: interval = 60 * 60 * 1000;
      }

      filteredData.forEach(dp => {
        const timeKey = Math.floor(dp.timestamp / interval) * interval;
        if (!groupedData.has(timeKey)) {
          groupedData.set(timeKey, []);
        }
        groupedData.get(timeKey)!.push(dp);
      });

      // Calculate averages for each interval
      const aggregated: any[] = [];
      groupedData.forEach((points, timestamp) => {
        const aggregatedPoint: any = { timestamp };
        parameters.forEach(param => {
          const values = points.map(p => p.parameters[param as keyof typeof p.parameters]).filter(v => v !== undefined);
          if (values.length > 0) {
            aggregatedPoint[param] = values.reduce((sum, v) => sum + v, 0) / values.length;
          }
        });
        aggregated.push(aggregatedPoint);
      });

      return aggregated.sort((a, b) => a.timestamp - b.timestamp);
    };
  }, [dataPoints]);

  // Generate chart data
  const generateChartData = (chart: ChartConfig): ChartData => {
    const data = getAggregatedData(chart.config.parameters, chart.config.timeRange, chart.config.aggregation);
    
    const labels = data.map((d: any) => {
      const date = new Date(d.timestamp);
      switch (chart.config.aggregation) {
        case 'minute': return date.toLocaleTimeString();
        case 'hourly': return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        case 'daily': return date.toLocaleDateString();
        default: return date.toLocaleString();
      }
    });

    const datasets = chart.config.parameters.map((param, index) => {
      const colors = [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
        '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
      ];
      
      return {
        label: param.charAt(0).toUpperCase() + param.slice(1),
        data: data.map((d: any) => d[param] || 0),
        borderColor: colors[index % colors.length],
        backgroundColor: colors[index % colors.length] + '20',
        tension: 0.4,
        fill: chart.config.type === 'area'
      };
    });

    return { labels, datasets };
  };

  // Add new chart
  const addChart = (config: VisualizationConfig) => {
    const newChart: ChartConfig = {
      id: `chart_${Date.now()}`,
      name: `Chart ${charts.length + 1}`,
      config,
      position: { x: 50, y: 50, width: 500, height: 350 },
      isMinimized: false,
      isFullscreen: false
    };
    
    setCharts(prev => [...prev, newChart]);
    setIsAddingChart(false);
  };

  // Update chart position
  const updateChartPosition = (chartId: string, position: Partial<ChartConfig['position']>) => {
    setCharts(prev => prev.map(chart => 
      chart.id === chartId 
        ? { ...chart, position: { ...chart.position, ...position } }
        : chart
    ));
  };

  // Toggle chart minimized state
  const toggleChartMinimized = (chartId: string) => {
    setCharts(prev => prev.map(chart => 
      chart.id === chartId 
        ? { ...chart, isMinimized: !chart.isMinimized }
        : chart
    ));
  };

  // Toggle chart fullscreen state
  const toggleChartFullscreen = (chartId: string) => {
    setCharts(prev => prev.map(chart => 
      chart.id === chartId 
        ? { ...chart, isFullscreen: !chart.isFullscreen }
        : chart
    ));
  };

  // Delete chart
  const deleteChart = (chartId: string) => {
    setCharts(prev => prev.filter(chart => chart.id !== chartId));
  };

  // Export chart data
  const exportChartData = (chartId: string, format: 'csv' | 'json') => {
    const chart = charts.find(c => c.id === chartId);
    if (!chart) return;

    const data = getAggregatedData(chart.config.parameters, chart.config.timeRange, chart.config.aggregation);
    
    if (format === 'csv') {
      const csvContent = [
        ['timestamp', ...chart.config.parameters].join(','),
        ...data.map((d: any) => [
          new Date(d.timestamp).toISOString(),
          ...chart.config.parameters.map(param => d[param] || '')
        ].join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${chart.name}_${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      const jsonContent = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${chart.name}_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  // Render chart component
  const renderChart = (chart: ChartConfig) => {
    const chartData = generateChartData(chart);
    const { position, isMinimized, isFullscreen } = chart;

    if (isMinimized) {
      return (
        <div
          key={chart.id}
          className="absolute bg-white border border-gray-300 rounded-lg shadow-md cursor-pointer"
          style={{
            left: position.x,
            top: position.y,
            width: 200,
            height: 100
          }}
          onClick={() => toggleChartMinimized(chart.id)}
        >
          <div className="p-2 text-sm font-medium text-gray-700">
            {chart.name} (Minimized)
          </div>
          <div className="text-xs text-gray-500 px-2">
            Click to restore
          </div>
        </div>
      );
    }

    const chartStyle = isFullscreen ? {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 1000
    } : {
      position: 'absolute' as const,
      left: position.x,
      top: position.y,
      width: position.width,
      height: position.height
    };

    return (
      <div
        key={chart.id}
        className="bg-white border border-gray-300 rounded-lg shadow-lg"
        style={chartStyle}
      >
        {/* Chart Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">{chart.name}</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => exportChartData(chart.id, 'csv')}
              className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
            >
              CSV
            </button>
            <button
              onClick={() => exportChartData(chart.id, 'json')}
              className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
            >
              JSON
            </button>
            <button
              onClick={() => toggleChartFullscreen(chart.id)}
              className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
            >
              {isFullscreen ? 'Exit' : 'Full'}
            </button>
            <button
              onClick={() => toggleChartMinimized(chart.id)}
              className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Min
            </button>
            <button
              onClick={() => deleteChart(chart.id)}
              className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              ×
            </button>
          </div>
        </div>

        {/* Chart Content */}
        <div className="p-4">
          {chart.config.type === 'line' && (
            <div className="w-full h-64">
              <canvas
                ref={(el) => {
                  if (el) chartRefs.current[chart.id] = el;
                }}
                width={position.width - 32}
                height={position.height - 120}
              />
              <div className="text-center text-sm text-gray-500 mt-2">
                {chart.config.parameters.join(' • ')} | {chart.config.timeRange} | {chart.config.aggregation}
              </div>
            </div>
          )}

          {chart.config.type === 'area' && (
            <div className="w-full h-64">
              <canvas
                ref={(el) => {
                  if (el) chartRefs.current[chart.id] = el;
                }}
                width={position.width - 32}
                height={position.height - 120}
              />
              <div className="text-center text-sm text-gray-500 mt-2">
                Area Chart: {chart.config.parameters.join(' • ')}
              </div>
            </div>
          )}

          {chart.config.type === 'radar' && (
            <div className="w-full h-64">
              <canvas
                ref={(el) => {
                  if (el) chartRefs.current[chart.id] = el;
                }}
                width={position.width - 32}
                height={position.height - 120}
              />
              <div className="text-center text-sm text-gray-500 mt-2">
                Radar Chart: Current Values
              </div>
            </div>
          )}

          {chart.config.type === 'bar' && (
            <div className="w-full h-64">
              <canvas
                ref={(el) => {
                  if (el) chartRefs.current[chart.id] = el;
                }}
                width={position.width - 32}
                height={position.height - 120}
              />
              <div className="text-center text-sm text-gray-500 mt-2">
                Bar Chart: {chart.config.parameters.join(' • ')}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Add Chart Modal
  const renderAddChartModal = () => {
    if (!isAddingChart) return null;

    const [newConfig, setNewConfig] = useState<VisualizationConfig>({
      type: 'line',
      parameters: ['temperature'],
      timeRange: '24h',
      aggregation: 'hourly',
      showQuality: true,
      showAnomalies: true,
      showTrends: true,
      refreshInterval: 30000
    });

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-96 max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold mb-4">Add New Chart</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chart Type</label>
              <select
                value={newConfig.type}
                onChange={(e) => setNewConfig(prev => ({ ...prev, type: e.target.value as any }))}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="line">Line Chart</option>
                <option value="bar">Bar Chart</option>
                <option value="area">Area Chart</option>
                <option value="scatter">Scatter Plot</option>
                <option value="radar">Radar Chart</option>
                <option value="gauge">Gauge Chart</option>
                <option value="heatmap">Heatmap</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Parameters</label>
              <select
                multiple
                value={newConfig.parameters}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value);
                  setNewConfig(prev => ({ ...prev, parameters: selected }));
                }}
                className="w-full p-2 border border-gray-300 rounded-md h-24"
              >
                {availableParameters.map(param => (
                  <option key={param} value={param}>
                    {param.charAt(0).toUpperCase() + param.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Range</label>
              <select
                value={newConfig.timeRange}
                onChange={(e) => setNewConfig(prev => ({ ...prev, timeRange: e.target.value as any }))}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="1h">Last Hour</option>
                <option value="6h">Last 6 Hours</option>
                <option value="24h">Last 24 Hours</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Aggregation</label>
              <select
                value={newConfig.aggregation}
                onChange={(e) => setNewConfig(prev => ({ ...prev, aggregation: e.target.value as any }))}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="raw">Raw Data</option>
                <option value="minute">Per Minute</option>
                <option value="hourly">Per Hour</option>
                <option value="daily">Per Day</option>
              </select>
            </div>

            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={newConfig.showQuality}
                  onChange={(e) => setNewConfig(prev => ({ ...prev, showQuality: e.target.checked }))}
                  className="mr-2"
                />
                <span className="text-sm">Show Quality</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={newConfig.showAnomalies}
                  onChange={(e) => setNewConfig(prev => ({ ...prev, showAnomalies: e.target.checked }))}
                  className="mr-2"
                />
                <span className="text-sm">Show Anomalies</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={() => setIsAddingChart(false)}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => addChart(newConfig)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Add Chart
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Enhanced Data Visualization</h1>
          <p className="text-gray-600">
            Real-time environmental data visualization with interactive charts and analytics
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsAddingChart(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Add Chart
              </button>
              <button
                onClick={() => setCharts([])}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Clear All
              </button>
            </div>
            
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span>Data Points: {dataPoints.length}</span>
              <span>Charts: {charts.length}</span>
              <span>Last Update: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="relative bg-white rounded-lg shadow-md min-h-[800px]">
          {charts.map(renderChart)}
          
          {charts.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <div className="text-6xl mb-4">📊</div>
                <h3 className="text-xl font-medium mb-2">No Charts Yet</h3>
                <p className="text-gray-400">Click "Add Chart" to start visualizing your data</p>
              </div>
            </div>
          )}
        </div>

        {/* Add Chart Modal */}
        {renderAddChartModal()}
      </div>
    </div>
  );
};

export default EnhancedDataVisualization;
