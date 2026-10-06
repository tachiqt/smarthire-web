'use client';
import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { applicationAPI } from '@/lib/api-service';
import { getDocumentFileUrl } from '@/lib/media-url';
import { CompanyLogo } from '@/components/company-logo';
import {
  Briefcase,
  Building,
  FileText,
  File,
  Calendar,
  Search,
  BadgeCheck,
  CheckCircle,
  XCircle,
  ArrowRight,
  Table as TableIcon,
  LayoutGrid,
  MapPin,
  Download,
  Eye,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Plus,
  Clock,
  TrendingUp,
  Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { PDFReportGenerator } from '@/lib/pdf-utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';

const PAGE_SIZE_OPTIONS = [5, 10, 20];

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<
    string,
    { label: string; color: string; icon: any; bgColor: string }
  > = {
    applied: {
      label: 'Applied',
      color: 'text-blue-700',
      bgColor: 'bg-blue-50 border-blue-200',
      icon: <FileText className="h-4 w-4" />
    },
    screening: {
      label: 'Screening',
      color: 'text-yellow-700',
      bgColor: 'bg-yellow-50 border-yellow-200',
      icon: <Search className="h-4 w-4" />
    },
    interview: {
      label: 'Interview',
      color: 'text-primary',
      bgColor: 'bg-secondary border-border',
      icon: <Calendar className="h-4 w-4" />
    },
    offered: {
      label: 'Offered',
      color: 'text-green-700',
      bgColor: 'bg-green-50 border-green-200',
      icon: <BadgeCheck className="h-4 w-4" />
    },
    hired: {
      label: 'Hired',
      color: 'text-green-800',
      bgColor: 'bg-green-100 border-green-300',
      icon: <CheckCircle className="h-4 w-4" />
    },
    rejected: {
      label: 'Rejected',
      color: 'text-red-700',
      bgColor: 'bg-red-50 border-red-200',
      icon: <XCircle className="h-4 w-4" />
    },
    withdrawn: {
      label: 'Withdrawn',
      color: 'text-gray-500',
      bgColor: 'bg-gray-50 border-gray-200',
      icon: <ArrowRight className="h-4 w-4" />
    }
  };
  const s = statusMap[status] || statusMap['applied'];
  return (
    <Badge
      variant="outline"
      className={`inline-flex items-center gap-1 px-3 py-1 ${s.bgColor} ${s.color} border`}>
      {s.icon}
      {s.label}
    </Badge>
  );
}

