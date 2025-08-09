export interface DataValidationRule {
  id: string;
  name: string;
  parameter: string;
  type: 'range' | 'outlier' | 'consistency' | 'completeness' | 'timeliness' | 'custom';
  enabled: boolean;
  priority: number;
  config: {
    minValue?: number;
    maxValue?: number;
    allowedValues?: any[];
    maxOutlierScore?: number;
    maxMissingPercentage?: number;
    maxAgeMinutes?: number;
    customFunction?: string;
  };
  description: string;
}

export interface DataFilter {
  id: string;
  name: string;
  parameter: string;
  type: 'range' | 'outlier' | 'quality' | 'source' | 'location' | 'time';
  enabled: boolean;
  config: {
    minValue?: number;
    maxValue?: number;
    qualityThreshold?: 'excellent' | 'good' | 'fair' | 'poor';
    sources?: string[];
    locations?: string[];
    timeRange?: {
      start: number;
      end: number;
    };
  };
  description: string;
}

export interface QualityScore {
  overall: number;
  completeness: number;
  accuracy: number;
  consistency: number;
  timeliness: number;
  validity: number;
  details: {
    passedRules: number;
    totalRules: number;
    failedRules: string[];
    warnings: string[];
  };
}

export interface ValidationResult {
  passed: boolean;
  score: number;
  issues: ValidationIssue[];
  warnings: string[];
  recommendations: string[];
}

export interface ValidationIssue {
  ruleId: string;
  ruleName: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  parameter?: string;
  value?: any;
  expected?: any;
  timestamp: number;
}

export interface DataQualityReport {
  id: string;
  timestamp: number;
  dataSource: string;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  qualityScore: QualityScore;
  validationResults: ValidationResult[];
  filters: DataFilter[];
  summary: {
    topIssues: string[];
    improvementAreas: string[];
    complianceRate: number;
  };
}

import { EnvironmentalDataPoint } from './realTimeDataService';

class DataQualityService {
  private validationRules: Map<string, DataValidationRule> = new Map();
  private dataFilters: Map<string, DataFilter> = new Map();
  private qualityHistory: Map<string, QualityScore[]> = new Map();
  private customValidators: Map<string, Function> = new Map();

  constructor() {
    this.initializeDefaultRules();
    this.initializeDefaultFilters();
  }

  // Initialize default validation rules
  private initializeDefaultRules(): void {
    const defaultRules: DataValidationRule[] = [
      {
        id: 'RULE_TEMP_RANGE',
        name: 'Temperature Range Validation',
        parameter: 'temperature',
        type: 'range',
        enabled: true,
        priority: 1,
        config: {
          minValue: -50,
          maxValue: 60
        },
        description: 'Temperature must be between -50°C and 60°C'
      },
      {
        id: 'RULE_HUMIDITY_RANGE',
        name: 'Humidity Range Validation',
        parameter: 'humidity',
        type: 'range',
        enabled: true,
        priority: 1,
        config: {
          minValue: 0,
          maxValue: 100
        },
        description: 'Humidity must be between 0% and 100%'
      },
      {
        id: 'RULE_AQI_RANGE',
        name: 'Air Quality Index Range',
        parameter: 'airQuality',
        type: 'range',
        enabled: true,
        priority: 1,
        config: {
          minValue: 0,
          maxValue: 500
        },
        description: 'AQI must be between 0 and 500'
      },
      {
        id: 'RULE_PM25_RANGE',
        name: 'PM2.5 Range Validation',
        parameter: 'pm25',
        type: 'range',
        enabled: true,
        priority: 1,
        config: {
          minValue: 0,
          maxValue: 1000
        },
        description: 'PM2.5 must be between 0 and 1000 μg/m³'
      },
      {
        id: 'RULE_CO2_RANGE',
        name: 'CO2 Range Validation',
        parameter: 'co2',
        type: 'range',
        enabled: true,
        priority: 1,
        config: {
          minValue: 300,
          maxValue: 5000
        },
        description: 'CO2 must be between 300 and 5000 ppm'
      },
      {
        id: 'RULE_OUTLIER_DETECTION',
        name: 'Outlier Detection',
        parameter: 'all',
        type: 'outlier',
        enabled: true,
        priority: 2,
        config: {
          maxOutlierScore: 3.0
        },
        description: 'Detect statistical outliers using Z-score method'
      },
      {
        id: 'RULE_COMPLETENESS',
        name: 'Data Completeness Check',
        parameter: 'all',
        type: 'completeness',
        enabled: true,
        priority: 3,
        config: {
          maxMissingPercentage: 10
        },
        description: 'Ensure data completeness is above 90%'
      },
      {
        id: 'RULE_TIMELINESS',
        name: 'Data Timeliness Check',
        parameter: 'all',
        type: 'timeliness',
        enabled: true,
        priority: 2,
        config: {
          maxAgeMinutes: 15
        },
        description: 'Data must be less than 15 minutes old'
      }
    ];

    defaultRules.forEach(rule => {
      this.validationRules.set(rule.id, rule);
    });
  }

