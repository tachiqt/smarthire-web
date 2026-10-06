'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUploadUrl, getDocumentFileUrl } from '@/lib/media-url';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogBody
} from '@/components/ui/dialog';
import {
  Users,
  Search,
  Filter,
  Download,
  Eye,
  Mail,
  Phone,
  Calendar,
  Briefcase,
  MapPin,
  FileText,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Loader2,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { applicationAPI, authAPI } from '@/lib/api-service';
import { getDashboardPath } from '@/lib/auth-routing';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';

interface Applicant {
  _id: string;
  applicantId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    address?: any;
  };
  jobId: {
    _id: string;
    title: string;
    companyId?: {
      name: string;
    };
    location?: string;
  };
  status: string;
  createdAt: string;
  resumeId?: any;
  pdsId?: any;
  coverLetter?: string;
  notes?: string;
  interviewDate?: string;
  rejectionReason?: string;
}

interface ApplicantGroup {
  key: string;
  applicantId: Applicant['applicantId'];
  displayName: string;
  applications: Applicant[];
}

function getApplicantName(applicant?: Applicant['applicantId'] | null) {
  if (!applicant) return 'Unknown applicant';
  const name = `${applicant.firstName || ''} ${applicant.lastName || ''}`.trim();
  return name || applicant.email || 'Unknown applicant';
}

function groupApplicationsByApplicant(apps: Applicant[]): ApplicantGroup[] {
  const groups = new Map<string, ApplicantGroup>();

  for (const app of apps) {
    const person = app.applicantId;
    const key =
      person?._id ||
      person?.email ||
      `unknown-${app._id}`;
    const existing = groups.get(key);
    if (existing) {
      existing.applications.push(app);
      continue;
    }
    groups.set(key, {
      key,
      applicantId: person || {
        _id: key,
        firstName: 'Unknown',
        lastName: '',
        email: ''
      },
      displayName: getApplicantName(person),
      applications: [app]
    });
  }

  return Array.from(groups.values())
    .map(group => ({
      ...group,
      applications: [...group.applications].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    }))
    .sort((a, b) =>
      a.displayName.localeCompare(b.displayName, undefined, {
        sensitivity: 'base'
      })
    );
}

