'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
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
import {
  Star,
  Search,
  Filter,
  MapPin,
  Building,
  Clock,
  DollarSign,
  TrendingUp,
  Users,
  Eye,
  Heart,
  Share2,
  Bookmark,
  CheckCircle,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Award,
  Target,
  Zap,
  Lightbulb,
  RefreshCw,
  ArrowRight,
  Calendar,
  User,
  Upload,
  FileText,
  PhilippinePeso
} from 'lucide-react';
import Link from 'next/link';
import { jobAPI, authAPI, documentAPI, applicationAPI } from '@/lib/api-service';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import { getDashboardPath, withReturnTo } from '@/lib/auth-routing';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { toast as sonnerToast } from 'sonner';
import {
  useJobRecommendations,
  useRefreshJobRecommendations
} from '@/lib/hooks/use-applicant-queries';
import {
  hasPdsDocument,
  hasResumeDocument,
  isGovernmentJob as checkGovernmentJob,
  isPdsDocument,
  isResumeDocument
} from '@/lib/document-utils';

interface JobRecommendation {
  _id: string;
  title: string;
  companyId: {
    _id: string;
    name: string;
    logo?: string;
    isGovernment?: boolean;
  };
  categoryId: {
    _id: string;
    name: string;
  };
  location: string;
  employmentType: string;
  salary?: {
    min: number;
    max: number;
    currency: string;
  };
  postedDate: string;
  expiryDate: string;
  applicationCount: number;
  viewCount: number;
  isFeatured: boolean;
  isUrgent: boolean;
  matchScore: number;
  matchReasons: string[];
  skillsMatch: string[];
  experienceMatch: string[];
  educationMatch: string[];
  eligibilityMatch: string[];
  // New AI-powered fields
  algorithmicScore?: number;
  aiScore?: number;
}