  // Initialize default data filters
  private initializeDefaultFilters(): void {
    const defaultFilters: DataFilter[] = [
      {
        id: 'FILTER_QUALITY_EXCELLENT',
        name: 'Excellent Quality Only',
        parameter: 'all',
        type: 'quality',
        enabled: false,
        config: {
          qualityThreshold: 'excellent'
        },
        description: 'Filter to show only excellent quality data'
      },
      {
        id: 'FILTER_ACTIVE_SOURCES',
        name: 'Active Sources Only',
        parameter: 'all',
        type: 'source',
        enabled: true,
        config: {
          sources: ['sensor', 'api']
        },
        description: 'Show data from active sources only'
      },
      {
        id: 'FILTER_RECENT_DATA',
        name: 'Recent Data Only',
        parameter: 'all',
        type: 'time',
        enabled: true,
        config: {
          timeRange: {
            start: Date.now() - 24 * 60 * 60 * 1000, // Last 24 hours
            end: Date.now()
          }
        },
        description: 'Show only data from the last 24 hours'
      }
    ];

    defaultFilters.forEach(filter => {
      this.dataFilters.set(filter.id, filter);
    });
  }

  // Validate a single data point
  validateDataPoint(dataPoint: EnvironmentalDataPoint): ValidationResult {
    const issues: ValidationIssue[] = [];
    const warnings: string[] = [];
    const recommendations: string[] = [];
    let passedRules = 0;
    let totalRules = 0;

    // Apply validation rules
    this.validationRules.forEach(rule => {
      if (!rule.enabled) return;
      
      totalRules++;
      const ruleResult = this.applyValidationRule(rule, dataPoint);
      
      if (ruleResult.passed) {
        passedRules++;
      } else {
        issues.push({
          ruleId: rule.id,
          ruleName: rule.name,
          severity: this.calculateIssueSeverity(rule, ruleResult),
          message: ruleResult.message,
          parameter: rule.parameter === 'all' ? undefined : rule.parameter,
          value: ruleResult.value,
          expected: ruleResult.expected,
          timestamp: Date.now()
        });
      }
    });

    // Calculate validation score
    const score = totalRules > 0 ? (passedRules / totalRules) * 100 : 100;
    const passed = score >= 80; // Pass if 80% or more rules pass

    // Generate recommendations based on issues
    if (issues.length > 0) {
      recommendations.push('Review and address validation issues to improve data quality');
      if (issues.some(i => i.severity === 'critical')) {
        recommendations.push('Critical validation failures detected - immediate attention required');
      }
    }

    return {
      passed,
      score,
      issues,
      warnings,
      recommendations
    };
  }

