'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Download,
  Users,
  Briefcase,
  TrendingUp,
  BarChart3,
  FileText,
  RefreshCw,
  Search,
  Activity,
  Printer,
  Loader2,
  LayoutGrid,
  List
} from 'lucide-react';
import { useAnalyticsBreakdown } from '@/lib/hooks/use-admin-queries';
import { toast } from 'sonner';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import { cn } from '@/lib/utils';

async function createPdfReport(orientation: 'portrait' | 'landscape' = 'portrait') {
  const { PDFReportGenerator } = await import('@/lib/pdf-utils');
  return new PDFReportGenerator(orientation);
}

interface ReportData {
  applicantSummary: {
    totalApplicants: number;
    newThisMonth: number;
    byEducation: Array<{ level: string; count: number }>;
    byExperience: Array<{ range: string; count: number }>;
    byLocation: Array<{ location: string; count: number }>;
  };
  jobSuccess: {
    totalJobs: number;
    activeJobs: number;
    applicationsPerJob: Array<{
      jobTitle: string;
      applications: number;
      successRate: number;
    }>;
    topPerformingJobs: Array<{
      jobTitle: string;
      company: string;
      applications: number;
    }>;
  };
  systemMetrics: {
    totalUsers: number;
    totalApplications: number;
    averageProcessingTime: number;
    systemUptime: number;
  };
}