function Stepper({ status }: { status: string }) {
  const steps = [
    {
      key: 'applied',
      label: 'Applied',
      icon: <FileText className="h-4 w-4" />
    },
    {
      key: 'screening',
      label: 'Screening',
      icon: <Search className="h-4 w-4" />
    },
    {
      key: 'interview',
      label: 'Interview',
      icon: <Calendar className="h-4 w-4" />
    },
    {
      key: 'offered',
      label: 'Offered',
      icon: <BadgeCheck className="h-4 w-4" />
    },
    { key: 'hired', label: 'Hired', icon: <CheckCircle className="h-4 w-4" /> },
    {
      key: 'rejected',
      label: 'Rejected',
      icon: <XCircle className="h-4 w-4" />
    },
    {
      key: 'withdrawn',
      label: 'Withdrawn',
      icon: <ArrowRight className="h-4 w-4" />
    }
  ];

  const currentStep = steps.findIndex(s => s.key === status);

  return (
    <div className="flex flex-col gap-3 mt-4">
      {steps.map((step, i) => (
        <div key={step.key} className="flex items-center gap-3">
          <div
            className={`rounded-full p-2 transition-all duration-300 ${
              i <= currentStep
                ? 'bg-green-500 text-white shadow-lg'
                : 'bg-gray-200 text-gray-400'
            }`}>
            {step.icon}
          </div>
          <span
            className={`text-sm font-medium transition-colors duration-300 ${
              i <= currentStep ? 'text-green-700' : 'text-gray-400'
            }`}>
            {step.label}
          </span>
          {i < steps.length - 1 && (
            <div
              className={`flex-1 h-px mx-3 transition-colors duration-300 ${
                i < currentStep ? 'bg-green-300' : 'bg-gray-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function ApplicantApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'card' | 'table'>('table');
  const [sortBy, setSortBy] = useState<'date' | 'status' | 'title' | 'company'>(
    'date'
  );
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [printingPDF, setPrintingPDF] = useState(false);
  const searchParams = useSearchParams();
  const highlightedAppId = searchParams.get('id');

  // Calculate stats from applications
  const calculateStats = (apps: any[]) => {
    return {
      total: apps.length,
      applied: apps.filter(a => a.status === 'applied').length,
      screening: apps.filter(a => a.status === 'screening').length,
      interview: apps.filter(a => a.status === 'interview').length,
      offered: apps.filter(a => a.status === 'offered').length,
      hired: apps.filter(a => a.status === 'hired').length,
      rejected: apps.filter(a => a.status === 'rejected').length
    };
  };

  const [stats, setStats] = useState({
    total: 0,
    applied: 0,
    screening: 0,
    interview: 0,
    offered: 0,
    hired: 0,
    rejected: 0
  });

  useEffect(() => {
    async function fetchApplications() {
      setLoading(true);
      try {
        const data = await applicationAPI.getMyApplications();
        const apps = data.applications || [];
        setApplications(apps);
        setStats(calculateStats(apps));
        
        // If there's a highlighted app ID, expand it and scroll to it
        if (highlightedAppId) {
          setExpandedRow(highlightedAppId);
          // Scroll to the application after a short delay to ensure it's rendered
          setTimeout(() => {
            const element = document.getElementById(`app-${highlightedAppId}`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 500);
        }
      } catch {
        setApplications([]);
      }
      setLoading(false);
    }
    fetchApplications();
  }, [highlightedAppId]);

  // Get unique companies from applications
  const companyOptions = useMemo(() => {
    const companies = new Map();
    applications.forEach(app => {
      const company = app.jobId?.companyId;
      if (company && company._id && company.name) {
        companies.set(company._id, company.name);
      }
    });
    return Array.from(companies.entries()).map(([id, name]) => ({ id, name }));
  }, [applications]);

  // Filtered, searched, and sorted applications
  const filteredApps = useMemo(() => {
    return applications.filter(app => {
      if (
        statusFilter &&
        statusFilter !== 'all' &&
        app.status !== statusFilter
      )
        return false;
      if (
        companyFilter &&
        companyFilter !== 'all' &&
        app.jobId?.companyId?._id !== companyFilter
      )
        return false;
      if (dateFrom && new Date(app.createdAt) < new Date(dateFrom))
        return false;
      if (dateTo && new Date(app.createdAt) > new Date(dateTo)) return false;
      if (search) {
        const jobTitle = app.jobId?.title?.toLowerCase() || '';
        const companyName = app.jobId?.companyId?.name?.toLowerCase() || '';
        if (
          !jobTitle.includes(search.toLowerCase()) &&
          !companyName.includes(search.toLowerCase())
        ) {
          return false;
        }
      }
      return true;
    });
  }, [applications, statusFilter, companyFilter, dateFrom, dateTo, search]);

  // Sorting (client-side for now)
  const sortedApps = useMemo(() => {
    return [...filteredApps].sort((a, b) => {
      if (sortBy === 'date') {
        const da = new Date(a.createdAt).getTime();
        const db = new Date(b.createdAt).getTime();
        return sortDir === 'asc' ? da - db : db - da;
      }
      if (sortBy === 'status') {
        return sortDir === 'asc'
          ? a.status.localeCompare(b.status)
          : b.status.localeCompare(a.status);
      }
      if (sortBy === 'title') {
        return sortDir === 'asc'
          ? (a.jobId?.title || '').localeCompare(b.jobId?.title || '')
          : (b.jobId?.title || '').localeCompare(a.jobId?.title || '');
      }
      if (sortBy === 'company') {
        return sortDir === 'asc'
          ? (a.jobId?.companyId?.name || '').localeCompare(
              b.jobId?.companyId?.name || ''
            )
          : (b.jobId?.companyId?.name || '').localeCompare(
              a.jobId?.companyId?.name || ''
            );
      }
      return 0;
    });
  }, [filteredApps, sortBy, sortDir]);

  // Pagination (client-side for now)
  const totalPages = Math.ceil(sortedApps.length / pageSize);
  const pagedApps = sortedApps.slice((page - 1) * pageSize, page * pageSize);

  // Status options
  const STATUS_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'applied', label: 'Applied' },
    { value: 'screening', label: 'Screening' },
    { value: 'interview', label: 'Interview' },
    { value: 'offered', label: 'Offered' },
    { value: 'hired', label: 'Hired' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'withdrawn', label: 'Withdrawn' }
  ];

  // Print applications report
  const printApplicationsReport = async () => {
    if (applications.length === 0) {
      toast.error('No applications to print');
      return;
    }

    try {
      setPrintingPDF(true);
      toast.info('Preparing your applications report for printing...');

      const pdf = new PDFReportGenerator('portrait');

      // Add header
      await pdf.addHeader({
        title: 'My Job Applications Report',
        subtitle: 'Complete overview of your job application history',
        reportType: 'Applicant Report',
        generatedBy: 'Applicant Dashboard',
        dateRange: `Total Applications: ${applications.length}`
      });

      // Add summary statistics cards
      pdf.addStatCards([
        { label: 'Total Applications', value: stats.total, color: [37, 99, 235] },
        { label: 'In Progress', value: stats.applied + stats.screening, color: [234, 179, 8] },
        { label: 'Interviews', value: stats.interview + stats.offered, color: [168, 85, 247] },
        { label: 'Hired', value: stats.hired, color: [16, 185, 129] }
      ]);

      // Application Status Breakdown
      pdf.addSectionHeader('Application Status Overview');
      pdf.addInfoBox([
        { label: 'Applied', value: stats.applied },
        { label: 'Screening', value: stats.screening },
        { label: 'Interview', value: stats.interview },
        { label: 'Offered', value: stats.offered },
        { label: 'Hired', value: stats.hired },
        { label: 'Rejected', value: stats.rejected }
      ], 3);

      // Applications Table
      pdf.checkPageBreak(80);
      const tableData = sortedApps.slice(0, 20).map(app => ({
        jobTitle: app.jobId?.title || 'N/A',
        company: app.jobId?.companyId?.name || 'N/A',
        status: app.status.charAt(0).toUpperCase() + app.status.slice(1),
        appliedDate: new Date(app.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })
      }));

      pdf.addTable(
        [
          { header: 'Job Title', dataKey: 'jobTitle', width: 60 },
          { header: 'Company', dataKey: 'company', width: 50 },
          { header: 'Status', dataKey: 'status', width: 30 },
          { header: 'Applied Date', dataKey: 'appliedDate', width: 40 }
        ],
        tableData,
        'Application Details (Top 20)'
      );

      // Print the PDF
      pdf.print();
      toast.success('Print dialog opened!');
    } catch (error) {
      console.error('Error printing PDF:', error);
      toast.error('Failed to print report');
    } finally {
      setPrintingPDF(false);
    }
  };

  // Export applications report as PDF
  const exportApplicationsReport = async () => {
    if (applications.length === 0) {
      toast.error('No applications to export');
      return;
    }

    try {
      setExportingPDF(true);
      toast.info('Generating your applications report...');

      const pdf = new PDFReportGenerator('portrait');

      // Add header
      await pdf.addHeader({
        title: 'My Job Applications Report',
        subtitle: 'Complete overview of your job application history',
        reportType: 'Applicant Report',
        generatedBy: 'Applicant Dashboard',
        dateRange: `Total Applications: ${applications.length}`
      });

      // Add summary statistics cards
      pdf.addStatCards([
        { label: 'Total Applications', value: stats.total, color: [37, 99, 235] },
        { label: 'In Progress', value: stats.applied + stats.screening, color: [234, 179, 8] },
        { label: 'Interviews', value: stats.interview + stats.offered, color: [168, 85, 247] },
        { label: 'Hired', value: stats.hired, color: [16, 185, 129] }
      ]);

      // Application Status Breakdown
      pdf.addSectionHeader('Application Status Overview');
      pdf.addInfoBox([
        { label: 'Applied', value: stats.applied },
        { label: 'Screening', value: stats.screening },
        { label: 'Interview', value: stats.interview },
        { label: 'Offered', value: stats.offered },
        { label: 'Hired', value: stats.hired },
        { label: 'Rejected', value: stats.rejected }
      ], 3);

      // Applications Table
      pdf.checkPageBreak(80);
      const tableData = sortedApps.map(app => ({
        jobTitle: app.jobId?.title || 'N/A',
        company: app.jobId?.companyId?.name || 'N/A',
        location: app.jobId?.location || 'N/A',
        status: app.status.charAt(0).toUpperCase() + app.status.slice(1),
        appliedDate: new Date(app.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })
      }));

      pdf.addTable(
        [
          { header: 'Job Title', dataKey: 'jobTitle', width: 50 },
          { header: 'Company', dataKey: 'company', width: 40 },
          { header: 'Location', dataKey: 'location', width: 35 },
          { header: 'Status', dataKey: 'status', width: 25 },
          { header: 'Applied Date', dataKey: 'appliedDate', width: 30 }
        ],
        tableData,
        'Application Details'
      );

      // Add detailed breakdown by status
      const statusGroups = [
        { status: 'applied', label: 'Applied', color: [37, 99, 235] as [number, number, number] },
        { status: 'screening', label: 'Screening', color: [234, 179, 8] as [number, number, number] },
        { status: 'interview', label: 'Interview', color: [168, 85, 247] as [number, number, number] },
        { status: 'offered', label: 'Offered', color: [16, 185, 129] as [number, number, number] },
        { status: 'hired', label: 'Hired', color: [5, 150, 105] as [number, number, number] },
        { status: 'rejected', label: 'Rejected', color: [239, 68, 68] as [number, number, number] }
      ];

      for (const group of statusGroups) {
        const statusApps = applications.filter(app => app.status === group.status);
        if (statusApps.length > 0) {
          pdf.checkPageBreak(60);
          pdf.addSectionHeader(`${group.label} Applications (${statusApps.length})`);
          
          const statusTableData = statusApps.slice(0, 10).map(app => ({
            jobTitle: app.jobId?.title || 'N/A',
            company: app.jobId?.companyId?.name || 'N/A',
            appliedDate: new Date(app.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })
          }));

          if (statusTableData.length > 0) {
            pdf.addTable(
              [
                { header: 'Job Title', dataKey: 'jobTitle', width: 70 },
                { header: 'Company', dataKey: 'company', width: 50 },
                { header: 'Applied Date', dataKey: 'appliedDate', width: 40 }
              ],
              statusTableData,
              statusApps.length > 10 ? `Top 10 ${group.label} Applications` : undefined
            );
          }
        }
      }

      // Add insights section
      pdf.checkPageBreak(40);
      pdf.addSectionHeader('Application Insights');
      
      const successRate = stats.total > 0 
        ? Math.round(((stats.hired + stats.offered) / stats.total) * 100) 
        : 0;
      const responseRate = stats.total > 0
        ? Math.round(((stats.total - stats.applied) / stats.total) * 100)
        : 0;

      pdf.addParagraph(`Success Rate: ${successRate}% of your applications have resulted in offers or hires.`);
      pdf.addParagraph(`Response Rate: ${responseRate}% of your applications have progressed beyond the initial application stage.`);
      
      const mostActiveStatus = Object.entries(stats)
        .filter(([key]) => key !== 'total')
        .reduce((a, b) => a[1] > b[1] ? a : b)[0];
      pdf.addParagraph(`Most Active Status: ${mostActiveStatus.charAt(0).toUpperCase() + mostActiveStatus.slice(1)}`);

      // Save PDF
      const filename = `My-Applications-Report-${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);

      toast.success('Applications report downloaded successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF report');
    } finally {
      setExportingPDF(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading your applications…
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (applications.length === 0) {
    return (
      <DashboardShell>
        <DashboardPageHeader
          title="My Applications"
          description="Track and manage your job applications."
        />
        <div className="dashboard-surface flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <FileText className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            No applications yet
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            You haven&apos;t applied to any jobs yet. Browse openings from the
            Jobs tab to get started.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/dashboard/applicant/profile">
              <Eye className="mr-2 h-4 w-4" />
              Complete profile
            </Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="My Applications"
        description="Track and manage your job applications."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <DashboardStatCard
          label="Total applications"
          value={stats.total}
          hint="All time"
          icon={Briefcase}
        />
        <DashboardStatCard
          label="In progress"
          value={stats.applied + stats.screening}
          hint="Under review"
          icon={Clock}
        />
        <DashboardStatCard
          label="Interviews"
          value={stats.interview + stats.offered}
          hint="Active opportunities"
          icon={Calendar}
        />
      </div>

      <div className="dashboard-surface space-y-4 p-4 md:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Filters & search
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={printApplicationsReport}
              disabled={printingPDF || applications.length === 0}>
              {printingPDF ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Printer className="mr-2 h-4 w-4" />
              )}
              {printingPDF ? 'Preparing…' : 'Print'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportApplicationsReport}
              disabled={exportingPDF || applications.length === 0}>
              {exportingPDF ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {exportingPDF ? 'Generating…' : 'Download report'}
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Job title or company…"
                className="bg-background pl-9"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Status
            </label>
            <Select
              value={statusFilter}
              onValueChange={value => {
                setStatusFilter(value);
                setPage(1);
              }}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Company
            </label>
            <Select
              value={companyFilter}
              onValueChange={value => {
                setCompanyFilter(value);
                setPage(1);
              }}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="All companies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All companies</SelectItem>
                {companyOptions.map(opt => (
                  <SelectItem key={opt.id} value={opt.id}>
                    {opt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Date range
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={dateFrom}
                onChange={e => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="bg-background"
              />
              <Input
                type="date"
                value={dateTo}
                onChange={e => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="bg-background"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Sort
              </span>
              <Select
                value={sortBy}
                onValueChange={value => setSortBy(value as typeof sortBy)}>
                <SelectTrigger className="w-36 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date applied</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                  <SelectItem value="title">Job title</SelectItem>
                  <SelectItem value="company">Company</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9"
                onClick={() =>
                  setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
                }
                title={
                  sortDir === 'asc' ? 'Sort ascending' : 'Sort descending'
                }>
                {sortDir === 'asc' ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            </div>

            <div className="flex gap-1 rounded-lg border border-border/60 bg-muted/40 p-1">
              <button
                type="button"
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  view === 'card'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setView('card')}>
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  view === 'table'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setView('table')}>
                <TableIcon className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Show
              </span>
              <Select
                value={pageSize.toString()}
                onValueChange={value => {
                  setPageSize(Number(value));
                  setPage(1);
                }}>
                <SelectTrigger className="w-20 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map(size => (
                    <SelectItem key={size} value={size.toString()}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {filteredApps.length === applications.length ? (
              <>
                Showing {pagedApps.length} of {applications.length}{' '}
                applications
              </>
            ) : (
              <>
                Showing {pagedApps.length} of {filteredApps.length} filtered (
                {applications.length} total)
              </>
            )}
          </p>
        </div>
      </div>

      {pagedApps.length === 0 ? (
        <div className="dashboard-surface flex flex-col items-center px-6 py-12 text-center">
          <Search className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-foreground">
            No applications match your filters
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your search or filter criteria
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setStatusFilter('all');
              setCompanyFilter('all');
              setDateFrom('');
              setDateTo('');
              setSearch('');
              setPage(1);
            }}>
            Clear filters
          </Button>
        </div>
      ) : view === 'card' ? (
        <div className="grid gap-4">
          {pagedApps.map(app => (
            <ApplicationCard
              key={app._id}
              application={app}
              isHighlighted={highlightedAppId === app._id}
            />
          ))}
        </div>
      ) : (
        <div className="dashboard-surface overflow-hidden p-0">
          <ApplicationsTable
            applications={pagedApps}
            expandedRow={expandedRow}
            setExpandedRow={setExpandedRow}
            highlightedAppId={highlightedAppId}
          />
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}>
            Previous
          </Button>
          <div className="flex gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <Button
                key={p}
                variant={p === page ? 'default' : 'outline'}
                size="sm"
                className="w-10"
                onClick={() => setPage(p)}>
                {p}
              </Button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}>
            Next
          </Button>
        </div>
      )}
    </DashboardShell>
  );
}

function ApplicationCard({ application, isHighlighted }: { application: any; isHighlighted?: boolean }) {
  const job = application.jobId;
  const company = job?.companyId;
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const handleWithdraw = async () => {
    if (
      !confirm(
        'Are you sure you want to withdraw this application? This action cannot be undone.'
      )
    ) {
      return;
    }

    setIsWithdrawing(true);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/${application._id}/withdraw`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        toast.success('Application withdrawn successfully');
        window.location.reload(); // Reload to show updated status
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to withdraw application');
      }
    } catch (error) {
      console.error('Error withdrawing application:', error);
      toast.error('Failed to withdraw application');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleDownload = () => {
    // Generate beautiful PDF with IntelliHire branding
    const generatePDF = () => {
      // Create a new window for PDF generation
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Please allow popups to download PDF');
        return;
      }

      const statusColors: Record<string, string> = {
        applied: '#3B82F6',
        screening: '#F59E0B',
        interview: '#8B5CF6',
        offered: '#10B981',
        hired: '#059669',
        rejected: '#EF4444',
        withdrawn: '#6B7280'
      };

      const statusColor = statusColors[application.status] || '#6B7280';

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Application Summary - ${job?.title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1F2937;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
    }
    
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    
    .header h1 {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }
    
    .header p {
      font-size: 16px;
      opacity: 0.95;
    }
    
    .content {
      padding: 40px;
    }
    
    .status-badge {
      display: inline-block;
      background: ${statusColor};
      color: white;
      padding: 8px 20px;
      border-radius: 20px;
      font-weight: 600;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 30px;
    }
    
    .section {
      margin-bottom: 32px;
      padding-bottom: 24px;
      border-bottom: 2px solid #F3F4F6;
    }
    
    .section:last-child {
      border-bottom: none;
    }
    
    .section-title {
      font-size: 18px;
      font-weight: 700;
      color: #667eea;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .section-title::before {
      content: '';
      width: 4px;
      height: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 2px;
    }
    
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    
    .info-item {
      background: #F9FAFB;
      padding: 16px;
      border-radius: 8px;
      border-left: 3px solid #667eea;
    }
    
    .info-label {
      font-size: 12px;
      font-weight: 600;
      color: #6B7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    
    .info-value {
      font-size: 15px;
      font-weight: 600;
      color: #1F2937;
    }
    
    .note-box {
      background: #EFF6FF;
      border: 2px solid #DBEAFE;
      border-radius: 12px;
      padding: 20px;
      margin-top: 12px;
    }
    
    .note-box.interview {
      background: #F5F3FF;
      border-color: #E9D5FF;
    }
    
    .note-box.rejection {
      background: #FEF2F2;
      border-color: #FECACA;
    }
    
    .note-title {
      font-weight: 700;
      color: #1F2937;
      margin-bottom: 8px;
      font-size: 14px;
    }
    
    .note-content {
      color: #4B5563;
      font-size: 14px;
      line-height: 1.6;
    }
    
    .documents-list {
      list-style: none;
    }
    
    .documents-list li {
      padding: 12px;
      background: #F9FAFB;
      border-radius: 8px;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .documents-list li::before {
      content: '📄';
      font-size: 20px;
    }
    
    .footer {
      background: #F9FAFB;
      padding: 24px 40px;
      text-align: center;
      border-top: 2px solid #E5E7EB;
    }
    
    .footer p {
      color: #6B7280;
      font-size: 13px;
      margin-bottom: 4px;
    }
    
    .footer .brand {
      color: #667eea;
      font-weight: 700;
      font-size: 16px;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .container {
        box-shadow: none;
        max-width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="${window.location.origin}/logo.png" alt="SmartHire Hub" style="height: 56px; width: auto; margin: 0 auto 16px; display: block; object-fit: contain;" />
      <h1>APPLICATION SUMMARY</h1>
      <p>SmartHire Hub — Smarter hiring. Better futures.</p>
    </div>
    
    <div class="content">
      <div style="text-align: center;">
        <span class="status-badge">${application.status.toUpperCase()}</span>
      </div>
      
      <div class="section">
        <h2 class="section-title">Job Information</h2>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Job Title</div>
            <div class="info-value">${job?.title || 'N/A'}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Company</div>
            <div class="info-value">${company?.name || 'N/A'}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Location</div>
            <div class="info-value">${job?.location || 'N/A'}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Employment Type</div>
            <div class="info-value">${job?.employmentType || 'N/A'}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Salary Range</div>
            <div class="info-value">${job?.salaryMin ? `₱${job.salaryMin.toLocaleString()}` : 'N/A'} - ${job?.salaryMax ? `₱${job.salaryMax.toLocaleString()}` : 'N/A'}</div>
          </div>
        </div>
      </div>
      
      <div class="section">
        <h2 class="section-title">Application Timeline</h2>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Applied Date</div>
            <div class="info-value">${new Date(application.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Last Updated</div>
            <div class="info-value">${new Date(application.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        </div>
      </div>
      
      ${application.notes ? `
      <div class="section">
        <h2 class="section-title">Admin Notes</h2>
        <div class="note-box">
          <div class="note-content">${application.notes}</div>
        </div>
      </div>
      ` : ''}
      
      ${application.interviewDate ? `
      <div class="section">
        <h2 class="section-title">Interview Details</h2>
        <div class="note-box interview">
          <div class="note-title">📅 Scheduled Interview</div>
          <div class="note-content">
            <strong>Date:</strong> ${new Date(application.interviewDate).toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}<br>
            ${application.interviewLocation ? `<strong>Location:</strong> ${application.interviewLocation}<br>` : ''}
            ${application.interviewType ? `<strong>Type:</strong> ${application.interviewType}` : ''}
          </div>
        </div>
      </div>
      ` : ''}
      
      ${application.rejectionReason ? `
      <div class="section">
        <h2 class="section-title">Rejection Reason</h2>
        <div class="note-box rejection">
          <div class="note-content">${application.rejectionReason}</div>
        </div>
      </div>
      ` : ''}
      
      <div class="section">
        <h2 class="section-title">Documents Submitted</h2>
        <ul class="documents-list">
          <li><strong>Resume:</strong> ${application.resumeId?.title || 'Not provided'}</li>
          <li><strong>PDS:</strong> ${application.pdsId?.title || 'Not provided'}</li>
          ${application.additionalDocuments?.length > 0 ? `<li><strong>Additional Documents:</strong> ${application.additionalDocuments.length} file(s)</li>` : ''}
        </ul>
      </div>
    </div>
    
    <div class="footer">
      <p>Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      <p class="brand">SmartHire Hub</p>
      <p>Smarter hiring. Better futures.</p>
    </div>
  </div>
</body>
</html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // Wait for content to load then print
      setTimeout(() => {
        printWindow.print();
        toast.success('PDF generated successfully! Please save using the print dialog.');
      }, 500);
    };

    generatePDF();
  };

  return (
    <Card 
      id={`app-${application._id}`}
      className={`group hover:shadow-lg transition-all duration-300 bg-white/80 backdrop-blur-xl border hover:-translate-y-0.5 ${
        isHighlighted 
          ? 'border-blue-400 ring-2 ring-blue-400 bg-blue-50/50' 
          : 'border-white/50'
      }`}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Company Logo - Smaller */}
          <div className="flex-shrink-0">
            <CompanyLogo
              logo={company?.logo}
              name={company?.name}
              className="h-14 w-14 rounded-lg border bg-gray-50"
            />
          </div>

          {/* Job Info - Compact */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1 min-w-0">
                <Link
                  href={`/jobs/${job?._id}`}
                  className="font-semibold text-lg hover:text-blue-600 transition-colors truncate block">
                  {job?.title}
                </Link>
                <div className="flex items-center gap-2 text-sm text-gray-600 mt-0.5">
                  <Building className="h-3.5 w-3.5" />
                  <span>{company?.name}</span>
                  {job?.location && (
                    <>
                      <span>•</span>
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{job.location}</span>
                    </>
                  )}
                </div>
              </div>
              <StatusBadge status={application.status} />
            </div>

            {/* Compact Info Row */}
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mb-3">
              <Badge variant="secondary" className="text-xs">
                {job?.employmentType}
              </Badge>
              <span>
                {job?.salaryMin ? `₱${job.salaryMin.toLocaleString()}` : '—'}
                {job?.salaryMax && ` - ₱${job.salaryMax.toLocaleString()}`}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(application.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Actions - Compact */}
            <div className="flex items-center gap-2">
              {application.resumeId?.fileUrl && (
                <Button variant="ghost" size="sm" className="h-8" asChild>
                  <a
                    href={getDocumentFileUrl(application.resumeId._id)}
                    target="_blank"
                    rel="noopener noreferrer">
                    <FileText className="h-3.5 w-3.5 mr-1" />
                    Resume
                  </a>
                </Button>
              )}
              {application.pdsId?.fileUrl && (
                <Button variant="ghost" size="sm" className="h-8" asChild>
                  <a
                    href={getDocumentFileUrl(application.pdsId._id)}
                    target="_blank"
                    rel="noopener noreferrer">
                    <File className="h-3.5 w-3.5 mr-1" />
                    PDS
                  </a>
                </Button>
              )}
              
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8"
                asChild>
                <Link href={`/jobs/${job?._id}`}>
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  View Job
                </Link>
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8"
                onClick={handleDownload}>
                <Download className="h-3.5 w-3.5 mr-1" />
                Download
              </Button>
              
              {application.status !== 'withdrawn' && application.status !== 'hired' && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={handleWithdraw}
                  disabled={isWithdrawing}>
                  <XCircle className="h-3.5 w-3.5 mr-1" />
                  {isWithdrawing ? 'Withdrawing...' : 'Withdraw'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ApplicationsTable({
  applications,
  expandedRow,
  setExpandedRow,
  highlightedAppId
}: {
  applications: any[];
  expandedRow: string | null;
  setExpandedRow: (id: string | null) => void;
  highlightedAppId: string | null;
}) {
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [progressModal, setProgressModal] = useState<{
    open: boolean;
    application: any | null;
  }>({
    open: false,
    application: null
  });

  const handleWithdraw = async (app: any) => {
    if (
      !confirm(
        'Are you sure you want to withdraw this application? This action cannot be undone.'
      )
    ) {
      return;
    }

    setWithdrawingId(app._id);
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/${app._id}/withdraw`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        toast.success('Application withdrawn successfully');
        window.location.reload();
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to withdraw application');
      }
    } catch (error) {
      console.error('Error withdrawing application:', error);
      toast.error('Failed to withdraw application');
    } finally {
      setWithdrawingId(null);
    }
  };

  const handleDownload = (app: any) => {
    const job = app.jobId;
    const company = job?.companyId;
    const applicationSummary = `
APPLICATION SUMMARY
==================

Job Title: ${job?.title || 'N/A'}
Company: ${company?.name || 'N/A'}
Location: ${job?.location || 'N/A'}
Employment Type: ${job?.employmentType || 'N/A'}
Salary Range: ${
      job?.salaryMin ? `₱${job.salaryMin.toLocaleString()}` : 'N/A'
    } - ${job?.salaryMax ? `₱${job.salaryMax.toLocaleString()}` : 'N/A'}

Application Status: ${app.status}
Applied Date: ${new Date(app.createdAt).toLocaleString()}
Last Updated: ${new Date(app.updatedAt).toLocaleString()}

${app.notes ? `\nAdmin Notes:\n${app.notes}\n` : ''}
${
  app.interviewDate
    ? `\nInterview Date: ${new Date(app.interviewDate).toLocaleString()}`
    : ''
}
${app.interviewLocation ? `Interview Location: ${app.interviewLocation}` : ''}
${app.interviewType ? `Interview Type: ${app.interviewType}` : ''}
${app.rejectionReason ? `\nRejection Reason:\n${app.rejectionReason}` : ''}

Documents Submitted:
- Resume: ${app.resumeId?.title || 'N/A'}
- PDS: ${app.pdsId?.title || 'N/A'}
${
  app.additionalDocuments?.length > 0
    ? `- Additional Documents: ${app.additionalDocuments.length}`
    : ''
}

==================
Generated on: ${new Date().toLocaleString()}
    `.trim();

    const blob = new Blob([applicationSummary], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `application-${job?.title?.replace(
      /\s+/g,
      '-'
    )}-${new Date().getTime()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    toast.success('Application summary downloaded');
  };

  return (
    <Card className="bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg overflow-hidden">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gradient-to-r from-gray-50 to-blue-50/30 border-b border-white/50">
              <tr>
                <th className="px-4 py-4 text-left font-medium text-gray-900 w-12">
                  {/* Expand toggle column */}
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Company
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Job Title
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Location
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Type
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Salary
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Status
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Applied
                </th>
                <th className="px-6 py-4 text-left font-medium text-gray-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {applications.map(app => {
                const job = app.jobId;
                const company = job?.companyId;
                const isExpanded = expandedRow === app._id;

                return (
                  <>
                    <tr
                      id={`app-${app._id}`}
                      key={app._id}
                      className={`hover:bg-blue-50/30 transition-all duration-200 border-b border-white/30 ${
                        highlightedAppId === app._id ? 'bg-blue-100/50 ring-2 ring-blue-400' : ''
                      }`}>
                      {/* Expand toggle */}
                      <td className="px-4 py-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedRow(isExpanded ? null : app._id)
                          }
                          className="p-1">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-blue-600" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          )}
                        </Button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <CompanyLogo
                            logo={company?.logo}
                            name={company?.name}
                            className="h-10 w-10 rounded-lg bg-gray-100"
                          />
                          <span className="font-medium">{company?.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/jobs/${job?._id}`}
                          className="text-blue-600 hover:underline font-medium">
                          {job?.title}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {job?.location}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary" className="text-xs">
                          {job?.employmentType}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        {job?.salaryMin ? (
                          <span className="font-medium text-green-700">
                            ₱{job.salaryMin.toLocaleString()}
                          </span>
                        ) : (
                          '—'
                        )}
                        {job?.salaryMax && (
                          <span className="text-gray-600">
                            {' '}
                            - ₱{job.salaryMax.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(app.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setProgressModal({ open: true, application: app })
                            }
                            className="bg-blue-50 hover:bg-blue-100 border-blue-200"
                            title="Track Progress">
                            <Clock className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            title="View Job">
                            <Link href={`/jobs/${job?._id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem
                                onClick={() => handleDownload(app)}>
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleWithdraw(app)}
                                disabled={
                                  withdrawingId === app._id ||
                                  app.status === 'withdrawn' ||
                                  app.status === 'hired'
                                }
                                className={`${
                                  app.status === 'withdrawn' ||
                                  app.status === 'hired'
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'text-red-600'
                                }`}>
                                <XCircle className="h-4 w-4 mr-2" />
                                {withdrawingId === app._id
                                  ? 'Withdrawing...'
                                  : app.status === 'withdrawn'
                                  ? 'Already Withdrawn'
                                  : app.status === 'hired'
                                  ? 'Cannot Withdraw'
                                  : 'Withdraw Application'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable Row - Detailed Status */}
                    {isExpanded && (
                      <tr key={`${app._id}-details`}>
                        <td colSpan={9} className="px-6 py-6 bg-gray-50/50">
                          <div className="space-y-4">
                            {/* Status Stepper */}
                            <div>
                              <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <Clock className="h-4 w-4 text-blue-600" />
                                Application Progress
                              </h4>
                              <Stepper status={app.status} />
                            </div>

                            {/* Admin Notes */}
                            {app.notes && (
                              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex items-start gap-2">
                                  <FileText className="h-4 w-4 text-blue-600 mt-0.5" />
                                  <div>
                                    <p className="text-sm font-medium text-blue-900">
                                      Admin Notes
                                    </p>
                                    <p className="text-sm text-blue-700 mt-1">
                                      {app.notes}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Interview Details */}
                            {app.status === 'interview' &&
                              app.interviewDate && (
                                <div className="p-3 bg-secondary rounded-lg border border-border">
                                  <div className="flex items-start gap-2">
                                    <Calendar className="h-4 w-4 text-primary mt-0.5" />
                                    <div className="space-y-1">
                                      <p className="text-sm font-medium text-foreground">
                                        Interview Scheduled
                                      </p>
                                      <p className="text-sm text-primary">
                                        <strong>Date:</strong>{' '}
                                        {new Date(
                                          app.interviewDate
                                        ).toLocaleString()}
                                      </p>
                                      {app.interviewLocation && (
                                        <p className="text-sm text-primary">
                                          <strong>Location:</strong>{' '}
                                          {app.interviewLocation}
                                        </p>
                                      )}
                                      {app.interviewType && (
                                        <p className="text-sm text-primary">
                                          <strong>Type:</strong>{' '}
                                          {app.interviewType}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                            {/* Rejection Reason */}
                            {app.status === 'rejected' &&
                              app.rejectionReason && (
                                <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                                  <div className="flex items-start gap-2">
                                    <XCircle className="h-4 w-4 text-red-600 mt-0.5" />
                                    <div>
                                      <p className="text-sm font-medium text-red-900">
                                        Rejection Reason
                                      </p>
                                      <p className="text-sm text-red-700 mt-1">
                                        {app.rejectionReason}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}

                            {/* Documents */}
                            <div className="flex items-center gap-4">
                              <span className="text-sm font-medium text-gray-700">
                                Documents Submitted:
                              </span>
                              <div className="flex gap-2">
                                {app.resumeId?.fileUrl && (
                                  <Button variant="outline" size="sm" asChild>
                                    <a
                                      href={getDocumentFileUrl(
                                        app.resumeId._id
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer">
                                      <FileText className="h-3 w-3 mr-1" />
                                      Resume
                                    </a>
                                  </Button>
                                )}
                                {app.pdsId?.fileUrl && (
                                  <Button variant="outline" size="sm" asChild>
                                    <a
                                      href={getDocumentFileUrl(app.pdsId._id)}
                                      target="_blank"
                                      rel="noopener noreferrer">
                                      <File className="h-3 w-3 mr-1" />
                                      PDS
                                    </a>
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>

      {/* Progress Tracking Modal */}
      <Dialog
        open={progressModal.open}
        onOpenChange={open =>
          setProgressModal({ open, application: progressModal.application })
        }>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              Application Progress Tracker
            </DialogTitle>
            <DialogDescription>
              {progressModal.application && (
                <>
                  {progressModal.application.jobId?.title} at{' '}
                  {progressModal.application.jobId?.companyId?.name}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {progressModal.application && (
            <div className="space-y-6">
              {/* Job Summary */}
              <div className="bg-gradient-to-r from-secondary to-secondary rounded-xl p-4 border border-blue-200">
                <div className="flex items-start gap-4">
                  <CompanyLogo
                    logo={progressModal.application.jobId?.companyId?.logo}
                    name={progressModal.application.jobId?.companyId?.name}
                    className="h-16 w-16 shrink-0 rounded-lg bg-white"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-gray-900 mb-1">
                      {progressModal.application.jobId?.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2">
                      {progressModal.application.jobId?.companyId?.name}
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm">
                      <div className="flex items-center gap-1 text-gray-600">
                        <MapPin className="h-3 w-3" />
                        {progressModal.application.jobId?.location}
                      </div>
                      <div className="flex items-center gap-1 text-gray-600">
                        <Briefcase className="h-3 w-3" />
                        {progressModal.application.jobId?.employmentType}
                      </div>
                      <div className="flex items-center gap-1 text-gray-600">
                        <Calendar className="h-3 w-3" />
                        Applied:{' '}
                        {new Date(
                          progressModal.application.createdAt
                        ).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={progressModal.application.status} />
                </div>
              </div>

              {/* Status Stepper */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Application Journey
                </h4>
                <Stepper status={progressModal.application.status} />
              </div>

              {/* Admin Notes */}
              {progressModal.application.notes && (
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-blue-900 mb-2">
                        Message from Employer
                      </p>
                      <p className="text-sm text-blue-700 leading-relaxed">
                        {progressModal.application.notes}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Interview Details */}
              {progressModal.application.status === 'interview' &&
                progressModal.application.interviewDate && (
                  <div className="p-4 bg-secondary rounded-xl border border-border">
                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-foreground mb-3">
                          Interview Scheduled
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-primary font-medium mb-1">
                              Date & Time
                            </p>
                            <p className="text-sm text-foreground">
                              {new Date(
                                progressModal.application.interviewDate
                              ).toLocaleString()}
                            </p>
                          </div>
                          {progressModal.application.interviewLocation && (
                            <div>
                              <p className="text-xs text-primary font-medium mb-1">
                                Location
                              </p>
                              <p className="text-sm text-foreground">
                                {progressModal.application.interviewLocation}
                              </p>
                            </div>
                          )}
                          {progressModal.application.interviewType && (
                            <div>
                              <p className="text-xs text-primary font-medium mb-1">
                                Interview Type
                              </p>
                              <p className="text-sm text-foreground capitalize">
                                {progressModal.application.interviewType}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              {/* Rejection Reason */}
              {progressModal.application.status === 'rejected' &&
                progressModal.application.rejectionReason && (
                  <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                    <div className="flex items-start gap-3">
                      <XCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-red-900 mb-2">
                          Rejection Reason
                        </p>
                        <p className="text-sm text-red-700 leading-relaxed">
                          {progressModal.application.rejectionReason}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              {/* Documents Submitted */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-gray-600" />
                  Documents Submitted
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {progressModal.application.resumeId?.fileUrl && (
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-gray-900">
                          Resume/CV
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">
                        {progressModal.application.resumeId.title}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        asChild>
                        <a
                          href={getDocumentFileUrl(
                            progressModal.application.resumeId._id
                          )}
                          target="_blank"
                          rel="noopener noreferrer">
                          <Eye className="h-3 w-3 mr-2" />
                          View Resume
                        </a>
                      </Button>
                    </div>
                  )}
                  {progressModal.application.pdsId?.fileUrl && (
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <File className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-gray-900">
                          PDS
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">
                        {progressModal.application.pdsId.title}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        asChild>
                        <a
                          href={getDocumentFileUrl(
                            progressModal.application.pdsId._id
                          )}
                          target="_blank"
                          rel="noopener noreferrer">
                          <Eye className="h-3 w-3 mr-2" />
                          View PDS
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Application Timeline */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-600" />
                  Application Timeline
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-gray-600">Submitted</span>
                    <span className="font-medium text-gray-900">
                      {new Date(
                        progressModal.application.createdAt
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-gray-600">Last Updated</span>
                    <span className="font-medium text-gray-900">
                      {new Date(
                        progressModal.application.updatedAt
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-lg">
                    <span className="text-gray-600">Current Status</span>
                    <StatusBadge status={progressModal.application.status} />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" className="flex-1" asChild>
                  <Link href={`/jobs/${progressModal.application.jobId?._id}`}>
                    <Eye className="h-4 w-4 mr-2" />
                    View Job Details
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleDownload(progressModal.application)}>
                  <Download className="h-4 w-4 mr-2" />
                  Download Summary
                </Button>
                {progressModal.application.status !== 'withdrawn' &&
                  progressModal.application.status !== 'hired' && (
                    <Button
                      variant="outline"
                      className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => {
                        setProgressModal({ open: false, application: null });
                        handleWithdraw(progressModal.application);
                      }}
                      disabled={
                        withdrawingId === progressModal.application._id
                      }>
                      <XCircle className="h-4 w-4 mr-2" />
                      {withdrawingId === progressModal.application._id
                        ? 'Withdrawing...'
                        : 'Withdraw Application'}
                    </Button>
                  )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
