export interface SensorNode {
  id: string;
  name: string;
  type: string;
  location: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
    elevation: number;
  };
  status: 'online' | 'offline' | 'maintenance' | 'error';
  health: {
    battery: number;
    signal: number;
    temperature: number;
    uptime: number;
    lastCalibration: string;
    nextCalibration: string;
  };
  capabilities: string[];
  firmware: string;
  lastSeen: number;
  dataQuality: {
    accuracy: number;
    precision: number;
    reliability: number;
  };
  alerts: SensorAlert[];
}

export interface SensorAlert {
  id: string;
  type: 'battery_low' | 'signal_weak' | 'temperature_high' | 'calibration_due' | 'data_quality_poor' | 'offline';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: number;
  acknowledged: boolean;
  resolved: boolean;
}

export interface NetworkTopology {
  nodes: SensorNode[];
  connections: NetworkConnection[];
  clusters: SensorCluster[];
  coverage: CoverageMap;
}

export interface NetworkConnection {
  from: string;
  to: string;
  type: 'direct' | 'relay' | 'gateway';
  strength: number;
  latency: number;
}

export interface SensorCluster {
  id: string;
  name: string;
  nodes: string[];
  center: {
    latitude: number;
    longitude: number;
  };
  coverage: number;
  redundancy: number;
}

export interface CoverageMap {
  totalArea: number;
  coveredArea: number;
  coveragePercentage: number;
  gaps: CoverageGap[];
}

export interface CoverageGap {
  id: string;
  location: {
    latitude: number;
    longitude: number;
    radius: number;
  };
  priority: 'low' | 'medium' | 'high';
  description: string;
}

class SensorNetworkService {
  private sensors: Map<string, SensorNode> = new Map();
  private networkTopology: NetworkTopology;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private alertHandlers: ((alert: SensorAlert) => void)[] = [];

  constructor() {
    this.initializeDefaultNetwork();
    this.startHealthMonitoring();
  }

  // Initialize default sensor network
  private initializeDefaultNetwork() {
    const defaultSensors: SensorNode[] = [
      {
        id: 'SENSOR_001',
        name: 'Central Monitoring Station',
        type: 'multi-parameter',
        location: {
          latitude: 40.7128,
          longitude: -74.0060,
          city: 'New York',
          country: 'US',
          elevation: 10
        },
        status: 'online',
        health: {
          battery: 95,
          signal: 98,
          temperature: 22,
          uptime: 99.8,
          lastCalibration: '2024-01-15',
          nextCalibration: '2024-04-15'
        },
        capabilities: ['temperature', 'humidity', 'air_quality', 'pressure', 'co2'],
        firmware: 'v2.1.4',
        lastSeen: Date.now(),
        dataQuality: {
          accuracy: 98.5,
          precision: 99.2,
          reliability: 99.8
        },
        alerts: []
      },
      {
        id: 'SENSOR_002',
        name: 'Urban Air Quality Monitor',
        type: 'air_quality',
        location: {
          latitude: 34.0522,
          longitude: -118.2437,
          city: 'Los Angeles',
          country: 'US',
          elevation: 93
        },
        status: 'online',
        health: {
          battery: 87,
          signal: 92,
          temperature: 25,
          uptime: 99.5,
          lastCalibration: '2024-01-10',
          nextCalibration: '2024-04-10'
        },
        capabilities: ['pm25', 'pm10', 'aqi', 'tvoc'],
        firmware: 'v2.1.2',
        lastSeen: Date.now(),
        dataQuality: {
          accuracy: 97.8,
          precision: 98.9,
          reliability: 99.1
        },
        alerts: []
      },
      {
        id: 'SENSOR_003',
        name: 'Industrial Zone Monitor',
        type: 'industrial',
        location: {
          latitude: 41.8781,
          longitude: -87.6298,
          city: 'Chicago',
          country: 'US',
          elevation: 179
        },
        status: 'maintenance',
        health: {
          battery: 45,
          signal: 78,
          temperature: 28,
          uptime: 95.2,
          lastCalibration: '2024-01-05',
          nextCalibration: '2024-02-05'
        },
        capabilities: ['temperature', 'humidity', 'co2', 'tvoc', 'noise'],
        firmware: 'v2.0.9',
        lastSeen: Date.now() - 300000, // 5 minutes ago
        dataQuality: {
          accuracy: 92.1,
          precision: 94.3,
          reliability: 89.7
        },
        alerts: []
      }
    ];

    defaultSensors.forEach(sensor => {
      this.sensors.set(sensor.id, sensor);
    });

    this.networkTopology = this.buildNetworkTopology();
  }

