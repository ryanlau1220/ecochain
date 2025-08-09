export interface DataPoint {
  id: string;
  timestamp: number;
  value: number;
  type: string;
  location: string;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  confidence: number;
}

export interface AnomalyDetectionResult {
  timestamp: number;
  value: number;
  anomalyScore: number;
  anomalyType: 'spike' | 'drop' | 'trend_change' | 'seasonal_shift';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface TrendAnalysisResult {
  trend: 'increasing' | 'decreasing' | 'stable' | 'fluctuating';
  slope: number;
  confidence: number;
  seasonality: boolean;
  forecast: {
    nextHour: number;
    nextDay: number;
    nextWeek: number;
  };
}

export interface DataQualityMetrics {
  completeness: number;
  accuracy: number;
  consistency: number;
  timeliness: number;
  overallScore: number;
  issues: string[];
  recommendations: string[];
}

export interface StatisticalSummary {
  mean: number;
  median: number;
  standardDeviation: number;
  variance: number;
  min: number;
  max: number;
  range: number;
  quartiles: {
    q1: number;
    q2: number;
    q3: number;
  };
  outliers: number[];
}

class EnhancedAnalyticsService {
  
  // Statistical Analysis
  calculateStatistics(data: number[]): StatisticalSummary {
    if (data.length === 0) {
      throw new Error('Data array cannot be empty');
    }

    const sorted = [...data].sort((a, b) => a - b);
    const n = data.length;
    
    const mean = data.reduce((sum, val) => sum + val, 0) / n;
    const median = n % 2 === 0 
      ? (sorted[n/2 - 1] + sorted[n/2]) / 2 
      : sorted[Math.floor(n/2)];
    
    const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const standardDeviation = Math.sqrt(variance);
    
    const q1 = sorted[Math.floor(n * 0.25)];
    const q3 = sorted[Math.floor(n * 0.75)];
    
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    const outliers = data.filter(val => val < lowerBound || val > upperBound);
    
    return {
      mean: Number(mean.toFixed(4)),
      median: Number(median.toFixed(4)),
      standardDeviation: Number(standardDeviation.toFixed(4)),
      variance: Number(variance.toFixed(4)),
      min: sorted[0],
      max: sorted[n - 1],
      range: sorted[n - 1] - sorted[0],
      quartiles: { q1, q2: median, q3 },
      outliers
    };
  }

  // Anomaly Detection using Z-Score and IQR methods
  detectAnomalies(data: DataPoint[], threshold: number = 2.5): AnomalyDetectionResult[] {
    if (data.length < 10) return [];
    
    const values = data.map(d => d.value);
    const stats = this.calculateStatistics(values);
    const anomalies: AnomalyDetectionResult[] = [];
    
    data.forEach((point, index) => {
      const zScore = Math.abs((point.value - stats.mean) / stats.standardDeviation);
      const iqr = stats.quartiles.q3 - stats.quartiles.q1;
      const lowerBound = stats.quartiles.q1 - 1.5 * iqr;
      const upperBound = stats.quartiles.q3 + 1.5 * iqr;
      
      let anomalyScore = 0;
      let anomalyType: AnomalyDetectionResult['anomalyType'] = 'spike';
      let severity: AnomalyDetectionResult['severity'] = 'low';
      
      // Z-Score based detection
      if (zScore > threshold) {
        anomalyScore = zScore;
        if (point.value > stats.mean) {
          anomalyType = 'spike';
        } else {
          anomalyType = 'drop';
        }
      }
      
      // IQR based detection
      if (point.value < lowerBound || point.value > upperBound) {
        anomalyScore = Math.max(anomalyScore, 3.0);
      }
      
      // Trend change detection (if we have enough data)
      if (index > 0 && index < data.length - 1) {
        const prev = data[index - 1].value;
        const curr = point.value;
        const next = data[index + 1].value;
        
        const prevDiff = Math.abs(curr - prev);
        const nextDiff = Math.abs(next - curr);
        const avgDiff = (prevDiff + nextDiff) / 2;
        
        if (Math.abs(curr - (prev + next) / 2) > avgDiff * 2) {
          anomalyScore = Math.max(anomalyScore, 2.0);
          anomalyType = 'trend_change';
        }
      }
      
      // Determine severity
      if (anomalyScore > 4.0) severity = 'critical';
      else if (anomalyScore > 3.0) severity = 'high';
      else if (anomalyScore > 2.0) severity = 'medium';
      else if (anomalyScore > 1.5) severity = 'low';
      
      if (anomalyScore > 1.5) {
        anomalies.push({
          timestamp: point.timestamp,
          value: point.value,
          anomalyScore: Number(anomalyScore.toFixed(2)),
          anomalyType,
          severity,
          description: this.generateAnomalyDescription(anomalyType, severity, point.value, stats.mean)
        });
      }
    });
    
    return anomalies.sort((a, b) => b.anomalyScore - a.anomalyScore);
  }

