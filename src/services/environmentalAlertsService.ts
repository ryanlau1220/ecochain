export interface AlertThreshold {
  id: string;
  name: string;
  parameter: string;
  location: string;
  condition: 'above' | 'below' | 'equals' | 'not_equals';
  value: number;
  unit: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  cooldown: number; // minutes
  lastTriggered?: number;
}

export interface EnvironmentalAlert {
  id: string;
  thresholdId: string;
  parameter: string;
  location: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  currentValue: number;
  thresholdValue: number;
  unit: string;
  timestamp: number;
  acknowledged: boolean;
  resolved: boolean;
  acknowledgedBy?: string;
  resolvedBy?: string;
  acknowledgedAt?: number;
  resolvedAt?: number;
  escalationLevel: number;
  relatedAlerts: string[];
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  conditions: AlertCondition[];
  actions: AlertAction[];
  enabled: boolean;
  priority: number;
}

export interface AlertCondition {
  parameter: string;
  operator: 'gt' | 'lt' | 'eq' | 'ne' | 'gte' | 'lte';
  value: number;
  duration: number; // minutes
  location?: string;
}

export interface AlertAction {
  type: 'notification' | 'email' | 'sms' | 'webhook' | 'escalation';
  target: string;
  template: string;
  delay: number; // minutes
}

export interface EarlyWarningSystem {
  id: string;
  name: string;
  description: string;
  parameters: string[];
  predictionWindow: number; // hours
  confidence: number;
  thresholds: {
    warning: number;
    critical: number;
  };
  enabled: boolean;
}

export interface AlertStatistics {
  totalAlerts: number;
  activeAlerts: number;
  acknowledgedAlerts: number;
  resolvedAlerts: number;
  alertsBySeverity: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  alertsByParameter: { [key: string]: number };
  averageResponseTime: number; // minutes
  escalationRate: number;
}