  // Get all sensors
  getAllSensors(): SensorNode[] {
    return Array.from(this.sensors.values());
  }

  // Get sensor by ID
  getSensor(id: string): SensorNode | undefined {
    return this.sensors.get(id);
  }

  // Add new sensor
  addSensor(sensor: Omit<SensorNode, 'id' | 'lastSeen' | 'alerts'>): string {
    const id = `SENSOR_${Date.now()}`;
    const newSensor: SensorNode = {
      ...sensor,
      id,
      lastSeen: Date.now(),
      alerts: []
    };
    
    this.sensors.set(id, newSensor);
    this.updateNetworkTopology();
    return id;
  }

  // Update sensor status
  updateSensorStatus(id: string, status: SensorNode['status']): boolean {
    const sensor = this.sensors.get(id);
    if (!sensor) return false;
    
    sensor.status = status;
    sensor.lastSeen = Date.now();
    
    if (status === 'offline' || status === 'error') {
      this.createAlert(id, 'offline', 'high', `Sensor ${sensor.name} is ${status}`);
    }
    
    return true;
  }

  // Update sensor health metrics
  updateSensorHealth(id: string, health: Partial<SensorNode['health']>): boolean {
    const sensor = this.sensors.get(id);
    if (!sensor) return false;
    
    Object.assign(sensor.health, health);
    sensor.lastSeen = Date.now();
    
    // Check for health-based alerts
    this.checkHealthAlerts(sensor);
    
    return true;
  }

  // Update sensor data quality
  updateDataQuality(id: string, quality: Partial<SensorNode['dataQuality']>): boolean {
    const sensor = this.sensors.get(id);
    if (!sensor) return false;
    
    Object.assign(sensor.dataQuality, quality);
    
    // Check for quality-based alerts
    if (quality.accuracy && quality.accuracy < 90) {
      this.createAlert(id, 'data_quality_poor', 'medium', `Data accuracy dropped to ${quality.accuracy}%`);
    }
    
    return true;
  }

