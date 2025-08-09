export interface ExportFormat {
  id: string;
  name: string;
  extension: string;
  mimeType: string;
  description: string;
}

export interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  format: string;
  fields: string[];
  filters?: Record<string, any>;
  schedule?: {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string; // HH:MM format
    dayOfWeek?: number; // 0-6 for weekly
    dayOfMonth?: number; // 1-31 for monthly
  };
  lastRun?: number;
  nextRun?: number;
}

export interface ExportJob {
  id: string;
  templateId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  startTime?: number;
  endTime?: number;
  fileUrl?: string;
  fileSize?: number;
  recordCount: number;
  error?: string;
  metadata?: Record<string, any>;
}

export interface ReportConfig {
  id: string;
  name: string;
  description: string;
  type: 'summary' | 'detailed' | 'trend' | 'comparison' | 'custom';
  parameters: {
    timeRange: '1h' | '6h' | '24h' | '7d' | '30d' | 'custom';
    customStart?: number;
    customEnd?: number;
    locations?: string[];
    parameters?: string[];
    aggregation?: 'raw' | 'hourly' | 'daily' | 'weekly' | 'monthly';
    includeCharts?: boolean;
    includeQualityMetrics?: boolean;
  };
  schedule?: {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    recipients: string[];
    format: 'pdf' | 'html' | 'csv' | 'json';
  };
  lastGenerated?: number;
  nextGeneration?: number;
}

export interface GeneratedReport {
  id: string;
  configId: string;
  timestamp: number;
  timeRange: {
    start: number;
    end: number;
  };
  summary: {
    totalRecords: number;
    locations: string[];
    parameters: string[];
    qualityScore: number;
    anomalies: number;
    alerts: number;
  };
  data: {
    raw?: any[];
    aggregated?: any[];
    charts?: any[];
    qualityMetrics?: any;
  };
  fileUrl?: string;
  fileSize?: number;
  format: string;
  metadata?: Record<string, any>;
}

import { EnvironmentalDataPoint } from './realTimeDataService';
import { QualityScore, DataQualityReport } from './dataQualityService';

class DataExportService {
  private exportFormats: Map<string, ExportFormat> = new Map();
  private exportTemplates: Map<string, ExportTemplate> = new Map();
  private exportJobs: Map<string, ExportJob> = new Map();
  private reportConfigs: Map<string, ReportConfig> = new Map();
  private generatedReports: Map<string, GeneratedReport> = new Map();
  private scheduledJobs: Map<string, NodeJS.Timeout> = new Map();

  constructor() {
    this.initializeExportFormats();
    this.initializeDefaultTemplates();
    this.initializeDefaultReports();
    this.startScheduler();
  }

  // Initialize supported export formats
  private initializeExportFormats(): void {
    const formats: ExportFormat[] = [
      {
        id: 'CSV',
        name: 'Comma-Separated Values',
        extension: '.csv',
        mimeType: 'text/csv',
        description: 'Standard CSV format for spreadsheet applications'
      },
      {
        id: 'JSON',
        name: 'JavaScript Object Notation',
        extension: '.json',
        mimeType: 'application/json',
        description: 'Structured data format for APIs and applications'
      },
      {
        id: 'EXCEL',
        name: 'Microsoft Excel',
        extension: '.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        description: 'Excel format with multiple sheets and formatting'
      },
      {
        id: 'PDF',
        name: 'Portable Document Format',
        extension: '.pdf',
        mimeType: 'application/pdf',
        description: 'Formatted reports with charts and tables'
      },
      {
        id: 'XML',
        name: 'Extensible Markup Language',
        extension: '.xml',
        mimeType: 'application/xml',
        description: 'Structured data format with custom schemas'
      }
    ];

    formats.forEach(format => {
      this.exportFormats.set(format.id, format);
    });
  }

  // Initialize default export templates
  private initializeDefaultTemplates(): void {
    const templates: ExportTemplate[] = [
      {
        id: 'TEMPLATE_FULL_DATASET',
        name: 'Full Dataset Export',
        description: 'Export all environmental data with complete parameters',
        format: 'CSV',
        fields: ['timestamp', 'location', 'parameters', 'source', 'quality', 'confidence'],
        schedule: {
          enabled: false,
          frequency: 'daily',
          time: '06:00'
        }
      },
      {
        id: 'TEMPLATE_QUALITY_REPORT',
        name: 'Data Quality Report',
        description: 'Export data quality metrics and validation results',
        format: 'JSON',
        fields: ['qualityScore', 'validationResults', 'filters', 'summary'],
        schedule: {
          enabled: true,
          frequency: 'daily',
          time: '08:00'
        }
      },
      {
        id: 'TEMPLATE_LOCATION_SUMMARY',
        name: 'Location Summary Report',
        description: 'Aggregated data by location with key metrics',
        format: 'EXCEL',
        fields: ['location', 'avgTemperature', 'avgHumidity', 'avgAQI', 'recordCount'],
        schedule: {
          enabled: false,
          frequency: 'weekly',
          time: '09:00',
          dayOfWeek: 1 // Monday
        }
      },
      {
        id: 'TEMPLATE_ANOMALY_ALERTS',
        name: 'Anomaly and Alert Summary',
        description: 'Export detected anomalies and environmental alerts',
        format: 'CSV',
        fields: ['timestamp', 'location', 'parameter', 'value', 'threshold', 'severity'],
        schedule: {
          enabled: true,
          frequency: 'daily',
          time: '07:00'
        }
      }
    ];

    templates.forEach(template => {
      this.exportTemplates.set(template.id, template);
    });
  }