class EnvironmentalAlertsService {
  private thresholds: Map<string, AlertThreshold> = new Map();
  private alerts: Map<string, EnvironmentalAlert> = new Map();
  private rules: Map<string, AlertRule> = new Map();
  private earlyWarningSystems: Map<string, EarlyWarningSystem> = new Map();
  private alertHandlers: ((alert: EnvironmentalAlert) => void)[] = [];
  private escalationHandlers: ((alert: EnvironmentalAlert) => void)[] = [];
  private checkInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.initializeDefaultThresholds();
    this.initializeDefaultRules();
    this.initializeEarlyWarningSystems();
    this.startMonitoring();
  }

  // Initialize default thresholds
  private initializeDefaultThresholds(): void {
    const defaultThresholds: AlertThreshold[] = [
      {
        id: 'THRESHOLD_001',
        name: 'High Air Quality Alert',
        parameter: 'aqi',
        location: 'all',
        condition: 'above',
        value: 150,
        unit: 'AQI',
        severity: 'high',
        enabled: true,
        cooldown: 30
      },
      {
        id: 'THRESHOLD_002',
        name: 'Critical Air Quality Alert',
        parameter: 'aqi',
        location: 'all',
        condition: 'above',
        value: 300,
        unit: 'AQI',
        severity: 'critical',
        enabled: true,
        cooldown: 15
      },
      {
        id: 'THRESHOLD_003',
        name: 'High CO2 Levels',
        parameter: 'co2',
        location: 'all',
        condition: 'above',
        value: 1000,
        unit: 'ppm',
        severity: 'medium',
        enabled: true,
        cooldown: 60
      },
      {
        id: 'THRESHOLD_004',
        name: 'Critical CO2 Levels',
        parameter: 'co2',
        location: 'all',
        condition: 'above',
        value: 2000,
        unit: 'ppm',
        severity: 'critical',
        enabled: true,
        cooldown: 30
      },
      {
        id: 'THRESHOLD_005',
        name: 'High Temperature Alert',
        parameter: 'temperature',
        location: 'all',
        condition: 'above',
        value: 35,
        unit: '°C',
        severity: 'medium',
        enabled: true,
        cooldown: 45
      },
      {
        id: 'THRESHOLD_006',
        name: 'Critical Temperature Alert',
        parameter: 'temperature',
        location: 'all',
        condition: 'above',
        value: 40,
        unit: '°C',
        severity: 'critical',
        enabled: true,
        cooldown: 20
      },
      {
        id: 'THRESHOLD_007',
        name: 'Low Humidity Alert',
        parameter: 'humidity',
        location: 'all',
        condition: 'below',
        value: 20,
        unit: '%',
        severity: 'low',
        enabled: true,
        cooldown: 120
      },
      {
        id: 'THRESHOLD_008',
        name: 'High TVOC Alert',
        parameter: 'tvoc',
        location: 'all',
        condition: 'above',
        value: 500,
        unit: 'ppb',
        severity: 'high',
        enabled: true,
        cooldown: 45
      }
    ];

    defaultThresholds.forEach(threshold => {
      this.thresholds.set(threshold.id, threshold);
    });
  }

  // Initialize default rules
  private initializeDefaultRules(): void {
    const defaultRules: AlertRule[] = [
      {
        id: 'RULE_001',
        name: 'Air Quality Crisis',
        description: 'Triggered when AQI exceeds 300 for more than 15 minutes',
        conditions: [
          {
            parameter: 'aqi',
            operator: 'gt',
            value: 300,
            duration: 15
          }
        ],
        actions: [
          {
            type: 'notification',
            target: 'all_users',
            template: 'CRITICAL: Air quality crisis detected. Take immediate action.',
            delay: 0
          },
          {
            type: 'escalation',
            target: 'emergency_services',
            template: 'Emergency escalation: Air quality crisis in progress.',
            delay: 5
          }
        ],
        enabled: true,
        priority: 1
      },
      {
        id: 'RULE_002',
        name: 'CO2 Buildup Warning',
        description: 'Triggered when CO2 levels exceed 1500 ppm for more than 30 minutes',
        conditions: [
          {
            parameter: 'co2',
            operator: 'gt',
            value: 1500,
            duration: 30
          }
        ],
        actions: [
          {
            type: 'notification',
            target: 'facility_managers',
            template: 'WARNING: CO2 levels elevated. Check ventilation systems.',
            delay: 0
          }
        ],
        enabled: true,
        priority: 2
      }
    ];

    defaultRules.forEach(rule => {
      this.rules.set(rule.id, rule);
    });
  }

  // Initialize early warning systems
  private initializeEarlyWarningSystems(): void {
    const defaultSystems: EarlyWarningSystem[] = [
      {
        id: 'EWS_001',
        name: 'Air Quality Trend Warning',
        description: 'Predicts air quality deterioration based on trend analysis',
        parameters: ['aqi', 'pm25', 'pm10'],
        predictionWindow: 2,
        confidence: 0.85,
        thresholds: {
          warning: 100,
          critical: 150
        },
        enabled: true
      },
      {
        id: 'EWS_002',
        name: 'Temperature Spike Warning',
        description: 'Predicts temperature anomalies based on historical patterns',
        parameters: ['temperature'],
        predictionWindow: 1,
        confidence: 0.78,
        thresholds: {
          warning: 30,
          critical: 35
        },
        enabled: true
      }
    ];

    defaultSystems.forEach(system => {
      this.earlyWarningSystems.set(system.id, system);
    });
  }

  // Start monitoring
  private startMonitoring(): void {
    this.checkInterval = setInterval(() => {
      this.checkThresholds();
      this.checkRules();
      this.runEarlyWarningSystems();
    }, 60000); // Check every minute
  }

  // Check thresholds against current data
  checkThresholds(): void {
    // This would typically be called with real-time data
    // For now, we'll simulate some checks
    const now = Date.now();
    
    this.thresholds.forEach(threshold => {
      if (!threshold.enabled) return;
      
      // Check cooldown
      if (threshold.lastTriggered && 
          (now - threshold.lastTriggered) < (threshold.cooldown * 60 * 1000)) {
        return;
      }
      
      // Simulate threshold check (in real implementation, this would use actual sensor data)
      if (this.shouldTriggerThreshold(threshold)) {
        this.triggerThreshold(threshold);
      }
    });
  }

  // Check alert rules
  checkRules(): void {
    this.rules.forEach(rule => {
      if (!rule.enabled) return;
      
      if (this.evaluateRule(rule)) {
        this.executeRule(rule);
      }
    });
  }

  // Run early warning systems
  runEarlyWarningSystems(): void {
    this.earlyWarningSystems.forEach(system => {
      if (!system.enabled) return;
      
      const prediction = this.generatePrediction(system);
      if (prediction) {
        this.createEarlyWarning(system, prediction);
      }
    });
  }

  // Add new threshold
  addThreshold(threshold: Omit<AlertThreshold, 'id'>): string {
    const id = `THRESHOLD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newThreshold: AlertThreshold = {
      ...threshold,
      id
    };
    
    this.thresholds.set(id, newThreshold);
    return id;
  }

  // Update threshold
  updateThreshold(id: string, updates: Partial<AlertThreshold>): boolean {
    const threshold = this.thresholds.get(id);
    if (!threshold) return false;
    
    Object.assign(threshold, updates);
    return true;
  }

  // Delete threshold
  deleteThreshold(id: string): boolean {
    return this.thresholds.delete(id);
  }

  // Get all thresholds
  getAllThresholds(): AlertThreshold[] {
    return Array.from(this.thresholds.values());
  }

  // Get thresholds by parameter
  getThresholdsByParameter(parameter: string): AlertThreshold[] {
    return Array.from(this.thresholds.values())
      .filter(t => t.parameter === parameter && t.enabled);
  }

  // Get all alerts
  getAllAlerts(): EnvironmentalAlert[] {
    return Array.from(this.alerts.values());
  }

  // Get active alerts
  getActiveAlerts(): EnvironmentalAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => !alert.resolved)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  // Get alerts by severity
  getAlertsBySeverity(severity: EnvironmentalAlert['severity']): EnvironmentalAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => alert.severity === severity && !alert.resolved);
  }

  // Get alerts by parameter
  getAlertsByParameter(parameter: string): EnvironmentalAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => alert.parameter === parameter && !alert.resolved);
  }

  // Acknowledge alert
  acknowledgeAlert(alertId: string, acknowledgedBy: string): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.acknowledged) return false;
    
    alert.acknowledged = true;
    alert.acknowledgedBy = acknowledgedBy;
    alert.acknowledgedAt = Date.now();
    
    return true;
  }

  // Resolve alert
  resolveAlert(alertId: string, resolvedBy: string): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.resolved) return false;
    
    alert.resolved = true;
    alert.resolvedBy = resolvedBy;
    alert.resolvedAt = Date.now();
    
    return true;
  }

  // Get alert statistics
  getAlertStatistics(): AlertStatistics {
    const allAlerts = Array.from(this.alerts.values());
    const activeAlerts = allAlerts.filter(a => !a.resolved);
    const acknowledgedAlerts = allAlerts.filter(a => a.acknowledged && !a.resolved);
    const resolvedAlerts = allAlerts.filter(a => a.resolved);
    
    const alertsBySeverity = {
      low: allAlerts.filter(a => a.severity === 'low').length,
      medium: allAlerts.filter(a => a.severity === 'medium').length,
      high: allAlerts.filter(a => a.severity === 'high').length,
      critical: allAlerts.filter(a => a.severity === 'critical').length
    };
    
    const alertsByParameter: { [key: string]: number } = {};
    allAlerts.forEach(alert => {
      alertsByParameter[alert.parameter] = (alertsByParameter[alert.parameter] || 0) + 1;
    });
    
    const averageResponseTime = this.calculateAverageResponseTime(acknowledgedAlerts);
    const escalationRate = this.calculateEscalationRate(allAlerts);
    
    return {
      totalAlerts: allAlerts.length,
      activeAlerts: activeAlerts.length,
      acknowledgedAlerts: acknowledgedAlerts.length,
      resolvedAlerts: resolvedAlerts.length,
      alertsBySeverity,
      alertsByParameter,
      averageResponseTime,
      escalationRate
    };
  }

  // Register alert handler
  onAlert(handler: (alert: EnvironmentalAlert) => void): () => void {
    this.alertHandlers.push(handler);
    
    return () => {
      const index = this.alertHandlers.indexOf(handler);
      if (index > -1) {
        this.alertHandlers.splice(index, 1);
      }
    };
  }

  // Register escalation handler
  onEscalation(handler: (alert: EnvironmentalAlert) => void): () => void {
    this.escalationHandlers.push(handler);
    
    return () => {
      const index = this.escalationHandlers.indexOf(handler);
      if (index > -1) {
        this.escalationHandlers.splice(index, 1);
      }
    };
  }

  // Helper methods
  private shouldTriggerThreshold(threshold: AlertThreshold): boolean {
    // Simulate threshold check (in real implementation, this would use actual sensor data)
    const randomValue = Math.random() * 200;
    
    switch (threshold.condition) {
      case 'above':
        return randomValue > threshold.value;
      case 'below':
        return randomValue < threshold.value;
      case 'equals':
        return Math.abs(randomValue - threshold.value) < 5;
      case 'not_equals':
        return Math.abs(randomValue - threshold.value) > 5;
      default:
        return false;
    }
  }

  private triggerThreshold(threshold: AlertThreshold): void {
    const alert: EnvironmentalAlert = {
      id: `ALERT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      thresholdId: threshold.id,
      parameter: threshold.parameter,
      location: threshold.location,
      severity: threshold.severity,
      message: `${threshold.name}: ${threshold.parameter} ${threshold.condition} ${threshold.value} ${threshold.unit}`,
      currentValue: Math.random() * 200, // Simulated current value
      thresholdValue: threshold.value,
      unit: threshold.unit,
      timestamp: Date.now(),
      acknowledged: false,
      resolved: false,
      escalationLevel: 0,
      relatedAlerts: []
    };
    
    this.alerts.set(alert.id, alert);
    threshold.lastTriggered = Date.now();
    
    // Notify handlers
    this.alertHandlers.forEach(handler => handler(alert));
  }

  private evaluateRule(rule: AlertRule): boolean {
    // Simplified rule evaluation (in real implementation, this would check actual conditions)
    return Math.random() > 0.7; // 30% chance of triggering
  }

  private executeRule(rule: AlertRule): void {
    rule.actions.forEach(action => {
      setTimeout(() => {
        // Execute action (in real implementation, this would send notifications, emails, etc.)
        console.log(`Executing action: ${action.type} -> ${action.target}`);
      }, action.delay * 60 * 1000);
    });
  }

  private generatePrediction(system: EarlyWarningSystem): any {
    // Simplified prediction generation (in real implementation, this would use ML models)
    if (Math.random() > 0.8) { // 20% chance of prediction
      return {
        parameter: system.parameters[0],
        predictedValue: Math.random() * 200,
        confidence: system.confidence,
        timeframe: system.predictionWindow
      };
    }
    return null;
  }

  private createEarlyWarning(system: EarlyWarningSystem, prediction: any): void {
    const alert: EnvironmentalAlert = {
      id: `EW_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      thresholdId: system.id,
      parameter: prediction.parameter,
      location: 'all',
      severity: 'medium',
      message: `Early Warning: ${system.name} predicts ${prediction.parameter} will reach ${prediction.predictedValue.toFixed(1)} in ${prediction.timeframe} hours (${(prediction.confidence * 100).toFixed(0)}% confidence)`,
      currentValue: 0,
      thresholdValue: system.thresholds.warning,
      unit: 'units',
      timestamp: Date.now(),
      acknowledged: false,
      resolved: false,
      escalationLevel: 0,
      relatedAlerts: []
    };
    
    this.alerts.set(alert.id, alert);
    
    // Notify handlers
    this.alertHandlers.forEach(handler => handler(alert));
  }

  private calculateAverageResponseTime(alerts: EnvironmentalAlert[]): number {
    if (alerts.length === 0) return 0;
    
    const responseTimes = alerts
      .filter(a => a.acknowledgedAt)
      .map(a => (a.acknowledgedAt! - a.timestamp) / (1000 * 60)); // Convert to minutes
    
    if (responseTimes.length === 0) return 0;
    
    return responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
  }

  private calculateEscalationRate(alerts: EnvironmentalAlert[]): number {
    if (alerts.length === 0) return 0;
    
    const escalatedAlerts = alerts.filter(a => a.escalationLevel > 0);
    return (escalatedAlerts.length / alerts.length) * 100;
  }

  // Cleanup
  destroy(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
  }
}

export const environmentalAlertsService = new EnvironmentalAlertsService();