  // Create sensor alert
  createAlert(sensorId: string, type: SensorAlert['type'], severity: SensorAlert['severity'], message: string): string {
    const alert: SensorAlert = {
      id: `ALERT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      severity,
      message,
      timestamp: Date.now(),
      acknowledged: false,
      resolved: false
    };
    
    const sensor = this.sensors.get(sensorId);
    if (sensor) {
      sensor.alerts.push(alert);
      
      // Notify alert handlers
      this.alertHandlers.forEach(handler => handler(alert));
    }
    
    return alert.id;
  }

  // Acknowledge alert
  acknowledgeAlert(sensorId: string, alertId: string): boolean {
    const sensor = this.sensors.get(sensorId);
    if (!sensor) return false;
    
    const alert = sensor.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      return true;
    }
    
    return false;
  }

  // Resolve alert
  resolveAlert(sensorId: string, alertId: string): boolean {
    const sensor = this.sensors.get(sensorId);
    if (!sensor) return false;
    
    const alert = sensor.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      return true;
    }
    
    return false;
  }

  // Get network topology
  getNetworkTopology(): NetworkTopology {
    return this.networkTopology;
  }

  // Get sensor clusters
  getSensorClusters(): SensorCluster[] {
    return this.networkTopology.clusters;
  }

  // Get coverage map
  getCoverageMap(): CoverageMap {
    return this.networkTopology.coverage;
  }

  // Get active alerts
  getActiveAlerts(): SensorAlert[] {
    const allAlerts: SensorAlert[] = [];
    this.sensors.forEach(sensor => {
      allAlerts.push(...sensor.alerts.filter(alert => !alert.resolved));
    });
    return allAlerts.sort((a, b) => b.timestamp - a.timestamp);
  }

  // Get sensors by status
  getSensorsByStatus(status: SensorNode['status']): SensorNode[] {
    return Array.from(this.sensors.values()).filter(sensor => sensor.status === status);
  }

  // Get sensors by type
  getSensorsByType(type: string): SensorNode[] {
    return Array.from(this.sensors.values()).filter(sensor => sensor.type === type);
  }

  // Get sensors by location
  getSensorsByLocation(city: string): SensorNode[] {
    return Array.from(this.sensors.values()).filter(sensor => 
      sensor.location.city.toLowerCase().includes(city.toLowerCase())
    );
  }

  // Register alert handler
  onAlert(handler: (alert: SensorAlert) => void): () => void {
    this.alertHandlers.push(handler);
    
    // Return unsubscribe function
    return () => {
      const index = this.alertHandlers.indexOf(handler);
      if (index > -1) {
        this.alertHandlers.splice(index, 1);
      }
    };
  }

  // Start health monitoring
  private startHealthMonitoring(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000); // Check every 30 seconds
  }

  // Perform health check on all sensors
  private performHealthCheck(): void {
    this.sensors.forEach(sensor => {
      // Check battery level
      if (sensor.health.battery < 20) {
        this.createAlert(sensor.id, 'battery_low', 'high', `Battery level critical: ${sensor.health.battery}%`);
      } else if (sensor.health.battery < 40) {
        this.createAlert(sensor.id, 'battery_low', 'medium', `Battery level low: ${sensor.health.battery}%`);
      }
      
      // Check signal strength
      if (sensor.health.signal < 50) {
        this.createAlert(sensor.id, 'signal_weak', 'high', `Signal strength weak: ${sensor.health.signal}%`);
      }
      
      // Check temperature
      if (sensor.health.temperature > 60) {
        this.createAlert(sensor.id, 'temperature_high', 'critical', `Temperature too high: ${sensor.health.temperature}°C`);
      }
      
      // Check calibration due
      const nextCalibration = new Date(sensor.health.nextCalibration);
      const daysUntilCalibration = Math.ceil((nextCalibration.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      
      if (daysUntilCalibration <= 0) {
        this.createAlert(sensor.id, 'calibration_due', 'high', 'Calibration overdue');
      } else if (daysUntilCalibration <= 7) {
        this.createAlert(sensor.id, 'calibration_due', 'medium', `Calibration due in ${daysUntilCalibration} days`);
      }
      
      // Check if sensor is offline (no updates in last 5 minutes)
      if (Date.now() - sensor.lastSeen > 5 * 60 * 1000 && sensor.status === 'online') {
        this.updateSensorStatus(sensor.id, 'offline');
      }
    });
  }

  // Check health-based alerts
  private checkHealthAlerts(sensor: SensorNode): void {
    if (sensor.health.battery < 20) {
      this.createAlert(sensor.id, 'battery_low', 'high', `Battery level critical: ${sensor.health.battery}%`);
    }
    
    if (sensor.health.signal < 50) {
      this.createAlert(sensor.id, 'signal_weak', 'high', `Signal strength weak: ${sensor.health.signal}%`);
    }
    
    if (sensor.health.temperature > 60) {
      this.createAlert(sensor.id, 'temperature_high', 'critical', `Temperature too high: ${sensor.health.temperature}°C`);
    }
  }

  // Build network topology
  private buildNetworkTopology(): NetworkTopology {
    const nodes = Array.from(this.sensors.values());
    
    // Build connections (simplified - in real implementation, this would be based on actual network topology)
    const connections: NetworkConnection[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const distance = this.calculateDistance(nodes[i].location, nodes[j].location);
        if (distance < 100) { // Within 100km
          connections.push({
            from: nodes[i].id,
            to: nodes[j].id,
            type: 'direct',
            strength: Math.max(0, 100 - distance / 10),
            latency: distance * 0.1
          });
        }
      }
    }
    
    // Build clusters (geographic clustering)
    const clusters = this.buildGeographicClusters(nodes);
    
    // Calculate coverage
    const coverage = this.calculateCoverage(nodes, clusters);
    
    return {
      nodes,
      connections,
      clusters,
      coverage
    };
  }

  // Build geographic clusters
  private buildGeographicClusters(nodes: SensorNode[]): SensorCluster[] {
    const clusters: SensorCluster[] = [];
    const visited = new Set<string>();
    
    nodes.forEach(node => {
      if (visited.has(node.id)) return;
      
      const cluster = {
        id: `CLUSTER_${clusters.length + 1}`,
        name: `${node.location.city} Cluster`,
        nodes: [node.id],
        center: { ...node.location },
        coverage: 0,
        redundancy: 1
      };
      
      visited.add(node.id);
      
      // Find nearby nodes
      nodes.forEach(otherNode => {
        if (otherNode.id === node.id || visited.has(otherNode.id)) return;
        
        const distance = this.calculateDistance(node.location, otherNode.location);
        if (distance < 50) { // Within 50km
          cluster.nodes.push(otherNode.id);
          visited.add(otherNode.id);
          
          // Update cluster center
          cluster.center.latitude = (cluster.center.latitude + otherNode.location.latitude) / 2;
          cluster.center.longitude = (cluster.center.longitude + otherNode.location.longitude) / 2;
        }
      });
      
      cluster.coverage = this.calculateClusterCoverage(cluster, nodes);
      cluster.redundancy = cluster.nodes.length;
      
      clusters.push(cluster);
    });
    
    return clusters;
  }

  // Calculate distance between two locations
  private calculateDistance(loc1: SensorNode['location'], loc2: SensorNode['location']): number {
    const R = 6371; // Earth's radius in km
    const dLat = (loc2.latitude - loc1.latitude) * Math.PI / 180;
    const dLon = (loc2.longitude - loc1.longitude) * Math.PI / 180;
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(loc1.latitude * Math.PI / 180) * Math.cos(loc2.latitude * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  // Calculate cluster coverage
  private calculateClusterCoverage(cluster: SensorCluster, allNodes: SensorNode[]): number {
    // Simplified coverage calculation
    const clusterNodes = allNodes.filter(n => cluster.nodes.includes(n.id));
    const avgQuality = clusterNodes.reduce((sum, n) => sum + n.dataQuality.reliability, 0) / clusterNodes.length;
    return Math.min(100, avgQuality);
  }

  // Calculate overall coverage
  private calculateCoverage(nodes: SensorNode[], clusters: SensorCluster[]): CoverageMap {
    const totalArea = 1000000; // 1M km² (simplified)
    const coveredArea = clusters.reduce((sum, cluster) => sum + (cluster.coverage / 100) * 50000, 0);
    const coveragePercentage = (coveredArea / totalArea) * 100;
    
    // Identify coverage gaps
    const gaps: CoverageGap[] = [];
    if (coveragePercentage < 80) {
      gaps.push({
        id: 'GAP_001',
        location: {
          latitude: 39.8283,
          longitude: -98.5795,
          radius: 100
        },
        priority: 'medium',
        description: 'Central US coverage gap'
      });
    }
    
    return {
      totalArea,
      coveredArea,
      coveragePercentage,
      gaps
    };
  }

  // Update network topology
  private updateNetworkTopology(): void {
    this.networkTopology = this.buildNetworkTopology();
  }

  // Cleanup
  destroy(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}

export const sensorNetworkService = new SensorNetworkService();