  // Apply a specific validation rule
  private applyValidationRule(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    try {
      switch (rule.type) {
        case 'range':
          return this.validateRange(rule, dataPoint);
        case 'outlier':
          return this.validateOutlier(rule, dataPoint);
        case 'consistency':
          return this.validateConsistency(rule, dataPoint);
        case 'completeness':
          return this.validateCompleteness(rule, dataPoint);
        case 'timeliness':
          return this.validateTimeliness(rule, dataPoint);
        case 'custom':
          return this.validateCustom(rule, dataPoint);
        default:
          return { passed: true, message: 'Unknown rule type' };
      }
    } catch (error) {
      return { passed: false, message: `Validation error: ${error}` };
    }
  }

  // Range validation
  private validateRange(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    const { config } = rule;
    const value = dataPoint.parameters[rule.parameter as keyof typeof dataPoint.parameters];
    
    if (value === undefined) {
      return { passed: true, message: 'Parameter not present' };
    }

    const minValid = config.minValue === undefined || value >= config.minValue;
    const maxValid = config.maxValue === undefined || value <= config.maxValue;
    
    if (minValid && maxValid) {
      return { passed: true, message: 'Value within valid range' };
    } else {
      const expected = `between ${config.minValue} and ${config.maxValue}`;
      return {
        passed: false,
        message: `Value ${value} is outside valid range`,
        value,
        expected
      };
    }
  }

  // Outlier validation using Z-score
  private validateOutlier(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    // This is a simplified outlier detection
    // In a real implementation, you would need historical data to calculate proper statistics
    const { config } = rule;
    
    // For now, we'll use a simple threshold-based approach
    const values = Object.values(dataPoint.parameters).filter(v => typeof v === 'number');
    if (values.length === 0) {
      return { passed: true, message: 'No numeric parameters to validate' };
    }

    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    // Check each parameter for outliers
    for (const [param, value] of Object.entries(dataPoint.parameters)) {
      if (typeof value === 'number' && stdDev > 0) {
        const zScore = Math.abs((value - mean) / stdDev);
        if (zScore > (config.maxOutlierScore || 3.0)) {
          return {
            passed: false,
            message: `Parameter ${param} is an outlier (Z-score: ${zScore.toFixed(2)})`,
            value,
            expected: `Z-score < ${config.maxOutlierScore || 3.0}`
          };
        }
      }
    }

    return { passed: true, message: 'No outliers detected' };
  }

  // Consistency validation
  private validateConsistency(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    // Check for logical consistency between related parameters
    const { parameters } = dataPoint;
    
    // Example: Temperature and humidity consistency
    if (parameters.temperature !== undefined && parameters.humidity !== undefined) {
      if (parameters.temperature > 40 && parameters.humidity > 90) {
        return {
          passed: false,
          message: 'High temperature and humidity combination is unlikely',
          value: `T: ${parameters.temperature}°C, H: ${parameters.humidity}%`,
          expected: 'Realistic temperature-humidity combination'
        };
      }
    }

    return { passed: true, message: 'Parameters are consistent' };
  }

  // Completeness validation
  private validateCompleteness(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    const { config } = rule;
    const totalParams = Object.keys(dataPoint.parameters).length;
    const presentParams = Object.values(dataPoint.parameters).filter(v => v !== undefined).length;
    const completeness = (presentParams / totalParams) * 100;
    
    if (completeness >= (100 - (config.maxMissingPercentage || 10))) {
      return { passed: true, message: `Data completeness: ${completeness.toFixed(1)}%` };
    } else {
      return {
        passed: false,
        message: `Data completeness too low: ${completeness.toFixed(1)}%`,
        value: completeness,
        expected: `> ${100 - (config.maxMissingPercentage || 10)}%`
      };
    }
  }