  // Trend Analysis and Forecasting
  analyzeTrends(data: DataPoint[], forecastPeriods: number = 24): TrendAnalysisResult {
    if (data.length < 10) {
      return {
        trend: 'stable',
        slope: 0,
        confidence: 0,
        seasonality: false,
        forecast: { nextHour: 0, nextDay: 0, nextWeek: 0 }
      };
    }
    
    const sortedData = [...data].sort((a, b) => a.timestamp - b.timestamp);
    const values = sortedData.map(d => d.value);
    const timestamps = sortedData.map(d => d.timestamp);
    
    // Linear regression for trend
    const n = values.length;
    const xMean = timestamps.reduce((sum, t) => sum + t, 0) / n;
    const yMean = values.reduce((sum, v) => sum + v, 0) / n;
    
    let numerator = 0;
    let denominator = 0;
    
    for (let i = 0; i < n; i++) {
      numerator += (timestamps[i] - xMean) * (values[i] - yMean);
      denominator += Math.pow(timestamps[i] - xMean, 2);
    }
    
    const slope = denominator !== 0 ? numerator / denominator : 0;
    const trend = this.determineTrend(slope);
    
    // Calculate confidence using R-squared
    const predicted = timestamps.map(t => yMean + slope * (t - xMean));
    const ssRes = values.reduce((sum, val, i) => sum + Math.pow(val - predicted[i], 2), 0);
    const ssTot = values.reduce((sum, val) => sum + Math.pow(val - yMean, 2), 0);
    const confidence = ssTot !== 0 ? (1 - ssRes / ssTot) * 100 : 0;
    
    // Simple seasonality detection (check for patterns)
    const seasonality = this.detectSeasonality(values);
    
    // Simple forecasting using linear extrapolation
    const lastTimestamp = timestamps[timestamps.length - 1];
    const lastValue = values[values.length - 1];
    
    const forecast = {
      nextHour: lastValue + slope * (60 * 60 * 1000), // 1 hour in ms
      nextDay: lastValue + slope * (24 * 60 * 60 * 1000), // 1 day in ms
      nextWeek: lastValue + slope * (7 * 24 * 60 * 60 * 1000) // 1 week in ms
    };
    
    return {
      trend,
      slope: Number(slope.toFixed(6)),
      confidence: Number(confidence.toFixed(2)),
      seasonality,
      forecast
    };
  }

  // Data Quality Assessment
  assessDataQuality(data: DataPoint[]): DataQualityMetrics {
    if (data.length === 0) {
      return {
        completeness: 0,
        accuracy: 0,
        consistency: 0,
        timeliness: 0,
        overallScore: 0,
        issues: ['No data available'],
        recommendations: ['Ensure data collection is active']
      };
    }
    
    const now = Date.now();
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Completeness: Check for missing timestamps
    const expectedInterval = this.calculateExpectedInterval(data);
    const missingPoints = this.countMissingDataPoints(data, expectedInterval);
    const completeness = Math.max(0, 100 - (missingPoints / data.length) * 100);
    
    if (completeness < 95) {
      issues.push(`Data completeness is ${completeness.toFixed(1)}%`);
      recommendations.push('Check sensor connectivity and data collection frequency');
    }
    
    // Accuracy: Based on confidence scores
    const avgConfidence = data.reduce((sum, d) => sum + d.confidence, 0) / data.length;
    const accuracy = avgConfidence;
    
    if (accuracy < 80) {
      issues.push(`Average confidence is ${accuracy.toFixed(1)}%`);
      recommendations.push('Calibrate sensors and improve measurement precision');
    }
    
    // Consistency: Check for data consistency
    const consistency = this.calculateDataConsistency(data);
    
    if (consistency < 85) {
      issues.push(`Data consistency is ${consistency.toFixed(1)}%`);
      recommendations.push('Review sensor calibration and environmental conditions');
    }
    
    // Timeliness: Check data freshness
    const avgAge = data.reduce((sum, d) => sum + (now - d.timestamp), 0) / data.length;
    const maxAge = 5 * 60 * 1000; // 5 minutes
    const timeliness = Math.max(0, 100 - (avgAge / maxAge) * 100);
    
    if (timeliness < 90) {
      issues.push(`Data timeliness is ${timeliness.toFixed(1)}%`);
      recommendations.push('Optimize data collection frequency and reduce latency');
    }
    
    // Overall score
    const overallScore = (completeness + accuracy + consistency + timeliness) / 4;
    
    if (overallScore >= 90) {
      recommendations.push('Data quality is excellent - maintain current practices');
    } else if (overallScore >= 75) {
      recommendations.push('Data quality is good - minor improvements recommended');
    } else {
      recommendations.push('Data quality needs attention - implement recommended fixes');
    }
    
    return {
      completeness: Number(completeness.toFixed(1)),
      accuracy: Number(accuracy.toFixed(1)),
      consistency: Number(consistency.toFixed(1)),
      timeliness: Number(timeliness.toFixed(1)),
      overallScore: Number(overallScore.toFixed(1)),
      issues,
      recommendations
    };
  }