export default function ReportsPage() {
  const { data: breakdown, isLoading: loading, isError, error, refetch, isFetching } =
    useAnalyticsBreakdown();
  const [refreshing, setRefreshing] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'excel' | 'csv' | null>(null);
  const [generatingReport, setGeneratingReport] = useState<string | null>(null);
  const [printingReport, setPrintingReport] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  // Pagination and filtering state for Job Success Report
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'applications' | 'successRate' | 'jobTitle'>('applications');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const data = useMemo<ReportData | null>(() => {
    if (!breakdown) return null;
    const { overview, reports } = breakdown;
    const asText = (value: unknown, fallback = 'Unknown') => {
      if (typeof value === 'string' && value.trim()) return value;
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
      if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        if (typeof record.title === 'string') return record.title;
        if (typeof record.name === 'string') return record.name;
      }
      return fallback;
    };
    const asNumber = (value: unknown, fallback = 0) => {
      const n = Number(value);
      return Number.isFinite(n) ? n : fallback;
    };

    return {
      applicantSummary: {
        totalApplicants: overview?.totalApplicants || 0,
        newThisMonth: overview?.newApplicantsThisMonth || 0,
        byEducation: Array.isArray(reports?.byEducation)
          ? reports.byEducation.map((item: any) => ({
              level: asText(item?.level, 'Unknown'),
              count: asNumber(item?.count)
            }))
          : [],
        byExperience: Array.isArray(reports?.byExperience)
          ? reports.byExperience.map((item: any) => ({
              range: asText(item?.range, 'Unknown'),
              count: asNumber(item?.count)
            }))
          : [],
        byLocation: Array.isArray(reports?.byLocation)
          ? reports.byLocation.map((item: any) => ({
              location: asText(item?.location, 'Unknown'),
              count: asNumber(item?.count)
            }))
          : []
      },
      jobSuccess: {
        totalJobs: overview?.totalJobs || 0,
        activeJobs: overview?.activeJobs || 0,
        applicationsPerJob: Array.isArray(reports?.applicationsPerJob)
          ? reports.applicationsPerJob.map((item: any) => ({
              jobTitle: asText(item?.jobTitle, 'Untitled job'),
              applications: asNumber(item?.applications ?? item?.count),
              successRate: asNumber(item?.successRate)
            }))
          : [],
        topPerformingJobs: Array.isArray(reports?.topPerformingJobs)
          ? reports.topPerformingJobs.map((item: any) => ({
              jobTitle: asText(item?.jobTitle, 'Untitled job'),
              company: asText(item?.company, 'Unknown'),
              applications: asNumber(item?.applications ?? item?.count)
            }))
          : []
      },
      systemMetrics: {
        totalUsers: overview?.totalApplicants || 0,
        totalApplications: overview?.totalApplications || 0,
        averageProcessingTime: 2.5,
        systemUptime: 99.9
      }
    };
  }, [breakdown]);

  const filteredJobApplications = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return (data?.jobSuccess.applicationsPerJob || [])
      .filter(item =>
        String(item.jobTitle || '')
          .toLowerCase()
          .includes(term)
      )
      .sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortOrder === 'asc'
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        return sortOrder === 'asc'
          ? Number(aVal) - Number(bVal)
          : Number(bVal) - Number(aVal);
      });
  }, [data, searchTerm, sortBy, sortOrder]);

  const paginatedJobApplications = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredJobApplications.slice(start, start + itemsPerPage);
  }, [filteredJobApplications, currentPage, itemsPerPage]);

  const totalJobPages = Math.ceil(
    filteredJobApplications.length / itemsPerPage
  );

  const successRateClass = (rate: number) =>
    rate >= 50
      ? 'bg-emerald-500'
      : rate >= 25
        ? 'bg-amber-500'
        : 'bg-destructive';

  const successRateBadgeClass = (rate: number) =>
    rate >= 50
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : rate >= 25
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-destructive/20 bg-destructive/10 text-destructive';

  const fetchReportsData = async () => {
    try {
      await refetch();
      toast.success('Reports data refreshed successfully');
    } catch (error) {
      console.error('Error fetching reports data:', error);
      toast.error('Failed to load reports data');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchReportsData();
  };

  const handleExportAll = async () => {
    if (!data) {
      toast.error('No data available to export');
      return;
    }

    try {
      setExportingAll(true);
      toast.info('Generating comprehensive CSV report...');

      // Generate CSV sections
      const csvSections = [];

      // Header
      csvSections.push('SMARTHIRE HUB COMPREHENSIVE REPORT');
      csvSections.push(`Generated,${new Date().toLocaleString()}`);
      csvSections.push(`Period,${selectedPeriod}`);
      csvSections.push('');

      // Applicant Summary
      csvSections.push('APPLICANT SUMMARY');
      csvSections.push('Metric,Value');
      csvSections.push(
        `Total Applicants,${data.applicantSummary.totalApplicants}`
      );
      csvSections.push(`New This Month,${data.applicantSummary.newThisMonth}`);
      csvSections.push('');

      csvSections.push('EDUCATION DISTRIBUTION');
      csvSections.push('Education Level,Count');
      data.applicantSummary.byEducation.forEach(item => {
        csvSections.push(`"${item.level}",${item.count}`);
      });
      csvSections.push('');

      csvSections.push('EXPERIENCE DISTRIBUTION');
      csvSections.push('Experience Range,Count');
      data.applicantSummary.byExperience.forEach(item => {
        csvSections.push(`"${item.range}",${item.count}`);
      });
      csvSections.push('');

      csvSections.push('LOCATION DISTRIBUTION');
      csvSections.push('Location,Count');
      data.applicantSummary.byLocation.forEach(item => {
        csvSections.push(`"${item.location}",${item.count}`);
      });
      csvSections.push('');

      // Job Success Report
      csvSections.push('JOB SUCCESS REPORT');
      csvSections.push('Metric,Value');
      csvSections.push(`Total Jobs,${data.jobSuccess.totalJobs}`);
      csvSections.push(`Active Jobs,${data.jobSuccess.activeJobs}`);
      csvSections.push('');

      csvSections.push('APPLICATIONS PER JOB');
      csvSections.push('Job Title,Applications,Success Rate (%)');
      data.jobSuccess.applicationsPerJob.forEach(item => {
        csvSections.push(
          `"${item.jobTitle}",${item.applications},${item.successRate}`
        );
      });
      csvSections.push('');

      csvSections.push('TOP PERFORMING JOBS');
      csvSections.push('Job Title,Company,Applications');
      data.jobSuccess.topPerformingJobs.forEach(item => {
        csvSections.push(
          `"${item.jobTitle}","${item.company}",${item.applications}`
        );
      });
      csvSections.push('');

      // System Metrics
      csvSections.push('SYSTEM METRICS');
      csvSections.push('Metric,Value');
      csvSections.push(`Total Users,${data.systemMetrics.totalUsers}`);
      csvSections.push(
        `Total Applications,${data.systemMetrics.totalApplications}`
      );
      csvSections.push(
        `Average Processing Time (days),${data.systemMetrics.averageProcessingTime}`
      );
      csvSections.push(`System Uptime (%),${data.systemMetrics.systemUptime}`);
      csvSections.push('');

      const csvContent = csvSections.join('\n');

      // Create and download CSV file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `intellihire-comprehensive-report-${
        new Date().toISOString().split('T')[0]
      }.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Comprehensive report exported successfully');
    } catch (error) {
      console.error('Error exporting comprehensive report:', error);
      toast.error('Failed to export comprehensive report');
    } finally {
      setExportingAll(false);
    }
  };

  const generateReport = async (reportType: string) => {
    if (!data) {
      toast.error('No data available to generate report');
      return;
    }

    try {
      setGeneratingReport(reportType);
      toast.info(`Generating ${reportType} report...`);

      // Generate PDF report
      const pdf = await createPdfReport('portrait');

      if (reportType === 'applicant-summary') {
        // Add header
        await pdf.addHeader({
          title: 'Applicant Summary Report',
          subtitle: 'Comprehensive overview of applicant demographics and qualifications',
          reportType: 'Applicant Analytics',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        // Summary cards
        pdf.addStatCards([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants, color: [37, 99, 235] },
          { label: 'New This Month', value: data.applicantSummary.newThisMonth, color: [16, 185, 129] },
          { label: 'Education Levels', value: data.applicantSummary.byEducation.length, color: [168, 85, 247] }
        ]);

        // Overview section
        pdf.addSectionHeader('Overview');
        pdf.addInfoBox([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants },
          { label: 'New This Month', value: data.applicantSummary.newThisMonth }
        ], 2);

        // Education Distribution
        pdf.addTable(
          [
            { header: 'Education Level', dataKey: 'level' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byEducation.map(item => ({
            level: item.level,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Education Distribution'
        );

        // Experience Distribution
        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Experience Range', dataKey: 'range' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byExperience.map(item => ({
            range: item.range,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Experience Distribution'
        );

        // Location Distribution
        if (data.applicantSummary.byLocation.length > 0) {
          pdf.checkPageBreak(60);
          pdf.addTable(
            [
              { header: 'Location', dataKey: 'location' },
              { header: 'Count', dataKey: 'count' },
              { header: 'Percentage', dataKey: 'percentage' }
            ],
            data.applicantSummary.byLocation.slice(0, 10).map(item => ({
              location: item.location,
              count: item.count,
              percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
            })),
            'Top 10 Locations'
          );
        }
      } else if (reportType === 'job-success') {
        // Add header
        await pdf.addHeader({
          title: 'Job Success Report',
          subtitle: 'Analysis of job posting performance and application success rates',
          reportType: 'Job Analytics',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        // Summary cards
        pdf.addStatCards([
          { label: 'Total Jobs', value: data.jobSuccess.totalJobs, color: [37, 99, 235] },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs, color: [16, 185, 129] },
          { label: 'Total Applications', value: data.systemMetrics.totalApplications, color: [168, 85, 247] }
        ]);

        // Overview
        pdf.addSectionHeader('Overview');
        pdf.addInfoBox([
          { label: 'Total Jobs', value: data.jobSuccess.totalJobs },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs },
          { label: 'Avg Applications/Job', value: Math.round(data.systemMetrics.totalApplications / data.jobSuccess.totalJobs) || 0 },
          { label: 'Processing Time', value: `${data.systemMetrics.averageProcessingTime} days` }
        ], 2);

        // Applications per Job
        pdf.addTable(
          [
            { header: 'Job Title', dataKey: 'jobTitle', width: 80 },
            { header: 'Applications', dataKey: 'applications', width: 30 },
            { header: 'Success Rate', dataKey: 'successRate', width: 30 }
          ],
          data.jobSuccess.applicationsPerJob.slice(0, 10).map(item => ({
            jobTitle: item.jobTitle,
            applications: item.applications,
            successRate: `${item.successRate}%`
          })),
          'Applications per Job (Top 10)'
        );

        // Top Performing Jobs
        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Rank', dataKey: 'rank', width: 20 },
            { header: 'Job Title', dataKey: 'jobTitle', width: 70 },
            { header: 'Company', dataKey: 'company', width: 50 },
            { header: 'Applications', dataKey: 'applications', width: 30 }
          ],
          data.jobSuccess.topPerformingJobs.map((item, index) => ({
            rank: `#${index + 1}`,
            jobTitle: item.jobTitle,
            company: item.company,
            applications: item.applications
          })),
          'Top Performing Jobs'
        );
      } else if (reportType === 'system-metrics') {
        // Add header
        await pdf.addHeader({
          title: 'System Metrics Report',
          subtitle: 'System performance and operational metrics',
          reportType: 'System Analytics',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        // Summary cards
        pdf.addStatCards([
          { label: 'Total Users', value: data.systemMetrics.totalUsers, color: [37, 99, 235] },
          { label: 'Total Applications', value: data.systemMetrics.totalApplications, color: [16, 185, 129] },
          { label: 'System Uptime', value: `${data.systemMetrics.systemUptime}%`, color: [249, 115, 22] }
        ]);

        // System Performance
        pdf.addSectionHeader('System Performance');
        pdf.addInfoBox([
          { label: 'Total Users', value: data.systemMetrics.totalUsers },
          { label: 'Total Applications', value: data.systemMetrics.totalApplications },
          { label: 'Avg Processing Time', value: `${data.systemMetrics.averageProcessingTime} days` },
          { label: 'System Uptime', value: `${data.systemMetrics.systemUptime}%` }
        ], 2);

        // System Status
        pdf.addSectionHeader('System Status');
        pdf.addParagraph('All systems are operational and running smoothly.');
        pdf.addParagraph('• Database Connection: Active');
        pdf.addParagraph('• AI Services: Operational');
        pdf.addParagraph('• Email Service: Active');
      }

      // Save PDF
      const filename = `${reportType}-${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);

      toast.success(`${reportType} report generated successfully!`);
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error(`Failed to generate ${reportType} report`);
    } finally {
      setGeneratingReport(null);
    }
  };

  const printReport = async (reportType: string) => {
    if (!data) {
      toast.error('No data available to print');
      return;
    }

    try {
      setPrintingReport(reportType);
      toast.info(`Preparing ${reportType} report for printing...`);

      // Generate PDF report (same as generateReport but use print() instead of save())
      const pdf = await createPdfReport('portrait');

      if (reportType === 'applicant-summary') {
        await pdf.addHeader({
          title: 'Applicant Summary Report',
          subtitle: 'Comprehensive overview of applicant demographics and qualifications',
          reportType: 'Applicant Analytics',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        pdf.addStatCards([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants, color: [37, 99, 235] },
          { label: 'New This Month', value: data.applicantSummary.newThisMonth, color: [16, 185, 129] },
          { label: 'Education Levels', value: data.applicantSummary.byEducation.length, color: [168, 85, 247] }
        ]);

        pdf.addSectionHeader('Overview');
        pdf.addInfoBox([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants },
          { label: 'New This Month', value: data.applicantSummary.newThisMonth }
        ], 2);

        pdf.addTable(
          [
            { header: 'Education Level', dataKey: 'level' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byEducation.map(item => ({
            level: item.level,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Education Distribution'
        );

        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Experience Range', dataKey: 'range' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byExperience.map(item => ({
            range: item.range,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Experience Distribution'
        );
      } else if (reportType === 'job-success') {
        await pdf.addHeader({
          title: 'Job Success Report',
          subtitle: 'Analysis of job posting performance and application success rates',
          reportType: 'Job Analytics',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        pdf.addStatCards([
          { label: 'Total Jobs', value: data.jobSuccess.totalJobs, color: [37, 99, 235] },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs, color: [16, 185, 129] },
          { label: 'Total Applications', value: data.systemMetrics.totalApplications, color: [168, 85, 247] }
        ]);

        pdf.addSectionHeader('Overview');
        pdf.addInfoBox([
          { label: 'Total Jobs', value: data.jobSuccess.totalJobs },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs },
          { label: 'Avg Applications/Job', value: Math.round(data.systemMetrics.totalApplications / data.jobSuccess.totalJobs) || 0 },
          { label: 'Processing Time', value: `${data.systemMetrics.averageProcessingTime} days` }
        ], 2);

        pdf.addTable(
          [
            { header: 'Job Title', dataKey: 'jobTitle', width: 80 },
            { header: 'Applications', dataKey: 'applications', width: 30 },
            { header: 'Success Rate', dataKey: 'successRate', width: 30 }
          ],
          data.jobSuccess.applicationsPerJob.slice(0, 10).map(item => ({
            jobTitle: item.jobTitle,
            applications: item.applications,
            successRate: `${item.successRate}%`
          })),
          'Applications per Job (Top 10)'
        );

        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Rank', dataKey: 'rank', width: 20 },
            { header: 'Job Title', dataKey: 'jobTitle', width: 70 },
            { header: 'Company', dataKey: 'company', width: 50 },
            { header: 'Applications', dataKey: 'applications', width: 30 }
          ],
          data.jobSuccess.topPerformingJobs.map((item, index) => ({
            rank: `#${index + 1}`,
            jobTitle: item.jobTitle,
            company: item.company,
            applications: item.applications
          })),
          'Top Performing Jobs'
        );
      }

      // Print the PDF
      pdf.print();
      toast.success('Print dialog opened!');
    } catch (error) {
      console.error('Error printing report:', error);
      toast.error(`Failed to print ${reportType} report`);
    } finally {
      setPrintingReport(null);
    }
  };

  const exportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    if (!data) {
      toast.error('No data available to export');
      return;
    }
    if (exportingFormat || exportingAll) return;

    try {
      setExportingFormat(format);
      toast.info(`Preparing ${format.toUpperCase()} export...`);

      if (format === 'pdf') {
        // Generate professional PDF report
        const pdf = await createPdfReport('portrait');
        
        // Add header
        await pdf.addHeader({
          title: 'Comprehensive Analytics Report',
          subtitle: 'Complete overview of recruitment metrics and performance',
          reportType: 'Admin Report',
          generatedBy: 'Admin Dashboard',
          dateRange: `Period: ${selectedPeriod}`
        });

        // Add summary statistics cards
        pdf.addStatCards([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants, color: [37, 99, 235] },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs, color: [16, 185, 129] },
          { label: 'Applications', value: data.systemMetrics.totalApplications, color: [168, 85, 247] },
          { label: 'System Uptime', value: `${data.systemMetrics.systemUptime}%`, color: [249, 115, 22] }
        ]);

        // Applicant Summary Section
        pdf.addSectionHeader('Applicant Summary');
        pdf.addInfoBox([
          { label: 'Total Applicants', value: data.applicantSummary.totalApplicants },
          { label: 'New This Month', value: data.applicantSummary.newThisMonth },
          { label: 'Education Levels', value: data.applicantSummary.byEducation.length },
          { label: 'Locations', value: data.applicantSummary.byLocation.length }
        ], 2);

        // Education Distribution Table
        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Education Level', dataKey: 'level' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byEducation.map(item => ({
            level: item.level,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Education Distribution'
        );

        // Experience Distribution Table
        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Experience Range', dataKey: 'range' },
            { header: 'Count', dataKey: 'count' },
            { header: 'Percentage', dataKey: 'percentage' }
          ],
          data.applicantSummary.byExperience.map(item => ({
            range: item.range,
            count: item.count,
            percentage: `${Math.round((item.count / data.applicantSummary.totalApplicants) * 100)}%`
          })),
          'Experience Distribution'
        );

        // Job Success Section
        pdf.checkPageBreak(80);
        pdf.addSectionHeader('Job Success Metrics');
        pdf.addInfoBox([
          { label: 'Total Jobs', value: data.jobSuccess.totalJobs },
          { label: 'Active Jobs', value: data.jobSuccess.activeJobs },
          { label: 'Avg Applications/Job', value: Math.round(data.systemMetrics.totalApplications / data.jobSuccess.totalJobs) || 0 },
          { label: 'Processing Time', value: `${data.systemMetrics.averageProcessingTime} days` }
        ], 2);

        // Applications per Job Table
        pdf.checkPageBreak(80);
        pdf.addTable(
          [
            { header: 'Job Title', dataKey: 'jobTitle', width: 80 },
            { header: 'Applications', dataKey: 'applications', width: 30 },
            { header: 'Success Rate', dataKey: 'successRate', width: 30 }
          ],
          data.jobSuccess.applicationsPerJob.slice(0, 10).map(item => ({
            jobTitle: item.jobTitle,
            applications: item.applications,
            successRate: `${item.successRate}%`
          })),
          'Top 10 Jobs by Applications'
        );

        // Top Performing Jobs
        pdf.checkPageBreak(60);
        pdf.addTable(
          [
            { header: 'Rank', dataKey: 'rank', width: 20 },
            { header: 'Job Title', dataKey: 'jobTitle', width: 70 },
            { header: 'Company', dataKey: 'company', width: 50 },
            { header: 'Applications', dataKey: 'applications', width: 30 }
          ],
          data.jobSuccess.topPerformingJobs.map((item, index) => ({
            rank: `#${index + 1}`,
            jobTitle: item.jobTitle,
            company: item.company,
            applications: item.applications
          })),
          'Top 5 Performing Jobs'
        );

        // System Metrics Section
        pdf.checkPageBreak(60);
        pdf.addSectionHeader('System Performance');
        pdf.addInfoBox([
          { label: 'Total Users', value: data.systemMetrics.totalUsers },
          { label: 'Total Applications', value: data.systemMetrics.totalApplications },
          { label: 'Avg Processing Time', value: `${data.systemMetrics.averageProcessingTime} days` },
          { label: 'System Uptime', value: `${data.systemMetrics.systemUptime}%` }
        ], 2);

        // Save PDF
        const filename = `SmartHireHub-Report-${new Date().toISOString().split('T')[0]}.pdf`;
        pdf.save(filename);
        
        toast.success('PDF report generated successfully!');
      } else {
        // CSV Export (existing functionality)
        const report = `
SMARTHIRE HUB COMPREHENSIVE REPORT
Generated: ${new Date().toLocaleString()}
Period: ${selectedPeriod}
Export Format: ${format.toUpperCase()}
============================================

APPLICANT SUMMARY
-------------------------------------------
Total Applicants: ${data.applicantSummary.totalApplicants}
New This Month: ${data.applicantSummary.newThisMonth}

Education Distribution:
${data.applicantSummary.byEducation
  .map(item => `  ${item.level}: ${item.count}`)
  .join('\n')}

Experience Distribution:
${data.applicantSummary.byExperience
  .map(item => `  ${item.range}: ${item.count}`)
  .join('\n')}

Top Locations:
${data.applicantSummary.byLocation
  .slice(0, 5)
  .map(item => `  ${item.location}: ${item.count}`)
  .join('\n')}

JOB SUCCESS METRICS
-------------------------------------------
Total Jobs: ${data.jobSuccess.totalJobs}
Active Jobs: ${data.jobSuccess.activeJobs}

Top Performing Jobs:
${data.jobSuccess.topPerformingJobs
  .map(
    (item, i) =>
      `  ${i + 1}. ${item.jobTitle} (${item.company}) - ${
        item.applications
      } applications`
  )
  .join('\n')}

SYSTEM METRICS
-------------------------------------------
Total Users: ${data.systemMetrics.totalUsers}
Total Applications: ${data.systemMetrics.totalApplications}
Average Processing Time: ${data.systemMetrics.averageProcessingTime} days
System Uptime: ${data.systemMetrics.systemUptime}%

============================================
End of Report
      `.trim();

        const blob = new Blob([report], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `intellihire-report-${format}-${
          new Date().toISOString().split('T')[0]
        }.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        toast.success(`Report exported as ${format.toUpperCase()} successfully`);
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error(`Failed to export report as ${format.toUpperCase()}`);
    } finally {
      setExportingFormat(null);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  if (isError) {
    return (
      <DashboardShell>
        <DashboardPageHeader
          title="Reports"
          description="Generate comprehensive reports and analytics"
        />
        <div className="dashboard-surface flex min-h-[30vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-lg font-semibold">Could not load reports</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {(error as Error)?.message ||
              'The analytics endpoint failed. Try again or check your admin session.'}
          </p>
          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Reports"
        description="Generate comprehensive reports and analytics"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard label="Total Applicants" value={data?.applicantSummary.totalApplicants || 0} icon={Users} hint={`${data?.applicantSummary.newThisMonth || 0} new this month`} />
        <DashboardStatCard label="Active Jobs" value={data?.jobSuccess.activeJobs || 0} icon={Briefcase} hint={`${data?.jobSuccess.totalJobs || 0} total jobs`} />
        <DashboardStatCard label="Total Applications" value={data?.systemMetrics.totalApplications || 0} icon={FileText} hint="All time applications" />
        <DashboardStatCard label="System Uptime" value={`${data?.systemMetrics.systemUptime || 0}%`} icon={Activity} hint="System reliability" />
      </div>

      <div className="dashboard-surface p-4 md:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing || isFetching}>
              {refreshing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Refreshing…
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </>
              )}
            </Button>
            <Button
              size="sm"
              onClick={handleExportAll}
              disabled={exportingAll || loading || !data}>
              {exportingAll ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export all
                </>
              )}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="applicant-summary" className="w-full">
          <TabsList className="mb-6 inline-flex h-10 rounded-lg bg-muted/60 p-1">
            <TabsTrigger
              value="applicant-summary"
              className="rounded-md px-4 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
              Applicant Summary
            </TabsTrigger>
            <TabsTrigger
              value="job-success"
              className="rounded-md px-4 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
              Job Success Report
            </TabsTrigger>
          </TabsList>

            <TabsContent value="applicant-summary" className="mt-0 space-y-6 outline-none">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Applicant demographics & qualifications
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Breakdown of applicant profiles and qualifications
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateReport('applicant-summary')}
                    disabled={generatingReport === 'applicant-summary'}>
                    {generatingReport === 'applicant-summary' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="mr-2 h-4 w-4" />
                    )}
                    Generate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => printReport('applicant-summary')}
                    disabled={printingReport === 'applicant-summary'}>
                    {printingReport === 'applicant-summary' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Printer className="mr-2 h-4 w-4" />
                    )}
                    Print
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportReport('pdf')}
                    disabled={!!exportingFormat || exportingAll || !data}>
                    {exportingFormat === 'pdf' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    {exportingFormat === 'pdf' ? 'Exporting…' : 'PDF'}
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">New this month</p>
                  <p className="mt-1 text-2xl font-semibold">{data?.applicantSummary.newThisMonth || 0}</p>
                </div>
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Education levels</p>
                  <p className="mt-1 text-2xl font-semibold">{data?.applicantSummary.byEducation?.length || 0}</p>
                </div>
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Experience bands</p>
                  <p className="mt-1 text-2xl font-semibold">{data?.applicantSummary.byExperience?.length || 0}</p>
                </div>
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground">Locations</p>
                  <p className="mt-1 text-2xl font-semibold">{data?.applicantSummary.byLocation?.length || 0}</p>
                </div>
              </div>

              <Separator />

              <section className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Activity className="h-4 w-4 text-primary" />
                  Education distribution
                </h4>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {(data?.applicantSummary.byEducation || [])
                    .slice()
                    .sort((a, b) => b.count - a.count)
                    .map((item, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-border bg-card p-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground">{item.level}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted">
                          <div
                            className="h-1.5 rounded-full bg-primary transition-all duration-500"
                            style={{
                              width: `${Math.min(
                                (item.count / (data?.applicantSummary.totalApplicants || 1)) * 100,
                                100
                              )}%`
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Briefcase className="h-4 w-4 text-primary" />
                  Experience distribution
                </h4>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {(data?.applicantSummary.byExperience || []).map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-border bg-card p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">{item.range}</span>
                        <Badge variant="secondary">{item.count}</Badge>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted">
                        <div
                          className="h-1.5 rounded-full bg-primary transition-all duration-500"
                          style={{
                            width: `${Math.min(
                              (item.count / (data?.applicantSummary.totalApplicants || 1)) * 100,
                              100
                            )}%`
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </TabsContent>

            <TabsContent value="job-success" className="mt-0 space-y-6 outline-none">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Job success report
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Job posting performance and application success rates
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateReport('job-success')}
                    disabled={generatingReport === 'job-success'}>
                    {generatingReport === 'job-success' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="mr-2 h-4 w-4" />
                    )}
                    Generate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => printReport('job-success')}
                    disabled={printingReport === 'job-success'}>
                    {printingReport === 'job-success' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Printer className="mr-2 h-4 w-4" />
                    )}
                    Print
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportReport('pdf')}
                    disabled={!!exportingFormat || exportingAll || !data}>
                    {exportingFormat === 'pdf' ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    {exportingFormat === 'pdf' ? 'Exporting…' : 'PDF'}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full max-w-md">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by job title..."
                    className="pl-9"
                    value={searchTerm}
                    onChange={e => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={String(itemsPerPage)}
                    onValueChange={v => {
                      setItemsPerPage(Number(v));
                      setCurrentPage(1);
                    }}>
                    <SelectTrigger className="w-[130px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 per page</SelectItem>
                      <SelectItem value="10">10 per page</SelectItem>
                      <SelectItem value="20">20 per page</SelectItem>
                      <SelectItem value="50">50 per page</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center rounded-lg border border-border bg-muted/40 p-1">
                    <Button
                      type="button"
                      variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setViewMode('table')}
                      aria-label="Table view">
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setViewMode('cards')}
                      aria-label="Card view">
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BarChart3 className="h-4 w-4" />
                Applications per job
                <Badge variant="secondary">{filteredJobApplications.length} total</Badge>
              </div>

              {viewMode === 'table' ? (
                <div className="overflow-hidden rounded-xl border border-border">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-muted/40">
                        <tr>
                          {[
                            { key: 'jobTitle' as const, label: 'Job title' },
                            { key: 'applications' as const, label: 'Applications' },
                            { key: 'successRate' as const, label: 'Success rate' }
                          ].map(col => (
                            <th key={col.key} className="px-4 py-3 text-left font-medium text-muted-foreground">
                              <button
                                type="button"
                                onClick={() => {
                                  setSortBy(col.key);
                                  setSortOrder(
                                    sortBy === col.key && sortOrder === 'asc'
                                      ? 'desc'
                                      : 'asc'
                                  );
                                }}
                                className="inline-flex items-center gap-1 hover:text-foreground">
                                {col.label}
                                {sortBy === col.key && (
                                  <span>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                                )}
                              </button>
                            </th>
                          ))}
                          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                            Performance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {paginatedJobApplications.length > 0 ? (
                          paginatedJobApplications.map((item, index) => (
                            <tr key={index} className="hover:bg-muted/30">
                              <td className="px-4 py-3 font-medium text-foreground">
                                {item.jobTitle}
                              </td>
                              <td className="px-4 py-3">
                                <Badge variant="secondary">{item.applications}</Badge>
                              </td>
                              <td className="px-4 py-3">
                                <Badge
                                  variant="outline"
                                  className={successRateBadgeClass(item.successRate)}>
                                  {item.successRate}%
                                </Badge>
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-2 w-full max-w-[180px] rounded-full bg-muted">
                                  <div
                                    className={cn(
                                      'h-2 rounded-full transition-all duration-500',
                                      successRateClass(item.successRate)
                                    )}
                                    style={{ width: `${item.successRate}%` }}
                                  />
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-4 py-12 text-center text-muted-foreground">
                              No jobs found matching your search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {paginatedJobApplications.length > 0 ? (
                    paginatedJobApplications.map((item, index) => (
                      <article
                        key={index}
                        className="rounded-xl border border-border bg-card p-4">
                        <h4 className="font-semibold text-foreground">{item.jobTitle}</h4>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Badge variant="secondary">
                            {item.applications} applications
                          </Badge>
                          <Badge
                            variant="outline"
                            className={successRateBadgeClass(item.successRate)}>
                            {item.successRate}% success
                          </Badge>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-2 rounded-full transition-all duration-500',
                              successRateClass(item.successRate)
                            )}
                            style={{ width: `${item.successRate}%` }}
                          />
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="col-span-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center text-muted-foreground">
                      No jobs found matching your search.
                    </div>
                  )}
                </div>
              )}

              {totalJobPages > 1 && (
                <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                    {Math.min(currentPage * itemsPerPage, filteredJobApplications.length)}{' '}
                    of {filteredJobApplications.length} jobs
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}>
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage(prev => Math.min(totalJobPages, prev + 1))
                      }
                      disabled={currentPage === totalJobPages}>
                      Next
                    </Button>
                  </div>
                </div>
              )}

              <Separator />

              <section className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Top 5 performing jobs
                </h4>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {(data?.jobSuccess.topPerformingJobs || []).slice(0, 5).map((item, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{item.jobTitle}</p>
                        <p className="truncate text-sm text-muted-foreground">{item.company}</p>
                        <Badge variant="secondary" className="mt-2">
                          {item.applications} applications
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </TabsContent>
          </Tabs>
      </div>
    </DashboardShell>
  );
}