  // Timeliness validation
  private validateTimeliness(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    const { config } = rule;
    const age = Date.now() - dataPoint.timestamp;
    const ageMinutes = age / (1000 * 60);
    
    if (ageMinutes <= (config.maxAgeMinutes || 15)) {
      return { passed: true, message: `Data age: ${ageMinutes.toFixed(1)} minutes` };
    } else {
      return {
        passed: false,
        message: `Data too old: ${ageMinutes.toFixed(1)} minutes`,
        value: ageMinutes,
        expected: `≤ ${config.maxAgeMinutes || 15} minutes`
      };
    }
  }

  // Custom validation
  private validateCustom(rule: DataValidationRule, dataPoint: EnvironmentalDataPoint): {
    passed: boolean;
    message: string;
    value?: any;
    expected?: any;
  } {
    const customValidator = this.customValidators.get(rule.id);
    if (customValidator) {
      try {
        const result = customValidator(dataPoint, rule.config);
        return result;
      } catch (error) {
        return { passed: false, message: `Custom validation error: ${error}` };
      }
    }
    return { passed: true, message: 'No custom validator defined' };
  }

  // Calculate issue severity
  private calculateIssueSeverity(rule: DataValidationRule, result: any): ValidationIssue['severity'] {
    if (rule.priority === 1) return 'critical';
    if (rule.priority === 2) return 'high';
    if (rule.priority === 3) return 'medium';
    return 'low';
  }

  // Filter data based on active filters
  filterData(dataPoints: EnvironmentalDataPoint[]): EnvironmentalDataPoint[] {
    let filteredData = [...dataPoints];

    this.dataFilters.forEach(filter => {
      if (!filter.enabled) return;

      filteredData = filteredData.filter(dataPoint => {
        switch (filter.type) {
          case 'range':
            return this.applyRangeFilter(filter, dataPoint);
          case 'quality':
            return this.applyQualityFilter(filter, dataPoint);
          case 'source':
            return this.applySourceFilter(filter, dataPoint);
          case 'location':
            return this.applyLocationFilter(filter, dataPoint);
          case 'time':
            return this.applyTimeFilter(filter, dataPoint);
          default:
            return true;
        }
      });
    });

    return filteredData;
  }

  // Apply range filter
  private applyRangeFilter(filter: DataFilter, dataPoint: EnvironmentalDataPoint): boolean {
    const { config } = filter;
    const value = dataPoint.parameters[filter.parameter as keyof typeof dataPoint.parameters];
    
    if (value === undefined) return false;
    
    const minValid = config.minValue === undefined || value >= config.minValue;
    const maxValid = config.maxValue === undefined || value <= config.maxValue;
    
    return minValid && maxValid;
  }

  // Apply quality filter
  private applyQualityFilter(filter: DataFilter, dataPoint: EnvironmentalDataPoint): boolean {
    const { config } = filter;
    if (!config.qualityThreshold) return true;
    
    const qualityLevels = ['poor', 'fair', 'good', 'excellent'];
    const dataQualityIndex = qualityLevels.indexOf(dataPoint.quality);
    const thresholdIndex = qualityLevels.indexOf(config.qualityThreshold);
    
    return dataQualityIndex >= thresholdIndex;
  }

  // Apply source filter
  private applySourceFilter(filter: DataFilter, dataPoint: EnvironmentalDataPoint): boolean {
    const { config } = filter;
    if (!config.sources || config.sources.length === 0) return true;
    
    return config.sources.includes(dataPoint.source);
  }

  // Apply location filter
  private applyLocationFilter(filter: DataFilter, dataPoint: EnvironmentalDataPoint): boolean {
    const { config } = filter;
    if (!config.locations || config.locations.length === 0) return true;
    
    return config.locations.includes(dataPoint.location.city) || 
           config.locations.includes(dataPoint.location.country);
  }

  // Apply time filter
  private applyTimeFilter(filter: DataFilter, dataPoint: EnvironmentalDataPoint): boolean {
    const { config } = filter;
    if (!config.timeRange) return true;
    
    return dataPoint.timestamp >= config.timeRange.start && 
           dataPoint.timestamp <= config.timeRange.end;
  }