  // Helper methods
  private determineTrend(slope: number): 'increasing' | 'decreasing' | 'stable' | 'fluctuating' {
    const threshold = 0.000001; // Very small threshold for stability
    if (Math.abs(slope) < threshold) return 'stable';
    if (slope > 0) return 'increasing';
    return 'decreasing';
  }

  private detectSeasonality(values: number[]): boolean {
    if (values.length < 24) return false; // Need at least 24 data points
    
    // Simple seasonality detection: check if there are repeating patterns
    const halfLength = Math.floor(values.length / 2);
    const firstHalf = values.slice(0, halfLength);
    const secondHalf = values.slice(halfLength);
    
    if (firstHalf.length !== secondHalf.length) return false;
    
    // Calculate correlation between halves
    const correlation = this.calculateCorrelation(firstHalf, secondHalf);
    return correlation > 0.7; // High correlation suggests seasonality
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    const xMean = x.reduce((sum, val) => sum + val, 0) / n;
    const yMean = y.reduce((sum, val) => sum + val, 0) / n;
    
    let numerator = 0;
    let xDenominator = 0;
    let yDenominator = 0;
    
    for (let i = 0; i < n; i++) {
      const xDiff = x[i] - xMean;
      const yDiff = y[i] - yMean;
      numerator += xDiff * yDiff;
      xDenominator += xDiff * xDiff;
      yDenominator += yDiff * yDiff;
    }
    
    if (xDenominator === 0 || yDenominator === 0) return 0;
    return numerator / Math.sqrt(xDenominator * yDenominator);
  }

  private calculateExpectedInterval(data: DataPoint[]): number {
    if (data.length < 2) return 60000; // Default 1 minute
    
    const sorted = [...data].sort((a, b) => a.timestamp - b.timestamp);
    const intervals: number[] = [];
    
    for (let i = 1; i < sorted.length; i++) {
      intervals.push(sorted[i].timestamp - sorted[i-1].timestamp);
    }
    
    return intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  }

  private countMissingDataPoints(data: DataPoint[], expectedInterval: number): number {
    if (data.length < 2) return 0;
    
    const sorted = [...data].sort((a, b) => a.timestamp - b.timestamp);
    let missingCount = 0;
    
    for (let i = 1; i < sorted.length; i++) {
      const actualInterval = sorted[i].timestamp - sorted[i-1].timestamp;
      const expectedCount = Math.round(actualInterval / expectedInterval);
      missingCount += Math.max(0, expectedCount - 1);
    }
    
    return missingCount;
  }

  private calculateDataConsistency(data: DataPoint[]): number {
    if (data.length < 2) return 100;
    
    const values = data.map(d => d.value);
    const stats = this.calculateStatistics(values);
    
    // Calculate coefficient of variation
    const cv = (stats.standardDeviation / stats.mean) * 100;
    
    // Lower CV means higher consistency
    const consistency = Math.max(0, 100 - cv);
    return Math.min(100, consistency);
  }

  private generateAnomalyDescription(
    type: AnomalyDetectionResult['anomalyType'],
    severity: AnomalyDetectionResult['severity'],
    value: number,
    mean: number
  ): string {
    const direction = value > mean ? 'above' : 'below';
    const severityText = severity === 'critical' ? 'critical' : 
                        severity === 'high' ? 'significant' : 
                        severity === 'medium' ? 'moderate' : 'minor';
    
    switch (type) {
      case 'spike':
        return `${severityText} spike detected - value ${direction} normal range`;
      case 'drop':
        return `${severityText} drop detected - value ${direction} normal range`;
      case 'trend_change':
        return `${severityText} trend change detected - pattern deviation from expected`;
      case 'seasonal_shift':
        return `${severityText} seasonal shift detected - unusual pattern for this time`;
      default:
        return `${severityText} anomaly detected - value ${direction} normal range`;
    }
  }
}

export const enhancedAnalyticsService = new EnhancedAnalyticsService();
