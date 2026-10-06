'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogTrigger
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Users,
  Download,
  RefreshCw,
  Filter,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  BarChart3,
  FileText,
  Calendar,
  Building2,
  GraduationCap,
  Briefcase,
  MapPin,
  Target,
  Edit3,
  Save,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import applicantRankingAPI from '@/lib/api/applicantRankingAPI';
import { applicationAPI, jobAPI } from '@/lib/api-service';
import {
  partitionRankings,
  RANKING_MET_THRESHOLD,
  withDisplayRank,
  sortJobsByApplicationCount,
  ensureJobInList,
  resolveSelectedJobId
} from '@/lib/ranking-utils';
import { resolveApplicationTotal } from '@/lib/application-count';
import { ResumeModal } from '@/components/resume-modal';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';

interface ApplicantRanking {
  _id: string;
  applicantId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    location?: string;
  };
  jobId: {
    _id: string;
    title: string;
    companyId: string;
  };
  applicationId: {
    _id: string;
    appliedAt: string;
    status: string;
  };
  overallScore: number;
  algorithmicScore: number;
  aiScore: number;
  scoringBreakdown: {
    experienceScore: number;
    skillsScore: number;
    educationScore: number;
    locationScore: number;
    atsKeywordsScore: number;
  };
  pdsScoreBreakdown?: {
    totalScore: number;
    maxPossibleScore: number;
    percentage: number;
    criteriaScores: {
      [key: string]: {
        label: string;
        earnedPoints: number;
        maxPoints: number;
        weight: number;
        percentage: number;
        matchedCriteria: string;
        details: string;
        enabled: boolean;
      };
    };
    scoringSystemUsed: 'default' | 'company-custom' | 'job-custom';
    calculatedAt: string;
  };
  matchReasons: string[];
  concerns: string[];
  strengths: string[];
  rank: number;
  totalApplicants: number;
  percentile: number;
  status: 'pending' | 'shortlisted' | 'rejected' | 'hired';
  isManuallyAdjusted: boolean;
  manualAdjustmentReason?: string;
  adminNotes?: string;
  rankedAt: string;
  lastUpdated: string;
}

interface Job {
  _id: string;
  title: string;
  companyId: {
    _id: string;
    name: string;
  };
  categoryId: {
    _id: string;
    name: string;
  };
  postedDate: string;
  expiryDate: string;
  applicationCount: number;
}

interface RankingStats {
  totalRankings: number;
  metCount: number;
  unmetCount: number;
  statusCounts: {
    pending: number;
    shortlisted: number;
    rejected: number;
    hired: number;
  };
  topPerformers: ApplicantRanking[];
  recentRankings: ApplicantRanking[];
  jobsWithRankings?: number;
}

export default function ApplicantRankingPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading ranking…
          </div>
        </DashboardShell>
      }>
      <ApplicantRankingContent />
    </Suspense>
  );
}