  // Calculate quality score for a dataset
  calculateQualityScore(dataPoints: EnvironmentalDataPoint[]): QualityScore {
    if (dataPoints.length === 0) {
      return {
        overall: 0,
        completeness: 0,
        accuracy: 0,
        consistency: 0,
        timeliness: 0,
        validity: 0,
        details: {
          passedRules: 0,
          totalRules: 0,
          failedRules: [],
          warnings: []
        }
      };
    }

    // Calculate individual quality metrics
    const completeness = this.calculateCompletenessScore(dataPoints);
    const accuracy = this.calculateAccuracyScore(dataPoints);
    const consistency = this.calculateConsistencyScore(dataPoints);
    const timeliness = this.calculateTimelinessScore(dataPoints);
    const validity = this.calculateValidityScore(dataPoints);

    // Overall score is weighted average
    const overall = (completeness + accuracy + consistency + timeliness + validity) / 5;

    return {
      overall: Number(overall.toFixed(2)),
      completeness: Number(completeness.toFixed(2)),
      accuracy: Number(accuracy.toFixed(2)),
      consistency: Number(consistency.toFixed(2)),
      timeliness: Number(timeliness.toFixed(2)),
      validity: Number(validity.toFixed(2)),
      details: {
        passedRules: 0, // Will be calculated during validation
        totalRules: 0,
        failedRules: [],
        warnings: []
      }
    };
  }

  // Calculate completeness score
  private calculateCompletenessScore(dataPoints: EnvironmentalDataPoint[]): number {
    const totalParams = Object.keys(dataPoints[0]?.parameters || {}).length;
    if (totalParams === 0) return 0;

    let totalCompleteness = 0;
    dataPoints.forEach(point => {
      const presentParams = Object.values(point.parameters).filter(v => v !== undefined).length;
      totalCompleteness += (presentParams / totalParams) * 100;
    });

    return totalCompleteness / dataPoints.length;
  }

  // Calculate accuracy score
  private calculateAccuracyScore(dataPoints: EnvironmentalDataPoint[]): number {
    if (dataPoints.length === 0) return 0;

    const totalConfidence = dataPoints.reduce((sum, point) => sum + point.confidence, 0);
    return totalConfidence / dataPoints.length;
  }

  // Calculate consistency score
  private calculateConsistencyScore(dataPoints: EnvironmentalDataPoint[]): number {
    if (dataPoints.length < 2) return 100;

    // Calculate coefficient of variation for each parameter
    const params = Object.keys(dataPoints[0]?.parameters || {});
    let totalConsistency = 0;

    params.forEach(param => {
      const values = dataPoints
        .map(p => p.parameters[param as keyof typeof p.parameters])
        .filter(v => typeof v === 'number');

      if (values.length > 1) {
        const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
        const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);
        const cv = mean !== 0 ? (stdDev / mean) * 100 : 0;
        totalConsistency += Math.max(0, 100 - cv);
      } else {
        totalConsistency += 100;
      }
    });