  // Initialize default report configurations
  private initializeDefaultReports(): void {
    const reports: ReportConfig[] = [
      {
        id: 'REPORT_DAILY_SUMMARY',
        name: 'Daily Environmental Summary',
        description: 'Daily overview of environmental conditions and quality metrics',
        type: 'summary',
        parameters: {
          timeRange: '24h',
          aggregation: 'hourly',
          includeCharts: true,
          includeQualityMetrics: true
        },
        schedule: {
          enabled: true,
          frequency: 'daily',
          time: '09:00',
          recipients: ['admin@ecochain.com'],
          format: 'pdf'
        }
      },
      {
        id: 'REPORT_WEEKLY_TRENDS',
        name: 'Weekly Trend Analysis',
        description: 'Weekly analysis of environmental trends and patterns',
        type: 'trend',
        parameters: {
          timeRange: '7d',
          aggregation: 'daily',
          includeCharts: true,
          includeQualityMetrics: true
        },
        schedule: {
          enabled: true,
          frequency: 'weekly',
          time: '10:00',
          dayOfWeek: 1,
          recipients: ['analysts@ecochain.com'],
          format: 'html'
        }
      },
      {
        id: 'REPORT_MONTHLY_COMPARISON',
        name: 'Monthly Comparison Report',
        description: 'Monthly comparison of environmental metrics across locations',
        type: 'comparison',
        parameters: {
          timeRange: '30d',
          aggregation: 'daily',
          includeCharts: true,
          includeQualityMetrics: false
        },
        schedule: {
          enabled: true,
          frequency: 'monthly',
          time: '11:00',
          dayOfMonth: 1,
          recipients: ['management@ecochain.com'],
          format: 'pdf'
        }
      }
    ];

    reports.forEach(report => {
      this.reportConfigs.set(report.id, report);
    });
  }

  // Start the scheduler for automated exports and reports
  private startScheduler(): void {
    // Check every minute for scheduled jobs
    setInterval(() => {
      this.checkScheduledJobs();
    }, 60000);
  }

  // Check for scheduled jobs
  private checkScheduledJobs(): void {
    const now = new Date();
    const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    const currentDayOfWeek = now.getDay();
    const currentDayOfMonth = now.getDate();

    // Check export templates
    this.exportTemplates.forEach(template => {
      if (template.schedule?.enabled && template.schedule.time === currentTime) {
        if (this.shouldRunScheduledJob(template.schedule, currentDayOfWeek, currentDayOfMonth)) {
          this.runScheduledExport(template);
        }
      }
    });

    // Check report configurations
    this.reportConfigs.forEach(report => {
      if (report.schedule?.enabled && report.schedule.time === currentTime) {
        if (this.shouldRunScheduledJob(report.schedule, currentDayOfWeek, currentDayOfMonth)) {
          this.runScheduledReport(report);
        }
      }
    });
  }

  // Check if a scheduled job should run
  private shouldRunScheduledJob(schedule: any, currentDayOfWeek: number, currentDayOfMonth: number): boolean {
    if (schedule.frequency === 'daily') return true;
    if (schedule.frequency === 'weekly' && schedule.dayOfWeek === currentDayOfWeek) return true;
    if (schedule.frequency === 'monthly' && schedule.dayOfMonth === currentDayOfMonth) return true;
    return false;
  }

  // Run scheduled export
  private async runScheduledExport(template: ExportTemplate): Promise<void> {
    try {
      const jobId = await this.createExportJob(template.id, {});
      console.log(`Scheduled export started: ${jobId} for template ${template.name}`);
      
      // Update template with last run time
      template.lastRun = Date.now();
      template.nextRun = this.calculateNextRun(template.schedule!);
    } catch (error) {
      console.error(`Failed to run scheduled export for template ${template.id}:`, error);
    }
  }