export default function AdminApplicantsPage() {
  const router = useRouter();
  const { toast } = useToast();

  // State
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(
    null
  );
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    reviewed: 0,
    shortlisted: 0,
    interview: 0,
    accepted: 0,
    rejected: 0
  });

  const groupedApplicants = useMemo(
    () => groupApplicationsByApplicant(applicants),
    [applicants]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(groupedApplicants.length / pageSize) || 1
  );
  const pagedGroups = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return groupedApplicants.slice(start, start + pageSize);
  }, [groupedApplicants, currentPage, pageSize]);

  // Check authentication
  useEffect(() => {
    const checkAuth = () => {
      if (!authAPI.isAuthenticated()) {
        router.push('/login');
        return;
      }

      const user = authAPI.getCurrentUser();
      if (user && user.role !== 'admin') {
        toast({
          title: 'Access Denied',
          description: 'You do not have permission to access this page',
          variant: 'destructive'
        });
        router.push(getDashboardPath(user.role));
        return;
      }
    };

    checkAuth();
  }, [router, toast]);

  // Load applicants (fetch a wide window so we can group by person)
  const loadApplicants = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: 1,
        limit: 500
      };

      if (searchTerm) {
        params.search = searchTerm;
      }

      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await applicationAPI.getAdminApplications(params);
      const apps = response.applications || [];

      setApplicants(apps);
      calculateStats(apps);
      setCurrentPage(1);
      setExpandedGroups({});
    } catch (error) {
      console.error('Error loading applicants:', error);
      toast({
        title: 'Error',
        description: 'Failed to load applicants',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const calculateStats = (apps: Applicant[]) => {
    const statusCounts = apps.reduce((acc: any, app) => {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    }, {});
    const uniqueApplicants = groupApplicationsByApplicant(apps).length;

    setStats({
      total: uniqueApplicants,
      pending: statusCounts['applied'] || 0,
      reviewed: statusCounts['screening'] || 0,
      shortlisted: statusCounts['shortlisted'] || 0,
      interview: statusCounts['interview'] || 0,
      accepted: statusCounts['hired'] || 0,
      rejected: statusCounts['rejected'] || 0
    });
  };

  // View applicant details
  const handleViewDetails = (applicant: Applicant) => {
    setSelectedApplicant(applicant);
    setIsDetailsModalOpen(true);
  };

  // Get document download URL (authenticated file endpoint preferred)
  const getDocumentUrl = (fileUrl: string, documentId?: string) => {
    if (documentId) return getDocumentFileUrl(documentId);
    return getUploadUrl(fileUrl);
  };

  // Load data on mount and when filters change (pagination is client-side after grouping)
  useEffect(() => {
    loadApplicants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Export all applicants
  const handleExportApplicants = async () => {
    if (exporting) return;
    try {
      setExporting(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;

      const blob = await applicationAPI.exportAllApplicants(params, 'csv');

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `applicants-${
        new Date().toISOString().split('T')[0]
      }.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: 'Success',
        description: 'Applicants exported successfully'
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Error',
        description: 'Failed to export applicants',
        variant: 'destructive'
      });
    } finally {
      setExporting(false);
    }
  };

  // Get status badge styling
  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'applied':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
      case 'screening':
        return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
      case 'interview':
        return 'bg-secondary text-foreground border-border hover:bg-secondary';
      case 'offered':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200 hover:bg-indigo-200';
      case 'hired':
        return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
      case 'withdrawn':
        return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Applicants"
        description="Manage and oversee all job applicants"
      />

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          label="Total Applicants"
          value={stats.total}
          icon={Users}
          hint="Unique applicants"
        />
        <DashboardStatCard
          label="Pending Review"
          value={stats.pending}
          icon={Clock}
          hint="Awaiting review"
        />
        <DashboardStatCard
          label="Shortlisted"
          value={stats.shortlisted}
          icon={TrendingUp}
          hint="Top candidates"
        />
        <DashboardStatCard
          label="Accepted"
          value={stats.accepted}
          icon={CheckCircle}
          hint="Successful hires"
        />
      </div>

      <div className="dashboard-surface p-4 md:p-5">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 mb-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center w-full max-w-sm rounded-md border bg-background px-3 focus-within:ring-2 focus-within:ring-ring">
              <Search className="h-4 w-4 text-muted-foreground mr-2" />
              <input
                type="search"
                placeholder="Search applicants..."
                className="flex-1 bg-transparent border-none outline-none py-2 placeholder-muted-foreground text-sm"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadApplicants}
                disabled={loading}>
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportApplicants}
                disabled={exporting}>
                {exporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                {exporting ? 'Exporting…' : 'Export'}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 items-center rounded-md bg-muted/50 p-3 border">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters:</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="applied">Applied</SelectItem>
                <SelectItem value="screening">Screening</SelectItem>
                <SelectItem value="interview">Interview</SelectItem>
                <SelectItem value="offered">Offered</SelectItem>
                <SelectItem value="hired">Hired</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="withdrawn">Withdrawn</SelectItem>
              </SelectContent>
            </Select>
            {(searchTerm || statusFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                }}>
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Applicants grouped by person (alphabetical) */}
        <div className="rounded-md border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : groupedApplicants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No applicants found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'No applicants have applied yet'}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y">
                {pagedGroups.map(group => {
                  const isOpen = Boolean(expandedGroups[group.key]);
                  const initials = `${group.applicantId?.firstName?.[0] || ''}${
                    group.applicantId?.lastName?.[0] || ''
                  }`.trim() || '?';

                  return (
                    <Collapsible
                      key={group.key}
                      open={isOpen}
                      onOpenChange={() => toggleGroup(group.key)}>
                      <CollapsibleTrigger asChild>
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-sm">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">
                              {group.displayName}
                            </div>
                          </div>
                          <Badge variant="secondary" className="shrink-0">
                            {group.applications.length} application
                            {group.applications.length === 1 ? '' : 's'}
                          </Badge>
                        </button>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className="border-t bg-muted/20">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Company / Job Position</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Applied Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                  Actions
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {group.applications.map(application => (
                                <TableRow key={application._id}>
                                  <TableCell>
                                    <div className="flex flex-col">
                                      <div className="font-medium">
                                        {application.jobId?.title ||
                                          'Untitled job'}
                                      </div>
                                      {application.jobId?.companyId?.name && (
                                        <div className="text-sm text-muted-foreground flex items-center gap-1">
                                          <Briefcase className="h-3 w-3" />
                                          {application.jobId.companyId.name}
                                        </div>
                                      )}
                                      {application.jobId?.location && (
                                        <div className="text-sm text-muted-foreground flex items-center gap-1">
                                          <MapPin className="h-3 w-3" />
                                          {application.jobId.location}
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-col gap-1 text-sm">
                                      <div className="flex items-center gap-1 text-muted-foreground">
                                        <Mail className="h-3 w-3" />
                                        {group.applicantId?.email ||
                                          'No email provided'}
                                      </div>
                                      {group.applicantId?.phoneNumber && (
                                        <div className="flex items-center gap-1 text-muted-foreground">
                                          <Phone className="h-3 w-3" />
                                          {group.applicantId.phoneNumber}
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                      <Calendar className="h-3 w-3" />
                                      {formatDate(application.createdAt)}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Badge
                                      variant="outline"
                                      className={`${getStatusBadgeStyle(
                                        application.status
                                      )} capitalize font-medium px-3 py-1`}>
                                      {application.status.replace('_', ' ')}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleViewDetails(application)
                                        }>
                                        <Eye className="h-4 w-4" />
                                      </Button>
                                      {application.resumeId && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          asChild>
                                          <a
                                            href={getDocumentUrl(
                                              application.resumeId.fileUrl,
                                              application.resumeId._id
                                            )}
                                            target="_blank"
                                            rel="noopener noreferrer">
                                            <FileText className="h-4 w-4" />
                                          </a>
                                        </Button>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t px-4 py-3">
                  <div className="text-sm text-muted-foreground">
                    Showing {(currentPage - 1) * pageSize + 1}–
                    {Math.min(
                      currentPage * pageSize,
                      groupedApplicants.length
                    )}{' '}
                    of {groupedApplicants.length} applicants (A–Z)
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage(prev => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}>
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage(prev => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}>
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent size="full">
          <DialogHeader className="shrink-0 border-b px-6 pb-4 pt-6">
            <DialogTitle className="text-2xl font-bold">
              Applicant Details
            </DialogTitle>
            <DialogDescription>
              Complete information about the applicant and their application
            </DialogDescription>
          </DialogHeader>
          {selectedApplicant && (
            <DialogBody className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                  Personal Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Full Name
                    </label>
                    <p className="text-base text-gray-900">
                      {selectedApplicant.applicantId.firstName}{' '}
                      {selectedApplicant.applicantId.lastName}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Email
                    </label>
                    <p className="text-base text-gray-900">
                      {selectedApplicant.applicantId.email}
                    </p>
                  </div>
                  {selectedApplicant.applicantId.phoneNumber && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">
                        Phone Number
                      </label>
                      <p className="text-base text-gray-900">
                        {selectedApplicant.applicantId.phoneNumber}
                      </p>
                    </div>
                  )}
                  {selectedApplicant.applicantId.address && (
                    <div className="col-span-2">
                      <label className="text-sm font-medium text-gray-600">
                        Address
                      </label>
                      <p className="text-base text-gray-900">
                        {typeof selectedApplicant.applicantId.address ===
                        'string'
                          ? selectedApplicant.applicantId.address
                          : `${
                              selectedApplicant.applicantId.address.street || ''
                            }, ${
                              selectedApplicant.applicantId.address.city || ''
                            }, ${
                              selectedApplicant.applicantId.address.province ||
                              ''
                            }, ${
                              selectedApplicant.applicantId.address.zipCode ||
                              ''
                            }`}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Job Information */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                  Job Application
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Position
                    </label>
                    <p className="text-base text-gray-900">
                      {selectedApplicant.jobId.title}
                    </p>
                  </div>
                  {selectedApplicant.jobId.companyId && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">
                        Company
                      </label>
                      <p className="text-base text-gray-900">
                        {selectedApplicant.jobId.companyId.name}
                      </p>
                    </div>
                  )}
                  {selectedApplicant.jobId.location && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">
                        Location
                      </label>
                      <p className="text-base text-gray-900">
                        {selectedApplicant.jobId.location}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Application Date
                    </label>
                    <p className="text-base text-gray-900">
                      {formatDate(selectedApplicant.createdAt)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Status
                    </label>
                    <div className="mt-1">
                      <Badge
                        variant="outline"
                        className={`${getStatusBadgeStyle(
                          selectedApplicant.status
                        )} capitalize font-medium px-3 py-1`}>
                        {selectedApplicant.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                  Documents
                </h3>
                <div className="flex flex-wrap gap-3">
                  {selectedApplicant.resumeId && (
                    <Button
                      variant="outline"
                      asChild
                      className="bg-blue-50 hover:bg-blue-100">
                      <a
                        href={getDocumentUrl(
                          selectedApplicant.resumeId.fileUrl,
                          selectedApplicant.resumeId._id
                        )}
                        target="_blank"
                        rel="noopener noreferrer">
                        <FileText className="h-4 w-4 mr-2" />
                        View Resume
                      </a>
                    </Button>
                  )}
                  {selectedApplicant.pdsId && (
                    <Button
                      variant="outline"
                      asChild
                      className="bg-green-50 hover:bg-green-100">
                      <a
                        href={getDocumentUrl(
                          selectedApplicant.pdsId.fileUrl,
                          selectedApplicant.pdsId._id
                        )}
                        target="_blank"
                        rel="noopener noreferrer">
                        <FileText className="h-4 w-4 mr-2" />
                        View PDS
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              {/* Cover Letter */}
              {selectedApplicant.coverLetter && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                    Cover Letter
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {selectedApplicant.coverLetter}
                    </p>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedApplicant.notes && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                    Notes
                  </h3>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {selectedApplicant.notes}
                    </p>
                  </div>
                </div>
              )}

              {/* Interview Date */}
              {selectedApplicant.interviewDate && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                    Interview Scheduled
                  </h3>
                  <p className="text-base text-gray-900">
                    {new Date(selectedApplicant.interviewDate).toLocaleString()}
                  </p>
                </div>
              )}

              {/* Rejection Reason */}
              {selectedApplicant.rejectionReason && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                    Rejection Reason
                  </h3>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-700">
                      {selectedApplicant.rejectionReason}
                    </p>
                  </div>
                </div>
              )}
            </DialogBody>
          )}
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