    return totalConsistency / params.length;
  }

  // Calculate timeliness score
  private calculateTimelinessScore(dataPoints: EnvironmentalDataPoint[]): number {
    if (dataPoints.length === 0) return 0;

    const now = Date.now();
    const maxAge = 15 * 60 * 1000; // 15 minutes
    let totalTimeliness = 0;

    dataPoints.forEach(point => {
      const age = now - point.timestamp;
      const timeliness = Math.max(0, 100 - (age / maxAge) * 100);
      totalTimeliness += timeliness;
    });

    return totalTimeliness / dataPoints.length;
  }

  // Calculate validity score
  private calculateValidityScore(dataPoints: EnvironmentalDataPoint[]): number {
    if (dataPoints.length === 0) return 0;

    let validCount = 0;
    dataPoints.forEach(point => {
      const validation = this.validateDataPoint(point);
      if (validation.passed) validCount++;
    });

    return (validCount / dataPoints.length) * 100;
  }

  // Add custom validation rule
  addCustomValidationRule(rule: DataValidationRule, validator: Function): void {
    this.validationRules.set(rule.id, rule);
    this.customValidators.set(rule.id, validator);
  }

  // Add data filter
  addDataFilter(filter: DataFilter): void {
    this.dataFilters.set(filter.id, filter);
  }

  // Update filter
  updateFilter(filterId: string, updates: Partial<DataFilter>): boolean {
    const filter = this.dataFilters.get(filterId);
    if (!filter) return false;
    
    Object.assign(filter, updates);
    return true;
  }

  // Get all validation rules
  getValidationRules(): DataValidationRule[] {
    return Array.from(this.validationRules.values());
  }

  // Get all data filters
  getDataFilters(): DataFilter[] {
    return Array.from(this.dataFilters.values());
  }

  // Get quality history for a data source
  getQualityHistory(sourceId: string): QualityScore[] {
    return this.qualityHistory.get(sourceId) || [];
  }

  // Store quality score in history
  storeQualityScore(sourceId: string, score: QualityScore): void {
    if (!this.qualityHistory.has(sourceId)) {
      this.qualityHistory.set(sourceId, []);
    }
    
    const history = this.qualityHistory.get(sourceId)!;
    history.push(score);
    
    // Keep only last 100 scores
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }
  }

  // Generate comprehensive quality report
  generateQualityReport(dataPoints: EnvironmentalDataPoint[], sourceId: string): DataQualityReport {
    const qualityScore = this.calculateQualityScore(dataPoints);
    const validationResults = dataPoints.map(point => this.validateDataPoint(point));
    
    // Store quality score in history
    this.storeQualityScore(sourceId, qualityScore);
    
    // Calculate summary statistics
    const totalIssues = validationResults.reduce((sum, result) => sum + result.issues.length, 0);
    const criticalIssues = validationResults.reduce((sum, result) => 
      sum + result.issues.filter(i => i.severity === 'critical').length, 0
    );
    
    const topIssues = this.getTopIssues(validationResults);
    const improvementAreas = this.getImprovementAreas(qualityScore);
    const complianceRate = ((dataPoints.length - totalIssues) / dataPoints.length) * 100;
    
    return {
      id: `REPORT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      dataSource: sourceId,
      totalRecords: dataPoints.length,
      validRecords: dataPoints.length - totalIssues,
      invalidRecords: totalIssues,
      qualityScore,
      validationResults,
      filters: Array.from(this.dataFilters.values()).filter(f => f.enabled),
      summary: {
        topIssues,
        improvementAreas,
        complianceRate: Number(complianceRate.toFixed(2))
      }
    };
  }

  // Get top issues from validation results
  private getTopIssues(validationResults: ValidationResult[]): string[] {
    const issueCounts: { [key: string]: number } = {};
    
    validationResults.forEach(result => {
      result.issues.forEach(issue => {
        const key = `${issue.ruleName}: ${issue.message}`;
        issueCounts[key] = (issueCounts[key] || 0) + 1;
      });
    });
    
    return Object.entries(issueCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([issue]) => issue);
  }

  // Get improvement areas based on quality score
  private getImprovementAreas(qualityScore: QualityScore): string[] {
    const areas: string[] = [];
    
    if (qualityScore.completeness < 90) areas.push('Data completeness');
    if (qualityScore.accuracy < 85) areas.push('Data accuracy');
    if (qualityScore.consistency < 80) areas.push('Data consistency');
    if (qualityScore.timeliness < 90) areas.push('Data timeliness');
    if (qualityScore.validity < 95) areas.push('Data validity');
    
    return areas;
  }

  // Cleanup
  destroy(): void {
    this.validationRules.clear();
    this.dataFilters.clear();
    this.qualityHistory.clear();
    this.customValidators.clear();
  }
}

export const dataQualityService = new DataQualityService();