  // Run scheduled report
  private async runScheduledReport(report: ReportConfig): Promise<void> {
    try {
      const reportId = await this.generateReport(report.id, {});
      console.log(`Scheduled report generated: ${reportId} for config ${report.name}`);
      
      // Update report config with last generation time
      report.lastGenerated = Date.now();
      report.nextGeneration = this.calculateNextRun(report.schedule!);
    } catch (error) {
      console.error(`Failed to generate scheduled report for config ${report.id}:`, error);
    }
  }

  // Calculate next run time for a schedule
  private calculateNextRun(schedule: any): number {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    let nextRun = new Date(now);
    nextRun.setHours(hours, minutes, 0, 0);
    
    if (nextRun <= now) {
      if (schedule.frequency === 'daily') {
        nextRun.setDate(nextRun.getDate() + 1);
      } else if (schedule.frequency === 'weekly') {
        nextRun.setDate(nextRun.getDate() + 7);
      } else if (schedule.frequency === 'monthly') {
        nextRun.setMonth(nextRun.getMonth() + 1);
      }
    }
    
    return nextRun.getTime();
  }

  // Export data to CSV format
  exportToCSV(data: any[], fields: string[], filename?: string): string {
    if (data.length === 0) return '';

    // Get headers from first object or specified fields
    const headers = fields.length > 0 ? fields : Object.keys(data[0]);
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...data.map(row => {
        return headers.map(header => {
          const value = this.getNestedValue(row, header);
          // Escape commas and quotes in CSV
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',');
      })
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `export_${Date.now()}.csv`;
    link.click();
    
    // Cleanup
    URL.revokeObjectURL(url);
    
    return csvContent;
  }

  // Export data to JSON format
  exportToJSON(data: any[], filename?: string): string {
    const jsonContent = JSON.stringify(data, null, 2);
    
    // Create download link
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `export_${Date.now()}.json`;
    link.click();
    
    // Cleanup
    URL.revokeObjectURL(url);
    
    return jsonContent;
  }

  // Export data to Excel format (simplified - in real implementation, use a library like xlsx)
  exportToExcel(data: any[], fields: string[], filename?: string): string {
    // For now, we'll export as CSV with .xlsx extension
    // In a real implementation, you would use a library like 'xlsx' to create actual Excel files
    const csvContent = this.exportToCSV(data, fields, filename?.replace('.xlsx', '.csv'));
    return csvContent;
  }

  // Export data to PDF format (simplified - in real implementation, use a library like jsPDF)
  exportToPDF(data: any[], fields: string[], filename?: string): string {
    // For now, we'll export as JSON
    // In a real implementation, you would use a library like 'jsPDF' to create actual PDF files
    const jsonContent = this.exportToJSON(data, filename?.replace('.pdf', '.json'));
    return jsonContent;
  }

  // Get nested value from object using dot notation
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : '';
    }, obj);
  }

  // Create an export job
  async createExportJob(templateId: string, options: Record<string, any>): Promise<string> {
    const template = this.exportTemplates.get(templateId);
    if (!template) {
      throw new Error(`Export template ${templateId} not found`);
    }

    const jobId = `JOB_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const job: ExportJob = {
      id: jobId,
      templateId,
      status: 'pending',
      progress: 0,
      recordCount: 0,
      metadata: options
    };

    this.exportJobs.set(jobId, job);
    
    // Process the job asynchronously
    this.processExportJob(jobId);
    
    return jobId;
  }

  // Process an export job
  private async processExportJob(jobId: string): Promise<void> {
    const job = this.exportJobs.get(jobId);
    if (!job) return;

    try {
      job.status = 'processing';
      job.startTime = Date.now();
      job.progress = 10;

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));
      job.progress = 50;

      // Simulate data processing
      await new Promise(resolve => setTimeout(resolve, 1000));
      job.progress = 90;

      // Complete the job
      job.status = 'completed';
      job.endTime = Date.now();
      job.progress = 100;
      job.fileUrl = `/exports/${jobId}.${this.exportFormats.get(job.template?.format || 'CSV')?.extension}`;
      job.fileSize = Math.floor(Math.random() * 1000000) + 100000; // Random file size
      job.recordCount = Math.floor(Math.random() * 10000) + 1000; // Random record count

    } catch (error) {
      job.status = 'failed';
      job.endTime = Date.now();
      job.error = error instanceof Error ? error.message : 'Unknown error';
    }
  }

  // Generate a report
  async generateReport(configId: string, options: Record<string, any>): Promise<string> {
    const config = this.reportConfigs.get(configId);
    if (!config) {
      throw new Error(`Report configuration ${configId} not found`);
    }

    const reportId = `REPORT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Calculate time range
    const timeRange = this.calculateTimeRange(config.parameters.timeRange, config.parameters.customStart, config.parameters.customEnd);
    
    // Generate report data (this would typically fetch from your data services)
    const reportData = await this.generateReportData(config, timeRange, options);
    
    const report: GeneratedReport = {
      id: reportId,
      configId,
      timestamp: Date.now(),
      timeRange,
      summary: {
        totalRecords: reportData.raw?.length || 0,
        locations: reportData.locations || [],
        parameters: reportData.parameters || [],
        qualityScore: reportData.qualityScore || 0,
        anomalies: reportData.anomalies || 0,
        alerts: reportData.alerts || 0
      },
      data: reportData,
      format: config.schedule?.format || 'pdf',
      metadata: options
    };

    this.generatedReports.set(reportId, report);
    
    // Generate file if needed
    if (config.schedule?.format) {
      await this.generateReportFile(report, config.schedule.format);
    }
    
    return reportId;
  }

  // Generate report data
  private async generateReportData(config: ReportConfig, timeRange: { start: number; end: number }, options: Record<string, any>): Promise<any> {
    // This is a mock implementation
    // In a real application, you would fetch data from your services
    const mockData = {
      raw: [],
      aggregated: [],
      locations: ['New York', 'London', 'Tokyo'],
      parameters: ['temperature', 'humidity', 'airQuality'],
      qualityScore: 85.5,
      anomalies: 12,
      alerts: 3
    };

    return mockData;
  }

  // Generate report file
  private async generateReportFile(report: GeneratedReport, format: string): Promise<void> {
    try {
      let fileUrl: string;
      let fileSize: number;

      switch (format) {
        case 'csv':
          const csvContent = this.exportToCSV(report.data.raw || [], [], `report_${report.id}.csv`);
          fileSize = new Blob([csvContent]).size;
          break;
        case 'json':
          const jsonContent = this.exportToJSON(report.data.raw || [], `report_${report.id}.json`);
          fileSize = new Blob([jsonContent]).size;
          break;
        case 'pdf':
        case 'html':
        default:
          // Mock file generation
          fileSize = Math.floor(Math.random() * 500000) + 100000;
          break;
      }

      report.fileUrl = `/reports/${report.id}.${format}`;
      report.fileSize = fileSize;
    } catch (error) {
      console.error(`Failed to generate report file:`, error);
    }
  }

  // Calculate time range based on configuration
  private calculateTimeRange(timeRange: string, customStart?: number, customEnd?: number): { start: number; end: number } {
    const now = Date.now();
    
    if (timeRange === 'custom' && customStart && customEnd) {
      return { start: customStart, end: customEnd };
    }

    const multipliers: Record<string, number> = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    };

    const duration = multipliers[timeRange] || 24 * 60 * 60 * 1000;
    return {
      start: now - duration,
      end: now
    };
  }

  // Get export job status
  getExportJobStatus(jobId: string): ExportJob | undefined {
    return this.exportJobs.get(jobId);
  }

  // Get all export jobs
  getExportJobs(): ExportJob[] {
    return Array.from(this.exportJobs.values());
  }

  // Get export templates
  getExportTemplates(): ExportTemplate[] {
    return Array.from(this.exportTemplates.values());
  }

  // Get report configurations
  getReportConfigs(): ReportConfig[] {
    return Array.from(this.reportConfigs.values());
  }

  // Get generated reports
  getGeneratedReports(): GeneratedReport[] {
    return Array.from(this.generatedReports.values());
  }

  // Get export formats
  getExportFormats(): ExportFormat[] {
    return Array.from(this.exportFormats.values());
  }

  // Add custom export template
  addExportTemplate(template: ExportTemplate): void {
    this.exportTemplates.set(template.id, template);
  }

  // Add custom report configuration
  addReportConfig(config: ReportConfig): void {
    this.reportConfigs.set(config.id, config);
  }

  // Update export template
  updateExportTemplate(templateId: string, updates: Partial<ExportTemplate>): boolean {
    const template = this.exportTemplates.get(templateId);
    if (!template) return false;
    
    Object.assign(template, updates);
    return true;
  }

  // Update report configuration
  updateReportConfig(configId: string, updates: Partial<ReportConfig>): boolean {
    const config = this.reportConfigs.get(configId);
    if (!config) return false;
    
    Object.assign(config, updates);
    return true;
  }

  // Delete export job
  deleteExportJob(jobId: string): boolean {
    return this.exportJobs.delete(jobId);
  }

  // Delete generated report
  deleteGeneratedReport(reportId: string): boolean {
    return this.generatedReports.delete(reportId);
  }

  // Cleanup
  destroy(): void {
    // Clear scheduled jobs
    this.scheduledJobs.forEach(timeout => clearTimeout(timeout));
    this.scheduledJobs.clear();
    
    // Clear all data
    this.exportFormats.clear();
    this.exportTemplates.clear();
    this.exportJobs.clear();
    this.reportConfigs.clear();
    this.generatedReports.clear();
  }
}

export const dataExportService = new DataExportService();