interface RecommendationFilters {
  minMatchScore: number;
  location: string;
  employmentType: string;
  salaryRange: string;
  category: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function JobRecommendationsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());
  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [hasRequiredDocuments, setHasRequiredDocuments] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const autoRefreshedRef = useRef(false);
  const [filters, setFilters] = useState<RecommendationFilters>({
    minMatchScore: 50,
    location: 'all',
    employmentType: 'all',
    salaryRange: 'all',
    category: 'all'
  });

  const { data: recResponse, isLoading, isFetching } = useJobRecommendations(
    filters,
    !!user
  );
  const refreshRecommendations = useRefreshJobRecommendations();

  const recommendations: JobRecommendation[] =
    recResponse?.recommendations || [];
  const fromCache = !!recResponse?.fromCache;
  const matchingMethod = recResponse?.matchingMethod || null;
  const loading = isLoading && !recResponse;

  useEffect(() => {
    const checkAuth = async () => {
      if (!authAPI.isAuthenticated()) {
        router.push('/login');
        return;
      }
      const currentUser = authAPI.getCurrentUser();
      if (currentUser && currentUser.role !== 'applicant') {
        toast({
          title: 'Access Denied',
          description: 'You do not have permission to access this page',
          variant: 'destructive'
        });
        router.push(getDashboardPath('applicant'));
        return;
      }
      setUser(currentUser);
      try {
        const docs = await documentAPI.getMyDocuments();
        const docsList = Array.isArray(docs) ? docs : [];
        setUserDocuments(docsList);
        setHasRequiredDocuments(
          hasPdsDocument(docsList) || hasResumeDocument(docsList)
        );
      } catch (error) {
        console.error('Error loading documents:', error);
        setUserDocuments([]);
        setHasRequiredDocuments(false);
      }
    };
    checkAuth();
  }, [router, toast]);

  const checkAppliedJobs = async () => {
    try {
      const data = await applicationAPI.getMyApplications();
      if (data?.applications) {
        setAppliedJobs(
          new Set(
            data.applications.map((app: any) => app.jobId._id || app.jobId)
          )
        );
      }
    } catch (error) {
      console.error('Error checking applied jobs:', error);
    }
  };

  const loadRecommendations = async (
    forceRefresh = false,
    silent = false
  ) => {
    if (!forceRefresh) return;
    setRefreshing(true);
    try {
      const response = await refreshRecommendations(filters);
      if (!silent) {
        sonnerToast.success(
          response?.userProfile?.hasResume
            ? 'Recommendations refreshed from your resume (AI)'
            : 'Recommendations refreshed (regenerated with AI matching)'
        );
      }
      await checkAppliedJobs();
    } catch (error) {
      console.error('Error refreshing recommendations:', error);
      toast({
        title: 'Refresh failed',
        description: 'Could not regenerate recommendations right now.',
        variant: 'destructive'
      });
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user && recResponse) checkAppliedJobs();
  }, [user, recResponse]);

  useEffect(() => {
    if (user) loadUserDocuments();
  }, [user]);

  useEffect(() => {
    if (!user || !hasRequiredDocuments || autoRefreshedRef.current) return;
    if (isLoading || isFetching || refreshing) return;

    const hasParsedResume = userDocuments.some(
      doc => isResumeDocument(doc) && doc.parsedData
    );
    const hasParsedPds = userDocuments.some(
      doc => isPdsDocument(doc) && doc.parsedData
    );
    const needsResumeRefresh =
      hasParsedResume && matchingMethod !== 'resume-ai-hybrid';
    const needsInitialRefresh =
      (hasParsedResume || hasParsedPds) &&
      recommendations.length === 0 &&
      !recResponse?.fromCache;

    if (needsResumeRefresh || needsInitialRefresh) {
      autoRefreshedRef.current = true;
      loadRecommendations(true, true);
    }
  }, [
    user,
    hasRequiredDocuments,
    userDocuments,
    isLoading,
    isFetching,
    refreshing,
    matchingMethod,
    recommendations.length,
    recResponse?.fromCache
  ]);

  const loadUserDocuments = async () => {
    if (!authAPI.isAuthenticated()) return;
    try {
      const docs = await documentAPI.getMyDocuments();
      const docsList = Array.isArray(docs) ? docs : [];
      setUserDocuments(docsList);
      setHasRequiredDocuments(
        hasPdsDocument(docsList) || hasResumeDocument(docsList)
      );
    } catch (error) {
      console.error('Error loading user documents:', error);
      setUserDocuments([]);
    }
  };

  const RETURN_TO = '/dashboard/applicant/recommendations';

  // Handle job application with document validation
  const handleApply = async (jobId: string) => {
    // Check if already applied
    if (appliedJobs.has(jobId)) {
      sonnerToast.error('You have already applied for this position');
      return;
    }

    // Check authentication
    if (!authAPI.isAuthenticated()) {
      sonnerToast.error('Please login to apply for this job');
      router.push(
        `/login?redirect=${encodeURIComponent(
          withReturnTo(`/jobs/${jobId}/apply`, RETURN_TO)
        )}`
      );
      return;
    }

    // Get job details to check if it's a government job
    const job = recommendations.find(j => j._id === jobId);
    if (!job) {
      sonnerToast.error('Job not found');
      return;
    }

    // Check document requirements based on job type
    const isGovernmentJob = checkGovernmentJob(job);
    const hasPDS = hasPdsDocument(userDocuments);
    const hasResume = hasResumeDocument(userDocuments);

    if (isGovernmentJob && !hasPDS) {
      sonnerToast.error(
        'Government jobs require a PDS (Personal Data Sheet). Please upload your PDS first.',
        {
          action: {
            label: 'Upload PDS',
            onClick: () => router.push('/dashboard/applicant/profile?manageDocs=1')
          },
          duration: 6000
        }
      );
      return;
    }

    if (!isGovernmentJob && !hasResume) {
      sonnerToast.error(
        'This job requires a Resume/CV. Please upload your resume first.',
        {
          action: {
            label: 'Upload Resume',
            onClick: () => router.push('/dashboard/applicant/profile?manageDocs=1')
          },
          duration: 6000
        }
      );
      return;
    }

    // Navigate to application page — return to recommendations on back
    router.push(withReturnTo(`/jobs/${jobId}/apply`, RETURN_TO));
  };

  // Handle save job
  const handleSaveJob = async (jobId: string) => {
    try {
      await jobAPI.saveJob(jobId);
      toast({
        title: 'Job Saved',
        description: 'Job has been saved to your favorites',
        variant: 'default'
      });
    } catch (error) {
      console.error('Error saving job:', error);
      toast({
        title: 'Error',
        description: 'Failed to save job',
        variant: 'destructive'
      });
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

  // Format salary
  const formatSalary = (salary?: {
    min: number;
    max: number;
    currency: string;
  }) => {
    if (!salary) return 'Salary not specified';
    return `${
      salary.currency
    } ${salary.min.toLocaleString()} - ${salary.max.toLocaleString()}`;
  };

  // Get match score color
  const getMatchScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-100';
    if (score >= 80) return 'text-blue-600 bg-blue-100';
    if (score >= 70) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading personalized job recommendations…
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Job Recommendations"
        description="AI job matches based on your uploaded resume — skills, experience, and education."
      />

      {fromCache && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-900">
          Showing cached recommendations. Cache lasts about 6 hours or until
          your resume, profile, or the job list changes.
        </div>
      )}
      {matchingMethod === 'resume-ai-hybrid' && !fromCache && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
          Ranked with resume-led AI matching (skills, roles, education, and
          certifications from your uploaded resume).
        </div>
      )}

      {!hasRequiredDocuments && (
        <div className="dashboard-surface border-orange-200/80 bg-orange-50/50 p-5">
          <div className="mb-2 flex items-center gap-2 text-orange-900">
            <AlertCircle className="h-5 w-5" />
            <h2 className="font-semibold">Documents required</h2>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-orange-900/90">
            Upload a <strong>PDS</strong> or <strong>Resume/CV</strong> to get
            personalized job recommendations based on your qualifications.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link href="/dashboard/applicant/profile?manageDocs=1">
                <Upload className="mr-2 h-4 w-4" />
                Upload documents
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href="/dashboard/applicant/pds-template">
                <FileText className="mr-2 h-4 w-4" />
                Fill out PDS form
              </Link>
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          label="Total recommendations"
          value={recommendations.length}
          hint="Personalized matches"
          icon={Star}
        />
        <DashboardStatCard
          label="High match jobs"
          value={recommendations.filter(job => job.matchScore >= 90).length}
          hint="90%+ match score"
          icon={Target}
        />
        <DashboardStatCard
          label="Featured jobs"
          value={recommendations.filter(job => job.isFeatured).length}
          hint="Premium listings"
          icon={Award}
        />
        <DashboardStatCard
          label="Urgent jobs"
          value={recommendations.filter(job => job.isUrgent).length}
          hint="Apply quickly"
          icon={Zap}
        />
      </div>

      <div className="dashboard-surface space-y-3 p-4 md:p-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Filter recommendations
          </h2>
          <p className="text-sm text-muted-foreground">
            Refine matches by score, location, type, and category.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={filters.minMatchScore.toString()}
            onValueChange={value =>
              setFilters({ ...filters, minMatchScore: parseInt(value) })
            }>
            <SelectTrigger className="w-[150px] bg-background">
              <SelectValue placeholder="Match Score" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="50">50%+ Match</SelectItem>
              <SelectItem value="60">60%+ Match</SelectItem>
              <SelectItem value="70">70%+ Match</SelectItem>
              <SelectItem value="80">80%+ Match</SelectItem>
              <SelectItem value="90">90%+ Match</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.location}
            onValueChange={value =>
              setFilters({ ...filters, location: value })
            }>
            <SelectTrigger className="w-[150px] bg-background">
              <SelectValue placeholder="Location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              <SelectItem value="manila">Manila</SelectItem>
              <SelectItem value="cebu">Cebu</SelectItem>
              <SelectItem value="davao">Davao</SelectItem>
              <SelectItem value="remote">Remote</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.employmentType}
            onValueChange={value =>
              setFilters({ ...filters, employmentType: value })
            }>
            <SelectTrigger className="w-[150px] bg-background">
              <SelectValue placeholder="Employment Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Full-time">Full-time</SelectItem>
              <SelectItem value="Part-time">Part-time</SelectItem>
              <SelectItem value="Contract">Contract</SelectItem>
              <SelectItem value="Remote">Remote</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.category}
            onValueChange={value =>
              setFilters({ ...filters, category: value })
            }>
            <SelectTrigger className="w-[180px] bg-background">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="it">Information Technology</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="finance">Finance</SelectItem>
              <SelectItem value="healthcare">Healthcare</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Job Recommendations */}
          <div className="dashboard-surface space-y-4 p-4 md:p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Recommended Jobs
                </h2>
                <p className="text-sm text-muted-foreground">
                  Showing {recommendations.length} personalized recommendation
                  {recommendations.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {recommendations.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-12 text-center">
                <Star className="mb-3 h-12 w-12 text-muted-foreground/35" />
                <h3 className="text-base font-semibold text-foreground">
                  No recommendations found
                </h3>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  We couldn&apos;t find matches for your criteria. Try adjusting
                  filters or update your profile for better results.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setFilters({
                        minMatchScore: 50,
                        location: 'all',
                        employmentType: 'all',
                        salaryRange: 'all',
                        category: 'all'
                      })
                    }>
                    Reset filters
                  </Button>
                  <Button size="sm" asChild>
                    <Link href="/dashboard/applicant/profile">
                      Update profile
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {recommendations.map(job => {
                  const jobHref = withReturnTo(
                    `/jobs/${job._id}`,
                    RETURN_TO
                  );
                  const applied = appliedJobs.has(job._id);
                  return (
                    <article
                      key={job._id}
                      className="rounded-xl border border-border/70 bg-background p-4 transition-colors hover:border-primary/25 sm:p-5">
                      <div className="flex flex-col gap-4">
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <Link
                              href={jobHref}
                              className="font-display text-base font-semibold tracking-tight text-foreground transition-colors hover:text-primary sm:text-lg">
                              {job.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                className={`text-xs font-semibold ${getMatchScoreColor(
                                  job.matchScore
                                )}`}>
                                {job.matchScore}% Match
                              </Badge>
                              {job.aiScore ? (
                                <Badge
                                  variant="outline"
                                  className="text-xs bg-secondary text-primary border-border">
                                  <Zap className="mr-1 h-3 w-3" />
                                  AI: {job.aiScore}%
                                </Badge>
                              ) : null}
                              {job.isFeatured ? (
                                <Badge variant="secondary" className="text-xs">
                                  <Star className="mr-1 h-3 w-3" />
                                  Featured
                                </Badge>
                              ) : null}
                              {job.isUrgent ? (
                                <Badge
                                  variant="destructive"
                                  className="text-xs">
                                  <AlertCircle className="mr-1 h-3 w-3" />
                                  Urgent
                                </Badge>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Building className="h-3.5 w-3.5" />
                              {job.companyId.name}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {job.location}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Briefcase className="h-3.5 w-3.5" />
                              {job.employmentType}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <PhilippinePeso className="h-3.5 w-3.5" />
                              {formatSalary(job.salary)}
                            </span>
                          </div>

                          {job.matchReasons.length > 0 ? (
                            <ul className="space-y-1">
                              {job.matchReasons
                                .slice(0, 3)
                                .map((reason, index) => (
                                  <li
                                    key={index}
                                    className="flex items-start gap-1.5 text-sm text-muted-foreground">
                                    <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                    <span>{reason}</span>
                                  </li>
                                ))}
                            </ul>
                          ) : null}

                          {job.skillsMatch.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {job.skillsMatch
                                .slice(0, 5)
                                .map((skill, index) => (
                                  <Badge
                                    key={index}
                                    variant="secondary"
                                    className="text-xs">
                                    {skill}
                                  </Badge>
                                ))}
                              {job.skillsMatch.length > 5 ? (
                                <Badge variant="secondary" className="text-xs">
                                  +{job.skillsMatch.length - 5}
                                </Badge>
                              ) : null}
                            </div>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9"
                            onClick={() => handleSaveJob(job._id)}>
                            <Bookmark className="mr-1.5 h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9"
                            asChild>
                            <Link href={jobHref}>
                              <Eye className="mr-1.5 h-3.5 w-3.5" />
                              View
                            </Link>
                          </Button>
                          {applied ? (
                            <Button
                              disabled
                              size="sm"
                              variant="secondary"
                              className="h-9">
                              <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                              Applied
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="h-9"
                              onClick={() => handleApply(job._id)}>
                              <ArrowRight className="mr-1.5 h-3.5 w-3.5" />
                              Apply
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
    </DashboardShell>
  );
}