function ApplicantRankingContent() {
  const searchParams = useSearchParams();
  const jobIdFromUrl = searchParams.get('jobId');

  // State management
  const [activeTab, setActiveTab] = useState('job-rankings');
  const [rankings, setRankings] = useState<ApplicantRanking[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<RankingStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [recalculating, setRecalculating] = useState(false);

  // Filters — seed selection from URL immediately so navigation from job details works
  const [selectedJob, setSelectedJob] = useState<string>(
    () => searchParams.get('jobId') || ''
  );
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('rank');
  const [sortOrder, setSortOrder] = useState<string>('asc');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Pagination — Met / Unmet are paginated separately so Unmet isn't empty on page 1
  const PAGE_SIZE = 10;
  const [metPage, setMetPage] = useState(1);
  const [unmetPage, setUnmetPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Modals
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedRanking, setSelectedRanking] =
    useState<ApplicantRanking | null>(null);
  const [resumeData, setResumeData] = useState<any>(null);
  const [resumeMetadata, setResumeMetadata] = useState<any>(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [adjustingRanking, setAdjustingRanking] = useState(false);

  // Status update form
  const [statusUpdateData, setStatusUpdateData] = useState({
    applicationStatus: '',
    statusNotes: '',
    interviewDate: '',
    interviewLocation: '',
    interviewType: '',
    rejectionReason: ''
  });

  // Form data
  const [adjustmentData, setAdjustmentData] = useState({
    overallScore: 0,
    manualAdjustmentReason: '',
    adminNotes: ''
  });

  // Load initial data
  useEffect(() => {
    loadAvailableJobs();
    loadStats();
  }, []);

  // Keep selection in sync when arriving with ?jobId=…
  useEffect(() => {
    if (!jobIdFromUrl) return;
    setActiveTab('job-rankings');
    setSelectedJob(jobIdFromUrl);
  }, [jobIdFromUrl]);

  // Load rankings when filters change (full list — Met/Unmet paginate client-side)
  useEffect(() => {
    if (activeTab === 'job-rankings' && selectedJob) {
      loadJobRankings();
    } else if (activeTab === 'overall-rankings') {
      loadOverallRankings();
    }
  }, [activeTab, selectedJob, statusFilter, sortBy, sortOrder]);

  // Reset section pages when job / filters / search change
  useEffect(() => {
    setMetPage(1);
    setUnmetPage(1);
  }, [activeTab, selectedJob, statusFilter, sortBy, sortOrder, searchTerm]);

  // Recalculate stats whenever rankings change
  useEffect(() => {
    loadStats();
  }, [rankings, selectedJob]);

  const loadAvailableJobs = async () => {
    try {
      const response = await applicantRankingAPI.getAvailableJobs();
      if (response.success) {
        let nextJobs: Job[] = sortJobsByApplicationCount(response.jobs || []);
        const urlJobId = jobIdFromUrl || searchParams.get('jobId');

        // Ensure the deep-linked job appears in the dropdown even if missing
        if (
          urlJobId &&
          !nextJobs.some((j: Job) => String(j._id) === String(urlJobId))
        ) {
          try {
            const job = await jobAPI.getJobById(urlJobId);
            if (job?._id) {
              const countRes = await applicationAPI.getAdminApplications({
                jobId: urlJobId,
                page: 1,
                limit: 1
              });
              nextJobs = ensureJobInList(nextJobs, {
                _id: String(job._id),
                title: job.title,
                companyId: job.companyId,
                categoryId: job.categoryId,
                postedDate: job.postedDate,
                expiryDate: job.expiryDate,
                status: job.status,
                applicationCount: resolveApplicationTotal(countRes)
              } as Job);
            }
          } catch (err) {
            console.error('Failed to load deep-linked job:', err);
          }
        }

        setJobs(nextJobs);
        setSelectedJob(prev =>
          resolveSelectedJobId(urlJobId, nextJobs, prev)
        );
      }
    } catch (error) {
      console.error('Error loading jobs:', error);
      toast.error('Failed to load available jobs');
    }
  };

  const loadJobRankings = async () => {
    if (!selectedJob) return;

    setLoading(true);
    try {
      // Load full ranking set so Met and Unmet both appear from "page 1"
      // (server sort-by-score pagination would leave Unmet empty on early pages)
      const response = await applicantRankingAPI.getJobRankings(selectedJob, {
        page: 1,
        limit: 500,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sortBy,
        sortOrder
      });

      if (response.success) {
        setRankings(response.rankings);
        setTotal(response.total ?? response.rankings.length);
      }
    } catch (error) {
      console.error('Error loading job rankings:', error);
      toast.error('Failed to load job rankings');
    } finally {
      setLoading(false);
    }
  };

  const loadOverallRankings = async () => {
    setLoading(true);
    try {
      const response = await applicantRankingAPI.getOverallRankings({
        page: 1,
        limit: 500,
        sortBy,
        sortOrder
      });

      if (response.success) {
        setRankings(response.rankings);
        setTotal(response.total ?? response.rankings.length);
      }
    } catch (error) {
      console.error('Error loading overall rankings:', error);
      toast.error('Failed to load overall rankings');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      // Calculate stats from current rankings (job-specific)
      if (rankings.length > 0) {
        const totalRankings = rankings.length;
        const { met, unmet } = partitionRankings(rankings);

        const statusCounts = rankings.reduce((acc, r) => {
          const status = r.rankingStatus || r.status || 'pending';
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        setStats({
          totalRankings,
          metCount: met.length,
          unmetCount: unmet.length,
          statusCounts,
          topPerformers: [],
          recentRankings: [],
          jobsWithRankings: selectedJob ? 1 : 0
        });
      } else if (selectedJob) {
        setStats({
          totalRankings: 0,
          metCount: 0,
          unmetCount: 0,
          statusCounts: {},
          topPerformers: [],
          recentRankings: [],
          jobsWithRankings: 0
        });
      } else {
        const response = await applicantRankingAPI.getRankingStats();
        if (response.success) {
          const s = response.stats || {};
          setStats({
            totalRankings: s.totalRankings || 0,
            metCount: s.metCount ?? 0,
            unmetCount: s.unmetCount ?? 0,
            statusCounts: s.statusCounts || {},
            topPerformers: s.topPerformers || [],
            recentRankings: s.recentRankings || []
          });
        }
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleRecalculateRankings = async () => {
    if (!selectedJob) {
      toast.error('Please select a job first');
      return;
    }

    setRecalculating(true);
    try {
      const response = await applicantRankingAPI.recalculateJobRankings(
        selectedJob
      );
      if (response.success) {
        toast.success(response.message);
        loadJobRankings();
        loadStats();
      }
    } catch (error) {
      console.error('Error recalculating rankings:', error);
      toast.error('Failed to recalculate rankings');
    } finally {
      setRecalculating(false);
    }
  };

  const handleAdjustRanking = async () => {
    if (!selectedRanking) return;

    setAdjustingRanking(true);
    try {
      toast.info('Adjusting ranking...');

      const response = await applicantRankingAPI.adjustRanking(
        selectedRanking._id,
        adjustmentData
      );
      if (response.success) {
        toast.success('Ranking adjusted successfully');
        setShowAdjustModal(false);
        loadJobRankings();
        loadStats();
      }
    } catch (error) {
      console.error('Error adjusting ranking:', error);
      toast.error('Failed to adjust ranking. Please try again.');
    } finally {
      setAdjustingRanking(false);
    }
  };

  const handleExportCSV = async () => {
    if (exporting) return;
    try {
      setExporting(true);
      const params: any = {};

      // Add jobId for job-specific rankings
      if (activeTab === 'job-rankings' && selectedJob) {
        params.jobId = selectedJob;
      }

      // Add status filter (but not 'all')
      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }

      // Use the new applicationAPI export function
      const blob = await applicationAPI.exportRankedApplicants(params, 'csv');

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ranked-applicants-${
        params.jobId ? 'job-' + params.jobId : 'all'
      }-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('CSV exported successfully');
    } catch (error) {
      console.error('Error exporting CSV:', error);
      toast.error('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const openDetailsModal = (ranking: ApplicantRanking) => {
    setSelectedRanking(ranking);
    setShowDetailsModal(true);
  };

  const openAdjustModal = (ranking: ApplicantRanking) => {
    setSelectedRanking(ranking);
    setAdjustmentData({
      overallScore: ranking.overallScore,
      manualAdjustmentReason: ranking.manualAdjustmentReason || '',
      adminNotes: ranking.adminNotes || ''
    });
    setShowAdjustModal(true);
  };

  const openResumeModal = async (applicantId: string) => {
    setLoadingResume(true);
    try {
      // Fetch the applicant's latest resume using the admin endpoint
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/documents/resume/user/${applicantId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setResumeData(data.resumeData);
          setResumeMetadata(data.metadata);
          setShowResumeModal(true);
        } else {
          toast.error(data.message || 'Resume not found for this applicant');
        }
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Resume not found for this applicant');
      }
    } catch (error) {
      console.error('Error fetching resume:', error);
      toast.error('Failed to load resume');
    } finally {
      setLoadingResume(false);
    }
  };

  const openStatusModal = async (ranking: ApplicantRanking) => {
    setSelectedRanking(ranking);

    // Fetch full application details to get interview data
    try {
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/${ranking.applicationId._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const applicationData = await response.json();

        // Use existing notes or generate template
        const initialNotes =
          applicationData.notes ||
          getStatusNoteTemplate(
            applicationData.status,
            ranking.applicantId.firstName
          );

        // Format interview date for datetime-local input
        const formatDateForInput = (date: string) => {
          if (!date) return '';
          const d = new Date(date);
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          const hours = String(d.getHours()).padStart(2, '0');
          const minutes = String(d.getMinutes()).padStart(2, '0');
          return `${year}-${month}-${day}T${hours}:${minutes}`;
        };

        setStatusUpdateData({
          applicationStatus: applicationData.status,
          statusNotes: initialNotes,
          interviewDate:
            formatDateForInput(applicationData.interviewDate) || '',
          interviewLocation: applicationData.interviewLocation || '',
          interviewType: applicationData.interviewType || '',
          rejectionReason: applicationData.rejectionReason || ''
        });
      }
    } catch (error) {
      console.error('Error fetching application details:', error);
      // Fallback to basic data
      const initialNotes = getStatusNoteTemplate(
        ranking.applicationId.status,
        ranking.applicantId.firstName
      );
      setStatusUpdateData({
        applicationStatus: ranking.applicationId.status,
        statusNotes: initialNotes,
        interviewDate: '',
        interviewLocation: '',
        interviewType: '',
        rejectionReason: ''
      });
    }

    setShowStatusModal(true);
  };

  // Auto-fill status notes based on application status (included in SmartHire Hub emails)
  const getStatusNoteTemplate = (status: string, applicantName: string) => {
    const templates: Record<string, string> = {
      applied: `Hello ${applicantName}, thank you for applying through SmartHire Hub (PESO Sto. Tomas). We have successfully received your application and our recruitment team will begin reviewing it soon. You can track your progress anytime in your applicant dashboard.`,
      screening: `Hello ${applicantName}, thank you for your patience. Your application is now in the screening stage. Our team is carefully reviewing your qualifications, experience, and documents. We will update you as soon as the next step is ready.`,
      interview: `Congratulations, ${applicantName}! We are delighted to invite you to an interview for this role. Please review the interview schedule and details, then confirm your availability at your earliest convenience. If you have any questions, reply to this message or contact the employer through SmartHire Hub.`,
      offered: `Wonderful news, ${applicantName}! After careful evaluation, we are pleased to offer you this position. Kindly review the offer details carefully and respond with your decision through SmartHire Hub. We are excited about the possibility of welcoming you to the team.`,
      hired: `Congratulations, ${applicantName} — welcome aboard! We are thrilled to have you join the team. Our HR or hiring contact will reach out shortly with onboarding steps, required documents, and start-date details. Welcome to SmartHire Hub’s growing network of successful placements.`,
      rejected: `Dear ${applicantName}, thank you sincerely for your interest and for taking the time to apply through SmartHire Hub. After careful consideration, we have decided to move forward with other candidates for this role. We encourage you to keep your profile updated and apply to other openings that match your skills — we would be glad to see you again.`,
      withdrawn: `Hello ${applicantName}, your application has been withdrawn as requested. If this was a mistake or you would like to apply again in the future, you are always welcome to browse other opportunities on SmartHire Hub.`
    };
    return templates[status] || '';
  };

  const handleApplicationStatusChange = (newStatus: string) => {
    setStatusUpdateData(prev => ({
      ...prev,
      applicationStatus: newStatus,
      statusNotes: getStatusNoteTemplate(
        newStatus,
        selectedRanking?.applicantId.firstName || 'Applicant'
      )
    }));
  };

  // Get valid status transitions based on current status
  const getValidStatusTransitions = (currentStatus: string): string[] => {
    const statusFlow: Record<string, string[]> = {
      applied: ['applied', 'screening', 'rejected', 'withdrawn'],
      screening: ['screening', 'interview', 'rejected', 'withdrawn'],
      interview: ['interview', 'offered', 'rejected', 'withdrawn'],
      offered: ['offered', 'hired', 'rejected', 'withdrawn'],
      hired: ['hired'], // Final state - cannot change
      rejected: ['rejected'], // Final state - cannot change
      withdrawn: ['withdrawn'] // Final state - cannot change
    };
    return (
      statusFlow[currentStatus] || [
        'applied',
        'screening',
        'interview',
        'offered',
        'hired',
        'rejected',
        'withdrawn'
      ]
    );
  };

  const isStatusDisabled = (status: string, currentStatus: string): boolean => {
    const validTransitions = getValidStatusTransitions(currentStatus);
    return !validTransitions.includes(status);
  };

  const handleStatusUpdate = async () => {
    if (!selectedRanking) return;

    setUpdatingStatus(true);
    try {
      toast.info('Updating application status...');

      // Update application status
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : '';
      const applicationResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/applications/${selectedRanking.applicationId._id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: statusUpdateData.applicationStatus,
            notes: statusUpdateData.statusNotes,
            interviewDate: statusUpdateData.interviewDate || undefined,
            interviewLocation: statusUpdateData.interviewLocation || undefined,
            interviewType: statusUpdateData.interviewType || undefined,
            rejectionReason: statusUpdateData.rejectionReason || undefined
          })
        }
      );

      if (!applicationResponse.ok) {
        throw new Error('Failed to update application status');
      }

      // Map application status to ranking status (no separate "shortlisted")
      const rankingStatusMap: Record<string, string> = {
        applied: 'pending',
        screening: 'pending',
        interview: 'pending',
        offered: 'pending',
        hired: 'hired',
        rejected: 'rejected',
        withdrawn: 'rejected'
      };

      const rankingStatus =
        rankingStatusMap[statusUpdateData.applicationStatus] || 'pending';

      // Update ranking status
      const rankingResponse = await applicantRankingAPI.updateRankingStatus(
        selectedRanking._id,
        rankingStatus,
        statusUpdateData.statusNotes
      );

      if (rankingResponse.success) {
        toast.success(
          'Status updated successfully - Applicant will be notified via email'
        );
        setShowStatusModal(false);
        loadJobRankings();
        loadOverallRankings();
        loadStats();
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  /** Legacy "shortlisted" is treated as pending in the UI */
  const normalizeRankingStatus = (status: string) =>
    status === 'shortlisted' ? 'pending' : status;

  const getStatusColor = (status: string) => {
    switch (normalizeRankingStatus(status)) {
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'hired':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeRankingStatus(status)) {
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      case 'hired':
        return <Star className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const filteredRankings = rankings.filter(ranking => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    const applicant = ranking.applicantId;
    const job = ranking.jobId;
    return (
      applicant?.firstName?.toLowerCase().includes(searchLower) ||
      applicant?.lastName?.toLowerCase().includes(searchLower) ||
      applicant?.email?.toLowerCase().includes(searchLower) ||
      job?.title?.toLowerCase().includes(searchLower)
    );
  });

  const { met: metRankingsRaw, unmet: unmetRankingsRaw } =
    partitionRankings(filteredRankings);

  const metRankingsAll = withDisplayRank(
    [...metRankingsRaw].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
  );
  const unmetRankingsAll = withDisplayRank(
    [...unmetRankingsRaw].sort(
      (a, b) => (b.overallScore ?? 0) - (a.overallScore ?? 0)
    )
  );

  const metTotalPages = Math.max(1, Math.ceil(metRankingsAll.length / PAGE_SIZE));
  const unmetTotalPages = Math.max(
    1,
    Math.ceil(unmetRankingsAll.length / PAGE_SIZE)
  );
  const safeMetPage = Math.min(metPage, metTotalPages);
  const safeUnmetPage = Math.min(unmetPage, unmetTotalPages);

  const metRankings = metRankingsAll.slice(
    (safeMetPage - 1) * PAGE_SIZE,
    safeMetPage * PAGE_SIZE
  );
  const unmetRankings = unmetRankingsAll.slice(
    (safeUnmetPage - 1) * PAGE_SIZE,
    safeUnmetPage * PAGE_SIZE
  );

  const renderSectionPagination = (
    page: number,
    totalPagesForSection: number,
    totalItems: number,
    onPrev: () => void,
    onNext: () => void,
    label: string
  ) =>
    totalItems > PAGE_SIZE ? (
      <div className="flex justify-center items-center gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onPrev}
          disabled={page <= 1}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">
          {label} page {page} of {totalPagesForSection} ({totalItems} total)
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={onNext}
          disabled={page >= totalPagesForSection}>
          Next
        </Button>
      </div>
    ) : null;

  const renderRankingTable = (
    list: (ApplicantRanking & { displayRank?: number })[],
    showJobColumn: boolean
  ) => (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rank</TableHead>
            <TableHead>Applicant</TableHead>
            {showJobColumn && <TableHead>Job Title</TableHead>}
            <TableHead>Overall Score</TableHead>
            <TableHead>Algorithmic</TableHead>
            <TableHead>AI Score</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map(ranking => (
            <TableRow key={ranking._id}>
              <TableCell className="font-medium">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    #{ranking.displayRank ?? ranking.rank ?? 'N/A'}
                  </Badge>
                  <span className="text-xs text-gray-500">
                    {ranking.percentile
                      ? `${ranking.percentile}th percentile`
                      : 'N/A'}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">
                    {ranking.applicantId?.firstName || 'N/A'}{' '}
                    {ranking.applicantId?.lastName || ''}
                  </div>
                  <div className="text-sm text-gray-500">
                    {ranking.applicantId?.email || 'No email provided'}
                  </div>
                </div>
              </TableCell>
              {showJobColumn && (
                <TableCell>{ranking.jobId?.title || 'N/A'}</TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress value={ranking.overallScore} className="w-16" />
                  <span className="text-sm font-medium">
                    {ranking.overallScore}%
                  </span>
                </div>
              </TableCell>
              <TableCell>{Number(ranking.algorithmicScore ?? 0)}%</TableCell>
              <TableCell>{Number(ranking.aiScore ?? 0)}%</TableCell>
              <TableCell>
                <Badge className={getStatusColor(ranking.status)}>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(ranking.status)}
                    {normalizeRankingStatus(ranking.status)}
                  </span>
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openDetailsModal(ranking)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      openResumeModal(ranking.applicantId._id)
                    }>
                    <FileText className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openStatusModal(ranking)}>
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openAdjustModal(ranking)}>
                    <Target className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Ranking"
        description="Automatic applicant ranking with AI-powered scoring"
      />

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={handleExportCSV}
          variant="outline"
          size="sm"
          disabled={exporting}>
          {exporting ? (
            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
        {activeTab === 'job-rankings' && selectedJob && (
          <Button
            onClick={handleRecalculateRankings}
            disabled={recalculating}
            size="sm">
            <RefreshCw
              className={`mr-2 h-4 w-4 ${recalculating ? 'animate-spin' : ''}`}
            />
            {recalculating ? 'Recalculating...' : 'Recalculate'}
          </Button>
        )}
      </div>

      {stats && (
        <div className="grid gap-4 md:grid-cols-3">
          <DashboardStatCard
            label="Total Rankings"
            value={stats.totalRankings}
            icon={Users}
            hint={selectedJob ? 'For this job' : 'All rankings'}
          />
          <DashboardStatCard
            label={`Met (${RANKING_MET_THRESHOLD}%+)`}
            value={stats.metCount ?? 0}
            icon={CheckCircle}
            hint="Passed the 80% threshold"
          />
          <DashboardStatCard
            label={`Unmet (below ${RANKING_MET_THRESHOLD}%)`}
            value={stats.unmetCount ?? 0}
            icon={XCircle}
            hint="Below the 80% threshold"
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="job-rankings">Per Job Ranking</TabsTrigger>
          <TabsTrigger value="overall-rankings">Overall Ranking</TabsTrigger>
        </TabsList>

        {/* Job Rankings Tab */}
        <TabsContent value="job-rankings" className="space-y-4">
          <div className="dashboard-surface p-4 md:p-5 space-y-4">
                  {/* Filters */}
                  <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[200px]">
                      <Label htmlFor="job-select">Select Job</Label>
                      <Select
                        value={selectedJob}
                        onValueChange={setSelectedJob}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a job..." />
                        </SelectTrigger>
                        <SelectContent>
                          {jobs.map(job => (
                            <SelectItem key={job._id} value={job._id}>
                              {job.title} ({job.applicationCount} applicants)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-[150px]">
                      <Label htmlFor="status-filter">Status</Label>
                      <Select
                        value={statusFilter}
                        onValueChange={setStatusFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                          <SelectItem value="hired">Hired</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-[150px]">
                      <Label htmlFor="sort-by">Sort By</Label>
                      <Select value={sortBy} onValueChange={setSortBy}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="rank">Rank</SelectItem>
                          <SelectItem value="overallScore">
                            Overall Score
                          </SelectItem>
                          <SelectItem value="algorithmicScore">
                            Algorithmic Score
                          </SelectItem>
                          <SelectItem value="aiScore">AI Score</SelectItem>
                          <SelectItem value="rankedAt">Date Ranked</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-[100px]">
                      <Label htmlFor="sort-order">Order</Label>
                      <Select value={sortOrder} onValueChange={setSortOrder}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">Ascending</SelectItem>
                          <SelectItem value="desc">Descending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex-1 min-w-[200px]">
                      <Label htmlFor="search">Search</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="search"
                          placeholder="Search applicants..."
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredRankings.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="font-medium mb-2">No rankings found for the selected criteria</p>
              <p className="text-sm text-muted-foreground mb-4">
                Rankings are automatically calculated when applicants submit
                their applications.
              </p>
              {selectedJob && (
                <Button
                  onClick={handleRecalculateRankings}
                  disabled={recalculating}>
                  <RefreshCw
                    className={`mr-2 h-4 w-4 ${recalculating ? 'animate-spin' : ''}`}
                  />
                  {recalculating ? 'Recalculating...' : 'Calculate Rankings'}
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  Met — {RANKING_MET_THRESHOLD}% or higher ({metRankingsAll.length})
                </h3>
                {metRankingsAll.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
                    No applicants met the threshold.
                  </p>
                ) : (
                  <>
                    {renderRankingTable(metRankings, false)}
                    {renderSectionPagination(
                      safeMetPage,
                      metTotalPages,
                      metRankingsAll.length,
                      () => setMetPage(p => Math.max(1, p - 1)),
                      () => setMetPage(p => Math.min(metTotalPages, p + 1)),
                      'Met'
                    )}
                  </>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-amber-600" />
                  Unmet — below {RANKING_MET_THRESHOLD}% ({unmetRankingsAll.length})
                </h3>
                {unmetRankingsAll.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
                    No applicants below the threshold.
                  </p>
                ) : (
                  <>
                    {renderRankingTable(unmetRankings, false)}
                    {renderSectionPagination(
                      safeUnmetPage,
                      unmetTotalPages,
                      unmetRankingsAll.length,
                      () => setUnmetPage(p => Math.max(1, p - 1)),
                      () =>
                        setUnmetPage(p => Math.min(unmetTotalPages, p + 1)),
                      'Unmet'
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          </div>
        </TabsContent>

        {/* Overall Rankings Tab */}
        <TabsContent value="overall-rankings" className="space-y-4">
          <div className="dashboard-surface p-4 md:p-5 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-4 items-end">
                    <div className="min-w-[150px]">
                      <Label htmlFor="sort-by-overall">Sort By</Label>
                      <Select value={sortBy} onValueChange={setSortBy}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="overallScore">
                            Overall Score
                          </SelectItem>
                          <SelectItem value="algorithmicScore">
                            Algorithmic Score
                          </SelectItem>
                          <SelectItem value="aiScore">AI Score</SelectItem>
                          <SelectItem value="rankedAt">Date Ranked</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-[100px]">
                      <Label htmlFor="sort-order-overall">Order</Label>
                      <Select value={sortOrder} onValueChange={setSortOrder}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="desc">Descending</SelectItem>
                          <SelectItem value="asc">Ascending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex-1 min-w-[200px]">
                      <Label htmlFor="search-overall">Search</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="search-overall"
                          placeholder="Search applicants..."
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredRankings.length === 0 ? (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="font-medium mb-2">No overall rankings found</p>
              <p className="text-sm text-muted-foreground">
                Rankings are automatically calculated when applicants submit
                their applications.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                  Met — {RANKING_MET_THRESHOLD}% or higher ({metRankingsAll.length})
                </h3>
                {metRankingsAll.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
                    No applicants met the threshold.
                  </p>
                ) : (
                  <>
                    {renderRankingTable(metRankings, true)}
                    {renderSectionPagination(
                      safeMetPage,
                      metTotalPages,
                      metRankingsAll.length,
                      () => setMetPage(p => Math.max(1, p - 1)),
                      () => setMetPage(p => Math.min(metTotalPages, p + 1)),
                      'Met'
                    )}
                  </>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-amber-600" />
                  Unmet — below {RANKING_MET_THRESHOLD}% ({unmetRankingsAll.length})
                </h3>
                {unmetRankingsAll.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
                    No applicants below the threshold.
                  </p>
                ) : (
                  <>
                    {renderRankingTable(unmetRankings, true)}
                    {renderSectionPagination(
                      safeUnmetPage,
                      unmetTotalPages,
                      unmetRankingsAll.length,
                      () => setUnmetPage(p => Math.max(1, p - 1)),
                      () =>
                        setUnmetPage(p => Math.min(unmetTotalPages, p + 1)),
                      'Unmet'
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Ranking Details Modal */}
          <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
            <DialogContent size="full">
              <DialogHeader className="shrink-0 border-b px-6 pb-4 pt-6">
                <DialogTitle>Ranking Details</DialogTitle>
                <DialogDescription>
                  Detailed analysi for {selectedRanking?.applicantId.firstName}{' '}
                  {selectedRanking?.applicantId.lastName}
                </DialogDescription>
              </DialogHeader>

              {selectedRanking && (
                <DialogBody className="space-y-6">
                  {/* Applicant Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-semibold mb-2">
                        Applicant Information
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <strong>Name:</strong>{' '}
                          {selectedRanking.applicantId.firstName}{' '}
                          {selectedRanking.applicantId.lastName}
                        </p>
                        <p>
                          <strong>Email:</strong>{' '}
                          {selectedRanking.applicantId.email}
                        </p>
                        <p>
                          <strong>Phone:</strong>{' '}
                          {selectedRanking.applicantId.phone || 'N/A'}
                        </p>
                        <p>
                          <strong>Location:</strong>{' '}
                          {selectedRanking.applicantId.location || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-2">Job Information</h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <strong>Position:</strong>{' '}
                          {selectedRanking.jobId.title}
                        </p>
                        <p>
                          <strong>Applied:</strong>{' '}
                          {new Date(
                            selectedRanking.applicationId.appliedAt
                          ).toLocaleDateString()}
                        </p>
                        <p>
                          <strong>Rank:</strong> #{selectedRanking.rank} of{' '}
                          {selectedRanking.totalApplicants}
                        </p>
                        <p>
                          <strong>Percentile:</strong>{' '}
                          {selectedRanking.percentile}
                          th
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Scoring Breakdown */}
                  <div>
                    <h3 className="font-semibold mb-3">Scoring Breakdown</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Overall Score</span>
                          <span className="text-sm font-medium">
                            {Number(selectedRanking.overallScore ?? 0)}%
                          </span>
                        </div>
                        <Progress
                          value={Number(selectedRanking.overallScore ?? 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Algorithmic Score</span>
                          <span className="text-sm font-medium">
                            {Number(selectedRanking.algorithmicScore ?? 0)}%
                          </span>
                        </div>
                        <Progress
                          value={Number(selectedRanking.algorithmicScore ?? 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">AI Score</span>
                          <span className="text-sm font-medium">
                            {Number(selectedRanking.aiScore ?? 0)}%
                          </span>
                        </div>
                        <Progress
                          value={Number(selectedRanking.aiScore ?? 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Experience Score</span>
                          <span className="text-sm font-medium">
                            {Number(
                              selectedRanking.scoringBreakdown
                                ?.experienceScore ?? 0
                            )}
                            %
                          </span>
                        </div>
                        <Progress
                          value={Number(
                            selectedRanking.scoringBreakdown
                              ?.experienceScore ?? 0
                          )}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Skills Score</span>
                          <span className="text-sm font-medium">
                            {Number(
                              selectedRanking.scoringBreakdown?.skillsScore ??
                                0
                            )}
                            %
                          </span>
                        </div>
                        <Progress
                          value={Number(
                            selectedRanking.scoringBreakdown?.skillsScore ?? 0
                          )}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Education Score</span>
                          <span className="text-sm font-medium">
                            {Number(
                              selectedRanking.scoringBreakdown
                                ?.educationScore ?? 0
                            )}
                            %
                          </span>
                        </div>
                        <Progress
                          value={Number(
                            selectedRanking.scoringBreakdown
                              ?.educationScore ?? 0
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {/* PDS Score Breakdown (NEW) */}

                  {selectedRanking.pdsScoreBreakdown && (
                    <div className="border-t pt-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <BarChart3 className="h-5 w-5 text-blue-600" />
                          PDS Score Breakdown
                        </h3>
                        <Badge variant="secondary" className="text-xs">
                          {selectedRanking.pdsScoreBreakdown
                            .scoringSystemUsed === 'job-custom' && 'Job Custom'}
                          {selectedRanking.pdsScoreBreakdown
                            .scoringSystemUsed === 'company-custom' &&
                            'Company Default'}
                          {selectedRanking.pdsScoreBreakdown
                            .scoringSystemUsed === 'default' &&
                            'System Default'}
                        </Badge>
                      </div>

                      <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">
                              Total PDS Score
                            </p>
                            <p className="text-3xl font-bold text-blue-600">
                              {Number(
                                selectedRanking.pdsScoreBreakdown.totalScore ??
                                  0
                              ).toFixed(1)}
                              <span className="text-lg text-gray-500">
                                /100
                              </span>
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Percentage</p>
                            <p className="text-2xl font-bold text-blue-600">
                              {Number(
                                selectedRanking.pdsScoreBreakdown.percentage ??
                                  0
                              ).toFixed(1)}
                              %
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {Object.entries(
                          selectedRanking.pdsScoreBreakdown.criteriaScores || {}
                        ).map(([key, criterion]: [string, any]) => {
                          if (!criterion?.enabled) return null;
                          const earned = Number(criterion.earnedPoints ?? 0);
                          const maxPts = Number(criterion.maxPoints ?? 0);
                          const pct = Number(criterion.percentage ?? 0);

                          return (
                            <div
                              key={key}
                              className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold text-sm">
                                      {criterion.label || key}
                                    </h4>
                                    <Badge
                                      variant="outline"
                                      className="text-xs">
                                      Weight: {Number(criterion.weight ?? 0)}%
                                    </Badge>
                                  </div>
                                  {criterion.matchedCriteria && (
                                    <p className="text-xs text-blue-600 font-medium">
                                      {criterion.matchedCriteria}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right ml-4">
                                  <p className="text-lg font-bold text-gray-900">
                                    {earned.toFixed(1)}
                                    <span className="text-sm text-gray-500">
                                      /{maxPts}
                                    </span>
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {pct.toFixed(0)}%
                                  </p>
                                </div>
                              </div>

                              <Progress
                                value={pct}
                                className="h-2 mb-2"
                              />

                              {criterion.details && (
                                <p className="text-xs text-gray-600 mt-2">
                                  {criterion.details}
                                </p>
                              )}

                              {(criterion.explanation ||
                                criterion.aiInsight) && (
                                <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                                    Why this score
                                  </p>
                                  {criterion.explanation && (
                                    <p className="text-xs leading-relaxed text-gray-700">
                                      {criterion.explanation}
                                    </p>
                                  )}
                                  {criterion.aiInsight &&
                                    criterion.aiInsight !==
                                      criterion.explanation && (
                                      <p className="text-xs leading-relaxed text-blue-800 mt-2">
                                        {criterion.aiInsight}
                                      </p>
                                    )}
                                </div>
                              )}

                              {(criterion.relevantItems?.length ?? 0) > 0 && (
                                <p className="text-[11px] text-emerald-700 mt-2">
                                  Counted toward score:{' '}
                                  {criterion.relevantItems.join(', ')}
                                </p>
                              )}
                              {(criterion.excludedItems?.length ?? 0) > 0 && (
                                <p className="text-[11px] text-amber-700 mt-1">
                                  Excluded (not job-related):{' '}
                                  {criterion.excludedItems.join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {selectedRanking.pdsScoreBreakdown.calculatedAt && (
                        <p className="text-xs text-gray-500 mt-4 text-center">
                          Calculated on{' '}
                          {new Date(
                            selectedRanking.pdsScoreBreakdown.calculatedAt
                          ).toLocaleString()}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Match Reasons */}
                  {selectedRanking.matchReasons.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        Match Reasons
                      </h3>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {selectedRanking.matchReasons.map((reason, index) => (
                          <li key={index}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Strengths */}
                  {selectedRanking.strengths.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Star className="h-4 w-4 text-yellow-600" />
                        Strengths
                      </h3>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {selectedRanking.strengths.map((strength, index) => (
                          <li key={index}>{strength}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Concerns */}
                  {selectedRanking.concerns.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-600" />
                        Concerns
                      </h3>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {selectedRanking.concerns.map((concern, index) => (
                          <li key={index}>{concern}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Admin Notes */}
                  {selectedRanking.adminNotes && (
                    <div>
                      <h3 className="font-semibold mb-2">Admin Notes</h3>
                      <p className="text-sm bg-gray-50 p-3 rounded">
                        {selectedRanking.adminNotes}
                      </p>
                    </div>
                  )}
                </DialogBody>
              )}
            </DialogContent>
          </Dialog>

          {/* Adjust Ranking Modal */}
          <Dialog open={showAdjustModal} onOpenChange={setShowAdjustModal}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adjust Ranking</DialogTitle>
                <DialogDescription>
                  Manually adjust the ranking for{' '}
                  {selectedRanking?.applicantId.firstName}{' '}
                  {selectedRanking?.applicantId.lastName}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="overall-score">Overall Score</Label>
                  <Input
                    id="overall-score"
                    type="number"
                    min="0"
                    max="100"
                    value={adjustmentData.overallScore}
                    onChange={e =>
                      setAdjustmentData(prev => ({
                        ...prev,
                        overallScore: parseInt(e.target.value) || 0
                      }))
                    }
                    disabled={adjustingRanking}
                  />
                </div>

                <div>
                  <Label htmlFor="adjustment-reason">Adjustment Reason</Label>
                  <Textarea
                    id="adjustment-reason"
                    placeholder="Explain why this ranking is being adjusted..."
                    value={adjustmentData.manualAdjustmentReason}
                    onChange={e =>
                      setAdjustmentData(prev => ({
                        ...prev,
                        manualAdjustmentReason: e.target.value
                      }))
                    }
                    disabled={adjustingRanking}
                  />
                </div>

                <div>
                  <Label htmlFor="admin-notes">Admin Notes</Label>
                  <Textarea
                    id="admin-notes"
                    placeholder="Additional notes..."
                    value={adjustmentData.adminNotes}
                    onChange={e =>
                      setAdjustmentData(prev => ({
                        ...prev,
                        adminNotes: e.target.value
                      }))
                    }
                    disabled={adjustingRanking}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowAdjustModal(false)}
                  disabled={adjustingRanking}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAdjustRanking}
                  disabled={adjustingRanking}
                  className="bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary">
                  {adjustingRanking ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Adjusting...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Adjustments
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Resume Modal */}
          <ResumeModal
            isOpen={showResumeModal}
            onClose={() => {
              setShowResumeModal(false);
              setResumeData(null);
              setResumeMetadata(null);
            }}
            resumeData={resumeData}
            metadata={resumeMetadata}
          />

          {/* Status Update Modal */}
          <Dialog open={showStatusModal} onOpenChange={setShowStatusModal}>
            <DialogContent size="full">
              <DialogHeader className="shrink-0 border-b px-6 pb-4 pt-6">
                <DialogTitle>Update Application Status</DialogTitle>
                <DialogDescription>
                  Change status for {selectedRanking?.applicantId.firstName}{' '}
                  {selectedRanking?.applicantId.lastName} -{' '}
                  {selectedRanking?.jobId.title}
                </DialogDescription>
              </DialogHeader>

              <DialogBody className="space-y-4">
                {/* Application Status */}
                <div>
                  <Label htmlFor="application-status">Application Status</Label>
                  <Select
                    value={statusUpdateData.applicationStatus}
                    onValueChange={handleApplicationStatusChange}
                    disabled={updatingStatus}>
                    <SelectTrigger disabled={updatingStatus}>
                      <SelectValue placeholder="Select application status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        value="applied"
                        disabled={isStatusDisabled(
                          'applied',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                          Applied
                          {isStatusDisabled(
                            'applied',
                            selectedRanking?.applicationId.status || ''
                          ) && (
                            <span className="text-xs text-gray-400 ml-2">
                              (Not allowed)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="screening"
                        disabled={isStatusDisabled(
                          'screening',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                          Screening
                          {isStatusDisabled(
                            'screening',
                            selectedRanking?.applicationId.status || ''
                          ) && (
                            <span className="text-xs text-gray-400 ml-2">
                              (Not allowed)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="interview"
                        disabled={isStatusDisabled(
                          'interview',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-secondary0"></div>
                          Interview
                          {isStatusDisabled(
                            'interview',
                            selectedRanking?.applicationId.status || ''
                          ) && (
                            <span className="text-xs text-gray-400 ml-2">
                              (Not allowed)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="offered"
                        disabled={isStatusDisabled(
                          'offered',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-green-500"></div>
                          Offered
                          {isStatusDisabled(
                            'offered',
                            selectedRanking?.applicationId.status || ''
                          ) && (
                            <span className="text-xs text-gray-400 ml-2">
                              (Not allowed)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="hired"
                        disabled={isStatusDisabled(
                          'hired',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-green-600"></div>
                          Hired
                          {isStatusDisabled(
                            'hired',
                            selectedRanking?.applicationId.status || ''
                          ) && (
                            <span className="text-xs text-gray-400 ml-2">
                              (Not allowed)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="rejected"
                        disabled={isStatusDisabled(
                          'rejected',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-red-500"></div>
                          Rejected
                        </div>
                      </SelectItem>
                      <SelectItem
                        value="withdrawn"
                        disabled={isStatusDisabled(
                          'withdrawn',
                          selectedRanking?.applicationId.status || ''
                        )}>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-gray-500"></div>
                          Withdrawn
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    Status notes will be auto-filled with a template message
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Current:{' '}
                    <strong>{selectedRanking?.applicationId.status}</strong> →
                    Only valid next steps are shown
                  </p>
                </div>

                {/* Status Notes - Auto-filled from template */}
                <div>
                  <Label
                    htmlFor="status-notes"
                    className="flex items-center gap-2">
                    Status Notes
                    <Badge
                      variant="secondary"
                      className="text-xs bg-blue-100 text-blue-700">
                      Auto-filled
                    </Badge>
                  </Label>
                  <Textarea
                    id="status-notes"
                    placeholder="Add notes about this status change..."
                    value={statusUpdateData.statusNotes}
                    onChange={e =>
                      setStatusUpdateData(prev => ({
                        ...prev,
                        statusNotes: e.target.value
                      }))
                    }
                    rows={4}
                    className="mt-2"
                    disabled={updatingStatus}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    💬 This message will be visible to the applicant. You can
                    edit it before saving.
                  </p>
                </div>

                {/* Interview Details (show when status is interview) */}
                {statusUpdateData.applicationStatus === 'interview' && (
                  <div className="space-y-3 p-4 bg-secondary rounded-lg border border-border">
                    <h4 className="font-medium text-foreground">
                      Interview Details
                    </h4>

                    <div>
                      <Label htmlFor="interview-date">Interview Date</Label>
                      <Input
                        id="interview-date"
                        type="datetime-local"
                        value={statusUpdateData.interviewDate}
                        onChange={e =>
                          setStatusUpdateData(prev => ({
                            ...prev,
                            interviewDate: e.target.value
                          }))
                        }
                        disabled={updatingStatus}
                      />
                    </div>

                    <div>
                      <Label htmlFor="interview-location">
                        Interview Location
                      </Label>
                      <Input
                        id="interview-location"
                        placeholder="e.g., Office, Zoom, Google Meet link"
                        value={statusUpdateData.interviewLocation}
                        onChange={e =>
                          setStatusUpdateData(prev => ({
                            ...prev,
                            interviewLocation: e.target.value
                          }))
                        }
                        disabled={updatingStatus}
                      />
                    </div>

                    <div>
                      <Label htmlFor="interview-type">Interview Type</Label>
                      <Select
                        value={statusUpdateData.interviewType}
                        onValueChange={value =>
                          setStatusUpdateData(prev => ({
                            ...prev,
                            interviewType: value
                          }))
                        }
                        disabled={updatingStatus}>
                        <SelectTrigger disabled={updatingStatus}>
                          <SelectValue placeholder="Select interview type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in-person">In-Person</SelectItem>
                          <SelectItem value="phone">Phone</SelectItem>
                          <SelectItem value="video">Video Call</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Rejection Reason (show when status is rejected) */}
                {statusUpdateData.applicationStatus === 'rejected' && (
                  <div className="space-y-3 p-4 bg-red-50 rounded-lg border border-red-200">
                    <h4 className="font-medium text-red-900">
                      Rejection Reason
                    </h4>
                    <Textarea
                      placeholder="Optional: Explain why the application was rejected..."
                      value={statusUpdateData.rejectionReason}
                      onChange={e =>
                        setStatusUpdateData(prev => ({
                          ...prev,
                          rejectionReason: e.target.value
                        }))
                      }
                      rows={3}
                      disabled={updatingStatus}
                    />
                  </div>
                )}
              </DialogBody>

              <DialogFooter className="shrink-0 border-t px-6 py-4 sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowStatusModal(false)}
                  disabled={updatingStatus}>
                  Cancel
                </Button>
                <Button
                  onClick={handleStatusUpdate}
                  disabled={updatingStatus}
                  className="bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary">
                  {updatingStatus ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Update Status
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
